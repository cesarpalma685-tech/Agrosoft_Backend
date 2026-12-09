import { Body, Controller, Headers, HttpCode, Post } from "@nestjs/common";
import { Public } from "../../../identidad/usuarios/infraestructure/security/public.decorator";
import { validarClaveDispositivo } from "../../../telegram/shared/clave-dispositivo";
import { RegistrarDesdeBotUseCase } from "../../application/use-cases/registrar-desde-bot.use-case";
import { RegistrarCultivoBotDto, RegistrarUnidadBotDto } from "../../application/dto/acciones-bot.dto";

// Rutas que usa n8n (chat de la app y bot de Telegram) para registrar en nombre de un usuario.
// Exigen la clave x-api-key; el permiso se revisa contra el usuario que pide (usuarioId o chatId).
@Public()
@Controller("asistente/acciones")
export class AsistenteAccionesController {
  constructor(private readonly registrar: RegistrarDesdeBotUseCase) {}

  // POST /asistente/acciones/unidades-productivas  { "chatId": "123", "nombre": "Huerta norte" }
  @Post("unidades-productivas")
  @HttpCode(201)
  async unidadProductiva(@Body() dto: RegistrarUnidadBotDto, @Headers("x-api-key") clave?: string) {
    validarClaveDispositivo(clave);
    return await this.registrar.unidadProductiva(dto);
  }

  // POST /asistente/acciones/cultivos  { "usuarioId": 3, "nombreCultivo": "Tomate", "tipoCultivo": "Hortaliza", "loteId": 2, "fechaSiembra": "2026-12-09" }
  @Post("cultivos")
  @HttpCode(201)
  async cultivo(@Body() dto: RegistrarCultivoBotDto, @Headers("x-api-key") clave?: string) {
    validarClaveDispositivo(clave);
    return await this.registrar.cultivo(dto);
  }
}
