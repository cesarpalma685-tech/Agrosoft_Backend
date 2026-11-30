import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { DataSource } from "typeorm";
import { UsuarioOrmEntity } from "../persistence/usuario.orm-entity";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";
import { ROLES_KEY } from "./roles.decorator";

/**
 * Guard global que aplica @Roles(...). Se ejecuta después de JwtAuthGuard.
 * El rol se consulta en la base (no se confía en el token) y la cuenta debe estar activa.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requeridos = this.reflector.getAllAndOverride<RolNombre[] | undefined>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!requeridos?.length) return true;

    const req = context.switchToHttp().getRequest<{ user?: { userId?: number | string } }>();
    const id = Number(req.user?.userId);
    const usuario = Number.isFinite(id)
      ? await this.dataSource.getRepository(UsuarioOrmEntity).findOne({ where: { id }, relations: { rol: true } })
      : null;

    if (!usuario || usuario.estado !== "activo" || !usuario.rol || !requeridos.includes(usuario.rol.nombre as RolNombre)) {
      throw new ForbiddenException("No tienes permiso para realizar esta acción");
    }
    return true;
  }
}
