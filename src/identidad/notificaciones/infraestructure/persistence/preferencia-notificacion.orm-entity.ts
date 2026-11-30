import { Column, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

/** Una fila por usuario con las categorías de aviso que apagó. Sin fila = recibe todo. */
@Entity("preferencias_notificacion")
export class PreferenciaNotificacionOrmEntity {
  @PrimaryColumn({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @Column({ type: "json", default: () => "'[]'" })
  desactivadas!: string[];

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
