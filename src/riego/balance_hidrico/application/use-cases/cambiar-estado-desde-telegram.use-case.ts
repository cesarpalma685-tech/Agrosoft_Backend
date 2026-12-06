import { ForbiddenException, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { ActualizarEstadoBalanceUseCase } from "./actualizar-estado-balance.use-case";
import { VinculoTelegramRepositoryPort } from "../../../../telegram/vinculos/application/ports/vinculo-telegram.repository.port";
import { permisosEfectivos } from "../../../../identidad/permisos/application/permisos-efectivos";

const PERMISO_REQUERIDO = "produccion.editar";

@Injectable()
export class CambiarEstadoDesdeTelegramUseCase {
  constructor(
    private readonly vinculos: VinculoTelegramRepositoryPort,
    private readonly actualizarEstado: ActualizarEstadoBalanceUseCase,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Un botón de Telegram actúa en nombre del usuario vinculado a ese chat,
   * con los mismos permisos que tendría en la app.
   */
  async execute(
    balanceId: number,
    estado: "aplicado" | "omitido",
    chatId: string,
  ) {
    const vinculo = await this.vinculos.buscarPorChat(chatId);
    if (!vinculo) {
      throw new ForbiddenException(
        "Este Telegram no está vinculado a una cuenta activa de Agrosoft",
      );
    }

    const efectivos = await permisosEfectivos(
      this.dataSource,
      vinculo.usuarioId,
    );
    if (!efectivos?.permisos.has(PERMISO_REQUERIDO)) {
      throw new ForbiddenException(
        "Tu cuenta no tiene permiso para registrar riegos",
      );
    }

    const balance = await this.actualizarEstado.execute(balanceId, estado);
    return { balance, usuario: vinculo.usuarioNombre ?? null };
  }
}
