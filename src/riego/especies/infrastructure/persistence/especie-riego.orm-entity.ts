import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

// PostgreSQL devuelve los NUMERIC como texto: esto los convierte a número al leerlos.
const numero = {
  to: (v?: number | null) => v,
  from: (v: string | null) => (v === null ? null : Number(v)),
};
const coeficiente = {
  type: "numeric" as const,
  precision: 4,
  scale: 2,
  transformer: numero,
};

export const CATEGORIAS_ESPECIE = ["especie", "grupo", "general"] as const;
export type CategoriaEspecie = (typeof CATEGORIAS_ESPECIE)[number];

/**
 * Datos de riego de una especie (FAO-56): coeficientes de cultivo (Kc), duración de las etapas,
 * profundidad de raíz y fracción de agotamiento sin estrés (p). Cada especie guarda su fuente.
 * La automatización de riego (n8n) los usa para calcular el balance hídrico de cada cultivo.
 */
@Entity("especies_riego")
export class EspecieRiegoOrmEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 80, unique: true })
  nombre!: string;

  @Column({
    name: "nombre_cientifico",
    type: "varchar",
    length: 120,
    nullable: true,
  })
  nombreCientifico!: string | null;

  /** Palabras con las que se reconoce la especie en el nombre o tipo del cultivo, separadas por coma. */
  @Column({ type: "text", default: "" })
  alias!: string;

  /**
   * especie: datos de una especie concreta (FAO-56).
   * grupo: valores de un grupo de cultivos de la FAO-56 (hortalizas, leguminosas…), para cultivos sin especie.
   * general: estimación para cualquier cultivo que no encaje en nada más. Así ningún cultivo se queda sin cálculo.
   */
  @Column({ type: "varchar", length: 10, default: "especie" })
  categoria!: CategoriaEspecie;

  /** Cultivo permanente (café, cacao…): sin etapas, se usa el Kc de la etapa media todo el año. */
  @Column({ type: "boolean", default: false })
  perenne!: boolean;

  @Column({ name: "kc_inicial", ...coeficiente })
  kcInicial!: number;

  @Column({ name: "kc_medio", ...coeficiente })
  kcMedio!: number;

  @Column({ name: "kc_final", ...coeficiente })
  kcFinal!: number;

  @Column({ name: "dias_inicial", type: "int", nullable: true })
  diasInicial!: number | null;

  @Column({ name: "dias_desarrollo", type: "int", nullable: true })
  diasDesarrollo!: number | null;

  @Column({ name: "dias_media", type: "int", nullable: true })
  diasMedia!: number | null;

  @Column({ name: "dias_final", type: "int", nullable: true })
  diasFinal!: number | null;

  /** Profundidad efectiva máxima de la raíz, en metros. */
  @Column({ name: "raiz_max_m", ...coeficiente })
  raizMaxM!: number;

  /** Fracción del agua disponible que la planta puede gastar sin estrés (p), a ETc ≈ 5 mm/día. */
  @Column({ name: "fraccion_agotamiento", ...coeficiente })
  fraccionAgotamiento!: number;

  @Column({ type: "text" })
  fuente!: string;

  @Column({ name: "fuente_url", type: "varchar", length: 300 })
  fuenteUrl!: string;

  @Column({ type: "text", nullable: true })
  notas!: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt!: Date | null;
}
