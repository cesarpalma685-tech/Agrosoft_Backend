import { Inject, Injectable, Logger } from "@nestjs/common";
import * as crypto from "crypto";
import { EmailCodeRepository } from "../../../mail-codes/aplication/ports/mail-codes.repository";
import { EmailCode } from "../../../mail-codes/domain/entities/mail-codes.entity";
import { USUARIO_REPOSITORY, UsuarioRepository } from "../ports/usuario.repository";
import { EMAIL_SENDER_PORT, EmailSenderPort } from "../ports/email-sender.port";
import { generarCodigoCorreo, hashCodigoCorreo } from "../codigo-correo";

export const TIPO_RECUPERACION = "recuperacion_password";
/** Código de 6 caracteres del mismo correo, para restablecer desde Agrosoft Escritorio. */
export const TIPO_RECUPERACION_CODIGO = "recuperacion_codigo";
export const MINUTOS_CODIGO_RECUPERACION = 10;
export const MAX_INTENTOS_CODIGO_RECUPERACION = 5;
export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const MENSAJE = "Si el correo está registrado, recibirás un enlace de recuperación.";

@Injectable()
export class SolicitarRecuperacionUseCase {
  private readonly logger = new Logger(SolicitarRecuperacionUseCase.name);

  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: UsuarioRepository,
    private readonly mailCodeRepo: EmailCodeRepository,
    @Inject(EMAIL_SENDER_PORT)
    private readonly emailSender: EmailSenderPort,
  ) {}

  async ejecutar(correo: string): Promise<{ mensaje: string }> {
    const usuario = await this.usuarioRepo.buscarPorCorreo(correo);

    // Misma respuesta exista o no el correo, para no revelar qué cuentas existen
    if (!usuario || usuario.id === null) return { mensaje: MENSAJE };

    const token = crypto.randomBytes(32).toString("hex");
    const expiraEn = new Date(Date.now() + 30 * 60 * 1000);

    // En BD solo se guarda el hash: quien lea la tabla no puede usar el enlace
    await this.mailCodeRepo.crear(
      new EmailCode(null, usuario.id, TIPO_RECUPERACION, hashToken(token), expiraEn),
    );

    // Mismo correo: el enlace (web) y un código corto (escritorio)
    const codigo = generarCodigoCorreo();
    await this.mailCodeRepo.crear(
      new EmailCode(
        null,
        usuario.id,
        TIPO_RECUPERACION_CODIGO,
        hashCodigoCorreo(usuario.id, codigo),
        new Date(Date.now() + MINUTOS_CODIGO_RECUPERACION * 60 * 1000),
      ),
    );

    const urlFrontend = process.env.FRONTEND_URL || "http://localhost:5173";
    const enlace = `${urlFrontend}/restablecer-password?token=${token}`;

    try {
      await this.emailSender.enviarEnlaceRecuperacion(usuario.correo, enlace, {
        codigo,
        minutosVigencia: MINUTOS_CODIGO_RECUPERACION,
      });
    } catch (error) {
      // No se propaga: un error distinto revelaría que el correo existe
      this.logger.error(`No se pudo enviar el correo a ${usuario.correo}`, error as Error);
    }

    return { mensaje: MENSAJE };
  }
}
