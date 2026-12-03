import { PartialType } from "@nestjs/mapped-types";
import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";

export const PRIORIDADES_TAREA = ["baja", "media", "alta"] as const;
export const ESTADOS_TAREA = ["pendiente", "en_progreso", "completada", "vencida"] as const;

export class CrearTareaCalendarioDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  titulo!: string;

  @IsOptional() @IsString()
  descripcion?: string;

  @IsOptional() @IsString() @MaxLength(200)
  unidad?: string;

  @IsOptional() @IsString() @MaxLength(200)
  responsable?: string;

  @IsDateString()
  fecha!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "hora debe tener el formato HH:mm" })
  hora!: string;

  @IsOptional() @IsIn(PRIORIDADES_TAREA, { message: `prioridad debe ser una de: ${PRIORIDADES_TAREA.join(", ")}` })
  prioridad?: string;

  @IsOptional() @IsIn(ESTADOS_TAREA, { message: `estado debe ser uno de: ${ESTADOS_TAREA.join(", ")}` })
  estado?: string;
}

export class ActualizarTareaCalendarioDto extends PartialType(CrearTareaCalendarioDto) {}
