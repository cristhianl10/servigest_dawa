/**
 * Constante ROLES de configuración de roles.
 */
export const ROLES = ['ADMIN', 'COORDINADOR', 'TECNICO', 'CLIENTE'] as const;
/**
 * Define el tipo Rol para roles.
 */
export type Rol = (typeof ROLES)[number];
