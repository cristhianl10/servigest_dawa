/**
 * apps/api/src/modules/technicians/technicians.routes.ts
 * implementa el módulo technicians (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorTecnicos } from './technicians.controller.ts';
import { RepositorioTecnicosPrisma } from './technicians.repository.ts';
import { ServicioTecnicos } from './technicians.service.ts';

/**
 * Crea rutas tecnicos en technicians.routes.
 * @param techniciansService - Valor de techniciansService.
 */
export function crearRutasTecnicos(techniciansService?: ServicioTecnicos): Router {
  const router = Router();
  const service =
    techniciansService ?? new ServicioTecnicos(new RepositorioTecnicosPrisma(prisma));
  const controller = new ControladorTecnicos(service);

  router.use(autenticar);

  router.get('/', autorizar('ADMIN', 'COORDINADOR', 'TECNICO'), controller.listar);
  router.post('/', autorizar('ADMIN'), controller.crear);
  router.get('/:id', autorizar('ADMIN', 'COORDINADOR', 'TECNICO'), controller.obtenerPorId);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizar);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivar);
  router.get('/:id/carga', autorizar('ADMIN', 'COORDINADOR', 'TECNICO'), controller.load);
  router.put(
    '/:id/especialidades',
    autorizar('ADMIN'),
    controller.reemplazarEspecialidades
  );

  return router;
}

/**
 * Valor rutasTecnicos utilizado en technicians.routes.
 */
export const rutasTecnicos = crearRutasTecnicos();
