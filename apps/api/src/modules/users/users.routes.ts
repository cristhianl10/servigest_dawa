/**
 * apps/api/src/modules/users/users.routes.ts
 * implementa el módulo users (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorUsuarios } from './users.controller.ts';
import { RepositorioUsuariosPrisma } from './users.repository.ts';
import { ServicioUsuarios } from './users.service.ts';

/**
 * Crea rutas usuarios en users.routes.
 * @param usersService - Valor de usersService.
 */
export function crearRutasUsuarios(usersService?: ServicioUsuarios): Router {
  const router = Router();
  const service =
    usersService ?? new ServicioUsuarios(new RepositorioUsuariosPrisma(prisma));
  const controller = new ControladorUsuarios(service);

  router.use(autenticar);

  router.get('/', autorizar('ADMIN'), controller.listar);
  router.post('/', autorizar('ADMIN'), controller.crear);
  router.get('/:id', autorizar('ADMIN'), controller.obtenerPorId);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizar);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivar);

  return router;
}

/**
 * Crea rutas roles en users.routes.
 * @param usersService - Valor de usersService.
 */
export function crearRutasRoles(usersService?: ServicioUsuarios): Router {
  const router = Router();
  const service =
    usersService ?? new ServicioUsuarios(new RepositorioUsuariosPrisma(prisma));
  const controller = new ControladorUsuarios(service);

  router.get('/', autenticar, controller.roles);

  return router;
}

/**
 * Valor rutasUsuarios utilizado en users.routes.
 */
export const rutasUsuarios = crearRutasUsuarios();
/**
 * Valor rutasRoles utilizado en users.routes.
 */
export const rutasRoles = crearRutasRoles();
