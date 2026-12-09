import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AsistenteController } from "./infrastructure/controllers/asistente.controller";
import { PreguntarAsistenteUseCase } from "./application/use-cases/preguntar-asistente.use-case";
import { AsistenteBotPort } from "./application/ports/asistente-bot.port";
import { N8nAsistenteAdapter } from "./infrastructure/adapters/n8n-asistente.adapter";

@Module({
  imports: [ConfigModule],
  controllers: [AsistenteController],
  providers: [
    PreguntarAsistenteUseCase,
    { provide: AsistenteBotPort, useClass: N8nAsistenteAdapter },
  ],
})
export class AsistenteModule {}
