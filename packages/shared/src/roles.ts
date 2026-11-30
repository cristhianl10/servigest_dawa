/**
 * packages/shared/src/roles.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

export const ROLES = ['ADMIN', 'COORDINADOR', 'TECNICO', 'CLIENTE'] as const;
/**
 * Define el tipo Rol para roles.
 */
export type Rol = (typeof ROLES)[number];
