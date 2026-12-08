export const ETAPAS_CULTIVO = [
  "inicial",
  "desarrollo",
  "media",
  "final",
  "cosecha",
] as const;

export const ESTADOS_BALANCE = [
  "no_requiere",
  "pendiente",
  "aprobado",
  "aplicado",
  "omitido",
] as const;

export type EstadoBalance = (typeof ESTADOS_BALANCE)[number];

export class BalanceHidrico {
  id!: number;
  cultivoId!: number;
  fecha!: string;
  diasSiembra!: number;
  etapa!: string;
  kc!: number;
  raizM!: number;
  et0Mm!: number;
  etcMm!: number;
  lluviaMm!: number;
  lluviaEfectivaMm!: number;
  riegoMm!: number;
  agotamientoMm!: number;
  tawMm!: number;
  rawMm!: number;
  regar!: boolean;
  laminaBrutaMm!: number;
  litrosRecomendados!: number;
  fuenteClima!: string;
  baseCalculo?: string | null;
  estado!: EstadoBalance;
  createdAt!: Date;
  updatedAt!: Date;
}
