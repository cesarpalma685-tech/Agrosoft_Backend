import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from "typeorm";

import { CultivoOrmEntity } from "../../../cultivo/infrastructure/persistence/cultivo.orm-entity";
import { ActividadOrmEntity } from "../../../actividad/infrastructure/persistence/actividad.orm-entity";
import { MovimientoProduccionOrmEntity } from "../../../movimiento-produccion/infrastructure/persistence/movimiento-produccion.orm-entity";
import { ProductosAgroPersistence } from "../../../../catalogos/productos_agro/infrastructure/persistence/productos_agro.orm-entity";
import { HistorialPrecioLoteOrmEntity } from "src/comercial/historial_precios_lote/infrastructure/persistence/historial-precio-lote.orm-entity";
import { VentaDetalleOrmEntity } from "src/comercial/ventas_detalles/infrastructure/persistence/venta-detalle.orm-entity";
import { LoteOrmEntity } from "src/territorio/lotes/infrastructure/persistence/lote.orm-entity";
import { SubloteOrmEntity } from "src/territorio/sublotes/infrastructure/persistence/sublote.orm-entity";

@Entity("lotes_produccion")
export class LoteProduccionOrmEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "producto_agro_id", type: "int", nullable: true })
  productoAgroId!: number | null;

  @ManyToOne(() => ProductosAgroPersistence, { nullable: true })
  @JoinColumn({ name: "producto_agro_id" })
  productoAgro!: ProductosAgroPersistence | null;

  @Column({ name: "cultivo_id", type: "int" })
  cultivoId!: number;

  @ManyToOne(() => CultivoOrmEntity)
  @JoinColumn({ name: "cultivo_id" })
  cultivo!: CultivoOrmEntity;

  @Column({ name: "lote_id", type: "int" })
  loteId!: number;

  @ManyToOne(
    () => LoteOrmEntity,
    (lote: LoteOrmEntity) => lote.lotesProduccion
  )
  @JoinColumn({ name: "lote_id" })
  lote!: LoteOrmEntity;

  @Column({ name: "sub_lote_id", type: "int", nullable: true })
  subLoteId!: number | null;

  @ManyToOne(
    () => SubloteOrmEntity,
    (sublote: SubloteOrmEntity) => sublote.lotesProduccion,
    { nullable: true }
  )
  @JoinColumn({ name: "sub_lote_id" })
  sublote!: SubloteOrmEntity | null;

  @Column({ name: "actividad_cosecha_id", type: "int", nullable: true })
  actividadCosechaId!: number | null;

  @ManyToOne(() => ActividadOrmEntity, { nullable: true })
  @JoinColumn({ name: "actividad_cosecha_id" })
  actividadCosecha!: ActividadOrmEntity | null;

  @Column({ type: "varchar", nullable: true })
  calidad!: string | null;

  @Column({ name: "fecha_cosecha", type: "date", nullable: true })
  fechaCosecha!: string | null;

  @Column({ type: "varchar", nullable: true })
  responsable!: string | null;

  @Column({ type: "text", nullable: true })
  observaciones!: string | null;

  @Column({ name: "creado_por_usuario_id", type: "int", nullable: true })
  creadoPorUsuarioId!: number | null;

  @Column({ name: "cantidad_kg", type: "double precision" })
  cantidadKg!: number;

  // Unidad en que se registró la cosecha (kg, toneladas, unidades, cajas). Vacía = kg.
  // En unidades o cajas, cantidad_kg y stock_disponible_kg guardan esa cantidad (no hay conversión a kg).
  @Column({ name: "unidad_medida", type: "varchar", nullable: true })
  unidadMedida!: string | null;

  @Column({ name: "stock_disponible_kg", type: "double precision" })
  stockDisponibleKg!: number;

  @Column({
    name: "costo_unitario_kg",
    type: "double precision",
    nullable: true,
  })
  costoUnitarioKg!: number | null;

  @Column({ name: "costo_total", type: "double precision", nullable: true })
  costoTotal!: number | null;

  @Column({
    name: "precio_sugerido_kg",
    type: "double precision",
    nullable: true,
  })
  precioSugeridoKg!: number | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt!: Date | null;

  @OneToMany(() => MovimientoProduccionOrmEntity, (m) => m.loteProduccion)
  movimientos!: MovimientoProduccionOrmEntity[];

  @OneToMany(
    () => HistorialPrecioLoteOrmEntity,
    (historial) => historial.loteproduccion
  )
  historialpreciolote!: HistorialPrecioLoteOrmEntity[];

  @OneToMany(
    () => VentaDetalleOrmEntity,
    (ventaDetalle) => ventaDetalle.loteProduccion
  )
  ventasDetalles!: VentaDetalleOrmEntity[];
}