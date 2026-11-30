/**
 * packages/shared/src/priorities.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

export const PRIORIDADES = ['CRITICA', 'ALTA', 'MEDIA', 'BAJA'] as const;
/**
 * Define el tipo Prioridad para priorities.
 */
export type Prioridad = (typeof PRIORIDADES)[number];

/**
 * Constante HORAS_SLA de configuración de priorities.
 */
export const HORAS_SLA: Record<Prioridad, number> = {
  CRITICA: 4,
  ALTA: 8,
  MEDIA: 24,
  BAJA: 72,
};
