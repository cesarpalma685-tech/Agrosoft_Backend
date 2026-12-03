import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { VinculoTelegramOrmEntity } from "./vinculos/infrastructure/persistence/vinculo-telegram.orm-entity";
import { TelegramVinculosController } from "./vinculos/infrastructure/controllers/telegram-vinculos.controller";
import { VinculoTelegramTypeormRepository } from "./vinculos/infrastructure/repositories/vinculo-telegram.typeorm.repository";
import { VinculoTelegramRepositoryPort } from "./vinculos/application/ports/vinculo-telegram.repository.port";

import { GenerarCodigoVinculoUseCase } from "./vinculos/application/use-cases/generar-codigo-vinculo.use-case";
import { VincularChatUseCase } from "./vinculos/application/use-cases/vincular-chat.use-case";
import { ConsultarMiVinculoUseCase } from "./vinculos/application/use-cases/consultar-mi-vinculo.use-case";
import { DesvincularUseCase } from "./vinculos/application/use-cases/desvincular.use-case";

@Module({
  imports: [TypeOrmModule.forFeature([VinculoTelegramOrmEntity])],

  controllers: [TelegramVinculosController],

  providers: [
    GenerarCodigoVinculoUseCase,
    VincularChatUseCase,
    ConsultarMiVinculoUseCase,
    DesvincularUseCase,

    {
      provide: VinculoTelegramRepositoryPort,
      useClass: VinculoTelegramTypeormRepository,
    },
  ],

  exports: [VinculoTelegramRepositoryPort],
})
export class TelegramModule {}
