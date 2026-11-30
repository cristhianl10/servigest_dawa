/**
 * Constante ESTADOS_SOLICITUD de configuración de statuses.
 */
export const ESTADOS_SOLICITUD = [
  'REGISTRADA',
  'APROBADA',
  'ASIGNADA',
  'EN_PROCESO',
  'PENDIENTE_INFO',
  'RESUELTA',
  'CERRADA',
  'CANCELADA',
] as const;

/**
 * Define el tipo EstadoSolicitud para statuses.
 */
export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD)[number];

/**
 * Constante ESTADOS_TERMINALES de configuración de statuses.
 */
export const ESTADOS_TERMINALES: readonly EstadoSolicitud[] = ['CERRADA', 'CANCELADA'];
