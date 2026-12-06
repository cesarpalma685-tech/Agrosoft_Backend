import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { NotificacionModule } from "../identidad/notificaciones/notificaciones.module";
import { TelegramModule } from "../telegram/telegram.module";

import { BalanceHidricoOrmEntity } from "./balance_hidrico/infrastructure/persistence/balance-hidrico.orm-entity";
import { BalanceHidricoController } from "./balance_hidrico/infrastructure/controllers/balance-hidrico.controller";
import { RiegoTelegramController } from "./balance_hidrico/infrastructure/controllers/riego-telegram.controller";
import { BalanceHidricoTypeormRepository } from "./balance_hidrico/infrastructure/repositories/balance-hidrico.typeorm.repository";
import { BalanceHidricoRepositoryPort } from "./balance_hidrico/application/ports/balance-hidrico.repository.port";

import { GuardarBalanceHidricoUseCase } from "./balance_hidrico/application/use-cases/guardar-balance-hidrico.use-case";
import { ListarBalanceHidricoUseCase } from "./balance_hidrico/application/use-cases/listar-balance-hidrico.use-case";
import { ActualizarEstadoBalanceUseCase } from "./balance_hidrico/application/use-cases/actualizar-estado-balance.use-case";
import { DestinatariosTelegramRiegoUseCase } from "./balance_hidrico/application/use-cases/destinatarios-telegram-riego.use-case";
import { CambiarEstadoDesdeTelegramUseCase } from "./balance_hidrico/application/use-cases/cambiar-estado-desde-telegram.use-case";

@Module({
  imports: [
    NotificacionModule,
    TelegramModule,
    TypeOrmModule.forFeature([BalanceHidricoOrmEntity]),
  ],

  controllers: [BalanceHidricoController, RiegoTelegramController],

  providers: [
    GuardarBalanceHidricoUseCase,
    ListarBalanceHidricoUseCase,
    ActualizarEstadoBalanceUseCase,
    DestinatariosTelegramRiegoUseCase,
    CambiarEstadoDesdeTelegramUseCase,

    {
      provide: BalanceHidricoRepositoryPort,
      useClass: BalanceHidricoTypeormRepository,
    },
  ],

  exports: [BalanceHidricoRepositoryPort],
})
export class RiegoModule {}
