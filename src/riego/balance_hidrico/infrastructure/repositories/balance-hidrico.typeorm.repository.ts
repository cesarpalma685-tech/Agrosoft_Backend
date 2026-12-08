import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { MoreThanOrEqual, Repository } from "typeorm";

import {
  BalanceHidricoRepositoryPort,
  CultivoDelBalance,
} from "../../application/ports/balance-hidrico.repository.port";
import { BalanceHidrico } from "../../domain/entities/balance-hidrico.entity";
import { BalanceHidricoOrmEntity } from "../persistence/balance-hidrico.orm-entity";
import { CultivoOrmEntity } from "../../../../produccion/cultivo/infrastructure/persistence/cultivo.orm-entity";

@Injectable()
export class BalanceHidricoTypeormRepository implements BalanceHidricoRepositoryPort {
  constructor(
    @InjectRepository(BalanceHidricoOrmEntity)
    private readonly repository: Repository<BalanceHidricoOrmEntity>,
  ) {}

  async buscarCultivo(cultivoId: number): Promise<CultivoDelBalance | null> {
    const cultivo = await this.repository.manager.findOne(CultivoOrmEntity, {
      where: { id: cultivoId },
    });
    if (!cultivo) return null;
    return {
      id: cultivo.id,
      nombre: cultivo.nombreCultivo,
      encargadoId: cultivo.encargadoId,
    };
  }

  async buscarPorCultivoYFecha(
    cultivoId: number,
    fecha: string,
  ): Promise<BalanceHidrico | null> {
    return (await this.repository.findOne({
      where: { cultivoId, fecha },
    })) as BalanceHidrico | null;
  }

  async buscarPorId(id: number): Promise<BalanceHidrico | null> {
    return (await this.repository.findOne({
      where: { id },
    })) as BalanceHidrico | null;
  }

  async crear(balance: Partial<BalanceHidrico>): Promise<BalanceHidrico> {
    const entity = this.repository.create(balance);
    return (await this.repository.save(entity)) as BalanceHidrico;
  }

  async actualizar(
    id: number,
    datos: Partial<BalanceHidrico>,
  ): Promise<BalanceHidrico> {
    await this.repository.update(id, datos);

    const actualizado = await this.buscarPorId(id);
    if (!actualizado) {
      throw new NotFoundException(`El balance con ID ${id} no existe`);
    }
    return actualizado;
  }

  async listarPorCultivo(
    cultivoId: number,
    desde: string,
  ): Promise<BalanceHidrico[]> {
    return (await this.repository.find({
      where: { cultivoId, fecha: MoreThanOrEqual(desde) },
      order: { fecha: "DESC" },
    })) as BalanceHidrico[];
  }
}
