/**
 * Constante ACCIONES_TRANSICION de configuración de actions.
 */
export const ACCIONES_TRANSICION = [
  'aprobar',
  'cancelar',
  'asignar',
  'iniciar',
  'solicitar_info',
  'reanudar',
  'resolver',
  'cerrar',
  'reabrir_trabajo',
  'reapertura',
] as const;

/**
 * Define el tipo AccionTransicion para actions.
 */
export type AccionTransicion = (typeof ACCIONES_TRANSICION)[number];
