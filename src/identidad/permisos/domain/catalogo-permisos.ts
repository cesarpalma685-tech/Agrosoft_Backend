import { RolNombre } from "../../roles/domain/enums/rol-nombre.enum";

/**
 * Catálogo de permisos del sistema. Cada uno vive en la tabla `permisos` como (modulo, accion, clave),
 * con clave = "modulo.accion". Los endpoints los exigen con @Permiso("modulo.accion").
 */
export const MODULOS_PERMISOS = {
  usuarios: ["ver", "crear", "editar", "eliminar"],
  territorio: ["ver", "crear", "editar", "eliminar"],
  actividades: ["ver", "crear", "editar", "eliminar"],
  inventario: ["ver", "crear", "editar", "eliminar"],
  produccion: ["ver", "crear", "editar", "eliminar"],
  ventas: ["ver", "crear", "editar", "eliminar"],
  finanzas: ["ver", "crear", "definir_metas"],
  sensores: ["ver", "tipos", "gestionar"],
  wiki: ["ver", "crear", "editar", "eliminar"],
  fitosanitario: ["ver", "crear", "editar", "eliminar", "aprobar"],
  reportes: ["ver"],
} as const satisfies Record<string, readonly string[]>;

export type ModuloPermiso = keyof typeof MODULOS_PERMISOS;
type AccionDe<M extends ModuloPermiso> = (typeof MODULOS_PERMISOS)[M][number];
/** "ventas.crear", "fitosanitario.aprobar"… — un typo en @Permiso(...) no compila. */
export type ClavePermiso = { [M in ModuloPermiso]: `${M}.${AccionDe<M>}` }[ModuloPermiso];

export const CATALOGO_PERMISOS: { modulo: string; accion: string; clave: string }[] = Object.entries(MODULOS_PERMISOS).flatMap(
  ([modulo, acciones]) => acciones.map((accion) => ({ modulo, accion, clave: `${modulo}.${accion}` })),
);

const VER_TECNICO: ModuloPermiso[] = ["territorio", "actividades", "inventario", "produccion", "ventas", "sensores", "wiki", "fitosanitario", "reportes"];
const ESCRIBE_TECNICO: ModuloPermiso[] = ["territorio", "actividades", "inventario", "produccion", "ventas", "wiki", "fitosanitario"];
const VER_APRENDIZ: ModuloPermiso[] = ["territorio", "actividades", "inventario", "produccion", "sensores", "wiki", "fitosanitario"];

/**
 * Permisos con los que nace cada rol (refleja la tabla del frontend, lib/permissions.ts).
 * Solo se aplican al sembrar un permiso NUEVO; después el administrador puede cambiarlos en `rol_permisos`
 * y el sembrado no los pisa.
 */
export const PERMISOS_POR_DEFECTO: Record<RolNombre, string[]> = {
  [RolNombre.ADMINISTRADOR]: CATALOGO_PERMISOS.map((p) => p.clave),
  [RolNombre.ENCARGADO_TECNICO]: [
    ...VER_TECNICO.map((m) => `${m}.ver`),
    ...ESCRIBE_TECNICO.flatMap((m) => [`${m}.crear`, `${m}.editar`]),
    "sensores.tipos",
  ].filter((clave) => CATALOGO_PERMISOS.some((p) => p.clave === clave)), // finanzas no tiene "editar", etc.
  [RolNombre.APRENDIZ]: VER_APRENDIZ.map((m) => `${m}.ver`),
};
