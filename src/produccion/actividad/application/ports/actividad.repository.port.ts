import { Actividad } from "../../domain/entities/actividad.entity";

export abstract class ActividadRepositoryPort {
  abstract save(actividad: Actividad): Promise<Actividad>;
  abstract findAll(): Promise<Actividad[]>;
  abstract findById(id: number): Promise<Actividad | null>;
  abstract update(id: number, cambios: Partial<Actividad>): Promise<Actividad | null>;
  /** Lo que impide borrar una actividad: costos o producción que ya dependen de ella. */
  abstract contarDependencias(id: number): Promise<{ usosInsumos: number; servicios: number; cosechas: number }>;
  /** Borrado lógico (deleted_at): la actividad deja de listarse, pero su historial se conserva. */
  abstract softDelete(id: number): Promise<void>;
}
