import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ActividadRepositoryPort } from "../ports/actividad.repository.port";
import { CultivoRepositoryPort } from "../../../cultivo/application/ports/cultivo.repository.port";
import { InsumoRepositoryPort } from "../../../../inventario/insumos/application/ports/insumo.repository.port";
import { ActividadInsumoReservaRepositoryPort } from "../../../../actividades_detalles/actividades_insumos_reversa/application/ports/actividad-insumo-reserva.repository.port";
import { ActividadHistorialRepositoryPort } from "../../../../actividades_detalles/actividades_historial/application/ports/actividad-historial.repository.port";
import { ActividadHistorial } from "../../../../actividades_detalles/actividades_historial/domain/entities/actividad-historial.entity";

const redondear = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

/**
 * Elimina (borrado lógico) una actividad PENDIENTE que todavía no movió inventario ni generó producción:
 * libera los insumos reservados, descuenta del cultivo la mano de obra que se le había sumado y deja
 * constancia en el historial. Las herramientas quedan libres solas (solo cuentan actividades no borradas)
 * y la transacción automática de mano de obra se retira en la siguiente generación de Finanzas.
 */
@Injectable()
export class EliminarActividadUseCase {
  constructor(
    private readonly actividadRepository: ActividadRepositoryPort,
    private readonly cultivoRepository: CultivoRepositoryPort,
    private readonly insumoRepository: InsumoRepositoryPort,
    private readonly reservaRepository: ActividadInsumoReservaRepositoryPort,
    private readonly historialRepository: ActividadHistorialRepositoryPort,
  ) {}

  async execute(id: number, usuarioId: number): Promise<{ id: number; eliminada: true }> {
    const actividad = await this.actividadRepository.findById(id);
    if (!actividad) throw new NotFoundException(`La actividad con ID ${id} no existe`);

    if ((actividad.estado ?? "pendiente") !== "pendiente") {
      throw new BadRequestException("Solo se puede eliminar una actividad pendiente: esta ya se inició o se completó");
    }
    const { usosInsumos, servicios, cosechas } = await this.actividadRepository.contarDependencias(id);
    if (usosInsumos > 0) throw new BadRequestException("No se puede eliminar: la actividad ya usó insumos del inventario");
    if (servicios > 0) throw new BadRequestException("No se puede eliminar: la actividad tiene servicios registrados con costo");
    if (cosechas > 0) throw new BadRequestException("No se puede eliminar: la actividad tiene cosechas registradas");

    // Lo reservado vuelve a estar disponible
    const reservas = await this.reservaRepository.findByActividadIds([id]);
    for (const reserva of reservas) {
      const insumo = await this.insumoRepository.findById(reserva.insumoId);
      if (!insumo) continue;
      await this.insumoRepository.update(insumo.id, {
        stockReservado: Math.max(0, redondear(Number(insumo.stockReservado) - reserva.cantidadReservada)),
      });
    }

    // La mano de obra se había sumado al cultivo al crear o editar la actividad (RF5.10 / RF4.5)
    const manoObra = Number(actividad.costoManoObra ?? 0);
    if (manoObra > 0) {
      const cultivo = await this.cultivoRepository.findById(actividad.cultivoId);
      if (cultivo) {
        await this.cultivoRepository.update(cultivo.id, {
          costoTotal: Math.max(0, redondear(Number(cultivo.costoTotal ?? 0) - manoObra)),
        });
      }
    }

    const registro = new ActividadHistorial();
    Object.assign(registro, {
      actividadId: id,
      usuarioId,
      motivo: "Actividad eliminada",
      cambios: { eliminada: { antes: false, despues: true }, manoObraDescontada: manoObra, reservasLiberadas: reservas.length },
    });
    await this.historialRepository.save(registro);

    await this.actividadRepository.softDelete(id);
    return { id, eliminada: true };
  }
}
