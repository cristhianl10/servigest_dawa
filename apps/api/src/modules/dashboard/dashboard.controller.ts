import { NextFunction, Request, Response } from 'express';
import { esquemaConsultaPanel } from '@servigest/shared';
import type { ActorPanel } from './dashboard.service.ts';
import { ServicioPanel } from './dashboard.service.ts';

/**
 * Representa panel del módulo dashboard.controller.
 */
export class ControladorPanel {
  constructor(private readonly service: ServicioPanel) {}

  public overview = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = esquemaConsultaPanel.parse(req.query);
      const data = await this.service.obtenerResumen(query);
      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  };

  public technicianLoad = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.service.obtenerCargaTecnicos();
      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  };

  public evolution = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = esquemaConsultaPanel.parse(req.query);
      const data = await this.service.obtenerEvolucion(query);
      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  };

  public mySummary = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = esquemaConsultaPanel.parse(req.query);
      const actor = res.locals.user as ActorPanel;
      const data = await this.service.obtenerMiResumen(actor, query);
      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  };
}
