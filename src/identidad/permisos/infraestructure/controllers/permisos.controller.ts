import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Req,
} from "@nestjs/common";
import { DataSource } from "typeorm";
import { PermisoOrmEntity } from "../persistence/permiso.orm-entity";
import { permisosEfectivos } from "../../application/permisos-efectivos";
import { Roles } from "../../../usuarios/infraestructure/security/roles.decorator";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";

import { CrearPermisoUseCase } from "../../aplication/use-cases/crear-permiso.usecase";
import { ActualizarPermisoUseCase } from "../../aplication/use-cases/actualizar-permiso.usecase";
import { EliminarPermisoUseCase } from "../../aplication/use-cases/eliminar-permiso.usecase";

import { AdministrarPermisosUseCase } from "../../aplication/use-cases/administrar-permisos.usecase";
import { ReemplazarPermisosDto } from "../../aplication/dto/reemplazar-permisos.dto";
import { CreatePermisoDto } from "../../aplication/dto/create-permiso.dto";
import { UpdatePermisoDto } from "../../aplication/dto/update-permiso.dto";

@Controller("permisos")
export class PermisosController {
  constructor(
    private readonly crearPermiso: CrearPermisoUseCase,
    private readonly actualizarPermiso: ActualizarPermisoUseCase,
    private readonly eliminarPermiso: EliminarPermisoUseCase,
    private readonly administrar: AdministrarPermisosUseCase,
    private readonly dataSource: DataSource,
  ) {}

  /** Los permisos del usuario autenticado (rol + propios): el frontend los usa para mostrar u ocultar acciones. */
  @Get("mios")
  async mios(@Req() req: { user: { userId: number | string } }) {
    const efectivos = await permisosEfectivos(this.dataSource, Number(req.user.userId));
    if (!efectivos) throw new ForbiddenException("Tu cuenta no está activa");
    return { rol: efectivos.rol, permisos: [...efectivos.permisos].sort() };
  }

  // Administrar el catálogo y las asignaciones es exclusivo del administrador: si no, cualquiera podría darse permisos.
  // ── Pantalla de casillas (Usuarios → Permisos) ──
  // Las rutas fijas van antes que ":id" para que no se confundan con un id.

  @Roles(RolNombre.ADMINISTRADOR)
  @Get("matriz")
  matriz() {
    return this.administrar.matriz();
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Put("roles/:rolId")
  reemplazarRol(@Param("rolId", ParseIntPipe) rolId: number, @Body() dto: ReemplazarPermisosDto) {
    return this.administrar.reemplazarRol(rolId, dto.claves);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Get("usuarios/:usuarioId")
  deUsuario(@Param("usuarioId", ParseIntPipe) usuarioId: number) {
    return this.administrar.deUsuario(usuarioId);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Put("usuarios/:usuarioId")
  reemplazarUsuario(@Param("usuarioId", ParseIntPipe) usuarioId: number, @Body() dto: ReemplazarPermisosDto) {
    return this.administrar.reemplazarUsuario(usuarioId, dto.claves);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Get()
  listar() {
    return this.dataSource.getRepository(PermisoOrmEntity).find({ order: { modulo: "ASC", accion: "ASC" } });
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CreatePermisoDto) {
    return this.crearPermiso.ejecutar(dto);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Patch(":id")
  actualizar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePermisoDto,
  ) {
    return this.actualizarPermiso.ejecutar(id, dto);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Delete(":id")
  eliminar(@Param("id", ParseIntPipe) id: number) {
    return this.eliminarPermiso.ejecutar(id);
  }
}
