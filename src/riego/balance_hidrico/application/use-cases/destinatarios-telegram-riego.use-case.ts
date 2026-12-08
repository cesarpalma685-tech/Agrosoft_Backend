import { Injectable, NotFoundException } from "@nestjs/common";
import { BalanceHidricoRepositoryPort } from "../ports/balance-hidrico.repository.port";
import { VinculoTelegramRepositoryPort } from "../../../../telegram/vinculos/application/ports/vinculo-telegram.repository.port";

@Injectable()
export class DestinatariosTelegramRiegoUseCase {
  constructor(
    private readonly balances: BalanceHidricoRepositoryPort,
    private readonly vinculos: VinculoTelegramRepositoryPort,
  ) {}

  /** Chats de Telegram que reciben el aviso: los mismos de la app (administradores y encargado del cultivo). */
  async execute(cultivoId: number): Promise<{ chatIds: string[] }> {
    const cultivo = await this.balances.buscarCultivo(cultivoId);
    if (!cultivo) {
      throw new NotFoundException(`El cultivo con ID ${cultivoId} no existe`);
    }

    const administradores = await this.vinculos.idsAdministradoresActivos();
    const usuarios = [...administradores];
    if (cultivo.encargadoId) usuarios.push(cultivo.encargadoId);

    const chatIds = await this.vinculos.chatsDeUsuarios([...new Set(usuarios)]);
    return { chatIds: [...new Set(chatIds)] };
  }
}
