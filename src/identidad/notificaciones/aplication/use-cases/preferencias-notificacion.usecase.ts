import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CATEGORIAS_NOTIFICACION, CLAVES_CATEGORIAS } from "../../domain/categorias-notificacion";
import { PreferenciaNotificacionOrmEntity } from "../../infraestructure/persistence/preferencia-notificacion.orm-entity";

@Injectable()
export class PreferenciasNotificacionUseCase {
  constructor(
    @InjectRepository(PreferenciaNotificacionOrmEntity)
    private readonly repo: Repository<PreferenciaNotificacionOrmEntity>,
  ) {}

  async obtener(usuarioId: number) {
    const fila = await this.repo.findOne({ where: { usuarioId } });
    const apagadas = new Set(fila?.desactivadas ?? []);
    return CATEGORIAS_NOTIFICACION.map(({ clave, titulo, descripcion }) => ({ clave, titulo, descripcion, activa: !apagadas.has(clave) }));
  }

  async guardar(usuarioId: number, desactivadas: string[]) {
    const desconocidas = desactivadas.filter((c) => !CLAVES_CATEGORIAS.includes(c));
    if (desconocidas.length > 0) throw new BadRequestException(`Categorías no válidas: ${desconocidas.join(", ")}`);
    await this.repo.save({ usuarioId, desactivadas });
    return this.obtener(usuarioId);
  }
}
