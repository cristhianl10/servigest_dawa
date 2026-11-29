import { z } from 'zod';
import { ROLES } from './roles.ts';
import { esquemaContrasena } from './auth.ts';

export const esquemaEstadoUsuario = z.enum(['ACTIVO', 'INACTIVO']);

export const esquemaRol = z.enum(ROLES);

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

export type CrearUsuarioDto = z.infer<typeof esquemaCrearUsuario>;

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

export type ActualizarUsuarioDto = z.infer<typeof esquemaActualizarUsuario>;

export const esquemaFiltroListaUsuarios = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: esquemaRol.optional(),
  status: esquemaEstadoUsuario.optional(),
  search: z.string().trim().max(120).optional(),
});

export type FiltroListaUsuarios = z.infer<typeof esquemaFiltroListaUsuarios>;

export const esquemaActualizarPerfil = z
  .object({
    fullName: z.string().min(3, 'Mínimo 3 caracteres').max(120, 'Máximo 120 caracteres').optional(),
    phone: z.string().max(20, 'Máximo 20 caracteres').nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });

export type ActualizarPerfilDto = z.infer<typeof esquemaActualizarPerfil>;

export interface RegistroRol {
  id: number;
  code: (typeof ROLES)[number];
  name: string;
}
