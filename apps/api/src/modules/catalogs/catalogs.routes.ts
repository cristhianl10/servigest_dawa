import { Router } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { autenticar, autorizar } from '../../presentation/middlewares/auth.ts';
import { ControladorCatalogos } from './catalogs.controller.ts';
import { RepositorioCatalogosPrisma } from './catalogs.repository.ts';
import { ServicioCatalogos } from './catalogs.service.ts';

function construirControlador(service?: ServicioCatalogos): ControladorCatalogos {
  return new ControladorCatalogos(service ?? new ServicioCatalogos(new RepositorioCatalogosPrisma(prisma)));
}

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

export function crearRutasEstados(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarEstados);

  return router;
}

export function crearRutasParametros(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarParametros);
  router.put('/:key', autorizar('ADMIN'), controller.actualizarParametro);

  return router;
}

export function crearRutasFeriados(service?: ServicioCatalogos): Router {
  const router = Router();
  const controller = construirControlador(service);

  router.use(autenticar);
  router.get('/', controller.listarFeriados);
  router.post('/', autorizar('ADMIN'), controller.crearFeriado);
  router.delete('/:date', autorizar('ADMIN'), controller.eliminarFeriado);

  return router;
}

export const rutasEspecialidades = crearRutasEspecialidades();
export const rutasCategoriasServicio = crearRutasCategoriasServicio();
export const rutasEstados = crearRutasEstados();
export const rutasParametros = crearRutasParametros();
export const rutasFeriados = crearRutasFeriados();
