import { IsIn, Matches } from "class-validator";

// Lo que envía n8n cuando alguien toca "Ya regué" u "Omitir" en Telegram.
export class CambiarEstadoTelegramDto {
  @IsIn(["aplicado", "omitido"])
  estado!: "aplicado" | "omitido";

  @Matches(/^-?\d{1,20}$/, { message: "chatId inválido" })
  chatId!: string;
}
