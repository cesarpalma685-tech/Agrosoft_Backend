import { Notificacion } from "../../domain/entities/notificaciones.entity";

export abstract class NotificacionRepository {
  abstract crear(notificacion: Notificacion): Promise<Notificacion>;
  abstract actualizar(notificacion: Notificacion): Promise<Notificacion>;
  abstract eliminar(id: number): Promise<void>;
  abstract buscarPorId(id: number): Promise<Notificacion | null>;
  abstract listarPorUsuario(usuarioId: number, limite: number): Promise<Notificacion[]>;
  abstract contarNoLeidas(usuarioId: number): Promise<number>;
  abstract marcarTodasComoLeidas(usuarioId: number): Promise<void>;
}
