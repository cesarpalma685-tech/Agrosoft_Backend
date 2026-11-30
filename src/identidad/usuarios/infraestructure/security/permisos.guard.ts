import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { DataSource } from "typeorm";
import { permisosEfectivos } from "../../../permisos/application/permisos-efectivos";
import { PERMISOS_KEY } from "./permiso.decorator";

/**
 * Guard global que aplica @Permiso(...). Se ejecuta después de JwtAuthGuard.
 * Consulta la base en cada petición (rol, estado y permisos), así un cambio en
 * `rol_permisos` o `usuario_permisos` rige de inmediato, sin volver a iniciar sesión.
 */
@Injectable()
export class PermisosGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requeridos = this.reflector.getAllAndOverride<string[] | undefined>(PERMISOS_KEY, [context.getHandler(), context.getClass()]);
    if (!requeridos?.length) return true;

    const req = context.switchToHttp().getRequest<{ user?: { userId?: number | string } }>();
    const id = Number(req.user?.userId);
    const efectivos = Number.isFinite(id) ? await permisosEfectivos(this.dataSource, id) : null;
    if (!efectivos || !requeridos.every((clave) => efectivos.permisos.has(clave))) {
      throw new ForbiddenException("No tienes permiso para realizar esta acción");
    }
    return true;
  }
}
