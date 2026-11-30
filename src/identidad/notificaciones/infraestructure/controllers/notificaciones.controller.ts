import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";

import { CrearNotificacionUseCase } from "../../aplication/use-cases/crear-notificaciones.usecase";
import { ActualizarNotificacionUseCase } from "../../aplication/use-cases/actualizar-notificaciones.usecase";
import { MisNotificacionesUseCase } from "../../aplication/use-cases/mis-notificaciones.usecase";
import { PreferenciasNotificacionUseCase } from "../../aplication/use-cases/preferencias-notificacion.usecase";
import { GuardarPreferenciasDto } from "../../aplication/dto/guardar-preferencias.dto";

import { CreateNotificacionDto } from "../../aplication/dto/create-notificaciones.dto";
import { UpdateNotificacionDto } from "../../aplication/dto/update-notificaciones.dto";
import { Roles } from "../../../usuarios/infraestructure/security/roles.decorator";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";

type ReqUsuario = { user: { userId: number | string } };

@Controller("notificaciones")
export class NotificacionesController {
  constructor(
    private readonly crearNotificacion: CrearNotificacionUseCase,
    private readonly actualizarNotificacion: ActualizarNotificacionUseCase,
    private readonly mis: MisNotificacionesUseCase,
    private readonly preferenciasUseCase: PreferenciasNotificacionUseCase,
  ) {}

  // ── Del usuario autenticado (el token dice de quién son) ──
  // Las rutas fijas van antes que ":id" para que no se confundan con un id.

  @Get()
  listar(@Req() req: ReqUsuario, @Query("limite") limite?: string) {
    return this.mis.listar(Number(req.user.userId), Number(limite) || 50);
  }

  @Get("conteo")
  conteo(@Req() req: ReqUsuario) {
    return this.mis.contarNoLeidas(Number(req.user.userId));
  }

  @Get("preferencias")
  preferencias(@Req() req: ReqUsuario) {
    return this.preferenciasUseCase.obtener(Number(req.user.userId));
  }

  @Put("preferencias")
  guardarPreferencias(@Req() req: ReqUsuario, @Body() dto: GuardarPreferenciasDto) {
    return this.preferenciasUseCase.guardar(Number(req.user.userId), dto.desactivadas);
  }

  @Patch("leer-todas")
  leerTodas(@Req() req: ReqUsuario) {
    return this.mis.marcarTodasLeidas(Number(req.user.userId));
  }

  @Patch(":id/leida")
  leida(@Param("id", ParseIntPipe) id: number, @Req() req: ReqUsuario) {
    return this.mis.marcarLeida(id, Number(req.user.userId));
  }

  @Delete(":id")
  @HttpCode(204)
  eliminar(@Param("id", ParseIntPipe) id: number, @Req() req: ReqUsuario) {
    return this.mis.eliminar(id, Number(req.user.userId));
  }

  // ── Administración: crear o editar notificaciones de cualquier usuario ──

  @Roles(RolNombre.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CreateNotificacionDto) {
    return this.crearNotificacion.ejecutar(dto);
  }

  @Roles(RolNombre.ADMINISTRADOR)
  @Patch(":id")
  actualizar(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateNotificacionDto) {
    return this.actualizarNotificacion.ejecutar(id, dto);
  }
}
