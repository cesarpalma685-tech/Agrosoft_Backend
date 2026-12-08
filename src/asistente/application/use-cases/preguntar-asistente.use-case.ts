import { BadRequestException, Injectable } from "@nestjs/common";
import { AsistenteBotPort } from "../ports/asistente-bot.port";

@Injectable()
export class PreguntarAsistenteUseCase {
  constructor(private readonly bot: AsistenteBotPort) {}

  async execute(mensaje: string, usuarioId: number): Promise<{ respuesta: string }> {
    const texto = (mensaje ?? "").trim();
    if (!texto) throw new BadRequestException("Escribe una pregunta");

    const respuesta = (await this.bot.preguntar(texto, usuarioId)).trim();
    return {
      respuesta: respuesta || "El asistente no devolvió una respuesta. Intenta de nuevo.",
    };
  }
}
