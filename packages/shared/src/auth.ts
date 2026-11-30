/**
 * packages/shared/src/auth.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';
import { ROLES } from './roles.ts';

/**
 * Esquema de validación esquemaContrasena para datos de auth.
 */
export const esquemaContrasena = z
  .string()
  .min(10, 'Mínimo 10 caracteres')
  .max(72, 'Máximo 72 caracteres')
  .regex(/[A-Z]/, 'Debe incluir al menos una letra mayúscula')
  .regex(/[a-z]/, 'Debe incluir al menos una letra minúscula')
  .regex(/[0-9]/, 'Debe incluir al menos un número')
  .regex(/[^A-Za-z0-9]/, 'Debe incluir al menos un símbolo especial');

/**
 * Esquema de validación esquemaInicioSesion para datos de auth.
 */
export const esquemaInicioSesion = z.object({
  email: z.string().email('Correo electrónico no válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

/**
 * Define el tipo InicioSesionDto para auth.
 */
export type InicioSesionDto = z.infer<typeof esquemaInicioSesion>;

/**
 * Esquema de validación esquemaOlvidarContrasena para datos de auth.
 */
export const esquemaOlvidarContrasena = z.object({
  email: z.string().email('Correo electrónico no válido'),
});

/**
 * Define el tipo OlvidarContrasenaDto para auth.
 */
export type OlvidarContrasenaDto = z.infer<typeof esquemaOlvidarContrasena>;

/**
 * Esquema de validación esquemaRestablecerContrasena para datos de auth.
 */
export const esquemaRestablecerContrasena = z.object({
  token: z.string().min(1, 'El token es obligatorio'),
  newPassword: esquemaContrasena,
});

/**
 * Define el tipo RestablecerContrasenaDto para auth.
 */
export type RestablecerContrasenaDto = z.infer<typeof esquemaRestablecerContrasena>;

/**
 * Esquema de validación esquemaCambiarContrasena para datos de auth.
 */
export const esquemaCambiarContrasena = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es obligatoria'),
  newPassword: esquemaContrasena,
});

/**
 * Define el tipo CambiarContrasenaDto para auth.
 */
export type CambiarContrasenaDto = z.infer<typeof esquemaCambiarContrasena>;

/**
 * Esquema de validación esquemaUsuarioAutenticado para datos de auth.
 */
export const esquemaUsuarioAutenticado = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  role: z.enum(ROLES),
  clientId: z.string().nullable(),
  mustChangePassword: z.boolean(),
});

/**
 * Define el tipo UsuarioAutenticado para auth.
 */
export type UsuarioAutenticado = z.infer<typeof esquemaUsuarioAutenticado>;

/**
 * Esquema de validación esquemaRespuestaAutenticacion para datos de auth.
 */
export const esquemaRespuestaAutenticacion = z.object({
  accessToken: z.string(),
  expiresIn: z.number(),
  user: esquemaUsuarioAutenticado,
});

/**
 * Define el tipo RespuestaAutenticacion para auth.
 */
export type RespuestaAutenticacion = z.infer<typeof esquemaRespuestaAutenticacion>;
