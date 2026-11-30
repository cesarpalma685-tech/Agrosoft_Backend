import { Injectable, NotFoundException } from "@nestjs/common";
import { Notificacion } from "../../domain/entities/notificaciones.entity";
import { NotificacionRepository } from "../ports/notificaciones.repository";

const vista = (n: Notificacion) => ({
  id: n.id,
  titulo: n.titulo,
  mensaje: n.mensaje,
  leida: n.leida,
  tipo: n.tipo ?? null,
  metadata: n.metadata ?? null,
  fecha: n.createdAt ?? null,
});

/** Operaciones del usuario autenticado sobre SUS notificaciones. */
@Injectable()
export class MisNotificacionesUseCase {
  constructor(private readonly repository: NotificacionRepository) {}

  async listar(usuarioId: number, limite = 50) {
    const filas = await this.repository.listarPorUsuario(usuarioId, Math.min(Math.max(limite, 1), 200));
    return filas.map(vista);
  }

  async contarNoLeidas(usuarioId: number) {
    return { noLeidas: await this.repository.contarNoLeidas(usuarioId) };
  }

  async marcarLeida(id: number, usuarioId: number) {
    const n = await this.propia(id, usuarioId);
    n.marcarComoLeida();
    return vista(await this.repository.actualizar(n));
  }

  async marcarTodasLeidas(usuarioId: number) {
    await this.repository.marcarTodasComoLeidas(usuarioId);
    return { noLeidas: 0 };
  }

  async eliminar(id: number, usuarioId: number) {
    await this.propia(id, usuarioId);
    await this.repository.eliminar(id);
  }

  // Si no existe o es de otro usuario responde igual (404) para no revelar su existencia.
  private async propia(id: number, usuarioId: number): Promise<Notificacion> {
    const n = await this.repository.buscarPorId(id);
    if (!n || n.usuarioId !== usuarioId) throw new NotFoundException("Notificación no encontrada");
    return n;
  }
}
