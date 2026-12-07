import { Inject, Injectable, Logger } from "@nestjs/common";
import { DataSource } from "typeorm";
import { NotificadorService } from "../../notificaciones/aplication/notificador.service";
import { RolNombre } from "../../roles/domain/enums/rol-nombre.enum";
import { UsuarioOrmEntity } from "../infraestructure/persistence/usuario.orm-entity";
import { EMAIL_SENDER_PORT, EmailSenderPort } from "./ports/email-sender.port";

export const TIPO_USUARIO_POR_APROBAR = "usuario_por_aprobar";

/**
 * Cuando un Encargado técnico verifica su correo queda "por aprobar". Este servicio avisa a todos los
 * administradores activos por la campana de notificaciones y por correo, para que no tengan que buscarlo.
 * Nunca lanza: si el aviso falla, la verificación del correo sigue siendo válida.
 */
@Injectable()
export class AvisoSolicitudAccesoService {
  private readonly logger = new Logger(AvisoSolicitudAccesoService.name);

  constructor(
    private readonly notificador: NotificadorService,
    private readonly dataSource: DataSource,
    @Inject(EMAIL_SENDER_PORT) private readonly correo: EmailSenderPort,
  ) {}

  async encargadoPorAprobar(solicitante: { id: number | null; nombre: string; apellido: string; correo: string }): Promise<void> {
    const nombre = `${solicitante.nombre} ${solicitante.apellido}`.trim();

    // 1. Notificación en la campana (no depende de preferencias: es una solicitud que exige respuesta)
    await this.notificador.aRoles([RolNombre.ADMINISTRADOR], {
      titulo: "Nuevo encargado técnico por aprobar",
      mensaje: `${nombre} (${solicitante.correo}) verificó su correo y espera tu aprobación.`,
      tipo: TIPO_USUARIO_POR_APROBAR,
      metadata: { usuarioId: solicitante.id },
    });

    // 2. Correo a cada administrador activo
    try {
      const admins = await this.dataSource
        .getRepository(UsuarioOrmEntity)
        .createQueryBuilder("u")
        .innerJoin("u.rol", "r")
        .select("u.correo", "correo")
        .where("u.estado = :estado", { estado: "activo" })
        .andWhere("r.nombre = :rol", { rol: RolNombre.ADMINISTRADOR })
        .getRawMany<{ correo: string }>();
      const enlace = `${process.env.FRONTEND_URL || "http://localhost:5173"}/usuarios`;
      await Promise.all(
        admins.map(({ correo }) =>
          this.correo
            .enviarAvisoEncargadoPorAprobar(correo, { nombre, correo: solicitante.correo }, enlace)
            .catch((e: any) => this.logger.warn(`No se pudo enviar el aviso a ${correo}: ${e?.message ?? e}`)),
        ),
      );
    } catch (e: any) {
      this.logger.warn(`No se pudo avisar por correo a los administradores: ${e?.message ?? e}`);
    }
  }
}
