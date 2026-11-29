import { z } from 'zod';

export const TIPOS_NOTIFICACION = [
  'SOLICITUD_REGISTRADA',
  'ASIGNACION',
  'CAMBIO_ESTADO',
  'INFO_REQUERIDA',
  'CIERRE',
  'REAPERTURA',
] as const;

export type TipoNotificacion = (typeof TIPOS_NOTIFICACION)[number];

export const esquemaEventoNotificacion = z.object({
  id: z.string(),
  type: z.enum(TIPOS_NOTIFICACION),
  title: z.string(),
  body: z.string(),
  requestId: z.string().nullable().optional(),
  createdAt: z.string(),
});

export type EventoNotificacion = z.infer<typeof esquemaEventoNotificacion>;

export const esquemaFiltroListaNotificaciones = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  unread: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
});

export type FiltroListaNotificaciones = z.infer<typeof esquemaFiltroListaNotificaciones>;
