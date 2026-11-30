/**
 * apps/api/src/modules/requests/requests.routes.ts
 * implementa el módulo requests (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { ControladorSolicitudes } from './requests.controller.ts';
import { ServicioSolicitudes } from './requests.service.ts';
import { RepositorioSolicitudesPrisma } from './requests.repository.ts';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { crearRutasAdjuntos } from '../attachments/attachments.routes.ts';

/**
 * Crea rutas solicitudes en requests.routes.
 * @param service - Valor de service.
 */
export function crearRutasSolicitudes(service?: ServicioSolicitudes): Router {
  const router = Router();
  const requestsService = service ?? new ServicioSolicitudes(new RepositorioSolicitudesPrisma(prisma));
  const controller = new ControladorSolicitudes(requestsService);

  // Crear solicitud
  router.post(
    '/',
    autenticar,
    autorizar('CLIENTE', 'COORDINADOR', 'ADMIN'),
    controller.crear
  );

  // Listar solicitudes
  router.get('/', autenticar, controller.listar);

  // Detalle de solicitud
  router.get('/:id', autenticar, controller.obtenerPorId);

  // Edición controlada con bloqueo optimista
  router.patch('/:id', autenticar, controller.actualizar);

  // Transición de estado
  router.patch('/:id/estado', autenticar, controller.transition);

  // Asignación de técnico
  router.post(
    '/:id/asignaciones',
    autenticar,
    autorizar('ADMIN', 'COORDINADOR'),
    controller.assign
  );

  // Reapertura auditada de una solicitud cerrada
  router.post(
    '/:id/reabrir',
    autenticar,
    autorizar('ADMIN', 'COORDINADOR'),
    controller.reopen
  );

  // Historial inmutable
  router.get('/:id/historial', autenticar, controller.obtenerHistorial);

  // Adjuntos de la solicitud
  router.use('/:id/adjuntos', crearRutasAdjuntos(requestsService));

  return router;
}

/**
 * Valor rutasSolicitudes utilizado en requests.routes.
 */
export const rutasSolicitudes = crearRutasSolicitudes();
