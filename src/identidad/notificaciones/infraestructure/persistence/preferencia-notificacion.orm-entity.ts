import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, UpdateDateColumn } from "typeorm";
import { UsuarioOrmEntity } from "../../../usuarios/infraestructure/persistence/usuario.orm-entity";

/** Una fila por usuario con las categorías de aviso que apagó. Sin fila = recibe todo. */
@Entity("preferencias_notificacion")
export class PreferenciaNotificacionOrmEntity {
  @PrimaryColumn({ name: "usuario_id", type: "int" })
  usuarioId!: number;

  @OneToOne(() => UsuarioOrmEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "usuario_id" })
  usuario?: UsuarioOrmEntity;

  @Column({ type: "json", default: () => "'[]'" })
  desactivadas!: string[];

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
