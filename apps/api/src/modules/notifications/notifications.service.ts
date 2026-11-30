/**
 * apps/api/src/modules/notifications/notifications.service.ts
 * implementa el módulo notifications (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { FiltroListaNotificaciones } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import type {
  IRepositorioNotificaciones,
  ResultadoListaNotificaciones,
  RegistroNotificacion,
} from './notifications.repository.ts';

/**
 * Representa notificaciones del módulo notifications.service.
 */
export class ServicioNotificaciones {
  constructor(private readonly repository: IRepositorioNotificaciones) {}

  /**
   * Lista listar en notifications.service.
   * @param userId - Valor de userId.
   * @param filter - Valor de filter.
   */
  public listar(userId: string, filter: FiltroListaNotificaciones): Promise<ResultadoListaNotificaciones> {
    return this.repository.listar(userId, filter);
  }

  /**
   * Marca leida en notifications.service.
   * @param userId - Valor de userId.
   * @param notificationId - Valor de notificationId.
   * @param now - Valor de now.
   */
  public async marcarLeida(
    userId: string,
    notificationId: string,
    now: Date = new Date()
  ): Promise<RegistroNotificacion> {
    const notification = await this.repository.buscarPorId(notificationId);
    // Condición: !notification || notification.userId !== userId.
    if (!notification || notification.userId !== userId) {
      throw new ErrorDominio(
        'RECURSO_NO_ENCONTRADO',
        404,
        'La notificación no existe.'
      );
    }

    // Condición: notification.readAt.
    if (notification.readAt) {
      return notification;
    }

    return this.repository.marcarLeida(notification.id, now);
  }

  /**
   * Marca todas leidas en notifications.service.
   * @param userId - Valor de userId.
   * @param now - Valor de now.
   */
  public async marcarTodasLeidas(userId: string, now: Date = new Date()): Promise<number> {
    return this.repository.marcarTodasLeidas(userId, now);
  }
}
