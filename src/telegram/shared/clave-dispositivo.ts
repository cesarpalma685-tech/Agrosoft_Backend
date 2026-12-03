import { UnauthorizedException } from "@nestjs/common";

/**
 * Verifica la clave que usan n8n y los dispositivos (encabezado x-api-key).
 * Estas rutas cambian datos sin sesión de usuario, así que sin IOT_API_KEY configurada se rechazan.
 */
export function validarClaveDispositivo(clave?: string): void {
  const requerida = process.env.IOT_API_KEY;
  if (!requerida || clave !== requerida) {
    throw new UnauthorizedException("Clave de dispositivo inválida");
  }
}
