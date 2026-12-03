import { BadRequestException, Injectable } from "@nestjs/common";
import { VinculoTelegramRepositoryPort } from "../ports/vinculo-telegram.repository.port";
import { VincularChatDto } from "../dto/vincular-chat.dto";

@Injectable()
export class VincularChatUseCase {
  constructor(private readonly repositorio: VinculoTelegramRepositoryPort) {}

  async execute(dto: VincularChatDto) {
    const vinculo = await this.repositorio.buscarPorCodigo(dto.codigo);
    if (!vinculo?.codigoExpira || vinculo.codigoExpira.getTime() < Date.now()) {
      throw new BadRequestException(
        "El código no existe o ya venció. Genera uno nuevo desde tu perfil en Agrosoft.",
      );
    }

    // Un chat solo puede estar unido a una cuenta: si ya lo estaba a otra, se suelta.
    await this.repositorio.quitarChat(dto.chatId);
    await this.repositorio.confirmar(
      vinculo.id,
      dto.chatId,
      dto.username ?? null,
    );

    const confirmado = await this.repositorio.buscarPorChat(dto.chatId);
    return {
      usuarioId: vinculo.usuarioId,
      nombre: confirmado?.usuarioNombre ?? null,
    };
  }
}
