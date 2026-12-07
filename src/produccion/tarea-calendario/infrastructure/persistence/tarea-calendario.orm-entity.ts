import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { UsuarioOrmEntity } from "../../../../identidad/usuarios/infraestructure/persistence/usuario.orm-entity";

/**
 * Tarea creada directamente en el Calendario del escritorio. No es una actividad: no tiene cultivo,
 * costos ni insumos (las actividades también aparecen en el calendario, pero se guardan en `actividades`).
 * La unidad y el responsable se guardan como el texto que se eligió en el formulario.
 */
@Entity("tareas_calendario")
export class TareaCalendarioOrmEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar" })
  titulo!: string;

  @Column({ type: "text", nullable: true })
  descripcion!: string | null;

  @Column({ type: "varchar", nullable: true })
  unidad!: string | null;

  @Column({ type: "varchar", nullable: true })
  responsable!: string | null;

  @Column({ type: "date" })
  fecha!: string;

  // "HH:mm"
  @Column({ type: "varchar", length: 5 })
  hora!: string;

  @Column({ type: "varchar", default: "media" })
  prioridad!: string;

  @Column({ type: "varchar", default: "pendiente" })
  estado!: string;

  @Column({ name: "creado_por_usuario_id", type: "int", nullable: true })
  creadoPorUsuarioId!: number | null;

  @ManyToOne(() => UsuarioOrmEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "creado_por_usuario_id" })
  creadoPorUsuario?: UsuarioOrmEntity | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt!: Date | null;
}
