import { ArrayUnique, IsArray, IsString } from "class-validator";

export class GuardarPreferenciasDto {
  /** Claves de las categorías que el usuario NO quiere recibir. */
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  desactivadas!: string[];
}
