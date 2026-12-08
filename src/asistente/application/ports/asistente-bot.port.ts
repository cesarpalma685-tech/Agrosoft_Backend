// Puerto hacia el bot que responde (hoy, el flujo "Agrosoft Bot - App" de n8n).
export abstract class AsistenteBotPort {
  abstract preguntar(mensaje: string, usuarioId: number): Promise<string>;
}
