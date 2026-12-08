import { Injectable } from "@nestjs/common";
import { BalanceHidricoRepositoryPort } from "../ports/balance-hidrico.repository.port";
import { BalanceHidrico } from "../../domain/entities/balance-hidrico.entity";

@Injectable()
export class ListarBalanceHidricoUseCase {
  constructor(private readonly repositorio: BalanceHidricoRepositoryPort) {}

  // Balance de los últimos días de un cultivo, del más reciente al más antiguo.
  async execute(cultivoId: number, dias = 30): Promise<BalanceHidrico[]> {
    const desde = new Date(Date.now() - dias * 86400000)
      .toISOString()
      .slice(0, 10);

    return await this.repositorio.listarPorCultivo(cultivoId, desde);
  }
}
