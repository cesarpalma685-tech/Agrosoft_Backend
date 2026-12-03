import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { UsuarioOrmEntity } from "../../../../identidad/usuarios/infraestructure/persistence/usuario.orm-entity";

// Une una cuenta de Agrosoft con un chat de Telegram (uno a uno).
@Entity("telegram_vinculos")
export class VinculoTelegramOrmEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "usuario_id", type: "int", unique: true })
  usuarioId!: number;

  @ManyToOne(() => UsuarioOrmEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "usuario_id" })
  usuario!: UsuarioOrmEntity;

  // Null mientras el usuario no haya confirmado el código en el bot
  @Column({
    name: "chat_id",
    type: "varchar",
    length: 32,
    unique: true,
    nullable: true,
  })
  chatId!: string | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  username!: string | null;

  // Código de 6 dígitos que el usuario le envía al bot para vincularse
  @Column({ type: "varchar", length: 6, nullable: true })
  codigo!: string | null;

  @Column({ name: "codigo_expira", type: "timestamptz", nullable: true })
  codigoExpira!: Date | null;

  @Column({ name: "vinculado_en", type: "timestamptz", nullable: true })
  vinculadoEn!: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
