import { Injectable } from "@nestjs/common";
import { randomInt } from "crypto";
import { VinculoTelegramRepositoryPort } from "../ports/vinculo-telegram.repository.port";

const MINUTOS_VIGENCIA = 10;

@Injectable()
export class GenerarCodigoVinculoUseCase {
  constructor(private readonly repositorio: VinculoTelegramRepositoryPort) {}

  /** Crea un código de 6 dígitos para que el usuario lo envíe al bot. */
  async execute(usuarioId: number) {
    const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const expira = new Date(Date.now() + MINUTOS_VIGENCIA * 60_000);

    await this.repositorio.guardarCodigo(usuarioId, codigo, expira);

    const bot = process.env.TELEGRAM_BOT_USERNAME;
    return {
      codigo,
      expira,
      minutos: MINUTOS_VIGENCIA,
      // Al abrir este enlace, Telegram envía "/start 123456" al bot automáticamente
      enlace: bot ? `https://t.me/${bot}?start=${codigo}` : null,
    };
  }
}
