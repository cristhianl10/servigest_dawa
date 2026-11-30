/**
 * apps/api/src/modules/dashboard/dashboard.routes.ts
 * implementa el módulo dashboard (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorPanel } from './dashboard.controller.ts';
import { RepositorioPanelPrisma } from './dashboard.repository.ts';
import { ServicioPanel } from './dashboard.service.ts';

/**
 * Crea rutas panel en dashboard.routes.
 * @param service - Valor de service.
 */
export function crearRutasPanel(service?: ServicioPanel): Router {
  const router = Router();
  const controller = new ControladorPanel(
    service ?? new ServicioPanel(new RepositorioPanelPrisma(prisma))
  );

  router.use(autenticar);
  router.get('/indicadores', autorizar('ADMIN', 'COORDINADOR'), controller.overview);
  router.get('/carga-tecnicos', autorizar('ADMIN', 'COORDINADOR'), controller.technicianLoad);
  router.get('/evolucion', autorizar('ADMIN', 'COORDINADOR'), controller.evolution);
  router.get('/mi-resumen', autorizar('TECNICO', 'CLIENTE'), controller.mySummary);

  return router;
}

/**
 * Valor rutasPanel utilizado en dashboard.routes.
 */
export const rutasPanel = crearRutasPanel();
