import type { FiltroListaNotificaciones } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import type {
  IRepositorioNotificaciones,
  ResultadoListaNotificaciones,
  RegistroNotificacion,
} from './notifications.repository.ts';

export class ServicioNotificaciones {
  constructor(private readonly repository: IRepositorioNotificaciones) {}

  public listar(userId: string, filter: FiltroListaNotificaciones): Promise<ResultadoListaNotificaciones> {
    return this.repository.listar(userId, filter);
  }

  public async marcarLeida(
    userId: string,
    notificationId: string,
    now: Date = new Date()
  ): Promise<RegistroNotificacion> {
    const notification = await this.repository.buscarPorId(notificationId);
    if (!notification || notification.userId !== userId) {
      throw new ErrorDominio(
        'RECURSO_NO_ENCONTRADO',
        404,
        'La notificación no existe.'
      );
    }

    if (notification.readAt) {
      return notification;
    }

    return this.repository.marcarLeida(notification.id, now);
  }

  public async marcarTodasLeidas(userId: string, now: Date = new Date()): Promise<number> {
    return this.repository.marcarTodasLeidas(userId, now);
  }
}
