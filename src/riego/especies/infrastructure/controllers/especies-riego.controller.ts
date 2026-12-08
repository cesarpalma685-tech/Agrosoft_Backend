import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { Permiso } from "../../../../identidad/usuarios/infraestructure/security/permiso.decorator";
import { EspeciesRiegoService } from "../../application/especies-riego.service";
import {
  ActualizarEspecieRiegoDto,
  CrearEspecieRiegoDto,
} from "../../application/dto/especie-riego.dto";

/**
 * Especies con sus datos de riego (FAO-56). La lista alimenta el campo «Especie» del formulario de cultivos
 * y el cálculo de riego de n8n. Se administran con los permisos de la wiki agronómica.
 */
@Controller("riego/especies")
export class EspeciesRiegoController {
  constructor(private readonly especies: EspeciesRiegoService) {}

  @Permiso("wiki.ver")
  @Get()
  listar() {
    return this.especies.listar();
  }

  /** GET /riego/especies/reconocer?texto=Café castillo → especie sugerida (o null). */
  @Permiso("wiki.ver")
  @Get("reconocer")
  reconocer(@Query("texto") texto = "") {
    return this.especies.reconocer(texto);
  }

  @Permiso("wiki.ver")
  @Get(":id")
  obtener(@Param("id", ParseIntPipe) id: number) {
    return this.especies.obtener(id);
  }

  @Permiso("wiki.crear")
  @Post()
  crear(@Body() dto: CrearEspecieRiegoDto) {
    return this.especies.crear(dto);
  }

  @Permiso("wiki.editar")
  @Patch(":id")
  actualizar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: ActualizarEspecieRiegoDto,
  ) {
    return this.especies.actualizar(id, dto);
  }

  @Permiso("wiki.eliminar")
  @Delete(":id")
  eliminar(@Param("id", ParseIntPipe) id: number) {
    return this.especies.eliminar(id);
  }
}
