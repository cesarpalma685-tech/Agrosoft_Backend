import { Injectable, Logger } from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { categoriaDeTipo } from "../domain/categorias-notificacion";
import { PreferenciaNotificacionOrmEntity } from "../infraestructure/persistence/preferencia-notificacion.orm-entity";
import { UsuarioOrmEntity } from "../../usuarios/infraestructure/persistence/usuario.orm-entity";
import { RolNombre } from "../../roles/domain/enums/rol-nombre.enum";
import { CrearNotificacionUseCase } from "./use-cases/crear-notificaciones.usecase";
import { NotificacionOrmEntity } from "../infraestructure/persistence/notificaciones.orm-entity";

export interface AvisoNotificacion {
  titulo: string;
  mensaje: string;
  tipo: string;
  metadata?: Record<string, any>;
  /** Si se indica, el mismo aviso (misma clave, tipo y usuario) no se vuelve a crear. Para avisos periódicos. */
  clave?: string;
}

type IdUsuario = number | string | null | undefined;

/**
 * Punto único para generar notificaciones desde cualquier módulo.
 * Nunca lanza: un aviso que falla no debe romper la operación que lo originó.
 */
@Injectable()
export class NotificadorService {
  private readonly logger = new Logger(NotificadorService.name);

  constructor(
    private readonly crear: CrearNotificacionUseCase,
    private readonly dataSource: DataSource,
  ) {}

  /** Avisa a usuarios concretos (sin repetidos). `excluir` evita avisarle a quien hizo la acción. */
  async aUsuarios(ids: IdUsuario[], aviso: AvisoNotificacion, excluir?: IdUsuario): Promise<void> {
    const sinElActor = Number(excluir);
    const candidatos = [...new Set(ids.map(Number).filter((id) => Number.isInteger(id) && id > 0 && id !== sinElActor))];
    const destinos = await this.quienLoQuiere(candidatos, aviso.tipo);
    const { clave, ...contenido } = aviso;
    const datos = clave ? { ...contenido, metadata: { ...contenido.metadata, clave } } : contenido;
    await Promise.all(
      destinos.map(async (usuarioId) => {
        try {
          if (clave && (await this.yaAvisado(usuarioId, aviso.tipo, clave))) return;
          await this.crear.ejecutar({ usuarioId, ...datos });
        } catch (e: any) {
          this.logger.warn(`No se pudo notificar al usuario ${usuarioId}: ${e?.message ?? e}`);
        }
      }),
    );
  }

  /** Descarta a quienes apagaron la categoría de este tipo de aviso. Si falla la consulta, se avisa a todos. */
  private async quienLoQuiere(ids: number[], tipo: string): Promise<number[]> {
    const categoria = categoriaDeTipo(tipo);
    if (!categoria || ids.length === 0) return ids;
    try {
      const filas = await this.dataSource.getRepository(PreferenciaNotificacionOrmEntity).find({ where: { usuarioId: In(ids) } });
      const apagaron = new Set(filas.filter((f) => f.desactivadas?.includes(categoria)).map((f) => f.usuarioId));
      return ids.filter((id) => !apagaron.has(id));
    } catch (e: any) {
      this.logger.warn(`No se pudieron leer las preferencias: ${e?.message ?? e}`);
      return ids;
    }
  }

  private async yaAvisado(usuarioId: number, tipo: string, clave: string): Promise<boolean> {
    const total = await this.dataSource
      .getRepository(NotificacionOrmEntity)
      .createQueryBuilder("n")
      .where("n.usuarioId = :usuarioId", { usuarioId })
      .andWhere("n.tipo = :tipo", { tipo })
      .andWhere("n.metadata ->> 'clave' = :clave", { clave })
      .getCount();
    return total > 0;
  }

  /** Avisa a todos los usuarios activos de los roles indicados, más los `extra` (p. ej. el encargado del cultivo). */
  async aRoles(roles: RolNombre[], aviso: AvisoNotificacion, opciones: { extra?: IdUsuario[]; excluir?: IdUsuario } = {}): Promise<void> {
    try {
      const filas = await this.dataSource
        .getRepository(UsuarioOrmEntity)
        .createQueryBuilder("u")
        .innerJoin("u.rol", "r")
        .select("u.id", "id")
        .where("u.estado = :estado", { estado: "activo" })
        .andWhere("r.nombre IN (:...roles)", { roles })
        .getRawMany<{ id: number }>();
      await this.aUsuarios([...filas.map((f) => f.id), ...(opciones.extra ?? [])], aviso, opciones.excluir);
    } catch (e: any) {
      this.logger.warn(`No se pudo notificar a los roles ${roles.join(", ")}: ${e?.message ?? e}`);
    }
  }

  /**
   * Aviso de stock bajo: solo cuando el insumo CRUZA el mínimo (no en cada movimiento mientras siga bajo)
   * o se agota. Va a administradores y encargados técnicos.
   */
  async stockBajo(insumo: { id: number; nombre: string; unidad?: string; minimo: number; antes: number; despues: number }): Promise<void> {
    const { antes, despues, minimo } = insumo;
    const seAgoto = despues <= 0 && antes > 0;
    const cruzoMinimo = minimo > 0 && antes > minimo && despues <= minimo;
    if (!seAgoto && !cruzoMinimo) return;
    const u = insumo.unidad ? ` ${insumo.unidad}` : "";
    await this.aRoles([RolNombre.ADMINISTRADOR, RolNombre.ENCARGADO_TECNICO], {
      titulo: seAgoto ? `Insumo agotado: ${insumo.nombre}` : `Stock bajo: ${insumo.nombre}`,
      mensaje: seAgoto
        ? `«${insumo.nombre}» se quedó sin existencias.`
        : `«${insumo.nombre}» quedó en ${despues}${u}, por debajo del mínimo (${minimo}${u}).`,
      tipo: "stock_bajo",
      metadata: { insumoId: insumo.id, stock: despues, minimo },
    });
  }
}
