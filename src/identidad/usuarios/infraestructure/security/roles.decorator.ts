import { SetMetadata } from "@nestjs/common";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";

export const ROLES_KEY = "roles";

/** Restringe un endpoint (o un controlador) a los roles indicados. Sin @Roles, basta con estar autenticado. */
export const Roles = (...roles: RolNombre[]) => SetMetadata(ROLES_KEY, roles);
