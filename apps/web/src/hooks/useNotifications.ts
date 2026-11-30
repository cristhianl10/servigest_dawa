import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { EventoNotificacion } from '@servigest/shared';
import {
  API_URL,
  ErrorApi,
  api,
  obtenerTokenAcceso,
  refrescarTokenAcceso,
} from '../lib/api';
import type { ElementoNotificacion } from '../lib/types';
import { usarAviso } from '../components/Toast';
import { usarAutenticacion } from '../auth/AuthContext';

/**
 * Describe la estructura de notificaciones usada en useNotifications.
 */
interface EstadoNotificaciones {
  cantidadNoLeidas: number;
  conectado: boolean;
  refrescarNoLeidas: () => Promise<void>;
}

/**
 * Usa notificaciones en useNotifications.
 */
export function usarNotificaciones(): EstadoNotificaciones {
  const { user } = usarAutenticacion();
  const queryClient = useQueryClient();
  const aviso = usarAviso();
  const [cantidadNoLeidas, establecerCantidadNoLeidas] = useState(0);
  const [conectado, establecerConectado] = useState(false);
  const reconnectRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refrescarNoLeidas = useCallback(async () => {
    if (!user) return;
    try {
      const response = await api.listar<ElementoNotificacion>('/notificaciones?page=1&pageSize=1');
      establecerCantidadNoLeidas(response.meta.unreadCount ?? 0);
    } catch {
      // El badge no debe romper la sesiÃ³n si la consulta falla.
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      establecerCantidadNoLeidas(0);
      establecerConectado(false);
      return;
    }
    void refrescarNoLeidas();
  }, [user, refrescarNoLeidas]);

  useEffect(() => {
    if (!user) return;

    let attempt = 0;
    let disposed = false;

    const scheduleReconnect = () => {
      if (disposed) return;
      attempt += 1;
      const delay = Math.min(30_000, 1_000 * 2 ** Math.min(attempt, 5));
      reconnectRef.current = window.setTimeout(() => void connect(), delay);
    };

    const handleEvent = (event: EventoNotificacion) => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['requests'] });
      void refrescarNoLeidas();
      aviso.notificar({
        titulo: event.title,
        mensaje: event.body,
        tono: 'info',
      });
    };

    const connect = async () => {
      if (disposed) return;
      abortRef.current = new AbortController();

      try {
        let token = obtenerTokenAcceso();
        if (!token) token = await refrescarTokenAcceso();
        if (!token) {
          scheduleReconnect();
          return;
        }

        const response = await fetch(`${API_URL}/notificaciones/stream`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
          },
          signal: abortRef.current.signal,
          credentials: 'include',
        });

        if (!response.ok) {
          if (response.status === 401) {
            const renewed = await refrescarTokenAcceso();
            if (renewed) {
              scheduleReconnect();
              return;
            }
          }
          scheduleReconnect();
          return;
        }

        if (!response.body) {
          scheduleReconnect();
          return;
        }

        attempt = 0;
        establecerConectado(true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!disposed) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf('\n\n');
          while (boundary >= 0) {
            const chunk = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf('\n\n');

            if (!chunk || chunk.startsWith(':')) continue;
            const lines = chunk.split('\n');
            const eventName = lines.find((line) => line.startsWith('event:'))?.slice(6).trim();
            const data = lines
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim())
              .join('\n');

            if (eventName === 'notification' && data) {
              try {
                handleEvent(JSON.parse(data) as EventoNotificacion);
              } catch {
                // Ignorar payload invÃ¡lido y mantener el stream.
              }
            }
          }
        }
        establecerConectado(false);
        if (!disposed) scheduleReconnect();
      } catch (err) {
        if (disposed || (err as DOMException)?.name === 'AbortError') return;
        if (err instanceof ErrorApi && err.status === 401) {
          await refrescarTokenAcceso();
        }
        establecerConectado(false);
        scheduleReconnect();
      }
    };

    void connect();

    return () => {
      disposed = true;
      establecerConectado(false);
      abortRef.current?.abort();
      if (reconnectRef.current) window.clearTimeout(reconnectRef.current);
    };
  }, [user, queryClient, refrescarNoLeidas, aviso]);

  return { cantidadNoLeidas, conectado, refrescarNoLeidas };
}

