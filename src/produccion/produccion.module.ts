import { Module } from "@nestjs/common";
import { ActividadModule } from "./actividad/actividad.module";
import { CultivoModule } from "./cultivo/cultivo.module";
import { CultivoHistorialModule } from "./cultivo-historial/cultivo-historial.module";
import { EpaModule } from "./epa/epa.module";
import { LoteProduccionModule } from "./lote-produccion/lote-produccion.module";
import { MovimientoProduccionModule } from "./movimiento-produccion/movimiento-produccion.module";

import { ControlFitosanitarioModule } from "./control_fitosanitario/control-fitosanitario.module";
import { TareaCalendarioModule } from "./tarea-calendario/tarea-calendario.module";

@Module({
  imports: [
    ControlFitosanitarioModule,
    ActividadModule,
    CultivoModule,
    CultivoHistorialModule,
    EpaModule,
    LoteProduccionModule,
    MovimientoProduccionModule,
    TareaCalendarioModule,
  ],
})
export class ProduccionModule {}
