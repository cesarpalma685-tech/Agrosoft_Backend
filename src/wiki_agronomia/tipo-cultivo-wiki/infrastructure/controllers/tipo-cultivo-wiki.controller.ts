import { Permiso } from "../../../../identidad/usuarios/infraestructure/security/permiso.decorator";
import { Body, Controller, Get, Post } from "@nestjs/common";
import { CrearTipoCultivoWikiUseCase } from "../../application/use-cases/crear-tipo-cultivo-wiki.use-case";
import { ListarTipoCultivoWikiUseCase } from "../../application/use-cases/listar-tipo-cultivo-wiki.use-case";
import { CrearTipoCultivoWikiDto } from "../../application/dto/crear-tipo-cultivo-wiki.dto";

@Controller("tipos-cultivos-wiki")
export class TipoCultivoWikiController {
  constructor(
    private readonly crearTipoCultivoWikiUseCase: CrearTipoCultivoWikiUseCase,
    private readonly listarTipoCultivoWikiUseCase: ListarTipoCultivoWikiUseCase,
  ) {}

  @Permiso("wiki.crear")
  @Post()
  async crear(@Body() dto: CrearTipoCultivoWikiDto) {
    return await this.crearTipoCultivoWikiUseCase.execute(dto);
  }

  @Permiso("wiki.ver")
  @Get()
  async listar() {
    return await this.listarTipoCultivoWikiUseCase.execute();
  }
}
