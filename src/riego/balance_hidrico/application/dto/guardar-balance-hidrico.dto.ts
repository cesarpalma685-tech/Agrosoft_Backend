import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
  IsString,
  MaxLength,
} from "class-validator";
import { ETAPAS_CULTIVO } from "../../domain/entities/balance-hidrico.entity";

// Lo que n8n envía cada día por cultivo. El estado no viene de afuera: lo decide el caso de uso.
export class GuardarBalanceHidricoDto {
  @IsInt()
  cultivoId!: number;

  @IsDateString()
  fecha!: string;

  @IsInt()
  @Min(0)
  diasSiembra!: number;

  @IsIn(ETAPAS_CULTIVO)
  etapa!: string;

  @IsNumber()
  @Min(0)
  kc!: number;

  @IsNumber()
  @Min(0)
  raizM!: number;

  @IsNumber()
  @Min(0)
  et0Mm!: number;

  @IsNumber()
  @Min(0)
  etcMm!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lluviaMm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lluviaEfectivaMm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  riegoMm?: number;

  @IsNumber()
  @Min(0)
  agotamientoMm!: number;

  @IsNumber()
  @Min(0)
  tawMm!: number;

  @IsNumber()
  @Min(0)
  rawMm!: number;

  @IsBoolean()
  regar!: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  laminaBrutaMm?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  litrosRecomendados?: number;

  @IsOptional()
  @IsIn(["sensores", "open-meteo"])
  fuenteClima?: string;

  /** Solo para cultivos sin especie: valores aproximados usados (p. ej. «Grupo: hortalizas pequeñas»). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  baseCalculo?: string;
}
