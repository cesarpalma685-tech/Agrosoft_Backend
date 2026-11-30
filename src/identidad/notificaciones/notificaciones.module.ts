import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { NotificacionOrmEntity } from "./infraestructure/persistence/notificaciones.orm-entity";
import { NotificacionTypeOrmRepository } from "./infraestructure/repositories/notificaciones-typeorm.repository";

import { NotificacionRepository } from "./aplication/ports/notificaciones.repository";

import { NotificacionesController } from "./infraestructure/controllers/notificaciones.controller";

import { CrearNotificacionUseCase } from "./aplication/use-cases/crear-notificaciones.usecase";
import { ActualizarNotificacionUseCase } from "./aplication/use-cases/actualizar-notificaciones.usecase";
import { EliminarNotificacionUseCase } from "./aplication/use-cases/eliminar-notificaciones.usecase";
import { MisNotificacionesUseCase } from "./aplication/use-cases/mis-notificaciones.usecase";
import { NotificadorService } from "./aplication/notificador.service";
import { PreferenciasNotificacionUseCase } from "./aplication/use-cases/preferencias-notificacion.usecase";
import { PreferenciaNotificacionOrmEntity } from "./infraestructure/persistence/preferencia-notificacion.orm-entity";

@Module({
  imports: [TypeOrmModule.forFeature([NotificacionOrmEntity, PreferenciaNotificacionOrmEntity])],
  controllers: [NotificacionesController],
  providers: [
    CrearNotificacionUseCase,
    ActualizarNotificacionUseCase,
    EliminarNotificacionUseCase,
    MisNotificacionesUseCase,
    PreferenciasNotificacionUseCase,
    NotificadorService,
    {
      provide: NotificacionRepository,
      useClass: NotificacionTypeOrmRepository,
    },
  ],
  exports: [NotificacionRepository, CrearNotificacionUseCase, NotificadorService],
})
export class NotificacionModule {}
