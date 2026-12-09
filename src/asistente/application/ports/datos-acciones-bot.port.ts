/** Consultas que necesita el bot para validar una acción antes de guardarla. */
export abstract class DatosAccionesBotPort {
  /** Permisos efectivos del usuario ("modulo.accion"); null si no existe o no está activo. */
  abstract permisos(usuarioId: number): Promise<Set<string> | null>;

  /** Lote sin borrar. */
  abstract lote(id: number): Promise<{ id: number; nombre: string } | null>;

  /** Sublote sin borrar, con el lote al que pertenece. */
  abstract sublote(id: number): Promise<{ id: number; nombre: string; loteId: number } | null>;

  /** Usuario activo (para responsable o encargado). */
  abstract usuarioActivo(id: number): Promise<{ id: number; nombre: string } | null>;
}
