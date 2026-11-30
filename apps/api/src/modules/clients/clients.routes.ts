/**
 * apps/api/src/modules/clients/clients.routes.ts
 * implementa el módulo clients (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorClientes } from './clients.controller.ts';
import { RepositorioClientesPrisma } from './clients.repository.ts';
import { ServicioClientes } from './clients.service.ts';

/**
 * Construye controlador en clients.routes.
 * @param service - Valor de service.
 */
function construirControlador(service?: ServicioClientes): ControladorClientes {
  return new ControladorClientes(service ?? new ServicioClientes(new RepositorioClientesPrisma(prisma)));
}

/**
 * Crea rutas clientes en clients.routes.
 * @param service - Valor de service.
 */
export function crearRutasClientes(service?: ServicioClientes): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);

  router.get('/', autorizar('ADMIN', 'COORDINADOR'), controller.listar);
  router.post('/', autorizar('ADMIN'), controller.crear);
  router.get('/:id', autorizar('ADMIN', 'COORDINADOR', 'CLIENTE'), controller.obtenerPorId);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizar);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivar);
  router.get('/:id/sedes', autorizar('ADMIN', 'COORDINADOR', 'CLIENTE'), controller.listarSedes);
  router.post('/:id/sedes', autorizar('ADMIN'), controller.crearSede);

  return router;
}

/**
 * Crea rutas sedes en clients.routes.
 * @param service - Valor de service.
 */
export function crearRutasSedes(service?: ServicioClientes): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);

  router.patch('/:id', autorizar('ADMIN'), controller.actualizarSede);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivarSede);
  router.get('/:id/equipos', autorizar('ADMIN', 'COORDINADOR', 'CLIENTE'), controller.listarEquipos);
  router.post('/:id/equipos', autorizar('ADMIN'), controller.crearEquipo);

  return router;
}

/**
 * Crea rutas equipos en clients.routes.
 * @param service - Valor de service.
 */
export function crearRutasEquipos(service?: ServicioClientes): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizarEquipo);

  return router;
}

/**
 * Valor rutasClientes utilizado en clients.routes.
 */
export const rutasClientes = crearRutasClientes();
/**
 * Valor rutasSedes utilizado en clients.routes.
 */
export const rutasSedes = crearRutasSedes();
/**
 * Valor rutasEquipos utilizado en clients.routes.
 */
export const rutasEquipos = crearRutasEquipos();
