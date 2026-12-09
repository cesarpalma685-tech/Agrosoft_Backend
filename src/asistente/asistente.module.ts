import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AsistenteController } from "./infrastructure/controllers/asistente.controller";
import { AsistenteAccionesController } from "./infrastructure/controllers/asistente-acciones.controller";
import { PreguntarAsistenteUseCase } from "./application/use-cases/preguntar-asistente.use-case";
import { RegistrarDesdeBotUseCase } from "./application/use-cases/registrar-desde-bot.use-case";
import { AsistenteBotPort } from "./application/ports/asistente-bot.port";
import { DatosAccionesBotPort } from "./application/ports/datos-acciones-bot.port";
import { N8nAsistenteAdapter } from "./infrastructure/adapters/n8n-asistente.adapter";
import { DatosAccionesBotTypeorm } from "./infrastructure/adapters/datos-acciones-bot.typeorm";
import { TelegramModule } from "../telegram/telegram.module";
import { UnidadesProductivasModule } from "../territorio/unidades_productivas/unidades-productivas.module";
import { CultivoModule } from "../produccion/cultivo/cultivo.module";
import { CrearUnidadProductivaUseCase } from "../territorio/unidades_productivas/application/use-cases/unidad-productiva.use-cases";
import { CrearCultivoUseCase } from "../produccion/cultivo/application/use-cases/crear-cultivo.use-case";

@Module({
  // Telegram: usuario vinculado a un chat. Unidades y cultivos: sus repositorios, para reutilizar
  // los mismos casos de uso de creación que usa la app.
  imports: [ConfigModule, TelegramModule, UnidadesProductivasModule, CultivoModule],
  controllers: [AsistenteController, AsistenteAccionesController],
  providers: [
    PreguntarAsistenteUseCase,
    RegistrarDesdeBotUseCase,
    CrearUnidadProductivaUseCase,
    CrearCultivoUseCase,
    { provide: AsistenteBotPort, useClass: N8nAsistenteAdapter },
    { provide: DatosAccionesBotPort, useClass: DatosAccionesBotTypeorm },
  ],
})
export class AsistenteModule {}
