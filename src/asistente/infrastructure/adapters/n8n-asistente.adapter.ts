import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { lookup as dnsLookup, LookupAddress, LookupOptions } from "dns";
import * as http from "http";
import * as https from "https";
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

    let res: { status: number; cuerpo: string };
    try {
      res = await enviarPost(url, clave, JSON.stringify({ mensaje, usuarioId }), 60000);
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      this.logger.error(`No se pudo llamar a n8n (${url}): ${err.code ?? err.name}: ${err.message}`);
      throw new BadGatewayException("No se pudo conectar con el asistente");
    }

    if (res.status < 200 || res.status >= 300) {
      const pista =
        res.status === 403 ? " -> la clave (N8N_ASISTENTE_CLAVE) no coincide con la credencial del webhook"
        : res.status === 404 ? " -> la URL no existe o el flujo de n8n no está activo"
        : "";
      this.logger.error(`n8n respondió ${res.status} en ${url}${pista}. Cuerpo: ${res.cuerpo.slice(0, 300)}`);
      throw new BadGatewayException(`El asistente respondió con error ${res.status}`);
    }

    let datos: { respuesta?: unknown } | null = null;
    try {
      datos = JSON.parse(res.cuerpo) as { respuesta?: unknown };
    } catch {
      datos = null;
    }
    if (typeof datos?.respuesta !== "string") {
      this.logger.warn(`n8n respondió sin el campo "respuesta": ${res.cuerpo.slice(0, 300)}`);
      return "";
    }
    return datos.respuesta;
  }
}

type Callback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

/**
 * Resolución de nombres tolerante: algunas redes/DNS fallan al pedir la dirección IPv4 (ENOTFOUND)
 * aunque la IPv6 funcione. Si la búsqueda normal falla, se reintenta pidiendo solo IPv6 y luego solo IPv4.
 */
function lookupTolerante(hostname: string, options: LookupOptions, callback: Callback): void {
  const intentos: LookupOptions[] = [options, { ...options, family: 6 }, { ...options, family: 4 }];
  const intentar = (i: number, ultimoError: NodeJS.ErrnoException | null): void => {
    if (i >= intentos.length) {
      callback(ultimoError, options.all ? [] : "", undefined);
      return;
    }
    dnsLookup(hostname, intentos[i], (err, address, family) => {
      if (err) return intentar(i + 1, err);
      callback(null, address as string | LookupAddress[], family);
    });
  };
  intentar(0, null);
}

function enviarPost(
  url: string,
  clave: string,
  cuerpo: string,
  timeoutMs: number,
): Promise<{ status: number; cuerpo: string }> {
  return new Promise((resolve, reject) => {
    const destino = new URL(url);
    const cliente = destino.protocol === "https:" ? https : http;
    const req = cliente.request(
      destino,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(cuerpo),
          "x-api-key": clave,
        },
        lookup: lookupTolerante as never,
        timeout: timeoutMs,
      },
      (res) => {
        const partes: Buffer[] = [];
        res.on("data", (p: Buffer) => partes.push(p));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString("utf8") }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(Object.assign(new Error("n8n tardó más de 60 s"), { code: "ETIMEDOUT" })));
    req.on("error", reject);
    req.end(cuerpo);
  });
}
