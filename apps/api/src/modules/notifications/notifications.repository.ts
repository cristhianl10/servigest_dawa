/**
 * apps/api/src/modules/notifications/notifications.repository.ts
 * implementa el módulo notifications (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { PrismaClient } from '@prisma/client';
import type { FiltroListaNotificaciones, TipoNotificacion } from '@servigest/shared';

/**
 * Describe la estructura de notificacion usada en notifications.repository.
 */
export interface RegistroNotificacion {
  id: string;
  userId: string;
  requestId: string | null;
  type: TipoNotificacion;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
}

/**
 * Describe la estructura de lista notificaciones usada en notifications.repository.
 */
export interface ResultadoListaNotificaciones {
  items: RegistroNotificacion[];
  total: number;
  unreadCount: number;
}

/**
 * Describe la estructura de repositorio notificaciones usada en notifications.repository.
 */
export interface IRepositorioNotificaciones {
  /**
   * Lista listar en notifications.repository.
   * @param userId - Valor de userId.
   * @param filter - Valor de filter.
   */
  listar(userId: string, filter: FiltroListaNotificaciones): Promise<ResultadoListaNotificaciones>;
  /**
   * Busca por id en notifications.repository.
   * @param id - Valor de id.
   */
  buscarPorId(id: string): Promise<RegistroNotificacion | null>;
  /**
   * Marca leida en notifications.repository.
   * @param id - Valor de id.
   * @param readAt - Valor de readAt.
   */
  marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion>;
  /**
   * Marca todas leidas en notifications.repository.
   * @param userId - Valor de userId.
   * @param readAt - Valor de readAt.
   */
  marcarTodasLeidas(userId: string, readAt: Date): Promise<number>;
}

/**
 * Realiza la operación registro en notifications.repository.
 * @param row - Valor de row.
 */
function aRegistro(row: {
  id: string;
  userId: string;
  requestId: string | null;
  type: string;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
}): RegistroNotificacion {
  return {
    id: row.id,
    userId: row.userId,
    requestId: row.requestId,
    type: row.type as TipoNotificacion,
    title: row.title,
    body: row.body,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

/**
 * Representa notificaciones prisma del módulo notifications.repository.
 */
export class RepositorioNotificacionesPrisma implements IRepositorioNotificaciones {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Lista listar en notifications.repository.
   * @param userId - Valor de userId.
   * @param filter - Valor de filter.
   */
  public async listar(
    userId: string,
    filter: FiltroListaNotificaciones
  ): Promise<ResultadoListaNotificaciones> {
    const where = {
      userId,
      ...(filter.unread ? { readAt: null } : {}),
    };

    const [rows, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return { items: rows.map(aRegistro), total, unreadCount };
  }

  /**
   * Busca por id en notifications.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroNotificacion | null> {
    const row = await this.prisma.notification.findUnique({ where: { id } });
    return row ? aRegistro(row) : null;
  }

  /**
   * Marca leida en notifications.repository.
   * @param id - Valor de id.
   * @param readAt - Valor de readAt.
   */
  public async marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion> {
    const row = await this.prisma.notification.update({
      where: { id },
      data: { readAt },
    });
    return aRegistro(row);
  }

  /**
   * Marca todas leidas en notifications.repository.
   * @param userId - Valor de userId.
   * @param readAt - Valor de readAt.
   */
  public async marcarTodasLeidas(userId: string, readAt: Date): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt },
    });
    return result.count;
  }
}

/**
 * Describe la estructura de semilla usada en notifications.repository.
 */
export interface NotificacionSemilla {
  id: string;
  userId: string;
  requestId?: string | null;
  type: TipoNotificacion;
  title: string;
  body: string;
  readAt?: Date | null;
  createdAt: Date;
}

/**
 * Representa notificaciones memoria del módulo notifications.repository.
 */
export class RepositorioNotificacionesMemoria implements IRepositorioNotificaciones {
  private notifications: RegistroNotificacion[];

  constructor(seed: NotificacionSemilla[] = []) {
    this.notifications = seed.map((item) => ({
      id: item.id,
      userId: item.userId,
      requestId: item.requestId ?? null,
      type: item.type,
      title: item.title,
      body: item.body,
      readAt: item.readAt ?? null,
      createdAt: item.createdAt,
    }));
  }

  /**
   * Lista listar en notifications.repository.
   * @param userId - Valor de userId.
   * @param filter - Valor de filter.
   */
  public async listar(
    userId: string,
    filter: FiltroListaNotificaciones
  ): Promise<ResultadoListaNotificaciones> {
    const own = this.notifications.filter((item) => item.userId === userId);
    const filtered = filter.unread ? own.filter((item) => item.readAt === null) : own;
    const sorted = [...filtered].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    const start = (filter.page - 1) * filter.pageSize;

    return {
      items: sorted.slice(start, start + filter.pageSize),
      total: sorted.length,
      unreadCount: own.filter((item) => item.readAt === null).length,
    };
  }

  /**
   * Busca por id en notifications.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroNotificacion | null> {
    return this.notifications.find((item) => item.id === id) ?? null;
  }

  /**
   * Marca leida en notifications.repository.
   * @param id - Valor de id.
   * @param readAt - Valor de readAt.
   */
  public async marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion> {
    const notification = this.notifications.find((item) => item.id === id);
    // Condición: !notification.
    if (!notification) {
      throw new Error(`Notification ${id} not found`);
    }
    notification.readAt = readAt;
    return notification;
  }

  /**
   * Marca todas leidas en notifications.repository.
   * @param userId - Valor de userId.
   * @param readAt - Valor de readAt.
   */
  public async marcarTodasLeidas(userId: string, readAt: Date): Promise<number> {
    let count = 0;
    // Bucle: for (const item of this.notifications) { .
    for (const item of this.notifications) {
      // Condición: item.userId === userId && item.readAt === null.
      if (item.userId === userId && item.readAt === null) {
        item.readAt = readAt;
        count++;
      }
    }
    return count;
  }
}
