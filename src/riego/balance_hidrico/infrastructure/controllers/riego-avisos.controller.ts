import { Body, Controller, Headers, HttpCode, Post } from "@nestjs/common";
import { Public } from "../../../../identidad/usuarios/infraestructure/security/public.decorator";
import { validarClaveDispositivo } from "../../../../telegram/shared/clave-dispositivo";
import { NotificadorService } from "../../../../identidad/notificaciones/aplication/notificador.service";
import { RolNombre } from "../../../../identidad/roles/domain/enums/rol-nombre.enum";
import { AvisoRiegoDto } from "../../application/dto/aviso-riego.dto";

/**
 * POST /riego/avisos (n8n, con x-api-key): deja una notificación en la app a los administradores.
 * Lo usa el flujo de riego para avisar errores del cálculo y cultivos sin especie.
 * El tipo «aviso_riego» no pertenece a ninguna categoría, así que no se puede desactivar.
 */
@Public()
@Controller("riego/avisos")
export class RiegoAvisosController {
  constructor(private readonly notificador: NotificadorService) {}

  @Post()
  @HttpCode(202)
  async avisar(
    @Body() dto: AvisoRiegoDto,
    @Headers("x-api-key") clave?: string,
  ) {
    validarClaveDispositivo(clave);
    await this.notificador.aRoles([RolNombre.ADMINISTRADOR], {
      titulo: dto.titulo,
      mensaje: dto.mensaje,
      tipo: "aviso_riego",
      clave: dto.clave,
    });
    return { recibido: true };
  }
}
