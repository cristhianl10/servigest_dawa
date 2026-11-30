import type { EventoNotificacion } from '@servigest/shared';

/**
 * Describe la estructura de sse usada en sse-hub.
 */
export interface EscrituraSse {
  /**
   * Realiza la operación write en sse-hub.
   * @param chunk - Valor de chunk.
   */
  write(chunk: string): boolean;
  writableEnded?: boolean;
  /**
   * Realiza la operación header en sse-hub.
   * @param name - Valor de name.
   * @param value - Valor de value.
   */
  setHeader?(name: string, value: string): void;
  /**
   * Realiza la operación headers en sse-hub.
   */
  flushHeaders?(): void;
  /**
   * Realiza la operación on en sse-hub.
   * @param event - Valor de event.
   * @param listener - Valor de listener.
   */
  on?(event: string, listener: () => void): void;
}

/**
 * Describe la estructura de sse usada en sse-hub.
 */
export interface ClienteSse {
  userId: string;
  res: EscrituraSse;
  lastEventId?: string;
}

/**
 * Representa sse del módulo sse-hub.
 */
export class CentroSse {
  private static instance: CentroSse;
  private clients: Map<string, Set<EscrituraSse>> = new Map();
  private eventHistory: Map<string, EventoNotificacion> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private currentEventCounter: number = 1000;

  private constructor() {
    this.startHeartbeat();
  }

  /**
   * Realiza la operación instance en sse-hub.
   */
  public static getInstance(): CentroSse {
    if (!CentroSse.instance) {
      CentroSse.instance = new CentroSse();
    }
    return CentroSse.instance;
  }

  /**
   * Realiza la operación heartbeat en sse-hub.
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      for (const [_, connectionSet] of this.clients.entries()) {
        for (const res of connectionSet) {
          if (!res.writableEnded) {
            res.write(': ping\n\n');
          }
        }
      }
    }, 25000);
    this.heartbeatInterval.unref?.();
  }

  /**
   * Realiza la operación client en sse-hub.
   * @param userId - Valor de userId.
   * @param res - Valor de res.
   * @param lastEventId - Valor de lastEventId.
   */
  public registerClient(userId: string, res: EscrituraSse, lastEventId?: string): void {
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    const userClients = this.clients.get(userId)!;
    userClients.add(res);

    res.setHeader?.('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader?.('Cache-Control', 'no-cache, no-transform');
    res.setHeader?.('Connection', 'keep-alive');
    res.setHeader?.('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write('event: ready\ndata: {"status":"connected"}\n\n');

    if (lastEventId) {
      this.replayEventsAfter(userId, lastEventId, res);
    }

    res.on?.('close', () => {
      this.removeClient(userId, res);
    });
  }

  /**
   * Realiza la operación client en sse-hub.
   * @param userId - Valor de userId.
   * @param res - Valor de res.
   */
  public removeClient(userId: string, res: EscrituraSse): void {
    const userClients = this.clients.get(userId);
    if (userClients) {
      userClients.delete(res);
      if (userClients.size === 0) {
        this.clients.delete(userId);
      }
    }
  }

  /**
   * Realiza la operación to users en sse-hub.
   * @param userIds - Valor de userIds.
   * @param event - Valor de event.
   */
  public publishToUsers(userIds: string[], event: EventoNotificacion): void {
    this.currentEventCounter++;
    const sseEventId = String(this.currentEventCounter);

    this.eventHistory.set(sseEventId, event);
    if (this.eventHistory.size > 200) {
      const oldestKey = this.eventHistory.keys().next().value;
      if (oldestKey) this.eventHistory.delete(oldestKey);
    }

    const payload = `id: ${sseEventId}\nevent: notification\ndata: ${JSON.stringify(event)}\n\n`;

    for (const userId of userIds) {
      const userConnections = this.clients.get(userId);
      if (userConnections) {
        for (const res of userConnections) {
          if (!res.writableEnded) {
            res.write(payload);
          }
        }
      }
    }
  }

  /**
   * Realiza la operación events after en sse-hub.
   * @param _userId - Valor de _userId.
   * @param lastEventId - Valor de lastEventId.
   * @param res - Valor de res.
   */
  private replayEventsAfter(_userId: string, lastEventId: string, res: EscrituraSse): void {
    const lastIdNum = parseInt(lastEventId, 10);
    if (isNaN(lastIdNum)) return;

    for (const [idStr, event] of this.eventHistory.entries()) {
      const idNum = parseInt(idStr, 10);
      if (idNum > lastIdNum) {
        res.write(`id: ${idStr}\nevent: notification\ndata: ${JSON.stringify(event)}\n\n`);
      }
    }
  }

  /**
   * Realiza la operación active connections count en sse-hub.
   */
  public getActiveConnectionsCount(): number {
    let total = 0;
    for (const set of this.clients.values()) {
      total += set.size;
    }
    return total;
  }

  /**
   * Realiza la operación destroy en sse-hub.
   */
  public destroy(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    this.clients.clear();
  }
}

/**
 * Valor hubSse utilizado en sse-hub.
 */
export const hubSse = CentroSse.getInstance();
