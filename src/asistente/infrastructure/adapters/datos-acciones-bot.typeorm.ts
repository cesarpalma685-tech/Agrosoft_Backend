import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { DatosAccionesBotPort } from "../../application/ports/datos-acciones-bot.port";
import { permisosEfectivos } from "../../../identidad/permisos/application/permisos-efectivos";
import { LoteOrmEntity } from "../../../territorio/lotes/infrastructure/persistence/lote.orm-entity";
import { SubloteOrmEntity } from "../../../territorio/sublotes/infrastructure/persistence/sublote.orm-entity";
import { UsuarioOrmEntity } from "../../../identidad/usuarios/infraestructure/persistence/usuario.orm-entity";

/** Lecturas de validación del bot. Las entidades tienen borrado lógico: findOne ignora los registros borrados. */
@Injectable()
export class DatosAccionesBotTypeorm extends DatosAccionesBotPort {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  async permisos(usuarioId: number): Promise<Set<string> | null> {
    return (await permisosEfectivos(this.dataSource, usuarioId))?.permisos ?? null;
  }

  async lote(id: number) {
    const fila = await this.dataSource.getRepository(LoteOrmEntity).findOne({ where: { id } });
    return fila ? { id: fila.id, nombre: fila.nombre } : null;
  }

  async sublote(id: number) {
    const fila = await this.dataSource.getRepository(SubloteOrmEntity).findOne({ where: { id } });
    return fila ? { id: fila.id, nombre: fila.nombre, loteId: fila.lote_id } : null;
  }

  async usuarioActivo(id: number) {
    const fila = await this.dataSource.getRepository(UsuarioOrmEntity).findOne({ where: { id } });
    return fila && fila.estado === "activo" ? { id: fila.id, nombre: fila.nombre } : null;
  }
}
