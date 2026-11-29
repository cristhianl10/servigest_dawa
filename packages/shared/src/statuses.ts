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

export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD)[number];

export const ESTADOS_TERMINALES: readonly EstadoSolicitud[] = ['CERRADA', 'CANCELADA'];
