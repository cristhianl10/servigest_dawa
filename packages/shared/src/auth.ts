import { z } from 'zod';
import { ROLES } from './roles.ts';

export const esquemaContrasena = z
  .string()
  .min(10, 'Mínimo 10 caracteres')
  .max(72, 'Máximo 72 caracteres')
  .regex(/[A-Z]/, 'Debe incluir al menos una letra mayúscula')
  .regex(/[a-z]/, 'Debe incluir al menos una letra minúscula')
  .regex(/[0-9]/, 'Debe incluir al menos un número')
  .regex(/[^A-Za-z0-9]/, 'Debe incluir al menos un símbolo especial');

export const esquemaInicioSesion = z.object({
  email: z.string().email('Correo electrónico no válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type InicioSesionDto = z.infer<typeof esquemaInicioSesion>;

export const esquemaOlvidarContrasena = z.object({
  email: z.string().email('Correo electrónico no válido'),
});

export type OlvidarContrasenaDto = z.infer<typeof esquemaOlvidarContrasena>;

export const esquemaRestablecerContrasena = z.object({
  token: z.string().min(1, 'El token es obligatorio'),
  newPassword: esquemaContrasena,
});

export type RestablecerContrasenaDto = z.infer<typeof esquemaRestablecerContrasena>;

export const esquemaCambiarContrasena = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es obligatoria'),
  newPassword: esquemaContrasena,
});

export type CambiarContrasenaDto = z.infer<typeof esquemaCambiarContrasena>;

export const esquemaUsuarioAutenticado = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  role: z.enum(ROLES),
  clientId: z.string().nullable(),
  mustChangePassword: z.boolean(),
});

export type UsuarioAutenticado = z.infer<typeof esquemaUsuarioAutenticado>;

export const esquemaRespuestaAutenticacion = z.object({
  accessToken: z.string(),
  expiresIn: z.number(),
  user: esquemaUsuarioAutenticado,
});

export type RespuestaAutenticacion = z.infer<typeof esquemaRespuestaAutenticacion>;
