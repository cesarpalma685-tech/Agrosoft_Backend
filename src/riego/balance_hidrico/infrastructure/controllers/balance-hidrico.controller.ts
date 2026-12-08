import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from "@nestjs/common";

import { Public } from "../../../../identidad/usuarios/infraestructure/security/public.decorator";
import { Permiso } from "../../../../identidad/usuarios/infraestructure/security/permiso.decorator";

import { GuardarBalanceHidricoUseCase } from "../../application/use-cases/guardar-balance-hidrico.use-case";
import { ListarBalanceHidricoUseCase } from "../../application/use-cases/listar-balance-hidrico.use-case";
import { ActualizarEstadoBalanceUseCase } from "../../application/use-cases/actualizar-estado-balance.use-case";
import { GuardarBalanceHidricoDto } from "../../application/dto/guardar-balance-hidrico.dto";
import { ActualizarEstadoBalanceDto } from "../../application/dto/actualizar-estado-balance.dto";

@Controller("riego/balance")
export class BalanceHidricoController {
  constructor(
    private readonly guardarBalance: GuardarBalanceHidricoUseCase,
    private readonly listarBalance: ListarBalanceHidricoUseCase,
    private readonly actualizarEstado: ActualizarEstadoBalanceUseCase,
  ) {}

  // Entrada para n8n. Usa la misma clave de dispositivos que /sensor-lecturas (encabezado x-api-key).
  @Public()
  @Post()
  async guardar(
    @Body() dto: GuardarBalanceHidricoDto,
    @Headers("x-api-key") clave?: string,
  ) {
    const requerida = process.env.IOT_API_KEY;
    if (requerida && clave !== requerida) {
      throw new UnauthorizedException("Clave de dispositivo inválida");
    }
    return await this.guardarBalance.execute(dto);
  }

  // Para la app: GET /riego/balance?cultivoId=3&dias=30
  @Permiso("produccion.ver")
  @Get()
  async listar(
    @Query("cultivoId", ParseIntPipe) cultivoId: number,
    @Query("dias", new DefaultValuePipe(30), ParseIntPipe) dias: number,
  ) {
    return await this.listarBalance.execute(cultivoId, dias);
  }

  // El agricultor aprueba, omite o marca como aplicado un riego propuesto.
  @Permiso("produccion.editar")
  @Patch(":id/estado")
  async cambiarEstado(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: ActualizarEstadoBalanceDto,
  ) {
    return await this.actualizarEstado.execute(id, dto.estado);
  }
}
