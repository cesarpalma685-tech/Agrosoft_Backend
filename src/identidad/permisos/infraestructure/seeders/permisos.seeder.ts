import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { PermisoOrmEntity } from "../persistence/permiso.orm-entity";
import { RolOrmEntity } from "../../../roles/infraestructure/persistence/rol.orm-entity";
import { RolPermisoOrmEntity } from "../../../rol-permisos/infraestructure/persistence/rol_permisos.orm-entity";
import { RolesSeeder } from "../../../roles/infraestructure/seeders/roles.seeder";
import { CATALOGO_PERMISOS, PERMISOS_POR_DEFECTO } from "../../domain/catalogo-permisos";

/**
 * Carga el catálogo en `permisos` y asigna a cada rol sus permisos iniciales en `rol_permisos`.
 * Es idempotente y NO pisa cambios: los permisos por defecto solo se asignan a permisos recién creados,
 * así lo que el administrador quite o agregue después a un rol se respeta.
 */
@Injectable()
export class PermisosSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(PermisosSeeder.name);

  constructor(
    @InjectRepository(PermisoOrmEntity) private readonly permisos: Repository<PermisoOrmEntity>,
    @InjectRepository(RolOrmEntity) private readonly roles: Repository<RolOrmEntity>,
    @InjectRepository(RolPermisoOrmEntity) private readonly rolPermisos: Repository<RolPermisoOrmEntity>,
    private readonly rolesSeeder: RolesSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.sembrar();
    } catch (e: any) {
      this.logger.error(`No se pudieron sembrar los permisos: ${e?.message ?? e}`);
    }
  }

  async sembrar(): Promise<void> {
    await this.rolesSeeder.sembrar(); // los roles deben existir antes (el orden entre módulos no está garantizado)

    const existentes = new Set((await this.permisos.find({ select: { clave: true } })).map((p) => p.clave));
    const nuevos = CATALOGO_PERMISOS.filter((p) => !existentes.has(p.clave));
    if (nuevos.length === 0) return;

    const creados = await this.permisos.save(nuevos.map((p) => this.permisos.create(p)));
    const idPorClave = new Map(creados.map((p) => [p.clave, p.id]));

    const roles = await this.roles.find({ where: { nombre: In(Object.keys(PERMISOS_POR_DEFECTO)) } });
    const filas = roles.flatMap((rol) =>
      (PERMISOS_POR_DEFECTO[rol.nombre as keyof typeof PERMISOS_POR_DEFECTO] ?? [])
        .filter((clave) => idPorClave.has(clave))
        .map((clave) => this.rolPermisos.create({ rolId: rol.id, permisoId: idPorClave.get(clave)! })),
    );
    await this.rolPermisos.save(filas);
    this.logger.log(`Permisos sembrados: ${creados.length} nuevos, ${filas.length} asignaciones a roles`);
  }
}
