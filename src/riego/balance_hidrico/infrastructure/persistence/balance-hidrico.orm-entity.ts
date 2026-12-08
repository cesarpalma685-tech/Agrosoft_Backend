import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { CultivoOrmEntity } from "../../../../produccion/cultivo/infrastructure/persistence/cultivo.orm-entity";

// PostgreSQL devuelve los NUMERIC como texto: esto los convierte a número al leerlos.
const numero = {
  to: (v?: number | null) => v,
  from: (v: string | null) => (v === null ? null : Number(v)),
};

const decimal = {
  type: "numeric" as const,
  precision: 7,
  scale: 2,
  transformer: numero,
};

@Entity("balance_hidrico_diario")
@Unique("uq_balance_cultivo_fecha", ["cultivoId", "fecha"])
export class BalanceHidricoOrmEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "cultivo_id", type: "int" })
  cultivoId!: number;

  @ManyToOne(() => CultivoOrmEntity)
  @JoinColumn({ name: "cultivo_id" })
  cultivo!: CultivoOrmEntity;

  // Día calculado (normalmente ayer)
  @Column({ type: "date" })
  fecha!: string;

  @Column({ name: "dias_siembra", type: "int" })
  diasSiembra!: number;

  // inicial | desarrollo | media | final | cosecha
  @Column({ type: "varchar", length: 20 })
  etapa!: string;

  @Column({ ...decimal })
  kc!: number;

  @Column({ name: "raiz_m", ...decimal })
  raizM!: number;

  @Column({ name: "et0_mm", ...decimal })
  et0Mm!: number;

  @Column({ name: "etc_mm", ...decimal })
  etcMm!: number;

  @Column({ name: "lluvia_mm", ...decimal, default: 0 })
  lluviaMm!: number;

  @Column({ name: "lluvia_efectiva_mm", ...decimal, default: 0 })
  lluviaEfectivaMm!: number;

  @Column({ name: "riego_mm", ...decimal, default: 0 })
  riegoMm!: number;

  // Agua que le falta al suelo para volver a capacidad de campo
  @Column({ name: "agotamiento_mm", ...decimal })
  agotamientoMm!: number;

  // Agua total disponible en la zona de raíces
  @Column({ name: "taw_mm", ...decimal })
  tawMm!: number;

  // Agua fácilmente disponible: el límite para regar
  @Column({ name: "raw_mm", ...decimal })
  rawMm!: number;

  @Column({ type: "boolean", default: false })
  regar!: boolean;

  @Column({ name: "lamina_bruta_mm", ...decimal, default: 0 })
  laminaBrutaMm!: number;

  @Column({ name: "litros_recomendados", type: "int", default: 0 })
  litrosRecomendados!: number;

  // Si el cultivo no tiene especie: con qué valores aproximados se calculó (grupo FAO-56 o estimación general)
  @Column({
    name: "base_calculo",
    type: "varchar",
    length: 120,
    nullable: true,
  })
  baseCalculo!: string | null;

  // sensores | open-meteo
  @Column({
    name: "fuente_clima",
    type: "varchar",
    length: 20,
    default: "open-meteo",
  })
  fuenteClima!: string;

  // no_requiere | pendiente | aprobado | aplicado | omitido
  @Column({ type: "varchar", length: 20, default: "no_requiere" })
  estado!: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
