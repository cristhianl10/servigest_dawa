/**
 * packages/shared/src/users.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';
import { ROLES } from './roles.ts';
import { esquemaContrasena } from './auth.ts';

/**
 * Esquema de validación esquemaEstadoUsuario para datos de users.
 */
export const esquemaEstadoUsuario = z.enum(['ACTIVO', 'INACTIVO']);

/**
 * Esquema de validación esquemaRol para datos de users.
 */
export const esquemaRol = z.enum(ROLES);

/**
 * Esquema de validación esquemaCrearUsuario para datos de users.
 */
export const esquemaCrearUsuario = z
  .object({
    email: z.string().email('Correo electrónico no válido'),
    fullName: z.string().min(3, 'Mínimo 3 caracteres').max(120, 'Máximo 120 caracteres'),
    phone: z.string().max(20, 'Máximo 20 caracteres').nullable().optional(),
    role: esquemaRol,
    clientId: z.string().uuid('Identificador de cliente no válido').nullable().optional(),
    temporaryPassword: esquemaContrasena,
  })
  .refine((data) => data.role !== 'CLIENTE' || Boolean(data.clientId), {
    message: 'Un usuario CLIENTE requiere clientId',
    path: ['clientId'],
  })
  .refine((data) => data.role === 'CLIENTE' || !data.clientId, {
    message: 'Solo los usuarios CLIENTE pueden tener clientId',
    path: ['clientId'],
  });

/**
 * Define el tipo CrearUsuarioDto para users.
 */
export type CrearUsuarioDto = z.infer<typeof esquemaCrearUsuario>;

/**
 * Esquema de validación esquemaActualizarUsuario para datos de users.
 */
export const esquemaActualizarUsuario = z
  .object({
    fullName: z.string().min(3, 'Mínimo 3 caracteres').max(120, 'Máximo 120 caracteres').optional(),
    phone: z.string().max(20, 'Máximo 20 caracteres').nullable().optional(),
    role: esquemaRol.optional(),
    clientId: z.string().uuid('Identificador de cliente no válido').nullable().optional(),
    status: esquemaEstadoUsuario.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });

/**
 * Define el tipo ActualizarUsuarioDto para users.
 */
export type ActualizarUsuarioDto = z.infer<typeof esquemaActualizarUsuario>;

/**
 * Esquema de validación esquemaFiltroListaUsuarios para datos de users.
 */
export const esquemaFiltroListaUsuarios = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: esquemaRol.optional(),
  status: esquemaEstadoUsuario.optional(),
  search: z.string().trim().max(120).optional(),
});

/**
 * Define el tipo FiltroListaUsuarios para users.
 */
export type FiltroListaUsuarios = z.infer<typeof esquemaFiltroListaUsuarios>;

/**
 * Esquema de validación esquemaActualizarPerfil para datos de users.
 */
export const esquemaActualizarPerfil = z
  .object({
    fullName: z.string().min(3, 'Mínimo 3 caracteres').max(120, 'Máximo 120 caracteres').optional(),
    phone: z.string().max(20, 'Máximo 20 caracteres').nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });

/**
 * Define el tipo ActualizarPerfilDto para users.
 */
export type ActualizarPerfilDto = z.infer<typeof esquemaActualizarPerfil>;

/**
 * Describe la estructura de rol usada en users.
 */
export interface RegistroRol {
  id: number;
  code: (typeof ROLES)[number];
  name: string;
}
