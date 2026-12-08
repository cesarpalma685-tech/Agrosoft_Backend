import { BalanceHidrico } from "../../domain/entities/balance-hidrico.entity";

export interface CultivoDelBalance {
  id: number;
  nombre: string;
  encargadoId: number | null;
}

export abstract class BalanceHidricoRepositoryPort {
  abstract buscarCultivo(cultivoId: number): Promise<CultivoDelBalance | null>;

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
