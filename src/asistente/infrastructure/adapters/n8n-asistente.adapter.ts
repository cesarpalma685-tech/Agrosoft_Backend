import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AsistenteBotPort } from "../../application/ports/asistente-bot.port";

// Llama al webhook del flujo "Agrosoft Bot - App" de n8n.
// Variables de entorno:
//   N8N_ASISTENTE_URL   p. ej. https://<tu-ngrok>/webhook/agrosoft-asistente
//   N8N_ASISTENTE_CLAVE el valor de la credencial Header Auth del webhook (encabezado x-api-key)
// Si algo falla, la causa exacta queda en la consola del backend con la etiqueta [Asistente].
@Injectable()
export class N8nAsistenteAdapter extends AsistenteBotPort {
  private readonly logger = new Logger("Asistente");

  constructor(private readonly config: ConfigService) {
    super();
  }

  async preguntar(mensaje: string, usuarioId: number): Promise<string> {
    const url = this.config.get<string>("N8N_ASISTENTE_URL")?.trim();
    const clave = this.config.get<string>("N8N_ASISTENTE_CLAVE")?.trim();
    if (!url || !clave) {
      this.logger.error(
        `Falta configuración en el .env: N8N_ASISTENTE_URL ${url ? "ok" : "VACÍA"}, N8N_ASISTENTE_CLAVE ${clave ? "ok" : "VACÍA"}`,
      );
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
    } catch (e) {
      const err = e as Error & { cause?: { code?: string; message?: string } };
      const causa = err.cause?.code ?? err.cause?.message ?? "";
      this.logger.error(`No se pudo llamar a n8n (${url}): ${err.name}: ${err.message} ${causa}`.trim());
      throw new BadGatewayException("No se pudo conectar con el asistente");
    }

    if (!res.ok) {
      const cuerpo = (await res.text().catch(() => "")).slice(0, 300);
      const pista =
        res.status === 403 ? " -> la clave (N8N_ASISTENTE_CLAVE) no coincide con la credencial del webhook"
        : res.status === 404 ? " -> la URL no existe o el flujo de n8n no está activo"
        : "";
      this.logger.error(`n8n respondió ${res.status} en ${url}${pista}. Cuerpo: ${cuerpo}`);
      throw new BadGatewayException(`El asistente respondió con error ${res.status}`);
    }

    const datos = (await res.json().catch(() => null)) as { respuesta?: unknown } | null;
    if (typeof datos?.respuesta !== "string") {
      this.logger.warn(`n8n respondió sin el campo "respuesta": ${JSON.stringify(datos)?.slice(0, 300)}`);
      return "";
    }
    return datos.respuesta;
  }
}
