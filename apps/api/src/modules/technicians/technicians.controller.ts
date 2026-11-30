/**
 * apps/api/src/modules/technicians/technicians.controller.ts
 * implementa el módulo technicians (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import {
  esquemaCrearTecnico,
  esquemaReemplazarEspecialidadesTecnico,
  esquemaFiltroListaTecnicos,
  esquemaActualizarTecnico,
} from '@servigest/shared';
import type { SimilarActor, RegistroTecnico } from './technicians.service.ts';
import { ServicioTecnicos } from './technicians.service.ts';

/**
 * Realiza la operación salida en technicians.controller.
 * @param technician - Valor de technician.
 */
function aSalida(technician: RegistroTecnico) {
  return {
    id: technician.id,
    userId: technician.userId,
    employeeCode: technician.employeeCode,
    availability: technician.availability,
    maxConcurrentLoad: technician.maxConcurrentLoad,
    activeLoad: technician.activeLoad,
    user: technician.user,
    specialties: technician.specialties,
    createdAt: technician.createdAt,
    updatedAt: technician.updatedAt,
  };
}

/**
 * Representa tecnicos del módulo technicians.controller.
 */
export class ControladorTecnicos {
  constructor(private readonly service: ServicioTecnicos) {}

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const filter = esquemaFiltroListaTecnicos.parse(req.query);
      const actor = res.locals.user as SimilarActor;
      const result = await this.service.listar(filter, actor);
      res.status(200).json({
        data: result.items.map(aSalida),
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total: result.total,
          totalPages: Math.ceil(result.total / filter.pageSize),
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const technician = await this.service.obtenerPorId(
        req.params.id,
        res.locals.user as SimilarActor
      );
      res.status(200).json({ data: aSalida(technician) });
    } catch (err) {
      next(err);
    }
  };

  public crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaCrearTecnico.parse(req.body);
      const technician = await this.service.crear(input);
      res
        .status(201)
        .location(`/api/tecnicos/${technician.id}`)
        .json({ data: aSalida(technician) });
    } catch (err) {
      next(err);
    }
  };

  public actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaActualizarTecnico.parse(req.body);
      const technician = await this.service.actualizar(req.params.id, input);
      res.status(200).json({ data: aSalida(technician) });
    } catch (err) {
      next(err);
    }
  };

  public reemplazarEspecialidades = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const input = esquemaReemplazarEspecialidadesTecnico.parse(req.body);
      const technician = await this.service.reemplazarEspecialidades(
        req.params.id,
        input.specialties
      );
      res.status(200).json({ data: aSalida(technician) });
    } catch (err) {
      next(err);
    }
  };

  public desactivar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      await this.service.desactivar(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public load = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const load = await this.service.obtenerCarga(req.params.id, res.locals.user as SimilarActor);
      res.status(200).json({ data: load });
    } catch (err) {
      next(err);
    }
  };
}
