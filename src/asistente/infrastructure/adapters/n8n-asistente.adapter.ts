import { BadGatewayException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { AsistenteBotPort } from "../../application/ports/asistente-bot.port";

// Llama al webhook del flujo "Agrosoft Bot - App" de n8n.
// Variables de entorno:
//   N8N_ASISTENTE_URL   p. ej. http://localhost:5678/webhook/agrosoft-asistente
//   N8N_ASISTENTE_CLAVE el valor de la credencial Header Auth del webhook (encabezado x-api-key)
@Injectable()
export class N8nAsistenteAdapter extends AsistenteBotPort {
  async preguntar(mensaje: string, usuarioId: number): Promise<string> {
    const url = process.env.N8N_ASISTENTE_URL;
    const clave = process.env.N8N_ASISTENTE_CLAVE;
    if (!url || !clave) {
      throw new ServiceUnavailableException("El asistente no está configurado en el servidor");
    }

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": clave },
        body: JSON.stringify({ mensaje, usuarioId }),
        signal: AbortSignal.timeout(60000),
      });
    } catch {
      throw new BadGatewayException("No se pudo conectar con el asistente");
    }
    if (!res.ok) throw new BadGatewayException(`El asistente respondió con error ${res.status}`);

    const datos = (await res.json().catch(() => null)) as { respuesta?: unknown } | null;
    return typeof datos?.respuesta === "string" ? datos.respuesta : "";
  }
}
