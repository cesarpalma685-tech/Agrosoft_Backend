import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { BalanceHidricoRepositoryPort } from "../ports/balance-hidrico.repository.port";
import {
  BalanceHidrico,
  EstadoBalance,
} from "../../domain/entities/balance-hidrico.entity";

// Desde qué estado se puede llegar a cada uno (modo propuesta).
const PERMITIDOS: Record<string, EstadoBalance[]> = {
  aprobado: ["pendiente"],
  omitido: ["pendiente", "aprobado"],
  aplicado: ["pendiente", "aprobado"],
};

@Injectable()
export class ActualizarEstadoBalanceUseCase {
  constructor(private readonly repositorio: BalanceHidricoRepositoryPort) {}

  async execute(
    id: number,
    estado: "aprobado" | "aplicado" | "omitido",
  ): Promise<BalanceHidrico> {
    const balance = await this.repositorio.buscarPorId(id);
    if (!balance) {
      throw new NotFoundException(`El balance con ID ${id} no existe`);
    }

    if (!PERMITIDOS[estado].includes(balance.estado)) {
      throw new BadRequestException(
        `No se puede pasar de "${balance.estado}" a "${estado}"`,
      );
    }

    return await this.repositorio.actualizar(id, { estado });
  }
}
