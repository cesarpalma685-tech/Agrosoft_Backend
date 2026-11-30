import { Injectable, NotFoundException } from "@nestjs/common";
import { BalanceHidricoRepositoryPort } from "../ports/balance-hidrico.repository.port";
import { GuardarBalanceHidricoDto } from "../dto/guardar-balance-hidrico.dto";
import {
  BalanceHidrico,
  EstadoBalance,
} from "../../domain/entities/balance-hidrico.entity";

// Estados que ya decidió una persona: un nuevo cálculo no debe borrarlos.
const DECIDIDOS: EstadoBalance[] = ["aprobado", "aplicado", "omitido"];

@Injectable()
export class GuardarBalanceHidricoUseCase {
  constructor(private readonly repositorio: BalanceHidricoRepositoryPort) {}

  /**
   * Guarda el balance del día de un cultivo. Si ya existe (el flujo corrió dos veces),
   * lo actualiza en lugar de duplicarlo.
   */
  async execute(dto: GuardarBalanceHidricoDto): Promise<BalanceHidrico> {
    if (!(await this.repositorio.existeCultivo(dto.cultivoId))) {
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

    if (!existente) {
      return await this.repositorio.crear({
        ...datos,
        estado: estadoCalculado,
      });
    }

    const estado = DECIDIDOS.includes(existente.estado)
      ? existente.estado
      : estadoCalculado;

    return await this.repositorio.actualizar(existente.id, {
      ...datos,
      estado,
    });
  }
}
