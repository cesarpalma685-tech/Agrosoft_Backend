import { PartialType } from "@nestjs/mapped-types";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import {
  CATEGORIAS_ESPECIE,
  CategoriaEspecie,
} from "../../infrastructure/persistence/especie-riego.orm-entity";

/** Las etapas son obligatorias en cultivos de ciclo (no perennes). */
const conEtapas = (o: CrearEspecieRiegoDto) => o.perenne !== true;

export class CrearEspecieRiegoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombreCientifico?: string;

  /** Palabras para reconocer la especie en el nombre del cultivo, separadas por coma. */
  @IsOptional()
  @IsString()
  alias?: string;

  @IsOptional()
  @IsBoolean()
  perenne?: boolean;

  /** especie (por defecto), grupo o general. */
  @IsOptional()
  @IsIn(CATEGORIAS_ESPECIE)
  categoria?: CategoriaEspecie;

  @IsNumber()
  @Min(0.1)
  @Max(2)
  kcInicial!: number;

  @IsNumber()
  @Min(0.1)
  @Max(2)
  kcMedio!: number;

  @IsNumber()
  @Min(0.1)
  @Max(2)
  kcFinal!: number;

  @ValidateIf(conEtapas)
  @IsInt()
  @Min(1)
  diasInicial?: number;

  @ValidateIf(conEtapas)
  @IsInt()
  @Min(1)
  diasDesarrollo?: number;

  @ValidateIf(conEtapas)
  @IsInt()
  @Min(1)
  diasMedia?: number;

  @ValidateIf(conEtapas)
  @IsInt()
  @Min(1)
  diasFinal?: number;

  @IsNumber()
  @Min(0.1)
  @Max(3)
  raizMaxM!: number;

  @IsNumber()
  @Min(0.05)
  @Max(0.9)
  fraccionAgotamiento!: number;

  /** De dónde salen los datos (obligatorio): publicación, cuadro, región. */
  @IsString()
  @IsNotEmpty()
  fuente!: string;

  @IsUrl({ require_protocol: true })
  fuenteUrl!: string;

  @IsOptional()
  @IsString()
  notas?: string;
}

export class ActualizarEspecieRiegoDto extends PartialType(
  CrearEspecieRiegoDto,
) {}
