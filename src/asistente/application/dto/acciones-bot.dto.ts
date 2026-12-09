import { Type } from "class-transformer";
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from "class-validator";
import { ESTADOS_UNIDAD } from "../../../territorio/unidades_productivas/application/dto/crear-unidad-productiva.dto";

/**
 * Quién pide la acción. El chat de la app envía usuarioId (el backend lo toma del token antes de llamar a n8n);
 * el bot de Telegram envía chatId (el usuario vinculado a ese chat). Se envía uno de los dos.
 */
export class QuienPideBotDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  usuarioId?: number;

  @IsOptional()
  @Matches(/^-?\d{1,20}$/, { message: "chatId inválido" })
  chatId?: string;
}

// POST /asistente/acciones/unidades-productivas
export class RegistrarUnidadBotDto extends QuienPideBotDto {
  @IsString()
  @IsNotEmpty({ message: "Falta el nombre de la unidad productiva" })
  @MaxLength(120)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  responsableId?: number;

  // Si el bot no lo indica, la unidad queda «activa»
  @IsOptional()
  @IsIn(ESTADOS_UNIDAD, { message: `estado debe ser uno de: ${ESTADOS_UNIDAD.join(", ")}` })
  estado?: string;
}

// POST /asistente/acciones/cultivos
export class RegistrarCultivoBotDto extends QuienPideBotDto {
  @IsString()
  @IsNotEmpty({ message: "Falta el nombre del cultivo" })
  @MaxLength(120)
  nombreCultivo!: string;

  @IsString()
  @IsNotEmpty({ message: "Falta el tipo de cultivo" })
  @MaxLength(80)
  tipoCultivo!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @Type(() => Number)
  @IsInt({ message: "Falta el lote donde se siembra el cultivo" })
  loteId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  subloteId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  encargadoId?: number;

  @IsDateString({}, { message: "La fecha de siembra debe tener el formato AAAA-MM-DD" })
  fechaSiembra!: string;

  @IsOptional()
  @IsDateString({}, { message: "La fecha de finalización debe tener el formato AAAA-MM-DD" })
  fechaFinalizacion?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  costoTotal?: number;
}
