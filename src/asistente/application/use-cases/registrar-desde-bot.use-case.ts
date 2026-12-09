import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { VinculoTelegramRepositoryPort } from "../../../telegram/vinculos/application/ports/vinculo-telegram.repository.port";
import { CrearUnidadProductivaUseCase } from "../../../territorio/unidades_productivas/application/use-cases/unidad-productiva.use-cases";
import { CrearCultivoUseCase } from "../../../produccion/cultivo/application/use-cases/crear-cultivo.use-case";
import { DatosAccionesBotPort } from "../ports/datos-acciones-bot.port";
import { QuienPideBotDto, RegistrarCultivoBotDto, RegistrarUnidadBotDto } from "../dto/acciones-bot.dto";

// Mismo permiso que exigen POST /unidades-productivas y POST /cultivos en la app
export const PERMISO_REGISTRAR = "territorio.crear";

/**
 * Registros que el asistente (chat de la app o Telegram) hace en nombre de un usuario, con los mismos
 * permisos que ese usuario tiene en la app. Reutiliza los casos de uso de la app: guarda exactamente lo mismo.
 */
@Injectable()
export class RegistrarDesdeBotUseCase {
  constructor(
    private readonly vinculos: VinculoTelegramRepositoryPort,
    private readonly datos: DatosAccionesBotPort,
    private readonly crearUnidad: CrearUnidadProductivaUseCase,
    private readonly crearCultivo: CrearCultivoUseCase,
  ) {}

  async unidadProductiva(dto: RegistrarUnidadBotDto) {
    await this.autorizar(dto);
    if (dto.responsableId != null) await this.exigirUsuarioActivo(dto.responsableId, "El responsable indicado no existe o no está activo");

    const unidad = await this.crearUnidad.execute({
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      responsable_id: dto.responsableId ?? null,
      estado: dto.estado ?? "activa",
    });
    return {
      id: unidad.id,
      nombre: unidad.nombre,
      estado: unidad.estado,
      mensaje: `Unidad productiva «${unidad.nombre}» registrada.`,
    };
  }

  async cultivo(dto: RegistrarCultivoBotDto) {
    await this.autorizar(dto);

    // La base de datos rechazaría un lote inexistente con un error poco claro: se valida antes
    const lote = await this.datos.lote(dto.loteId);
    if (!lote) throw new NotFoundException("El lote indicado no existe");

    if (dto.subloteId != null) {
      const sublote = await this.datos.sublote(dto.subloteId);
      if (!sublote) throw new NotFoundException("El sublote indicado no existe");
      if (sublote.loteId !== lote.id) throw new BadRequestException(`El sublote «${sublote.nombre}» no pertenece al lote «${lote.nombre}»`);
    }
    if (dto.encargadoId != null) await this.exigirUsuarioActivo(dto.encargadoId, "El encargado indicado no existe o no está activo");
    if (dto.fechaFinalizacion && dto.fechaFinalizacion < dto.fechaSiembra) {
      throw new BadRequestException("La fecha de finalización no puede ser anterior a la fecha de siembra");
    }

    const cultivo = await this.crearCultivo.execute({
      nombreCultivo: dto.nombreCultivo.trim(),
      tipoCultivo: dto.tipoCultivo.trim(),
      descripcion: dto.descripcion?.trim() || undefined,
      loteId: lote.id,
      subloteId: dto.subloteId,
      encargadoId: dto.encargadoId,
      fechaSiembra: dto.fechaSiembra,
      fechaFinalizacion: dto.fechaFinalizacion,
      costoTotal: dto.costoTotal,
    });
    return {
      id: cultivo.id,
      nombreCultivo: cultivo.nombreCultivo,
      lote: lote.nombre,
      estado: cultivo.estado,
      mensaje: `Cultivo «${cultivo.nombreCultivo}» registrado en el lote «${lote.nombre}».`,
    };
  }

  /** Resuelve quién pide (usuarioId de la app o chat de Telegram) y exige que pueda registrar. */
  private async autorizar(dto: QuienPideBotDto): Promise<number> {
    const tieneUsuario = dto.usuarioId != null;
    const tieneChat = !!dto.chatId;
    if (tieneUsuario === tieneChat) throw new BadRequestException("Envía usuarioId (chat de la app) o chatId (Telegram), uno de los dos");

    let usuarioId = dto.usuarioId as number;
    if (tieneChat) {
      const vinculo = await this.vinculos.buscarPorChat(dto.chatId as string);
      if (!vinculo) throw new ForbiddenException("Este Telegram no está vinculado a una cuenta activa de Agrosoft");
      usuarioId = vinculo.usuarioId;
    }

    const permisos = await this.datos.permisos(usuarioId);
    if (!permisos) throw new ForbiddenException("La cuenta no está activa en Agrosoft");
    if (!permisos.has(PERMISO_REGISTRAR)) {
      throw new ForbiddenException("Tu cuenta no tiene permiso para registrar unidades productivas ni cultivos");
    }
    return usuarioId;
  }

  private async exigirUsuarioActivo(id: number, mensaje: string) {
    if (!(await this.datos.usuarioActivo(id))) throw new NotFoundException(mensaje);
  }
}
