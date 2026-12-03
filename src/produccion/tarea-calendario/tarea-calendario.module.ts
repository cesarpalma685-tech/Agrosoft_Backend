import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TareaCalendarioOrmEntity } from "./infrastructure/persistence/tarea-calendario.orm-entity";
import { TareaCalendarioService } from "./application/tarea-calendario.service";
import { TareaCalendarioController } from "./infrastructure/controllers/tarea-calendario.controller";

@Module({
  imports: [TypeOrmModule.forFeature([TareaCalendarioOrmEntity])],
  controllers: [TareaCalendarioController],
  providers: [TareaCalendarioService],
})
export class TareaCalendarioModule {}
