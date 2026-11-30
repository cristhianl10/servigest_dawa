/**
 * apps/web/src/lib/utils.ts
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { Prioridad, EstadoSolicitud } from '@servigest/shared';

/**
 * Realiza la operación clases en utils.
 * @param classes - Valor de classes.
 */
export function combinarClases(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Constante ETIQUETAS_ESTADO de configuración de utils.
 */
export const ETIQUETAS_ESTADO: Record<EstadoSolicitud, string> = {
  REGISTRADA: 'Registrada',
  APROBADA: 'Aprobada',
  ASIGNADA: 'Asignada',
  EN_PROCESO: 'En proceso',
  PENDIENTE_INFO: 'Pendiente de información',
  RESUELTA: 'Resuelta',
  CERRADA: 'Cerrada',
  CANCELADA: 'Cancelada',
};

/**
 * Constante ETIQUETAS_PRIORIDAD de configuración de utils.
 */
export const ETIQUETAS_PRIORIDAD: Record<Prioridad, string> = {
  CRITICA: 'Crítica',
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja',
};

/**
 * Constante ETIQUETAS_ROL de configuración de utils.
 */
export const ETIQUETAS_ROL: Record<string, string> = {
  ADMIN: 'Administrador',
  COORDINADOR: 'Coordinador',
  TECNICO: 'Técnico',
  CLIENTE: 'Cliente',
};

/**
 * Formatea fecha hora en utils.
 * @param value - Valor de value.
 */
export function formatearFechaHora(value?: string | null): string {
  // Condición: !value.
  if (!value) return '—';
  const date = new Date(value);
  // Condición: Number.isNaN(date.getTime()).
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/**
 * Formatea una fecha a una representación textual legible.
 * @param value - Valor de value.
 */
export function formatearFecha(value?: string | null): string {
  // Condición: !value.
  if (!value) return '—';
  const date = new Date(value);
  // Condición: Number.isNaN(date.getTime()).
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(date);
}

/**
 * Formatea bytes en utils.
 * @param bytes - Valor de bytes.
 */
export function formatearBytes(bytes: number): string {
  // Condición: bytes < 1024.
  if (bytes < 1024) return `${bytes} B`;
  // Condición: bytes < 1024 * 1024.
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Realiza la operación fecha input en utils.
 * @param date - Valor de date.
 */
export function aFechaInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Realiza la operación mes en utils.
 */
export function rangoMes(): { from: string; to: string } {
  const now = new Date();
  const first = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  return { from: aFechaInput(first), to: aFechaInput(now) };
}

/**
 * Realiza la operación estado en utils.
 * @param status - Valor de status.
 */
export function tonoEstado(status: EstadoSolicitud): string {
  return `status-${status.toLowerCase().replace('_', '-')}`;
}

/**
 * Realiza la operación prioridad en utils.
 * @param priority - Valor de priority.
 */
export function tonoPrioridad(priority: Prioridad): string {
  return `priority-${priority.toLowerCase()}`;
}

/**
 * Realiza la operación error en utils.
 * @param err - Valor de err.
 */
export function mensajeError(err: unknown): string {
  // Condición: err instanceof Error && err.message.
  if (err instanceof Error && err.message) return err.message;
  return 'Ocurrió un error inesperado.';
}
