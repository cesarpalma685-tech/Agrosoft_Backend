import { Injectable } from "@nestjs/common";
import { VinculoTelegramRepositoryPort } from "../ports/vinculo-telegram.repository.port";

@Injectable()
export class DesvincularUseCase {
  constructor(private readonly repositorio: VinculoTelegramRepositoryPort) {}

  async execute(usuarioId: number): Promise<{ vinculado: false }> {
    await this.repositorio.eliminarPorUsuario(usuarioId);
    return { vinculado: false };
  }
}
