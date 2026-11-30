import { SetMetadata } from "@nestjs/common";
import { ClavePermiso } from "../../../permisos/domain/catalogo-permisos";

export const PERMISOS_KEY = "permisos";

/**
 * Exige que el usuario tenga TODOS los permisos indicados (los de su rol en `rol_permisos`
 * más los que se le dieron a él en `usuario_permisos`). El administrador siempre pasa.
 */
export const Permiso = (...claves: ClavePermiso[]) => SetMetadata(PERMISOS_KEY, claves);
