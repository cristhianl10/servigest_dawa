/**
 * apps/api/src/modules/notifications/notifications.routes.ts
 * implementa el módulo notifications (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar } from '../../presentation/middlewares/auth.ts';
import { ControladorNotificaciones } from './notifications.controller.ts';
import { RepositorioNotificacionesPrisma } from './notifications.repository.ts';
import { ServicioNotificaciones } from './notifications.service.ts';

/**
 * Crea rutas notificaciones en notifications.routes.
 * @param service - Valor de service.
 */
export function crearRutasNotificaciones(service?: ServicioNotificaciones): Router {
  const router = Router();
  const controller = new ControladorNotificaciones(
    service ?? new ServicioNotificaciones(new RepositorioNotificacionesPrisma(prisma))
  );

  router.use(autenticar);
  router.get('/stream', controller.stream);
  router.get('/', controller.listar);
  router.patch('/:id/leida', controller.marcarLeida);
  router.post('/leer-todas', controller.marcarTodasLeidas);

  return router;
}

/**
 * Valor rutasNotificaciones utilizado en notifications.routes.
 */
export const rutasNotificaciones = crearRutasNotificaciones();
