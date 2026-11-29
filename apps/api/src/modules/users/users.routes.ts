import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorUsuarios } from './users.controller.ts';
import { RepositorioUsuariosPrisma } from './users.repository.ts';
import { ServicioUsuarios } from './users.service.ts';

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

export function crearRutasRoles(usersService?: ServicioUsuarios): Router {
  const router = Router();
  const service =
    usersService ?? new ServicioUsuarios(new RepositorioUsuariosPrisma(prisma));
  const controller = new ControladorUsuarios(service);

  router.get('/', autenticar, controller.roles);

  return router;
}

export const rutasUsuarios = crearRutasUsuarios();
export const rutasRoles = crearRutasRoles();
