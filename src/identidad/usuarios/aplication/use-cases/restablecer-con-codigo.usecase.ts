import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { EmailCodeRepository } from "../../../mail-codes/aplication/ports/mail-codes.repository";
import { USUARIO_REPOSITORY, UsuarioRepository } from "../ports/usuario.repository";
import { hashCodigoCorreo } from "../codigo-correo";
import {
  MAX_INTENTOS_CODIGO_RECUPERACION,
  TIPO_RECUPERACION,
  TIPO_RECUPERACION_CODIGO,
} from "./solicitar-recuperacion.usecase";

const CODIGO_INVALIDO = "El código no es válido o ya venció. Solicita uno nuevo.";
const DEMASIADOS_INTENTOS = "Demasiados intentos fallidos. Solicita un código nuevo.";

/**
 * Restablecer la contraseña con el código de 6 caracteres del correo (Agrosoft Escritorio).
 * La web sigue usando el enlace (RestablecerPasswordUseCase); al usar uno, el otro de la misma solicitud se anula.
 */
@Injectable()
export class RestablecerConCodigoUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: UsuarioRepository,
    private readonly mailCodeRepo: EmailCodeRepository,
  ) {}

  async ejecutar(correo: string, codigo: string, passwordNueva: string): Promise<{ mensaje: string }> {
    const usuario = await this.usuarioRepo.buscarPorCorreo(correo.trim().toLowerCase());
    // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados
    if (!usuario || usuario.id === null) throw new BadRequestException([CODIGO_INVALIDO]);

    const registro = await this.mailCodeRepo.buscarUltimo(usuario.id, TIPO_RECUPERACION_CODIGO);
    if (!registro || registro.usedAt || registro.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException([CODIGO_INVALIDO]);
    }
    if (registro.intentos >= MAX_INTENTOS_CODIGO_RECUPERACION) {
      throw new BadRequestException([DEMASIADOS_INTENTOS]);
    }

    if (registro.code !== hashCodigoCorreo(usuario.id, codigo)) {
      registro.intentos += 1;
      await this.mailCodeRepo.actualizar(registro);
      const restantes = MAX_INTENTOS_CODIGO_RECUPERACION - registro.intentos;
      throw new BadRequestException([
        restantes > 0 ? `Código incorrecto. Te quedan ${restantes} intento(s).` : DEMASIADOS_INTENTOS,
      ]);
    }

    usuario.passwordHash = await bcrypt.hash(passwordNueva, 10);
    usuario.passwordActualizadoAt = new Date();
    await this.usuarioRepo.actualizar(usuario);

    const ahora = new Date();
    registro.usedAt = ahora;
    await this.mailCodeRepo.actualizar(registro);
    // El enlace de la misma solicitud ya no sirve
    const enlace = await this.mailCodeRepo.buscarUltimo(usuario.id, TIPO_RECUPERACION);
    if (enlace && !enlace.usedAt) {
      enlace.usedAt = ahora;
      await this.mailCodeRepo.actualizar(enlace);
    }

    return { mensaje: "Contraseña restablecida correctamente" };
  }
}
