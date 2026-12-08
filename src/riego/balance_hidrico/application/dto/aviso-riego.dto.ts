import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

/** Aviso que n8n deja en la app para los administradores (errores del cálculo, cultivos sin especie…). */
export class AvisoRiegoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  titulo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  mensaje!: string;

  /** Evita repetir el mismo aviso (p. ej. «sin-especie-2026-12-08»). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clave?: string;
}
