import { Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import { PreguntarAsistenteUseCase } from "../../application/use-cases/preguntar-asistente.use-case";
import { PreguntarAsistenteDto } from "../../application/dto/preguntar-asistente.dto";

type ReqUsuario = { user: { userId: number | string } };

// Chat flotante de la app: cualquier usuario con sesión puede preguntar.
// El usuario sale del token, nunca del cuerpo.
@Controller("asistente")
export class AsistenteController {
  constructor(private readonly preguntar: PreguntarAsistenteUseCase) {}

  // POST /asistente/mensajes  { "mensaje": "¿cómo está el tomate?" }  →  { "respuesta": "..." }
  @Post("mensajes")
  @HttpCode(200)
  async mensajes(@Body() dto: PreguntarAsistenteDto, @Req() req: ReqUsuario) {
    return await this.preguntar.execute(dto.mensaje, Number(req.user.userId));
  }
}
