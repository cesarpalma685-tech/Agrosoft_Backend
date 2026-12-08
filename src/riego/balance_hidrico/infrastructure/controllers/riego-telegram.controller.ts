import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from "@nestjs/common";
import { Public } from "../../../../identidad/usuarios/infraestructure/security/public.decorator";
import { validarClaveDispositivo } from "../../../../telegram/shared/clave-dispositivo";

import { DestinatariosTelegramRiegoUseCase } from "../../application/use-cases/destinatarios-telegram-riego.use-case";
import { CambiarEstadoDesdeTelegramUseCase } from "../../application/use-cases/cambiar-estado-desde-telegram.use-case";
import { CambiarEstadoTelegramDto } from "../../application/dto/cambiar-estado-telegram.dto";

// Rutas que usa n8n para el bot de Telegram. Todas exigen la clave x-api-key.
@Public()
@Controller("riego/telegram")
export class RiegoTelegramController {
  constructor(
    private readonly destinatarios: DestinatariosTelegramRiegoUseCase,
    private readonly cambiarEstado: CambiarEstadoDesdeTelegramUseCase,
  ) {}

  // GET /riego/telegram/destinatarios?cultivoId=3
  @Get("destinatarios")
  async listarDestinatarios(
    @Query("cultivoId", ParseIntPipe) cultivoId: number,
    @Headers("x-api-key") clave?: string,
  ) {
    validarClaveDispositivo(clave);
    return await this.destinatarios.execute(cultivoId);
  }

  // PATCH /riego/telegram/balance/12/estado  { "estado": "aplicado", "chatId": "123456789" }
  @Patch("balance/:id/estado")
  async cambiar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CambiarEstadoTelegramDto,
    @Headers("x-api-key") clave?: string,
  ) {
    validarClaveDispositivo(clave);
    return await this.cambiarEstado.execute(id, dto.estado, dto.chatId);
  }
}
