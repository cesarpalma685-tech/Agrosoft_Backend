import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { connect, IClientOptions, MqttClient } from "mqtt";
import { randomBytes } from "crypto";
import { Repository } from "typeorm";
import { SensorOrmEntity } from "../../sensores/infrastructure/persistence/sensores.orm-entity";
import { IotGlobalConfigPersistence } from "../../iot_global_config/infrastructure/persistence/iot_global_config.orm-entity";
import { MonitoreoIotService } from "./monitoreo.service";
import { descifrar } from "./utils/cifrado";

/** Sensor activo por MQTT, como lo usa el puente. */
export interface SensorMqtt {
  id: number;
  topic: string;
  configId: number | null;
  min: number | null;
  max: number | null;
}

/** Valor leído de un mensaje y los tópicos de sensor a los que puede pertenecer. */
export interface ValorMqtt {
  topicos: string[];
  valor: number;
}

const numero = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.trim().replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const sinBarraFinal = (t: string) => t.trim().replace(/\/+$/, "");
const padre = (t: string) => (t.includes("/") ? t.slice(0, t.lastIndexOf("/")) : "");

/**
 * Valores de un mensaje MQTT:
 * - un número («23.4») es la lectura del sensor de ese tópico;
 * - un objeto JSON ({"temperatura":23.4,"suelo":1800,...}, como lo publica la estación en «<tema>/datos») da una
 *   lectura por clave numérica, para el sensor del tópico hermano «<tema>/temperatura» o del hijo «<tema>/datos/temperatura».
 * Los valores nulos o no numéricos se ignoran (por ejemplo, el DHT22 sin lectura envía null).
 */
export function valoresDelMensaje(topico: string, carga: string): ValorMqtt[] {
  const texto = carga.trim();
  const directo = numero(texto);
  if (directo !== null) return [{ topicos: [topico], valor: directo }];

  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return [];
  }
  if (datos === null || typeof datos !== "object" || Array.isArray(datos)) return [];

  const base = padre(topico);
  return Object.entries(datos as Record<string, unknown>).flatMap(([clave, v]) => {
    const valor = numero(v);
    if (valor === null) return [];
    return [{ topicos: [base ? `${base}/${clave}` : clave, `${topico}/${clave}`], valor }];
  });
}

/** Estado del puente con el broker de una configuración (panel «Estado del broker»). */
export interface EstadoPuente {
  conectado: boolean;
  broker: string | null;
  mensajes_ultimo_minuto: number;
  ultimo_mensaje: string | null;
  sensores_escuchando: number;
  sensores_total: number;
  error: string | null;
}

/** Mensaje recibido al «Escuchar tópico» del registro de sensores. */
export interface MensajeEscuchado {
  recibido: boolean;
  topico: string | null;
  mensaje: string | null;
  valor: number | null;
  fecha: string | null;
  motivo: string | null;
}

/** Un sensor cuenta como «escuchando» si llegó un mensaje para él en estos milisegundos. */
const VENTANA_ESCUCHANDO_MS = 120_000;
/** «Escuchar tópico» acepta un mensaje ya recibido si tiene como máximo esta antigüedad. */
const VENTANA_RECIENTE_MS = 30_000;
const MAX_RECIENTES = 300;

/** Valor que un mensaje (de cualquier tópico) trae para el tópico de un sensor; null si no le corresponde. */
export function valorPara(topicoSensor: string, topico: string, carga: string): { valor: number | null } | null {
  const t = sinBarraFinal(topicoSensor);
  const real = sinBarraFinal(topico);
  if (real === t) return { valor: numero(carga.trim()) };
  const v = valoresDelMensaje(real, carga).find((x) => x.topicos.includes(t));
  return v ? { valor: v.valor } : null;
}

const condicionDe = (valor: number, min: number | null, max: number | null) =>
  max !== null && valor > max ? "Exceso" : min !== null && valor < min ? "Déficit" : "Normal";

/**
 * Puente MQTT → lecturas (RF10.4). Se suscribe al broker de cada configuración activa de «Conexión de sensores»
 * (iot_global_config, protocolo MQTT) y guarda las lecturas de los sensores MQTT activos con la lógica de siempre
 * (MonitoreoIotService.registrarLectura: último valor, alerta y aviso).
 *
 * - Suscripción: «<prefijo>/#» si la configuración tiene prefijo y «<carpeta del tópico>/#» de cada sensor.
 * - Para no llenar la base de datos (la estación publica cada 2,5 s), cada sensor guarda como máximo una lectura cada
 *   IOT_MQTT_INTERVALO_SEG segundos (60 por defecto), salvo que cambie su condición (Normal / Exceso / Déficit):
 *   entonces se guarda de inmediato para que la alerta no espere.
 * - La hora de la lectura es la de llegada al servidor (el reloj de la placa no trae zona horaria).
 * - Cada minuto se releen las configuraciones y los sensores: cambios en la pantalla se aplican sin reiniciar.
 * - IOT_MQTT_DESACTIVADO=1 lo apaga (por ejemplo, en pruebas).
 */
interface ClienteMqtt {
  firma: string;
  url: string;
  cliente: MqttClient;
  suscritos: Set<string>;
  ultimoError?: string;
  mensajes: number[];
  ultimoMensaje?: number;
}

@Injectable()
export class PuenteMqttService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger("PuenteMqtt");
  private readonly clientes = new Map<number, ClienteMqtt>();
  /** Última llegada de un mensaje para cada sensor (aunque no se guarde por el intervalo). */
  private readonly vistos = new Map<number, number>();
  /** Último mensaje de cada tópico, para «Escuchar tópico». */
  private readonly recientes = new Map<string, { mensaje: string; fecha: number }>();
  private readonly esperas = new Set<(topico: string, mensaje: string, fecha: number) => void>();
  private sensores: SensorMqtt[] = [];
  private readonly ultimas = new Map<number, { fecha: number; condicion: string }>();
  private temporizador?: NodeJS.Timeout;
  private readonly intervaloMs = Math.max(0, Number(process.env.IOT_MQTT_INTERVALO_SEG ?? 60)) * 1000;

  constructor(
    @InjectRepository(IotGlobalConfigPersistence) private readonly configs: Repository<IotGlobalConfigPersistence>,
    @InjectRepository(SensorOrmEntity) private readonly sensoresRepo: Repository<SensorOrmEntity>,
    private readonly monitoreo: MonitoreoIotService,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.IOT_MQTT_DESACTIVADO === "1") {
      this.logger.log("Puente MQTT desactivado (IOT_MQTT_DESACTIVADO=1)");
      return;
    }
    await this.sincronizar();
    this.temporizador = setInterval(() => void this.sincronizar(), 60_000);
  }

  onModuleDestroy() {
    if (this.temporizador) clearInterval(this.temporizador);
    for (const { cliente } of this.clientes.values()) cliente.end(true);
    this.clientes.clear();
  }

  /** Relee sensores y configuraciones: conecta, reconecta o desconecta según lo guardado. */
  async sincronizar() {
    try {
      this.sensores = (await this.sensoresRepo.find({ where: { activo: true, protocolo: "MQTT" } }))
        .filter((s) => !!s.mqtt_topic?.trim())
        .map((s) => ({
          id: s.id,
          topic: sinBarraFinal(s.mqtt_topic!),
          configId: s.global_config_id ?? null,
          min: s.valor_minimo_sensor == null ? null : Number(s.valor_minimo_sensor),
          max: s.valor_maximo_sensor == null ? null : Number(s.valor_maximo_sensor),
        }));

      const activas = (await this.configs.find()).filter((c) => c.activo && c.protocol === "MQTT" && c.broker?.trim());
      for (const [id, actual] of this.clientes) {
        if (!activas.some((c) => c.id === id)) {
          actual.cliente.end(true);
          this.clientes.delete(id);
          this.logger.log(`Configuración ${id} desactivada: desconectado del broker`);
        }
      }
      for (const config of activas) this.conectar(config);
    } catch (e) {
      this.logger.error(`No se pudo sincronizar el puente MQTT: ${(e as Error).message}`);
    }
  }

  /** Tópicos a escuchar con una configuración. */
  topicosDe(config: Pick<IotGlobalConfigPersistence, "id" | "topic_prefix">): string[] {
    const topicos = new Set<string>();
    const prefijo = sinBarraFinal(config.topic_prefix ?? "");
    if (prefijo) topicos.add(`${prefijo}/#`);
    for (const s of this.sensores.filter((x) => x.configId === null || x.configId === config.id)) {
      const carpeta = padre(s.topic);
      topicos.add(carpeta ? `${carpeta}/#` : s.topic);
    }
    return [...topicos];
  }

  private conectar(config: IotGlobalConfigPersistence) {
    const firma = JSON.stringify([config.broker, config.port, config.username, config.password]);
    const existente = this.clientes.get(config.id);
    if (existente && existente.firma !== firma) {
      existente.cliente.end(true);
      this.clientes.delete(config.id);
    }

    const deseados = this.topicosDe(config);
    const actual = this.clientes.get(config.id);
    if (actual) {
      this.actualizarSuscripciones(actual, deseados);
      return;
    }

    const broker = config.broker.trim();
    const url = broker.includes("://") ? broker : `${[8883, 8884].includes(config.port) ? "mqtts" : "mqtt"}://${broker}:${config.port}`;
    let password: string | undefined;
    if (config.password) {
      try {
        password = descifrar(config.password);
      } catch {
        this.logger.error(`No se pudo descifrar la contraseña de la configuración ${config.id}: vuelve a guardarla en Conexión de sensores`);
      }
    }
    const opciones: IClientOptions = {
      clientId: `agrosoft-backend-${randomBytes(4).toString("hex")}`,
      username: config.username?.trim() || undefined,
      password,
      reconnectPeriod: 10_000,
      connectTimeout: 10_000,
      clean: true,
    };

    const cliente = connect(url, opciones);
    const entrada: ClienteMqtt = { firma, url, cliente, suscritos: new Set<string>(), mensajes: [] };
    this.clientes.set(config.id, entrada);

    cliente.on("connect", () => {
      entrada.ultimoError = undefined;
      entrada.suscritos.clear();
      this.logger.log(`Conectado a ${url} (configuración «${config.name}»)`);
      this.actualizarSuscripciones(entrada, this.topicosDe(config));
    });
    cliente.on("error", (e) => {
      // Un broker caído reintenta cada 10 s: el mismo error se informa una sola vez.
      if (entrada.ultimoError !== e.message) this.logger.warn(`Broker ${url}: ${e.message}`);
      entrada.ultimoError = e.message;
    });
    cliente.on("message", (topico, carga) => {
      const mensaje = carga.toString("utf8");
      this.registrarLlegada(entrada, topico, mensaje, Date.now());
      void this.procesarMensaje(topico, mensaje, config.id);
    });
  }

  /** Cuenta el mensaje, lo guarda como el último de su tópico y avisa a quien esté escuchando. */
  registrarLlegada(entrada: Pick<ClienteMqtt, "mensajes" | "ultimoMensaje">, topico: string, mensaje: string, ahora: number) {
    entrada.mensajes.push(ahora);
    while (entrada.mensajes.length && ahora - entrada.mensajes[0] > 60_000) entrada.mensajes.shift();
    entrada.ultimoMensaje = ahora;
    const t = sinBarraFinal(topico);
    this.recientes.delete(t);
    this.recientes.set(t, { mensaje, fecha: ahora });
    if (this.recientes.size > MAX_RECIENTES) this.recientes.delete(this.recientes.keys().next().value!);
    for (const avisar of [...this.esperas]) avisar(t, mensaje, ahora);
  }

  /** Estado de la conexión con el broker de una configuración. */
  estado(configId: number, ahora = Date.now()): EstadoPuente {
    const entrada = this.clientes.get(configId);
    const sensores = this.sensores.filter((s) => s.configId === null || s.configId === configId);
    const mensajes = entrada ? entrada.mensajes.filter((m) => ahora - m <= 60_000).length : 0;
    return {
      conectado: !!entrada?.cliente.connected,
      broker: entrada?.url ?? null,
      mensajes_ultimo_minuto: mensajes,
      ultimo_mensaje: entrada?.ultimoMensaje ? new Date(entrada.ultimoMensaje).toISOString() : null,
      sensores_escuchando: sensores.filter((s) => ahora - (this.vistos.get(s.id) ?? -Infinity) <= VENTANA_ESCUCHANDO_MS).length,
      sensores_total: sensores.length,
      error: entrada?.cliente.connected ? null : (entrada?.ultimoError ?? (entrada ? null : "La configuración no está activa o no es MQTT")),
    };
  }

  /**
   * «Escuchar tópico»: devuelve el último mensaje de ese tópico si llegó hace menos de 30 s; si no, espera el siguiente
   * hasta esperaMs. Sirve el JSON de la estación: para «<tema>/temperatura» vale un mensaje de «<tema>/datos» con esa clave.
   */
  async escuchar(topico: string, esperaMs: number): Promise<MensajeEscuchado> {
    const t = sinBarraFinal(topico);
    const resultado = (real: string, mensaje: string, fecha: number, valor: number | null): MensajeEscuchado => ({
      recibido: true, topico: real, mensaje, valor, fecha: new Date(fecha).toISOString(), motivo: null,
    });

    const ahora = Date.now();
    const previos = [...this.recientes.entries()].reverse();
    for (const [real, { mensaje, fecha }] of previos) {
      if (ahora - fecha > VENTANA_RECIENTE_MS) continue;
      const v = valorPara(t, real, mensaje);
      if (v) return resultado(real, mensaje, fecha, v.valor);
    }

    const conectados = [...this.clientes.values()].filter((c) => c.cliente.connected);
    if (!conectados.length) {
      return { recibido: false, topico: t, mensaje: null, valor: null, fecha: null, motivo: "El servidor no está conectado al broker. Revisa la conexión de sensores." };
    }

    // Para un tópico fuera de lo que ya se escucha, se suscribe a su carpeta solo mientras espera.
    const carpeta = padre(t) ? `${padre(t)}/#` : t;
    const temporales = conectados.filter((c) => !c.suscritos.has(carpeta));
    temporales.forEach((c) => c.cliente.subscribe(carpeta, { qos: 0 }));

    try {
      return await new Promise<MensajeEscuchado>((resolver) => {
        const fin = setTimeout(() => {
          this.esperas.delete(avisar);
          resolver({ recibido: false, topico: t, mensaje: null, valor: null, fecha: null, motivo: "No llegó ningún mensaje a ese tópico." });
        }, Math.max(0, esperaMs));
        const avisar = (real: string, mensaje: string, fecha: number) => {
          const v = valorPara(t, real, mensaje);
          if (!v) return;
          clearTimeout(fin);
          this.esperas.delete(avisar);
          resolver(resultado(real, mensaje, fecha, v.valor));
        };
        this.esperas.add(avisar);
      });
    } finally {
      temporales.forEach((c) => {
        if (!c.suscritos.has(carpeta)) c.cliente.unsubscribe(carpeta);
      });
    }
  }

  private actualizarSuscripciones(entrada: { cliente: MqttClient; suscritos: Set<string> }, deseados: string[]) {
    if (!entrada.cliente.connected) return;
    const nuevos = deseados.filter((t) => !entrada.suscritos.has(t));
    const sobran = [...entrada.suscritos].filter((t) => !deseados.includes(t));
    if (nuevos.length) {
      entrada.cliente.subscribe(nuevos, { qos: 0 }, (e) => {
        if (e) this.logger.warn(`No se pudo suscribir a ${nuevos.join(", ")}: ${e.message}`);
        else this.logger.log(`Escuchando ${nuevos.join(", ")}`);
      });
      nuevos.forEach((t) => entrada.suscritos.add(t));
    }
    if (sobran.length) {
      entrada.cliente.unsubscribe(sobran);
      sobran.forEach((t) => entrada.suscritos.delete(t));
    }
  }

  /** Guarda las lecturas de un mensaje (pública para las pruebas). Devuelve los ids de los sensores guardados. */
  async procesarMensaje(topico: string, carga: string, configId: number, ahora = Date.now()): Promise<number[]> {
    const guardados: number[] = [];
    for (const { topicos, valor } of valoresDelMensaje(sinBarraFinal(topico), carga)) {
      const sensores = this.sensores.filter((s) => topicos.includes(s.topic) && (s.configId === null || s.configId === configId));
      for (const sensor of sensores) {
        this.vistos.set(sensor.id, ahora);
        const condicion = condicionDe(valor, sensor.min, sensor.max);
        const ultima = this.ultimas.get(sensor.id);
        if (ultima && ahora - ultima.fecha < this.intervaloMs && ultima.condicion === condicion) continue;
        try {
          await this.monitoreo.registrarLectura({ sensor_id: sensor.id, valor, observaciones: "MQTT" });
          this.ultimas.set(sensor.id, { fecha: ahora, condicion });
          guardados.push(sensor.id);
        } catch (e) {
          this.logger.warn(`Lectura de ${topico} para el sensor ${sensor.id} no guardada: ${(e as Error).message}`);
        }
      }
    }
    return guardados;
  }

  /** Para las pruebas: carga los sensores sin pasar por la base de datos. */
  usarSensores(sensores: SensorMqtt[]) {
    this.sensores = sensores;
  }
}
