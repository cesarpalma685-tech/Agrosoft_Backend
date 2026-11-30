import { ArrayUnique, IsArray, IsString } from "class-validator";

export class ReemplazarPermisosDto {
  /** Claves "modulo.accion" que quedan asignadas; las que no estén en la lista se quitan. */
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  claves!: string[];
}
