import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { Permiso } from "../../../../identidad/usuarios/infraestructure/security/permiso.decorator";
import { JwtAuthGuard } from "../../../../identidad/usuarios/infraestructure/security/jwt-auth.guard";
import { TareaCalendarioService } from "../../application/tarea-calendario.service";
import { ActualizarTareaCalendarioDto, CrearTareaCalendarioDto } from "../../application/dto/tarea-calendario.dto";

/** Tareas creadas en el Calendario. Usan los mismos permisos que las actividades. */
@Controller("tareas-calendario")
export class TareaCalendarioController {
  constructor(private readonly servicio: TareaCalendarioService) {}

  @Permiso("actividades.ver")
  @Get()
  listar() {
    return this.servicio.listar();
  }

  @Permiso("actividades.ver")
  @Get(":id")
  obtener(@Param("id", ParseIntPipe) id: number) {
    return this.servicio.obtener(id);
  }

  // PROTEGIDO: el token dice quién creó la tarea
  @UseGuards(JwtAuthGuard)
  @Permiso("actividades.crear")
  @Post()
  crear(@Body() dto: CrearTareaCalendarioDto, @Req() req: { user: { userId: number | string } }) {
    return this.servicio.crear(dto, Number(req.user.userId));
  }

  @UseGuards(JwtAuthGuard)
  @Permiso("actividades.editar")
  @Patch(":id")
  actualizar(@Param("id", ParseIntPipe) id: number, @Body() dto: ActualizarTareaCalendarioDto) {
    return this.servicio.actualizar(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Permiso("actividades.eliminar")
  @Delete(":id")
  eliminar(@Param("id", ParseIntPipe) id: number) {
    return this.servicio.eliminar(id);
  }
}
