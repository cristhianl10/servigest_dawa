/**
 * apps/api/src/modules/notifications/notifications.controller.ts
 * implementa el módulo notifications (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { NextFunction, Request, Response } from 'express';
import { esquemaFiltroListaNotificaciones } from '@servigest/shared';
import { hubSse } from '../../infrastructure/sse/sse-hub.ts';
import type { RegistroNotificacion } from './notifications.repository.ts';
import { ServicioNotificaciones } from './notifications.service.ts';

/**
 * Realiza la operación salida en notifications.controller.
 * @param notification - Valor de notification.
 */
function aSalida(notification: RegistroNotificacion) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    requestId: notification.requestId,
    read: notification.readAt !== null,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

/**
 * Representa notificaciones del módulo notifications.controller.
 */
export class ControladorNotificaciones {
  constructor(private readonly service: ServicioNotificaciones) {}

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const filter = esquemaFiltroListaNotificaciones.parse(req.query);
      const result = await this.service.listar(res.locals.user.id, filter);
      res.status(200).json({
        data: result.items.map(aSalida),
        meta: {
          page: filter.page,
          pageSize: filter.pageSize,
          total: result.total,
          totalPages: Math.ceil(result.total / filter.pageSize),
          unreadCount: result.unreadCount,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public marcarLeida = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const notification = await this.service.marcarLeida(
        res.locals.user.id,
        req.params.id
      );
      res.status(200).json({ data: aSalida(notification) });
    } catch (err) {
      next(err);
    }
  };

  public marcarTodasLeidas = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      await this.service.marcarTodasLeidas(res.locals.user.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  public stream = (req: Request, res: Response): void => {
    const lastEventId =
      req.header('Last-Event-ID') || (req.query.lastEventId as string | undefined);
    hubSse.registerClient(res.locals.user.id, res, lastEventId);
  };
}
