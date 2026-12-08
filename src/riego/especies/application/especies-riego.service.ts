import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EspecieRiegoOrmEntity } from "../infrastructure/persistence/especie-riego.orm-entity";
import {
  ActualizarEspecieRiegoDto,
  CrearEspecieRiegoDto,
} from "./dto/especie-riego.dto";
import { reconocerEspecie } from "../domain/reconocer-especie";

@Injectable()
export class EspeciesRiegoService {
  constructor(
    @InjectRepository(EspecieRiegoOrmEntity)
    private readonly repo: Repository<EspecieRiegoOrmEntity>,
  ) {}

  listar() {
    return this.repo.find({ order: { nombre: "ASC" } });
  }

  async obtener(id: number) {
    const especie = await this.repo.findOne({ where: { id } });
    if (!especie)
      throw new NotFoundException(`La especie con ID ${id} no existe`);
    return especie;
  }

  /** Para el formulario de cultivos: sugiere la especie a partir del nombre que escribió el usuario. */
  async reconocer(texto: string) {
    return reconocerEspecie(texto, await this.listar());
  }

  async crear(dto: CrearEspecieRiegoDto) {
    await this.validarNombreLibre(dto.nombre);
    const especie = this.repo.create(this.limpiar({ ...dto }));
    return this.repo.save(especie);
  }

  async actualizar(id: number, dto: ActualizarEspecieRiegoDto) {
    const actual = await this.obtener(id);
    if (
      dto.nombre &&
      dto.nombre.trim().toLowerCase() !== actual.nombre.toLowerCase()
    ) {
      await this.validarNombreLibre(dto.nombre);
    }
    const combinado = this.limpiar({ ...actual, ...dto });
    if (!combinado.perenne) {
      const faltan = [
        "diasInicial",
        "diasDesarrollo",
        "diasMedia",
        "diasFinal",
      ].filter(
        (k) => !(((combinado as Record<string, unknown>)[k] as number) > 0),
      );
      if (faltan.length)
        throw new BadRequestException(
          `Un cultivo de ciclo necesita la duración de sus 4 etapas (${faltan.join(", ")})`,
        );
    }
    await this.repo.save(combinado);
    return this.obtener(id);
  }

  async eliminar(id: number) {
    await this.obtener(id);
    await this.repo.softDelete(id);
    return { eliminado: true };
  }

  private async validarNombreLibre(nombre: string) {
    const existe = await this.repo
      .createQueryBuilder("e")
      .withDeleted()
      .where("lower(e.nombre) = lower(:nombre)", { nombre: nombre.trim() })
      .getOne();
    if (existe)
      throw new ConflictException(
        `Ya existe una especie llamada «${existe.nombre}»`,
      );
  }

  /** Los perennes no usan etapas; los nombres y alias se guardan sin espacios sobrantes. */
  private limpiar<T extends Partial<EspecieRiegoOrmEntity>>(e: T): T {
    if (e.nombre) e.nombre = e.nombre.trim();
    if (e.alias !== undefined)
      e.alias = String(e.alias ?? "")
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
        .join(", ");
    if (e.perenne)
      Object.assign(e, {
        diasInicial: null,
        diasDesarrollo: null,
        diasMedia: null,
        diasFinal: null,
      });
    return e;
  }
}
