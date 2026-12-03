import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import { TareaCalendarioOrmEntity } from "../infrastructure/persistence/tarea-calendario.orm-entity";
import { ActualizarTareaCalendarioDto, CrearTareaCalendarioDto } from "./dto/tarea-calendario.dto";

const texto = (valor?: string) => valor?.trim() || null;

@Injectable()
export class TareaCalendarioService {
  constructor(@InjectRepository(TareaCalendarioOrmEntity) private readonly tareas: Repository<TareaCalendarioOrmEntity>) {}

  private vista(t: TareaCalendarioOrmEntity) {
    return {
      id: t.id,
      titulo: t.titulo,
      descripcion: t.descripcion ?? "",
      unidad: t.unidad ?? "",
      responsable: t.responsable ?? "",
      fecha: String(t.fecha).slice(0, 10),
      hora: t.hora,
      prioridad: t.prioridad,
      estado: t.estado,
      creadoPorUsuarioId: t.creadoPorUsuarioId,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  }

  private async buscar(id: number) {
    const fila = await this.tareas.findOne({ where: { id, deletedAt: IsNull() } });
    if (!fila) throw new NotFoundException(`La tarea con ID ${id} no existe`);
    return fila;
  }

  async listar() {
    const filas = await this.tareas.find({ where: { deletedAt: IsNull() }, order: { fecha: "ASC", hora: "ASC" } });
    return filas.map((t) => this.vista(t));
  }

  async obtener(id: number) {
    return this.vista(await this.buscar(id));
  }

  async crear(dto: CrearTareaCalendarioDto, usuarioId: number) {
    const guardada = await this.tareas.save(
      this.tareas.create({
        titulo: dto.titulo.trim(),
        descripcion: texto(dto.descripcion),
        unidad: texto(dto.unidad),
        responsable: texto(dto.responsable),
        fecha: dto.fecha.slice(0, 10),
        hora: dto.hora,
        prioridad: dto.prioridad ?? "media",
        estado: dto.estado ?? "pendiente",
        creadoPorUsuarioId: Number.isFinite(usuarioId) ? usuarioId : null,
      }),
    );
    return this.vista(guardada);
  }

  async actualizar(id: number, dto: ActualizarTareaCalendarioDto) {
    const actual = await this.buscar(id);
    if (dto.titulo !== undefined) actual.titulo = dto.titulo.trim();
    if (dto.descripcion !== undefined) actual.descripcion = texto(dto.descripcion);
    if (dto.unidad !== undefined) actual.unidad = texto(dto.unidad);
    if (dto.responsable !== undefined) actual.responsable = texto(dto.responsable);
    if (dto.fecha !== undefined) actual.fecha = dto.fecha.slice(0, 10);
    if (dto.hora !== undefined) actual.hora = dto.hora;
    if (dto.prioridad !== undefined) actual.prioridad = dto.prioridad;
    if (dto.estado !== undefined) actual.estado = dto.estado;
    return this.vista(await this.tareas.save(actual));
  }

  async eliminar(id: number) {
    await this.buscar(id);
    await this.tareas.softDelete(id);
    return { id, eliminada: true };
  }
}
