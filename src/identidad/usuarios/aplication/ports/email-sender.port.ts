export const EMAIL_SENDER_PORT = "EMAIL_SENDER_PORT";

export interface EmailSenderPort {
  /** Enlace para la web y, opcionalmente, el código corto para Agrosoft Escritorio en el mismo correo. */
  enviarEnlaceRecuperacion(
    destinatario: string,
    enlace: string,
    codigo?: { codigo: string; minutosVigencia: number },
  ): Promise<void>;
  /** Envía el código de 6 caracteres con el que la persona confirma su correo. */
  enviarCodigoVerificacion(destinatario: string, codigo: string, minutosVigencia: number): Promise<void>;
}
