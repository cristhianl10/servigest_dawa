export const ROLES = ['ADMIN', 'COORDINADOR', 'TECNICO', 'CLIENTE'] as const;
export type Rol = (typeof ROLES)[number];
