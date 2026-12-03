import { IsOptional, IsString, Matches, MaxLength } from "class-validator";

// Lo que envía n8n cuando un usuario escribe /start 123456 (o /vincular 123456) al bot.
export class VincularChatDto {
  @Matches(/^\d{6}$/, { message: "El código debe tener 6 dígitos" })
  codigo!: string;

  @Matches(/^-?\d{1,20}$/, { message: "chatId inválido" })
  chatId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  username?: string;
}
