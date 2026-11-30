/**
 * packages/shared/src/notifications.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';

/**
 * Constante TIPOS_NOTIFICACION de configuración de notifications.
 */
export const TIPOS_NOTIFICACION = [
  'SOLICITUD_REGISTRADA',
  'ASIGNACION',
  'CAMBIO_ESTADO',
  'INFO_REQUERIDA',
  'CIERRE',
  'REAPERTURA',
] as const;

/**
 * Define el tipo TipoNotificacion para notifications.
 */
export type TipoNotificacion = (typeof TIPOS_NOTIFICACION)[number];

/**
 * Esquema de validación esquemaEventoNotificacion para datos de notifications.
 */
export const esquemaEventoNotificacion = z.object({
  id: z.string(),
  type: z.enum(TIPOS_NOTIFICACION),
  title: z.string(),
  body: z.string(),
  requestId: z.string().nullable().optional(),
  createdAt: z.string(),
});

/**
 * Define el tipo EventoNotificacion para notifications.
 */
export type EventoNotificacion = z.infer<typeof esquemaEventoNotificacion>;

/**
 * Esquema de validación esquemaFiltroListaNotificaciones para datos de notifications.
 */
export const esquemaFiltroListaNotificaciones = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  unread: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
});

/**
 * Define el tipo FiltroListaNotificaciones para notifications.
 */
export type FiltroListaNotificaciones = z.infer<typeof esquemaFiltroListaNotificaciones>;
