/**
 * apps/api/src/modules/requests/requests.controller.ts
 * implementa el módulo requests (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import { ServicioSolicitudes } from './requests.service.ts';
import {
  esquemaRegistrarSolicitud,
  esquemaEditarSolicitud,
  esquemaTransicion,
  esquemaReabrirSolicitud,
  esquemaAsignarTecnico,
  esquemaFiltroListaSolicitudes,
} from '@servigest/shared';

/**
 * Representa solicitudes del módulo requests.controller.
 */
export class ControladorSolicitudes {
  private readonly service: ServicioSolicitudes;

  constructor(service: ServicioSolicitudes) {
    this.service = service;
  }

  public crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validated = esquemaRegistrarSolicitud.parse(req.body);
      const actor = res.locals.user;
      const request = await this.service.registrarSolicitud(validated, actor);

      res.status(201).json({
        data: request,
      });
    } catch (err) {
      next(err);
    }
  };

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validatedFilter = esquemaFiltroListaSolicitudes.parse(req.query);
      const actor = res.locals.user;
      const result = await this.service.listarSolicitudes(actor, validatedFilter);

      res.status(200).json({
        data: result.data,
        meta: {
          page: validatedFilter.page,
          pageSize: validatedFilter.pageSize,
          total: result.total,
          totalPages: Math.ceil(result.total / validatedFilter.pageSize) || 1,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validated = esquemaEditarSolicitud.parse(req.body);
      const actor = res.locals.user;
      const request = await this.service.editarSolicitud(req.params.id, validated, actor);

      res.status(200).json({
        data: request,
      });
    } catch (err) {
      next(err);
    }
  };

  public reopen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validated = esquemaReabrirSolicitud.parse(req.body);
      const actor = res.locals.user;
      const request = await this.service.reabrirSolicitud(req.params.id, validated, actor);

      res.status(200).json({
        data: request,
      });
    } catch (err) {
      next(err);
    }
  };

  public obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user;
      const request = await this.service.obtenerSolicitudPorId(req.params.id, actor);

      res.status(200).json({
        data: request,
      });
    } catch (err) {
      next(err);
    }
  };

  public transition = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validated = esquemaTransicion.parse(req.body);
      const actor = res.locals.user;
      const updated = await this.service.cambiarEstadoSolicitud(req.params.id, validated, actor);

      res.status(200).json({
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  };

  public assign = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const validated = esquemaAsignarTecnico.parse(req.body);
      const actor = res.locals.user;
      const assignment = await this.service.asignarTecnico(req.params.id, validated, actor);

      res.status(201).json({
        data: assignment,
      });
    } catch (err) {
      next(err);
    }
  };

  public obtenerHistorial = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user;
      const history = await this.service.obtenerHistorial(req.params.id, actor);

      res.status(200).json({
        data: history,
      });
    } catch (err) {
      next(err);
    }
  };
}
