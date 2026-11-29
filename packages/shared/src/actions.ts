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

export type AccionTransicion = (typeof ACCIONES_TRANSICION)[number];
