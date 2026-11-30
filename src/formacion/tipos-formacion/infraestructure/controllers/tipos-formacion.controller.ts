import { Permiso } from "../../../../identidad/usuarios/infraestructure/security/permiso.decorator";
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from "@nestjs/common";

import { CrearTipoFormacionUseCase } from "../../aplication/use-cases/crear-tipo-formacion.usecase";
import { ActualizarTipoFormacionUseCase } from "../../aplication/use-cases/actualizar-tipo-formacion.usecase";
import { EliminarTipoFormacionUseCase } from "../../aplication/use-cases/eliminar-tipo-formacion.usecase";
import { CreateTipoFormacionDto } from "../../aplication/dto/create-tipo-formacion.dto";
import { UpdateTipoFormacionDto } from "../../aplication/dto/update-tipo-formacion.dto";

@Controller("tipos-formacion")
export class TiposFormacionController {
  constructor(
    private readonly crearTipo: CrearTipoFormacionUseCase,
    private readonly actualizarTipo: ActualizarTipoFormacionUseCase,
    private readonly eliminarTipo: EliminarTipoFormacionUseCase,
  ) {}

  @Permiso("usuarios.crear")
  @Post()
  create(@Body() dto: CreateTipoFormacionDto) {
    return this.crearTipo.ejecutar(dto);
  }

  @Permiso("usuarios.editar")
  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateTipoFormacionDto,
  ) {
    return this.actualizarTipo.ejecutar(id, dto);
  }

  @Permiso("usuarios.eliminar")
  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.eliminarTipo.ejecutar(id);
  }
}
