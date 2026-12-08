import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NotificacionModule } from "../identidad/notificaciones/notificaciones.module";
import { TelegramModule } from "../telegram/telegram.module";

import { BalanceHidricoOrmEntity } from "./balance_hidrico/infrastructure/persistence/balance-hidrico.orm-entity";
import { BalanceHidricoController } from "./balance_hidrico/infrastructure/controllers/balance-hidrico.controller";
import { RiegoTelegramController } from "./balance_hidrico/infrastructure/controllers/riego-telegram.controller";
import { RiegoAvisosController } from "./balance_hidrico/infrastructure/controllers/riego-avisos.controller";
import { BalanceHidricoTypeormRepository } from "./balance_hidrico/infrastructure/repositories/balance-hidrico.typeorm.repository";
import { BalanceHidricoRepositoryPort } from "./balance_hidrico/application/ports/balance-hidrico.repository.port";

import { GuardarBalanceHidricoUseCase } from "./balance_hidrico/application/use-cases/guardar-balance-hidrico.use-case";
import { ListarBalanceHidricoUseCase } from "./balance_hidrico/application/use-cases/listar-balance-hidrico.use-case";
import { ActualizarEstadoBalanceUseCase } from "./balance_hidrico/application/use-cases/actualizar-estado-balance.use-case";
import { DestinatariosTelegramRiegoUseCase } from "./balance_hidrico/application/use-cases/destinatarios-telegram-riego.use-case";
import { CambiarEstadoDesdeTelegramUseCase } from "./balance_hidrico/application/use-cases/cambiar-estado-desde-telegram.use-case";

import { EspecieRiegoOrmEntity } from "./especies/infrastructure/persistence/especie-riego.orm-entity";
import { EspeciesRiegoController } from "./especies/infrastructure/controllers/especies-riego.controller";
import { EspeciesRiegoService } from "./especies/application/especies-riego.service";
import { EspeciesRiegoSeeder } from "./especies/infrastructure/seeders/especies-riego.seeder";

@Module({
  imports: [
    NotificacionModule,
    TelegramModule,
    TypeOrmModule.forFeature([BalanceHidricoOrmEntity, EspecieRiegoOrmEntity]),
  ],

  controllers: [
    BalanceHidricoController,
    RiegoTelegramController,
    RiegoAvisosController,
    EspeciesRiegoController,
  ],

  providers: [
    GuardarBalanceHidricoUseCase,
    ListarBalanceHidricoUseCase,
    ActualizarEstadoBalanceUseCase,
    DestinatariosTelegramRiegoUseCase,
    CambiarEstadoDesdeTelegramUseCase,
    EspeciesRiegoService,
    EspeciesRiegoSeeder,

    {
      provide: BalanceHidricoRepositoryPort,
      useClass: BalanceHidricoTypeormRepository,
    },
  ],

  exports: [BalanceHidricoRepositoryPort],
})
export class RiegoModule {}
