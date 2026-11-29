import { PrismaClient } from '@prisma/client';
import type { FiltroListaNotificaciones, TipoNotificacion } from '@servigest/shared';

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

export interface ResultadoListaNotificaciones {
  items: RegistroNotificacion[];
  total: number;
  unreadCount: number;
}

export interface IRepositorioNotificaciones {
  listar(userId: string, filter: FiltroListaNotificaciones): Promise<ResultadoListaNotificaciones>;
  buscarPorId(id: string): Promise<RegistroNotificacion | null>;
  marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion>;
  marcarTodasLeidas(userId: string, readAt: Date): Promise<number>;
}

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

export class RepositorioNotificacionesPrisma implements IRepositorioNotificaciones {
  constructor(private readonly prisma: PrismaClient) {}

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

  public async buscarPorId(id: string): Promise<RegistroNotificacion | null> {
    const row = await this.prisma.notification.findUnique({ where: { id } });
    return row ? aRegistro(row) : null;
  }

  public async marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion> {
    const row = await this.prisma.notification.update({
      where: { id },
      data: { readAt },
    });
    return aRegistro(row);
  }

  public async marcarTodasLeidas(userId: string, readAt: Date): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt },
    });
    return result.count;
  }
}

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

  public async buscarPorId(id: string): Promise<RegistroNotificacion | null> {
    return this.notifications.find((item) => item.id === id) ?? null;
  }

  public async marcarLeida(id: string, readAt: Date): Promise<RegistroNotificacion> {
    const notification = this.notifications.find((item) => item.id === id);
    if (!notification) {
      throw new Error(`Notification ${id} not found`);
    }
    notification.readAt = readAt;
    return notification;
  }

  public async marcarTodasLeidas(userId: string, readAt: Date): Promise<number> {
    let count = 0;
    for (const item of this.notifications) {
      if (item.userId === userId && item.readAt === null) {
        item.readAt = readAt;
        count++;
      }
    }
    return count;
  }
}
