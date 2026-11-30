/**
 * apps/web/src/pages/RequestsPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PRIORIDADES, ESTADOS_SOLICITUD, type Prioridad, type EstadoSolicitud } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { EstadoVacio, BloqueError, BloqueCarga } from '../components/Feedback';
import { Icono } from '../components/Icon';
import { EncabezadoPagina, Paginacion, EtiquetaPrioridad, EtiquetaEstado } from '../components/Ui';
import { api } from '../lib/api';
import type { RespuestaLista, ResumenSolicitud } from '../lib/types';
import {
  ETIQUETAS_PRIORIDAD,
  ETIQUETAS_ESTADO,
  formatearFechaHora,
} from '../lib/utils';

/**
 * Realiza la operación solicitudes en RequestsPage.
 */
export function PaginaSolicitudes() {
  const { user } = usarAutenticacion();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [status, setStatus] = useState<EstadoSolicitud | ''>('');
  const [priority, setPriority] = useState<Prioridad | ''>('');
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('pageSize', '15');
    // Condición: deferredSearch.trim().
    if (deferredSearch.trim()) params.set('search', deferredSearch.trim());
    // Condición: status.
    if (status) params.set('status', status);
    // Condición: priority.
    if (priority) params.set('priority', priority);
    // Condición: overdue.
    if (overdue) params.set('overdue', 'true');
    params.set('sort', '-createdAt');
    return params.toString();
  }, [page, deferredSearch, status, priority, overdue]);

  const query = useQuery({
    queryKey: ['requests', queryString],
    queryFn: () => api.listar<ResumenSolicitud>(`/solicitudes?${queryString}`),
  });

  const canCreate = user?.role === 'CLIENTE' || user?.role === 'COORDINADOR' || user?.role === 'ADMIN';
  const response: RespuestaLista<ResumenSolicitud> | undefined = query.data;

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow="Operación"
        title="Solicitudes"
        description="Consulta, filtra y da seguimiento a los casos registrados."
        actions={
          canCreate ? (
            <Link to="/solicitudes/nueva" className="btn btn-primary">
              <Icono name="plus" size={16} /> Nueva solicitud
            </Link>
          ) : undefined
        }
      />

      <div className="filter-bar">
        <label className="search-field">
          <Icono name="search" size={17} />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Buscar por código o descripción…"
            aria-label="Buscar solicitudes"
          />
        </label>

        <label className="compact-field">
          <span>Estado</span>
          <select
            value={status}
            onChange={(event) => { setStatus(event.target.value as EstadoSolicitud | ''); setPage(1); }}
          >
            <option value="">Todos</option>
            {ESTADOS_SOLICITUD.map((item) => (
              <option key={item} value={item}>{ETIQUETAS_ESTADO[item]}</option>
            ))}
          </select>
        </label>

        <label className="compact-field">
          <span>Prioridad</span>
          <select
            value={priority}
            onChange={(event) => { setPriority(event.target.value as Prioridad | ''); setPage(1); }}
          >
            <option value="">Todas</option>
            {PRIORIDADES.map((item) => (
              <option key={item} value={item}>{ETIQUETAS_PRIORIDAD[item]}</option>
            ))}
          </select>
        </label>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={overdue}
            onChange={(event) => { setOverdue(event.target.checked); setPage(1); }}
          />
          <span>Solo vencidas</span>
        </label>
      </div>

      {query.isLoading && <BloqueCarga label="Cargando solicitudes…" />}
      {query.isError && <BloqueError error={query.error} onRetry={() => void query.refetch()} />}

      {response && (
        <>
          {response.data.length === 0 ? (
            <EstadoVacio
              title="No hay solicitudes"
              message="Prueba con otros filtros o registra una solicitud nueva."
            />
          ) : (
            <div className="card table-card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Cliente / sede</th>
                      <th>Categoría</th>
                      <th>Prioridad</th>
                      <th>Estado</th>
                      <th>Responsable</th>
                      <th>Vence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {response.data.map((request) => (
                      <tr key={request.id} className={request.isOverdue ? 'row-overdue' : undefined}>
                        <td>
                          <Link to={`/solicitudes/${request.id}`} className="code-link">
                            {request.code}
                          </Link>
                          <div className="cell-sub">{formatearFechaHora(request.createdAt)}</div>
                        </td>
                        <td>
                          <strong>{request.client?.businessName ?? '—'}</strong>
                          <div className="cell-sub">{request.site?.name ?? '—'}</div>
                        </td>
                        <td>{request.category?.name ?? '—'}</td>
                        <td><EtiquetaPrioridad priority={request.priority} /></td>
                        <td><EtiquetaEstado status={request.status} /></td>
                        <td>{request.assignedTechnician?.fullName ?? <span className="muted">Sin asignar</span>}</td>
                        <td>
                          <span className={request.isOverdue ? 'text-danger' : undefined}>
                            {formatearFechaHora(request.dueAt)}
                          </span>
                          {request.isOverdue && <div className="cell-sub text-danger">Vencida</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Paginacion page={page} totalPages={response.meta.totalPages} onChange={setPage} />
            </div>
          )}
          <p className="list-summary">{response.meta.total} solicitudes encontradas</p>
        </>
      )}
    </div>
  );
}
