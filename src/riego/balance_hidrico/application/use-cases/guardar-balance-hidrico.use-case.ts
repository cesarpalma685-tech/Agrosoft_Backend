import { Injectable, NotFoundException } from "@nestjs/common";
import { BalanceHidricoRepositoryPort } from "../ports/balance-hidrico.repository.port";
import { GuardarBalanceHidricoDto } from "../dto/guardar-balance-hidrico.dto";
import {
  BalanceHidrico,
  EstadoBalance,
} from "../../domain/entities/balance-hidrico.entity";
import { NotificadorService } from "../../../../identidad/notificaciones/aplication/notificador.service";
import { RolNombre } from "../../../../identidad/roles/domain/enums/rol-nombre.enum";

// Estados que ya decidió una persona: un nuevo cálculo no debe borrarlos.
const DECIDIDOS: EstadoBalance[] = ["aprobado", "aplicado", "omitido"];

@Injectable()
export class GuardarBalanceHidricoUseCase {
  constructor(
    private readonly repositorio: BalanceHidricoRepositoryPort,
    private readonly notificador: NotificadorService,
  ) {}

  /**
   * Guarda el balance del día de un cultivo. Si ya existe (el flujo corrió dos veces),
   * lo actualiza en lugar de duplicarlo. Si queda un riego pendiente, avisa para que lo aprueben.
   */
  async execute(dto: GuardarBalanceHidricoDto): Promise<BalanceHidrico> {
    const cultivo = await this.repositorio.buscarCultivo(dto.cultivoId);
    if (!cultivo) {
      throw new NotFoundException(
        `El cultivo con ID ${dto.cultivoId} no existe`,
      );
    }

    const fecha = dto.fecha.slice(0, 10);
    const estadoCalculado: EstadoBalance = dto.regar
      ? "pendiente"
      : "no_requiere";
    const datos: Partial<BalanceHidrico> = { ...dto, fecha };

    const existente = await this.repositorio.buscarPorCultivoYFecha(
      dto.cultivoId,
      fecha,
    );

    const estado =
      existente && DECIDIDOS.includes(existente.estado)
        ? existente.estado
        : estadoCalculado;

    const guardado = existente
      ? await this.repositorio.actualizar(existente.id, { ...datos, estado })
      : await this.repositorio.crear({ ...datos, estado });

    if (guardado.estado === "pendiente") {
      await this.avisarRiegoPendiente(
        guardado,
        cultivo.nombre,
        cultivo.encargadoId,
      );
    }

    return guardado;
  }

  // Avisa al encargado del cultivo y a los administradores, igual que las alertas de sensores.
  // La clave evita repetir el aviso si el flujo corre dos veces el mismo día.
  private async avisarRiegoPendiente(
    balance: BalanceHidrico,
    nombreCultivo: string,
    encargadoId: number | null,
  ): Promise<void> {
    const litros = balance.litrosRecomendados.toLocaleString("es-CO");
    await this.notificador.aRoles(
      [RolNombre.ADMINISTRADOR],
      {
        titulo: `Riego recomendado: ${nombreCultivo}`,
        mensaje:
          `El suelo de «${nombreCultivo}» llegó a su límite de humedad. ` +
          `Se recomienda aplicar ${litros} litros (${balance.laminaBrutaMm} mm). ` +
          `Apruébalo u omítelo en la sección de riego.`,
        tipo: "riego_pendiente",
        metadata: {
          balanceId: balance.id,
          cultivoId: balance.cultivoId,
          fecha: balance.fecha,
          litros: balance.litrosRecomendados,
        },
        clave: `riego-${balance.cultivoId}-${balance.fecha}`,
      },
      { extra: [encargadoId] },
    );
  }
}
