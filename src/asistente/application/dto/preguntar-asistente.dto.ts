import { IsNotEmpty, IsString, MaxLength } from "class-validator";

// Lo que envía el chat de la app de escritorio.
export class PreguntarAsistenteDto {
  @IsString()
  @IsNotEmpty({ message: "Escribe una pregunta" })
  @MaxLength(1000, { message: "La pregunta no puede pasar de 1000 caracteres" })
  mensaje!: string;
}
