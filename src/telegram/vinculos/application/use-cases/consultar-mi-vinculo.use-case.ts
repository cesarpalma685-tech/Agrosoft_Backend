import { Injectable } from "@nestjs/common";
import { VinculoTelegramRepositoryPort } from "../ports/vinculo-telegram.repository.port";

@Injectable()
export class ConsultarMiVinculoUseCase {
  constructor(private readonly repositorio: VinculoTelegramRepositoryPort) {}

  async execute(usuarioId: number) {
    const vinculo = await this.repositorio.buscarPorUsuario(usuarioId);
    return {
      vinculado: Boolean(vinculo?.chatId),
      username: vinculo?.chatId ? vinculo.username : null,
      vinculadoEn: vinculo?.chatId ? vinculo.vinculadoEn : null,
    };
  }
}
