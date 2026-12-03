import { VinculoTelegram } from "../../domain/entities/vinculo-telegram.entity";

export abstract class VinculoTelegramRepositoryPort {
  abstract buscarPorUsuario(usuarioId: number): Promise<VinculoTelegram | null>;

  abstract buscarPorCodigo(codigo: string): Promise<VinculoTelegram | null>;

  /** Incluye el nombre del usuario. Solo devuelve vínculos de usuarios activos. */
  abstract buscarPorChat(chatId: string): Promise<VinculoTelegram | null>;

  abstract guardarCodigo(
    usuarioId: number,
    codigo: string,
    expira: Date,
  ): Promise<void>;

  abstract confirmar(
    id: number,
    chatId: string,
    username: string | null,
  ): Promise<void>;

  abstract quitarChat(chatId: string): Promise<void>;

  abstract eliminarPorUsuario(usuarioId: number): Promise<void>;

  /** Chats vinculados de estos usuarios (solo usuarios activos). */
  abstract chatsDeUsuarios(usuarioIds: number[]): Promise<string[]>;

  abstract idsAdministradoresActivos(): Promise<number[]>;
}
