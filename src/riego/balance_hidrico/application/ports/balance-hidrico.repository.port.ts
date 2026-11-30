import { BalanceHidrico } from "../../domain/entities/balance-hidrico.entity";

export abstract class BalanceHidricoRepositoryPort {
  abstract existeCultivo(cultivoId: number): Promise<boolean>;

  abstract buscarPorCultivoYFecha(
    cultivoId: number,
    fecha: string,
  ): Promise<BalanceHidrico | null>;

  abstract buscarPorId(id: number): Promise<BalanceHidrico | null>;

  abstract crear(balance: Partial<BalanceHidrico>): Promise<BalanceHidrico>;

  abstract actualizar(
    id: number,
    datos: Partial<BalanceHidrico>,
  ): Promise<BalanceHidrico>;

  abstract listarPorCultivo(
    cultivoId: number,
    desde: string,
  ): Promise<BalanceHidrico[]>;
}
