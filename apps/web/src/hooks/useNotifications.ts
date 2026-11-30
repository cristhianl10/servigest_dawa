/**
 * C:/Users/jerem/Documents/GitHub/servigest_dawa/apps/web/src/hooks/useNotifications.ts
 * define un hook de React con lógica reutilizable.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */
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
    // Condición: !user.
    if (!user) return;
    // Bloque con manejo controlado de errores.
    try {
      const response = await api.listar<ElementoNotificacion>('/notificaciones?page=1&pageSize=1');
      establecerCantidadNoLeidas(response.meta.unreadCount ?? 0);
    } catch {
      // El badge no debe romper la sesiÃ³n si la consulta falla.
    }
  }, [user]);

  useEffect(() => {
    // Condición: !user.
    if (!user) {
      establecerCantidadNoLeidas(0);
      establecerConectado(false);
      return;
    }
    void refrescarNoLeidas();
  }, [user, refrescarNoLeidas]);

  useEffect(() => {
    // Condición: !user.
    if (!user) return;

    let attempt = 0;
    let disposed = false;

    const scheduleReconnect = () => {
      // Condición: disposed.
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
      // Condición: disposed.
      if (disposed) return;
      abortRef.current = new AbortController();

      // Bloque con manejo controlado de errores.
      try {
        let token = obtenerTokenAcceso();
        // Condición: !token.
        if (!token) token = await refrescarTokenAcceso();
        // Condición: !token.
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

        // Condición: !response.ok.
        if (!response.ok) {
          // Condición: response.status === 401.
          if (response.status === 401) {
            const renewed = await refrescarTokenAcceso();
            // Condición: renewed.
            if (renewed) {
              scheduleReconnect();
              return;
            }
          }
          scheduleReconnect();
          return;
        }

        // Condición: !response.body.
        if (!response.body) {
          scheduleReconnect();
          return;
        }

        attempt = 0;
        establecerConectado(true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        // Bucle mientras: !disposed.
        while (!disposed) {
          const { done, value } = await reader.read();
          // Condición: done.
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf('\n\n');
          // Bucle mientras: boundary >= 0.
          while (boundary >= 0) {
            const chunk = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf('\n\n');

            // Condición: !chunk || chunk.startsWith(':').
            if (!chunk || chunk.startsWith(':')) continue;
            const lines = chunk.split('\n');
            const eventName = lines.find((line) => line.startsWith('event:'))?.slice(6).trim();
            const data = lines
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim())
              .join('\n');

            // Condición: eventName === 'notification' && data.
            if (eventName === 'notification' && data) {
              // Bloque con manejo controlado de errores.
              try {
                handleEvent(JSON.parse(data) as EventoNotificacion);
              } catch {
                // Ignorar payload invÃ¡lido y mantener el stream.
              }
            }
          }
        }
        establecerConectado(false);
        // Condición: !disposed.
        if (!disposed) scheduleReconnect();
      } catch (err) {
        // Condición: disposed || (err as DOMException)?.name === 'AbortError'.
        if (disposed || (err as DOMException)?.name === 'AbortError') return;
        // Condición: err instanceof ErrorApi && err.status === 401.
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
      // Condición: reconnectRef.current.
      if (reconnectRef.current) window.clearTimeout(reconnectRef.current);
    };
  }, [user, queryClient, refrescarNoLeidas, aviso]);

  return { cantidadNoLeidas, conectado, refrescarNoLeidas };
}

