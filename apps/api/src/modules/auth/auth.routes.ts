import { Router } from 'express';
import { ControladorAutenticacion } from './auth.controller.ts';
import { ServicioAutenticacion } from './auth.service.ts';
import { RepositorioAutenticacionPrisma } from './auth.repository.ts';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar } from '../../presentation/middlewares/auth.ts';
import { limitadorInicioSesion } from '../../presentation/middlewares/rate-limit.ts';
import { crearServicioCorreo } from '../../infrastructure/mail/mailer.ts';

export function crearRutasAutenticacion(authService?: ServicioAutenticacion): Router {
  const router = Router();
  const servicioCorreo = crearServicioCorreo();
  const service =
    authService ??
    new ServicioAutenticacion(new RepositorioAutenticacionPrisma(prisma), {
      alSolicitarRestablecimiento: (correo, token) => servicioCorreo.enviarRestablecimiento(correo, token),
    });
  const controller = new ControladorAutenticacion(service);

  router.post('/login', limitadorInicioSesion, controller.iniciarSesion);
  router.post('/refresh', controller.refrescar);
  router.post('/logout', controller.cerrarSesion);
  router.post('/forgot-password', controller.olvidarContrasena);
  router.post('/reset-password', controller.restablecerContrasena);
  router.get('/me', autenticar, controller.me);
  router.patch('/me', autenticar, controller.updateMe);
  router.patch('/me/password', autenticar, controller.cambiarContrasena);

  return router;
}

export const rutasAutenticacion = crearRutasAutenticacion();
