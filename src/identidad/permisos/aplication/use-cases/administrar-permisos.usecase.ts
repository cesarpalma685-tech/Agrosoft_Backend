import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource, EntityManager, In } from "typeorm";
import { PermisoOrmEntity } from "../../infraestructure/persistence/permiso.orm-entity";
import { RolOrmEntity } from "../../../roles/infraestructure/persistence/rol.orm-entity";
import { RolPermisoOrmEntity } from "../../../rol-permisos/infraestructure/persistence/rol_permisos.orm-entity";
import { UsuarioPermisoOrmEntity } from "../../../usuarios-permisos/infraestructure/persistence/usuario_permisos.orm-entity";
import { UsuarioOrmEntity } from "../../../usuarios/infraestructure/persistence/usuario.orm-entity";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";

/** Administración de `rol_permisos` y `usuario_permisos` desde la pantalla de casillas (solo administrador). */
@Injectable()
export class AdministrarPermisosUseCase {
  constructor(private readonly dataSource: DataSource) {}

  /** Todos los permisos y, por rol, cuáles tiene marcados. */
  async matriz() {
    const permisos = await this.dataSource.getRepository(PermisoOrmEntity).find({ order: { id: "ASC" } });
    const roles = await this.dataSource.getRepository(RolOrmEntity).find({ order: { id: "ASC" } });
    const filas = await this.dataSource.getRepository(RolPermisoOrmEntity).find();
    const clavePorId = new Map(permisos.map((p) => [p.id, p.clave]));

    return {
      permisos: permisos.map(({ id, modulo, accion, clave }) => ({ id, modulo, accion, clave })),
      roles: roles.map((r) => ({
        id: r.id,
        nombre: r.nombre,
        // El administrador siempre tiene todo: no se edita para que nadie pueda dejarlo sin acceso.
        editable: r.nombre !== RolNombre.ADMINISTRADOR,
        permisos: filas.filter((f) => f.rolId === r.id).map((f) => clavePorId.get(f.permisoId)).filter((c): c is string => Boolean(c)),
      })),
    };
  }

  async reemplazarRol(rolId: number, claves: string[]) {
    const rol = await this.dataSource.getRepository(RolOrmEntity).findOne({ where: { id: rolId } });
    if (!rol) throw new NotFoundException("El rol no existe");
    if (rol.nombre === RolNombre.ADMINISTRADOR) throw new BadRequestException("El administrador siempre tiene todos los permisos y no se modifica");

    await this.dataSource.transaction(async (m) => {
      const permisos = await this.resolver(m, claves);
      await m.delete(RolPermisoOrmEntity, { rolId });
      if (permisos.length > 0) await m.save(RolPermisoOrmEntity, permisos.map((p) => m.create(RolPermisoOrmEntity, { rolId, permisoId: p.id })));
    });
    return { ok: true };
  }

  /** Lo que el usuario tiene por su rol y lo que se le dio a él en particular. */
  async deUsuario(usuarioId: number) {
    const usuario = await this.usuario(usuarioId);
    const delRol: { clave: string }[] = await this.dataSource.query(
      `SELECT p.clave FROM rol_permisos rp JOIN permisos p ON p.id = rp."permisoId" WHERE rp."rolId" = $1`,
      [usuario.rol?.id ?? 0],
    );
    const propios: { clave: string }[] = await this.dataSource.query(
      `SELECT p.clave FROM usuario_permisos up JOIN permisos p ON p.id = up."permisoId" WHERE up."usuarioId" = $1`,
      [usuarioId],
    );
    return {
      usuario: { id: usuario.id, nombre: usuario.nombre, apellido: usuario.apellido, rol: usuario.rol?.nombre ?? null },
      delRol: delRol.map((f) => f.clave),
      propios: propios.map((f) => f.clave),
    };
  }

  async reemplazarUsuario(usuarioId: number, claves: string[]) {
    const usuario = await this.usuario(usuarioId);
    if (usuario.rol?.nombre === RolNombre.ADMINISTRADOR) throw new BadRequestException("El administrador ya tiene todos los permisos");

    await this.dataSource.transaction(async (m) => {
      const permisos = await this.resolver(m, claves);
      await m.delete(UsuarioPermisoOrmEntity, { usuarioId });
      if (permisos.length > 0) await m.save(UsuarioPermisoOrmEntity, permisos.map((p) => m.create(UsuarioPermisoOrmEntity, { usuarioId, permisoId: p.id })));
    });
    return { ok: true };
  }

  private async usuario(id: number) {
    const u = await this.dataSource.getRepository(UsuarioOrmEntity).findOne({ where: { id }, relations: { rol: true } });
    if (!u) throw new NotFoundException("El usuario no existe");
    return u;
  }

  /**
   * Convierte claves en permisos. Rechaza las que no existen y completa con «modulo.ver»:
   * un permiso de crear, editar… sin poder ver el módulo no tiene sentido.
   */
  private async resolver(m: EntityManager, claves: string[]): Promise<PermisoOrmEntity[]> {
    const pedidas = [...new Set(claves)];
    const existentes = await m.find(PermisoOrmEntity, { where: { clave: In(pedidas) } });
    const desconocidas = pedidas.filter((c) => !existentes.some((p) => p.clave === c));
    if (desconocidas.length > 0) throw new BadRequestException(`Permisos no válidos: ${desconocidas.join(", ")}`);

    const verFaltantes = [...new Set(existentes.map((p) => `${p.modulo}.ver`))].filter((v) => !pedidas.includes(v));
    const ver = verFaltantes.length > 0 ? await m.find(PermisoOrmEntity, { where: { clave: In(verFaltantes) } }) : [];
    return [...existentes, ...ver];
  }
}
