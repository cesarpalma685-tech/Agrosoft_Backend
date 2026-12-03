// Las entidades importan con rutas «src/...» que Jest no resuelve: aquí no hacen falta.
jest.mock("../../sensores/infrastructure/persistence/sensores.orm-entity", () => ({ SensorOrmEntity: class {} }));
jest.mock("../../iot_global_config/infrastructure/persistence/iot_global_config.orm-entity", () => ({ IotGlobalConfigPersistence: class {} }));
jest.mock("./monitoreo.service", () => ({ MonitoreoIotService: class {} }));

import { PuenteMqttService, valorPara, valoresDelMensaje } from "./puente-mqtt.service";
import { MonitoreoIotService } from "./monitoreo.service";

describe("valoresDelMensaje", () => {
  it("un número es la lectura del sensor de ese tópico", () => {
    expect(valoresDelMensaje("agrosoft/estacion1/temperatura", " 23,4 ")).toEqual([{ topicos: ["agrosoft/estacion1/temperatura"], valor: 23.4 }]);
  });

  it("el JSON de la estación da una lectura por clave numérica e ignora nulos y textos", () => {
    const valores = valoresDelMensaje(
      "agrosoft/estacion1/datos",
      '{"temperatura":null,"humedad":61.5,"suelo":1800,"fecha":"2026-12-04T10:00:00","rssi":-60}',
    );
    expect(valores).toEqual([
      { topicos: ["agrosoft/estacion1/humedad", "agrosoft/estacion1/datos/humedad"], valor: 61.5 },
      { topicos: ["agrosoft/estacion1/suelo", "agrosoft/estacion1/datos/suelo"], valor: 1800 },
      { topicos: ["agrosoft/estacion1/rssi", "agrosoft/estacion1/datos/rssi"], valor: -60 },
    ]);
  });

  it("«online» / «offline» del tópico de estado no son lecturas", () => {
    expect(valoresDelMensaje("agrosoft/estacion1/estado", "online")).toEqual([]);
  });
});

describe("PuenteMqttService", () => {
  const armar = () => {
    const monitoreo = { registrarLectura: jest.fn().mockResolvedValue({}) } as unknown as MonitoreoIotService;
    const puente = new PuenteMqttService({} as never, {} as never, monitoreo);
    puente.usarSensores([
      { id: 1, topic: "agrosoft/estacion1/temperatura", configId: 1, min: 18, max: 30 },
      { id: 2, topic: "agrosoft/estacion1/humedad", configId: null, min: 40, max: 80 },
      { id: 3, topic: "otra/estacion/temperatura", configId: 2, min: 0, max: 50 },
    ]);
    return { puente, registrar: monitoreo.registrarLectura as jest.Mock };
  };

  it("escucha la carpeta de cada sensor y el prefijo de la configuración", () => {
    const { puente } = armar();
    expect(puente.topicosDe({ id: 1, topic_prefix: "agrosoft/" })).toEqual(["agrosoft/#", "agrosoft/estacion1/#"]);
    expect(puente.topicosDe({ id: 2, topic_prefix: "" })).toEqual(["agrosoft/estacion1/#", "otra/estacion/#"]);
  });

  it("guarda el JSON de la estación en los sensores de los tópicos hermanos de su configuración", async () => {
    const { puente, registrar } = armar();

    const guardados = await puente.procesarMensaje("agrosoft/estacion1/datos", '{"temperatura":24.1,"humedad":61}', 1, 0);

    expect(guardados).toEqual([1, 2]);
    expect(registrar).toHaveBeenCalledWith({ sensor_id: 1, valor: 24.1, observaciones: "MQTT" });
  });

  it("guarda como máximo una lectura por minuto, salvo que cambie la condición", async () => {
    const { puente, registrar } = armar();

    await puente.procesarMensaje("agrosoft/estacion1/temperatura", "24", 1, 0);
    await puente.procesarMensaje("agrosoft/estacion1/temperatura", "25", 1, 2_500);
    expect(registrar).toHaveBeenCalledTimes(1);

    await puente.procesarMensaje("agrosoft/estacion1/temperatura", "31", 1, 5_000);
    expect(registrar).toHaveBeenCalledTimes(2);

    await puente.procesarMensaje("agrosoft/estacion1/temperatura", "31.2", 1, 66_000);
    expect(registrar).toHaveBeenCalledTimes(3);
  });

  it("no mezcla sensores de otra configuración", async () => {
    const { puente, registrar } = armar();

    expect(await puente.procesarMensaje("otra/estacion/temperatura", "20", 1, 0)).toEqual([]);
    expect(registrar).not.toHaveBeenCalled();
  });

  it("si una lectura falla, las demás se guardan", async () => {
    const { puente, registrar } = armar();
    registrar.mockRejectedValueOnce(new Error("El sensor está inactivo"));

    expect(await puente.procesarMensaje("agrosoft/estacion1/datos", '{"temperatura":24,"humedad":60}', 1, 0)).toEqual([2]);
  });
});

describe("valorPara", () => {
  it("el tópico del sensor recibe su número o la clave del JSON de la estación", () => {
    expect(valorPara("agrosoft/estacion1/temperatura", "agrosoft/estacion1/temperatura", "24.5")).toEqual({ valor: 24.5 });
    expect(valorPara("agrosoft/estacion1/humedad", "agrosoft/estacion1/datos", '{"humedad":61}')).toEqual({ valor: 61 });
    expect(valorPara("agrosoft/estacion1/humedad", "agrosoft/estacion1/datos", '{"suelo":10}')).toBeNull();
    expect(valorPara("agrosoft/estacion1/temperatura", "otra/estacion/temperatura", "20")).toBeNull();
  });
});

describe("PuenteMqttService: estado y escuchar", () => {
  const armar = () => {
    const monitoreo = { registrarLectura: jest.fn().mockResolvedValue({}) } as unknown as MonitoreoIotService;
    const puente = new PuenteMqttService({} as never, {} as never, monitoreo);
    puente.usarSensores([
      { id: 1, topic: "agrosoft/estacion1/temperatura", configId: 1, min: 18, max: 30 },
      { id: 2, topic: "agrosoft/estacion1/humedad", configId: 1, min: 40, max: 80 },
    ]);
    return puente;
  };

  it("sin cliente para la configuración, el estado es desconectado", () => {
    const estado = armar().estado(1);
    expect(estado).toMatchObject({ conectado: false, mensajes_ultimo_minuto: 0, ultimo_mensaje: null, sensores_escuchando: 0, sensores_total: 2 });
  });

  it("cuenta los sensores con mensajes de los últimos 2 minutos", async () => {
    const puente = armar();
    const ahora = Date.now();
    await puente.procesarMensaje("agrosoft/estacion1/datos", '{"temperatura":24}', 1, ahora - 10_000);
    expect(puente.estado(1, ahora).sensores_escuchando).toBe(1);
    expect(puente.estado(1, ahora + 200_000).sensores_escuchando).toBe(0);
  });

  it("escuchar devuelve el último mensaje reciente del tópico (también desde el JSON de la estación)", async () => {
    const puente = armar();
    const entrada = { mensajes: [] as number[], ultimoMensaje: undefined as number | undefined };
    puente.registrarLlegada(entrada, "agrosoft/estacion1/datos", '{"temperatura":24.1,"humedad":60}', Date.now());

    const r = await puente.escuchar("agrosoft/estacion1/humedad", 1000);

    expect(r).toMatchObject({ recibido: true, topico: "agrosoft/estacion1/datos", valor: 60 });
    expect(entrada.mensajes).toHaveLength(1);
  });

  it("escuchar sin broker conectado responde sin esperar", async () => {
    const r = await armar().escuchar("agrosoft/estacion1/temperatura", 5000);
    expect(r.recibido).toBe(false);
    expect(r.motivo).toContain("no está conectado");
  });
});
