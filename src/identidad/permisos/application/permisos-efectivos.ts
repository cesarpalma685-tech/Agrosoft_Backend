import { DataSource } from "typeorm";
import { UsuarioOrmEntity } from "../../usuarios/infraestructure/persistence/usuario.orm-entity";
import { RolNombre } from "../../roles/domain/enums/rol-nombre.enum";
import { CATALOGO_PERMISOS } from "../domain/catalogo-permisos";

export interface PermisosEfectivos {
  rol: RolNombre;
  /** Claves "modulo.accion": las del rol (`rol_permisos`) más las propias del usuario (`usuario_permisos`). */
  permisos: Set<string>;
}

/** null si el usuario no existe o no está activo. El administrador recibe siempre todo el catálogo. */
export async function permisosEfectivos(dataSource: DataSource, usuarioId: number): Promise<PermisosEfectivos | null> {
  const usuario = await dataSource.getRepository(UsuarioOrmEntity).findOne({ where: { id: usuarioId }, relations: { rol: true } });
  if (!usuario || usuario.estado !== "activo" || !usuario.rol) return null;

  const rol = usuario.rol.nombre as RolNombre;
  if (rol === RolNombre.ADMINISTRADOR) return { rol, permisos: new Set(CATALOGO_PERMISOS.map((p) => p.clave)) };

  const filas: { clave: string }[] = await dataSource.query(
    `SELECT p.clave FROM rol_permisos rp JOIN permisos p ON p.id = rp."permisoId" WHERE rp."rolId" = $1
     UNION
     SELECT p.clave FROM usuario_permisos up JOIN permisos p ON p.id = up."permisoId" WHERE up."usuarioId" = $2`,
    [usuario.rol.id, usuario.id],
  );
  return { rol, permisos: new Set(filas.map((f) => f.clave)) };
}
