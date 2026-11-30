/**
 * apps/api/src/modules/catalogs/catalogs.routes.ts
 * implementa el módulo catalogs (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorCatalogos } from './catalogs.controller.ts';
import { RepositorioCatalogosPrisma } from './catalogs.repository.ts';
import { ServicioCatalogos } from './catalogs.service.ts';

/**
 * Construye controlador en catalogs.routes.
 * @param service - Valor de service.
 */
function construirControlador(service?: ServicioCatalogos): ControladorCatalogos {
  return new ControladorCatalogos(service ?? new ServicioCatalogos(new RepositorioCatalogosPrisma(prisma)));
}

/**
 * Crea rutas especialidades en catalogs.routes.
 * @param service - Valor de service.
 */
export function crearRutasEspecialidades(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarEspecialidades);
  router.post('/', autorizar('ADMIN'), controller.crearEspecialidad);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizarEspecialidad);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivarEspecialidad);

  return router;
}

/**
 * Crea rutas categorias servicio en catalogs.routes.
 * @param service - Valor de service.
 */
export function crearRutasCategoriasServicio(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarCategorias);
  router.post('/', autorizar('ADMIN'), controller.crearCategoria);
  router.patch('/:id', autorizar('ADMIN'), controller.actualizarCategoria);
  router.delete('/:id', autorizar('ADMIN'), controller.desactivarCategoria);

  return router;
}

/**
 * Crea rutas estados en catalogs.routes.
 * @param service - Valor de service.
 */
export function crearRutasEstados(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarEstados);

  return router;
}

/**
 * Crea rutas parametros en catalogs.routes.
 * @param service - Valor de service.
 */
export function crearRutasParametros(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarParametros);
  router.put('/:key', autorizar('ADMIN'), controller.actualizarParametro);

  return router;
}

/**
 * Crea rutas feriados en catalogs.routes.
 * @param service - Valor de service.
 */
export function crearRutasFeriados(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarFeriados);
  router.post('/', autorizar('ADMIN'), controller.crearFeriado);
  router.delete('/:date', autorizar('ADMIN'), controller.eliminarFeriado);

  return router;
}

/**
 * Valor rutasEspecialidades utilizado en catalogs.routes.
 */
export const rutasEspecialidades = crearRutasEspecialidades();
/**
 * Valor rutasCategoriasServicio utilizado en catalogs.routes.
 */
export const rutasCategoriasServicio = crearRutasCategoriasServicio();
/**
 * Valor rutasEstados utilizado en catalogs.routes.
 */
export const rutasEstados = crearRutasEstados();
/**
 * Valor rutasParametros utilizado en catalogs.routes.
 */
export const rutasParametros = crearRutasParametros();
/**
 * Valor rutasFeriados utilizado en catalogs.routes.
 */
export const rutasFeriados = crearRutasFeriados();
