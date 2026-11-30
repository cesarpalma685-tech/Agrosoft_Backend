/**
 * Categorías que el usuario puede activar o desactivar en Configuración.
 * Cada tipo de notificación pertenece a una categoría; un tipo que no figure aquí siempre se entrega.
 */
export interface CategoriaNotificacion {
  clave: string;
  titulo: string;
  descripcion: string;
  tipos: string[];
}

export const CATEGORIAS_NOTIFICACION: CategoriaNotificacion[] = [
  {
    clave: "sensores",
    titulo: "Alertas de sensores",
    descripcion: "Cuando una lectura sale del rango óptimo",
    tipos: ["alerta_sensor"],
  },
  {
    clave: "fitosanitario",
    titulo: "Control fitosanitario",
    descripcion: "Contingencias nuevas y aprobación de tratamientos",
    tipos: ["contingencia_fitosanitaria", "tratamiento_pendiente", "tratamiento_aprobado", "tratamiento_rechazado"],
  },
  {
    clave: "inventario",
    titulo: "Inventario",
    descripcion: "Stock bajo, insumos agotados y reservas vencidas",
    tipos: ["stock_bajo", "reserva_vencida"],
  },
  {
    clave: "actividades",
    titulo: "Actividades",
    descripcion: "Actividades asignadas, próximas y vencidas",
    tipos: ["actividad_asignada", "actividad_proxima", "actividad_vencida"],
  },
  {
    clave: "ventas",
    titulo: "Facturas",
    descripcion: "Facturas por vencer o vencidas sin pagar",
    tipos: ["factura_por_vencer", "factura_vencida"],
  },
  {
    clave: "produccion",
    titulo: "Cultivos y cosechas",
    descripcion: "Cultivos próximos a su fecha de finalización",
    tipos: ["cosecha_proxima"],
  },

  {
    clave: "riego",
    titulo: "Riego",
    descripcion: "Riegos recomendados pendientes de aprobación",
    tipos: ["riego_pendiente"],
  },
];

export const CLAVES_CATEGORIAS = CATEGORIAS_NOTIFICACION.map((c) => c.clave);

/** Categoría a la que pertenece un tipo de notificación, o null si no se puede desactivar. */
export const categoriaDeTipo = (tipo?: string | null): string | null =>
  CATEGORIAS_NOTIFICACION.find((c) => tipo && c.tipos.includes(tipo))?.clave ?? null;
