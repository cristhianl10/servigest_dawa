/**
 * apps/web/src/pages/NotificationsPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { usarAviso } from '../components/Toast';
import { BloqueVacio, BloqueError, BloqueCarga } from '../components/Feedback';
import { Icono } from '../components/Icon';
import { Tarjeta, EncabezadoPagina, Paginacion } from '../components/Ui';
import { api } from '../lib/api';
import type { ElementoNotificacion } from '../lib/types';
import { combinarClases, mensajeError, formatearFechaHora } from '../lib/utils';

/**
 * Constante TYPE_LABELS de configuración de NotificationsPage.
 */
/**
 * Constante TYPE_LABELS de configuración de NotificationsPage.
 */
const TYPE_LABELS: Record<string, string> = {
  SOLICITUD_CREADA: 'Nueva solicitud',
  ASIGNACION: 'Asignación',
  CAMBIO_ESTADO: 'Cambio de estado',
  COMENTARIO: 'Comentario',
  SLA_POR_VENCER: 'SLA por vencer',
  SLA_VENCIDO: 'SLA vencido',
  REAPERTURA: 'Reapertura',
};

/**
 * Realiza la operación notificaciones en NotificationsPage.
 */
export function PaginaNotificaciones() {
  const aviso = usarAviso();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const query = useQuery({
    queryKey: ['notifications', 'page', page, unreadOnly],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '15' });
      // Condición: unreadOnly.
      if (unreadOnly) params.set('unread', 'true');
      return api.listar<ElementoNotificacion>(`/notificaciones?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markRead = async (notification: ElementoNotificacion) => {
    // Condición: notification.read.
    if (notification.read) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.actualizar(`/notificaciones/${notification.id}/leida`, {});
      invalidate();
    } catch (err) {
      aviso.fallo('No se pudo marcar como leída', mensajeError(err));
    }
  };

  const markAll = async () => {
    // Bloque con manejo controlado de errores.
    try {
      await api.enviar('/notificaciones/leer-todas', {});
      aviso.exito('Notificaciones marcadas como leídas');
      invalidate();
    } catch (err) {
      aviso.fallo('No se pudieron actualizar las notificaciones', mensajeError(err));
    }
  };

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow="Bandeja"
        title="Notificaciones"
        description="Eventos de tus solicitudes y asignaciones, en tiempo real."
        actions={
          <div className="action-bar">
            <label className="toggle">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => {
                  setUnreadOnly(event.target.checked);
                  setPage(1);
                }}
              />
              <span>Solo no leídas</span>
            </label>
            <button type="button" className="btn btn-ghost" onClick={() => void markAll()}>
              Marcar todas como leídas
            </button>
          </div>
        }
      />

      <Tarjeta>
        {query.isLoading && <BloqueCarga label="Cargando notificaciones…" />}
        {query.isError && <BloqueError error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && query.data.data.length === 0 && (
          <BloqueVacio
            title="Bandeja al día"
            description={unreadOnly ? 'No tienes notificaciones pendientes.' : 'Aún no has recibido notificaciones.'}
          />
        )}
        {query.data && query.data.data.length > 0 && (
          <ul className="notification-list">
            {query.data.data.map((notification) => (
              <li
                key={notification.id}
                className={combinarClases('notification-item', !notification.read && 'unread')}
              >
                <span className="notification-bell"><Icono name="bell" size={17} /></span>
                <div className="notification-body">
                  <div className="notification-head">
                    <strong>{notification.title}</strong>
                    <span className="badge neutral">
                      {TYPE_LABELS[notification.type] ?? notification.type}
                    </span>
                  </div>
                  <p>{notification.body}</p>
                  <small>{formatearFechaHora(notification.createdAt)}</small>
                  <div className="notification-actions">
                    {notification.requestId && (
                      <Link to={`/solicitudes/${notification.requestId}`} className="link">
                        Ver solicitud
                      </Link>
                    )}
                    {!notification.read && (
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => void markRead(notification)}
                      >
                        Marcar como leída
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {query.data && (
          <Paginacion
            page={query.data.meta.page}
            totalPages={query.data.meta.totalPages}
            onChange={setPage}
          />
        )}
      </Tarjeta>
    </div>
  );
}
