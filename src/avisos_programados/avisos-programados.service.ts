import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { DataSource } from "typeorm";
import { NotificadorService } from "../identidad/notificaciones/aplication/notificador.service";
import { RolNombre } from "../identidad/roles/domain/enums/rol-nombre.enum";
import { ActividadOrmEntity } from "../produccion/actividad/infrastructure/persistence/actividad.orm-entity";
import { ActividadResponsableOrmEntity } from "../actividades_detalles/actividades_responsable/infrastructure/persistence/actividad-responsable.orm-entity";
import { FacturaOrmEntity } from "../comercial/factura/infrastructure/persistence/factura.orm-entity";
import { ReservaOrmEntity } from "../inventario/reservas/infrastructure/persistence/reserva.orm-entity";
import { ReservaEstadoEnum } from "../inventario/reservas/domain/enums/reserva-estado.enum";
import { CultivoOrmEntity } from "../produccion/cultivo/infrastructure/persistence/cultivo.orm-entity";

const ZONA = "America/Bogota";
const DIA = 86_400_000;

// Ventanas de revisión. Lo más viejo que el límite no se avisa: evita inundar de avisos con datos antiguos.
const ACTIVIDAD_VENCIDA_MAX_DIAS = 30;
const FACTURA_POR_VENCER_DIAS = 3;
const FACTURA_VENCIDA_MAX_DIAS = 60;
const RESERVA_VENCIDA_MAX_DIAS = 30;
const COSECHA_PROXIMA_DIAS = 7;

/** Fecha (YYYY-MM-DD) en hora de Colombia, para comparar con columnas de tipo date. */
const fechaLocal = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONA });
const dinero = (n: number | string) => `$${Number(n).toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;

/**
 * Revisa una vez al día lo que vence o está por vencer y genera las notificaciones.
 * Cada aviso lleva una `clave`: si ya se envió, no se repite aunque la tarea corra varias veces.
 */
@Injectable()
export class AvisosProgramadosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AvisosProgramadosService.name);
  private ejecutando = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly notificador: NotificadorService,
  ) {}

  /** Si el servidor estuvo apagado a las 7:00, se pone al día poco después de arrancar (sin repetir lo ya avisado). */
  onApplicationBootstrap() {
    setTimeout(() => void this.revisar(), 20_000).unref();
  }

  @Cron("0 7 * * *", { timeZone: ZONA })
  async revisar(): Promise<void> {
    if (this.ejecutando) return;
    this.ejecutando = true;
    try {
      // Cada revisión es independiente: si una falla, las demás siguen.
      for (const [nombre, tarea] of [
        ["actividades", () => this.actividades()],
        ["facturas", () => this.facturas()],
        ["reservas", () => this.reservas()],
        ["cosechas", () => this.cosechas()],
      ] as const) {
        await tarea().catch((e) => this.logger.error(`Revisión de ${nombre} falló: ${e?.message ?? e}`));
      }
    } finally {
      this.ejecutando = false;
    }
  }

  /* ───────── Actividades ───────── */

  private async actividades() {
    const ahora = new Date();
    const filas = await this.dataSource
      .getRepository(ActividadOrmEntity)
      .createQueryBuilder("a")
      .where("a.estado NOT IN (:...cerradas)", { cerradas: ["completada", "cancelada", "anulada"] })
      .andWhere("a.fecha BETWEEN :desde AND :hasta", {
        desde: new Date(ahora.getTime() - ACTIVIDAD_VENCIDA_MAX_DIAS * DIA),
        hasta: new Date(ahora.getTime() + DIA),
      })
      .getMany();
    if (filas.length === 0) return;

    const responsables = await this.dataSource
      .getRepository(ActividadResponsableOrmEntity)
      .createQueryBuilder("r")
      .where("r.actividadId IN (:...ids)", { ids: filas.map((a) => a.id) })
      .getMany();

    for (const a of filas) {
      const vencida = new Date(a.fecha).getTime() < ahora.getTime();
      const destinos = [...responsables.filter((r) => r.actividadId === a.id).map((r) => r.usuarioId), a.creadoPorUsuarioId];
      await this.notificador.aUsuarios(destinos, {
        titulo: vencida ? "Actividad vencida" : "Actividad para las próximas 24 horas",
        mensaje: vencida
          ? `«${a.nombre}» estaba programada para el ${fechaLocal(new Date(a.fecha))} y sigue sin completarse.`
          : `«${a.nombre}» está programada para ${new Date(a.fecha).toLocaleString("es-CO", { timeZone: ZONA, dateStyle: "medium", timeStyle: "short" })}.`,
        tipo: vencida ? "actividad_vencida" : "actividad_proxima",
        metadata: { actividadId: a.id },
        clave: `actividad:${a.id}:${vencida ? "vencida" : "proxima"}`,
      });
    }
  }

  /* ───────── Facturas ───────── */

  private async facturas() {
    const ahora = new Date();
    const filas = await this.dataSource
      .getRepository(FacturaOrmEntity)
      .createQueryBuilder("f")
      .innerJoinAndSelect("f.venta", "v")
      .where("v.estado IN (:...abiertas)", { abiertas: ["pendiente_pago", "pago_parcial"] })
      .andWhere("f.vencimiento BETWEEN :desde AND :hasta", {
        desde: new Date(ahora.getTime() - FACTURA_VENCIDA_MAX_DIAS * DIA),
        hasta: new Date(ahora.getTime() + FACTURA_POR_VENCER_DIAS * DIA),
      })
      .getMany();

    for (const f of filas) {
      const vencida = new Date(f.vencimiento).getTime() < ahora.getTime();
      const numero = `${f.prefijo ?? "AGS"}-${f.numero}`;
      await this.notificador.aRoles(
        [RolNombre.ADMINISTRADOR],
        {
          titulo: vencida ? "Factura vencida sin pagar" : "Factura próxima a vencer",
          mensaje: `La factura ${numero} (${dinero(f.venta.total)}) ${vencida ? "venció" : "vence"} el ${fechaLocal(new Date(f.vencimiento))} y no está pagada por completo.`,
          tipo: vencida ? "factura_vencida" : "factura_por_vencer",
          metadata: { ventaId: f.ventaId, facturaId: f.id },
          clave: `factura:${f.id}:${vencida ? "vencida" : "por_vencer"}`,
        },
        { extra: [f.venta.usuarioId] },
      );
    }
  }

  /* ───────── Reservas de inventario ───────── */

  private async reservas() {
    const ahora = new Date();
    const filas = await this.dataSource
      .getRepository(ReservaOrmEntity)
      .createQueryBuilder("r")
      .innerJoinAndSelect("r.insumo", "i")
      .where("r.estado = :estado", { estado: ReservaEstadoEnum.PENDIENTE })
      .andWhere("r.fechaReserva < :hoy", { hoy: fechaLocal(ahora) })
      .andWhere("r.fechaReserva >= :desde", { desde: fechaLocal(new Date(ahora.getTime() - RESERVA_VENCIDA_MAX_DIAS * DIA)) })
      .getMany();

    for (const r of filas) {
      await this.notificador.aRoles(
        [RolNombre.ADMINISTRADOR],
        {
          titulo: "Reserva de insumos vencida",
          mensaje: `La reserva de ${Number(r.cantidad)} de «${r.insumo?.nombre ?? "un insumo"}» (${r.motivo}) era para el ${r.fechaReserva} y sigue pendiente. Confírmala o cancélala para liberar el stock.`,
          tipo: "reserva_vencida",
          metadata: { reservaId: r.id, insumoId: r.insumoId },
          clave: `reserva:${r.id}:vencida`,
        },
        { extra: [r.usuarioId] },
      );
    }
  }

  /* ───────── Cultivos próximos a su fecha de finalización / cosecha ───────── */

  private async cosechas() {
    const ahora = new Date();
    const filas = await this.dataSource
      .getRepository(CultivoOrmEntity)
      .createQueryBuilder("c")
      .where("c.estado NOT IN (:...cerrados)", { cerrados: ["finalizado", "cancelado"] })
      .andWhere("c.fechaFinalizacion BETWEEN :hoy AND :hasta", {
        hoy: fechaLocal(ahora),
        hasta: fechaLocal(new Date(ahora.getTime() + COSECHA_PROXIMA_DIAS * DIA)),
      })
      .getMany();

    for (const c of filas) {
      await this.notificador.aRoles(
        [RolNombre.ADMINISTRADOR],
        {
          titulo: "Cultivo próximo a su fecha de cosecha",
          mensaje: `«${c.nombreCultivo}» tiene prevista su finalización el ${c.fechaFinalizacion}.`,
          tipo: "cosecha_proxima",
          metadata: { cultivoId: c.id },
          clave: `cultivo:${c.id}:${c.fechaFinalizacion}:proxima`,
        },
        { extra: [c.encargadoId] },
      );
    }
  }
}
