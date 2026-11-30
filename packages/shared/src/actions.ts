/**
 * packages/shared/src/actions.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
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
