import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { NotificacionModule } from "../identidad/notificaciones/notificaciones.module";
import { AvisosProgramadosService } from "./avisos-programados.service";

/** Tareas programadas que generan avisos por fechas (vencimientos). */
@Module({
  imports: [ScheduleModule.forRoot(), NotificacionModule],
  providers: [AvisosProgramadosService],
})
export class AvisosProgramadosModule {}
