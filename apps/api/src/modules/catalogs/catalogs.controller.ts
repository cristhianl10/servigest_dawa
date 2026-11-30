/**
 * apps/api/src/modules/catalogs/catalogs.controller.ts
 * implementa el módulo catalogs (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import {
  esquemaCrearFeriado,
  esquemaCrearCategoriaServicio,
  esquemaCrearEspecialidad,
  esquemaActualizarParametro,
  esquemaActualizarCategoriaServicio,
  esquemaActualizarEspecialidad,
} from '@servigest/shared';
import { z } from 'zod';
import { ServicioCatalogos } from './catalogs.service.ts';

/**
 * Valor idSchema utilizado en catalogs.controller.
 */
/**
 * Valor idSchema utilizado en catalogs.controller.
 */
const idSchema = z.coerce.number().int().positive();
/**
 * Valor dateSchema utilizado en catalogs.controller.
 */
/**
 * Valor dateSchema utilizado en catalogs.controller.
 */
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Representa catalogos del módulo catalogs.controller.
 */
export class ControladorCatalogos {
  constructor(private readonly service: ServicioCatalogos) {}

  public listarEspecialidades = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      res.status(200).json({ data: await this.service.listarEspecialidades() });
    } catch (err) {
      next(err);
    }
  };

  public crearEspecialidad = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearEspecialidad.parse(req.body);
      const specialty = await this.service.crearEspecialidad(input);
      res.status(201).location(`/api/especialidades/${specialty.id}`).json({ data: specialty });
    } catch (err) {
      next(err);
    }
  };

  public actualizarEspecialidad = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const id = idSchema.parse(req.params.id);
      const input = esquemaActualizarEspecialidad.parse(req.body);
      res.status(200).json({ data: await this.service.actualizarEspecialidad(id, input) });
    } catch (err) {
      next(err);
    }
  };

  public desactivarEspecialidad = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const id = idSchema.parse(req.params.id);
      await this.service.desactivarEspecialidad(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public listarCategorias = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      res.status(200).json({ data: await this.service.listarCategorias() });
    } catch (err) {
      next(err);
    }
  };

  public crearCategoria = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearCategoriaServicio.parse(req.body);
      const category = await this.service.crearCategoria(input);
      res
        .status(201)
        .location(`/api/categorias-servicio/${category.id}`)
        .json({ data: category });
    } catch (err) {
      next(err);
    }
  };

  public actualizarCategoria = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const id = idSchema.parse(req.params.id);
      const input = esquemaActualizarCategoriaServicio.parse(req.body);
      res.status(200).json({ data: await this.service.actualizarCategoria(id, input) });
    } catch (err) {
      next(err);
    }
  };

  public desactivarCategoria = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const id = idSchema.parse(req.params.id);
      await this.service.desactivarCategoria(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public listarEstados = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      res.status(200).json({ data: await this.service.listarEstados() });
    } catch (err) {
      next(err);
    }
  };

  public listarParametros = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      res.status(200).json({ data: await this.service.listarParametros() });
    } catch (err) {
      next(err);
    }
  };

  public actualizarParametro = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaActualizarParametro.parse(req.body);
      const actor = res.locals.user as { id: string };
      res
        .status(200)
        .json({ data: await this.service.actualizarParametro(req.params.key, input, actor.id) });
    } catch (err) {
      next(err);
    }
  };

  public listarFeriados = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      res.status(200).json({ data: await this.service.listarFeriados() });
    } catch (err) {
      next(err);
    }
  };

  public crearFeriado = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearFeriado.parse(req.body);
      const holiday = await this.service.crearFeriado(input);
      res.status(201).location(`/api/feriados/${holiday.date}`).json({ data: holiday });
    } catch (err) {
      next(err);
    }
  };

  public eliminarFeriado = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const date = dateSchema.parse(req.params.date);
      await this.service.eliminarFeriado(date);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
