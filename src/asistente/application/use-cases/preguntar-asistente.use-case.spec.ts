import { BadRequestException } from "@nestjs/common";
import { PreguntarAsistenteUseCase } from "./preguntar-asistente.use-case";
import { AsistenteBotPort } from "../ports/asistente-bot.port";

describe("PreguntarAsistenteUseCase", () => {
  const crear = (respuesta: string) => {
    const bot: AsistenteBotPort = { preguntar: jest.fn().mockResolvedValue(respuesta) };
    return { bot, useCase: new PreguntarAsistenteUseCase(bot) };
  };

  it("envía la pregunta sin espacios y el usuario del token", async () => {
    const { bot, useCase } = crear("  El tomate no necesita riego hoy. ");
    const r = await useCase.execute("  ¿Cómo está el tomate?  ", 7);
    expect(bot.preguntar).toHaveBeenCalledWith("¿Cómo está el tomate?", 7);
    expect(r).toEqual({ respuesta: "El tomate no necesita riego hoy." });
  });

  it("rechaza una pregunta vacía sin llamar al bot", async () => {
    const { bot, useCase } = crear("x");
    await expect(useCase.execute("   ", 7)).rejects.toBeInstanceOf(BadRequestException);
    expect(bot.preguntar).not.toHaveBeenCalled();
  });

  it("devuelve un aviso si el bot no responde nada", async () => {
    const { useCase } = crear("");
    const r = await useCase.execute("hola", 7);
    expect(r.respuesta).toContain("no devolvió una respuesta");
  });
});
