import { IsIn } from "class-validator";

export class ActualizarEstadoBalanceDto {
  @IsIn(["aprobado", "aplicado", "omitido"])
  estado!: "aprobado" | "aplicado" | "omitido";
}
