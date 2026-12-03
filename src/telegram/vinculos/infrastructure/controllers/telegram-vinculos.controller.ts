import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Post,
  Req,
} from "@nestjs/common";
import { Public } from "../../../../identidad/usuarios/infraestructure/security/public.decorator";
import { validarClaveDispositivo } from "../../../shared/clave-dispositivo";

import { GenerarCodigoVinculoUseCase } from "../../application/use-cases/generar-codigo-vinculo.use-case";
import { VincularChatUseCase } from "../../application/use-cases/vincular-chat.use-case";
import { ConsultarMiVinculoUseCase } from "../../application/use-cases/consultar-mi-vinculo.use-case";
import { DesvincularUseCase } from "../../application/use-cases/desvincular.use-case";
import { VincularChatDto } from "../../application/dto/vincular-chat.dto";

type ReqUsuario = { user: { userId: number | string } };

@Controller("telegram")
export class TelegramVinculosController {
  constructor(
    private readonly generarCodigo: GenerarCodigoVinculoUseCase,
    private readonly vincularChat: VincularChatUseCase,
    private readonly consultar: ConsultarMiVinculoUseCase,
    private readonly desvincular: DesvincularUseCase,
  ) {}

  // App: el usuario con sesión pide un código para vincular su Telegram.
  @Post("codigo")
  async codigo(@Req() req: ReqUsuario) {
    return await this.generarCodigo.execute(Number(req.user.userId));
  }

  // App: ¿mi cuenta ya tiene Telegram vinculado?
  @Get("mi-vinculo")
  async miVinculo(@Req() req: ReqUsuario) {
    return await this.consultar.execute(Number(req.user.userId));
  }

  // App: quitar el vínculo.
  @Delete("mi-vinculo")
  async quitar(@Req() req: ReqUsuario) {
    return await this.desvincular.execute(Number(req.user.userId));
  }

  // n8n: el usuario envió el código al bot.
  @Public()
  @Post("vincular")
  async vincular(
    @Body() dto: VincularChatDto,
    @Headers("x-api-key") clave?: string,
  ) {
    validarClaveDispositivo(clave);
    return await this.vincularChat.execute(dto);
  }
}
