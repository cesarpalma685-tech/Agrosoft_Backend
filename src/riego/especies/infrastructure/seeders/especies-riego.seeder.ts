import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EspecieRiegoOrmEntity } from "../persistence/especie-riego.orm-entity";
import { ESPECIES_FAO56 } from "./datos-fao56";

/**
 * Siembra las especies FAO-56 al arrancar. Solo crea las que no existen (por nombre, incluso borradas):
 * nunca pisa lo que editó el administrador ni revive lo que borró.
 */
@Injectable()
export class EspeciesRiegoSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(EspeciesRiegoSeeder.name);

  constructor(
    @InjectRepository(EspecieRiegoOrmEntity)
    private readonly especies: Repository<EspecieRiegoOrmEntity>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.sembrar();
    } catch (e) {
      this.logger.error(
        `No se pudieron sembrar las especies de riego (¿falta correr la migración?): ${(e as Error).message}`,
      );
    }
  }

  async sembrar(): Promise<void> {
    const existentes = await this.especies.find({
      withDeleted: true,
      select: { id: true, nombre: true },
    });
    const nombres = new Set(existentes.map((e) => e.nombre.toLowerCase()));
    const nuevas = ESPECIES_FAO56.filter(
      (e) => !nombres.has(String(e.nombre).toLowerCase()),
    );
    if (!nuevas.length) return;
    await this.especies.save(nuevas.map((e) => this.especies.create(e)));
    this.logger.log(`Especies de riego FAO-56 sembradas: ${nuevas.length}`);
  }
}
