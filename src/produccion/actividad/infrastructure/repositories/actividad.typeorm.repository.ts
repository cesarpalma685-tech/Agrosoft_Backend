import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, IsNull } from "typeorm";
import { ActividadOrmEntity } from "../persistence/actividad.orm-entity";
import { ActividadRepositoryPort } from "../../application/ports/actividad.repository.port";
import { Actividad } from "../../domain/entities/actividad.entity";

@Injectable()
export class ActividadTypeOrmRepository extends ActividadRepositoryPort {
  constructor(
    @InjectRepository(ActividadOrmEntity)
    private readonly repository: Repository<ActividadOrmEntity>,
  ) {
    super();
  }

  async save(actividad: Actividad): Promise<Actividad> {
    const entity = this.repository.create(
      actividad as Partial<ActividadOrmEntity>,
    );
    const saved = await this.repository.save(entity);
    return saved as unknown as Actividad;
  }

  async findAll(): Promise<Actividad[]> {
    const rows = await this.repository.find({ where: { deletedAt: IsNull() } });
    return rows as unknown as Actividad[];
  }

  async update(id: number, cambios: Partial<Actividad>): Promise<Actividad | null> {
    await this.repository.update(id, cambios as Partial<ActividadOrmEntity>);
    return await this.findById(id);
  }

  async contarDependencias(id: number): Promise<{ usosInsumos: number; servicios: number; cosechas: number }> {
    const [fila] = await this.repository.query(
      `SELECT
         (SELECT COUNT(*)::int FROM actividades_insumos_uso u WHERE u."actividadId" = $1 AND u.deleted_at IS NULL) AS "usosInsumos",
         (SELECT COUNT(*)::int FROM actividades_servicios s WHERE s."actividadId" = $1 AND s.deleted_at IS NULL) AS servicios,
         (SELECT COUNT(*)::int FROM lotes_produccion l WHERE l.actividad_cosecha_id = $1 AND l.deleted_at IS NULL) AS cosechas`,
      [id],
    );
    return {
      usosInsumos: Number(fila?.usosInsumos ?? 0),
      servicios: Number(fila?.servicios ?? 0),
      cosechas: Number(fila?.cosechas ?? 0),
    };
  }

  async softDelete(id: number): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findById(id: number): Promise<Actividad | null> {
    const row = await this.repository.findOne({
      where: { id, deletedAt: IsNull() },
    });
    return row as unknown as Actividad | null;
  }
}
