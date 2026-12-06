/**
 * apps/web/src/pages/DashboardPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ResumenPanel, MiResumen, Prioridad, EstadoSolicitud } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { EstadoVacio, BloqueError, BloqueCarga } from '../components/Feedback';
import { Icono } from '../components/Icon';
import { Tarjeta, EncabezadoPagina, TarjetaEstadistica } from '../components/Ui';
import StarBorder from '../components/bits/StarBorder';
import { api } from '../lib/api';
import {
  ETIQUETAS_PRIORIDAD,
  ETIQUETAS_ESTADO,
  rangoMes,
  tonoPrioridad,
  tonoEstado,
} from '../lib/utils';

/**
 * Define el tipo DatosPanel para DashboardPage.
 */
type DatosPanel = ResumenPanel | MiResumen;

/**
 * Comprueba si resumen en DashboardPage.
 * @param data - Valor de data.
 */
function esResumen(data: DatosPanel): data is ResumenPanel {
  return 'technicianLoad' in data;
}

/**
 * Realiza la operación panel en DashboardPage.
 */
export function PaginaPanel() {
  const { user } = usarAutenticacion();
  const defaults = useMemo(rangoMes, []);
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);

  const isGlobal = user?.role === 'ADMIN' || user?.role === 'COORDINADOR';
  const canCreate = isGlobal || user?.role === 'CLIENTE';
  const endpoint = isGlobal ? '/dashboard/indicadores' : '/dashboard/mi-resumen';

  const query = useQuery({
    queryKey: ['dashboard', endpoint, from, to],
    queryFn: () => api.obtener<DatosPanel>(`${endpoint}?from=${from}&to=${to}`),
    enabled: Boolean(from && to),
  });

  const data = query.data;
  const total = data?.byStatus.reduce((sum, item) => sum + item.count, 0) ?? 0;
  const maxStatus = Math.max(1, ...(data?.byStatus.map((item) => item.count) ?? [1]));
  const maxPriority = Math.max(1, ...(data?.byPriority.map((item) => item.count) ?? [1]));
  const maxEvolution = Math.max(
    1,
    ...(data && esResumen(data)
      ? data.evolution.map((item) => Math.max(item.created, item.resolved))
      : [1])
  );

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow={isGlobal ? 'Operación global' : 'Mi actividad'}
        title="Dashboard"
        description={
          isGlobal
            ? 'Indicadores del servicio en el rango seleccionado.'
            : 'Resumen de las solicitudes vinculadas a tu cuenta.'
        }
        actions={
          <>
            <div className="date-range">
              <label>
                <span>Desde</span>
                <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} />
              </label>
              <label>
                <span>Hasta</span>
                <input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
              </label>
            </div>
            {canCreate && (
              <StarBorder
                as={Link}
                to="/solicitudes/nueva"
                className="btn-star"
                color="#5eead4"
                trailColor="#22d3ee"
                backgroundColor="transparent"
                textColor="#f0fdfa"
                borderColor="rgba(94, 234, 212, 0.38)"
                radius={10}
                thickness={1}
                duration={5}
                trailLength={0.3}
                glow={0.75}
                hover="brighten"
              >
                <Icono name="plus" size={16} /> Nueva solicitud
              </StarBorder>
            )}
          </>
        }
      />

      {query.isLoading && <BloqueCarga label="Calculando indicadores…" />}
      {query.isError && <BloqueError error={query.error} onRetry={() => void query.refetch()} />}

      {data && (
        <>
          <div className="stat-grid">
            <TarjetaEstadistica label="Solicitudes del rango" value={total} hint="Creadas en el período" tone="brand" />
            <TarjetaEstadistica
              label="Tiempo promedio"
              value={`${data.avgResolutionHours.toFixed(1)} h`}
              hint="Resolución, descontando pausas"
            />
            <TarjetaEstadistica
              label="Cumplimiento SLA"
              value={`${data.slaCompliance.percentage.toFixed(1)}%`}
              hint={`${data.slaCompliance.within} de ${data.slaCompliance.total} resueltas a tiempo`}
              tone={data.slaCompliance.percentage >= 90 ? 'success' : 'danger'}
            />
            <TarjetaEstadistica
              label="Vencidas abiertas"
              value={data.overdue}
              hint="Requieren atención inmediata"
              tone={data.overdue > 0 ? 'danger' : 'success'}
            />
          </div>

          {total === 0 && data.overdue === 0 ? (
            <EstadoVacio
              title="Sin actividad en el rango"
              message="Cambia las fechas o registra una nueva solicitud para comenzar."
            />
          ) : (
            <>
              <div className="grid grid-2 dashboard-grid">
                <Tarjeta>
                  <div className="card-heading">
                    <h2>Distribución por estado</h2>
                    <p>Solicitudes creadas en el período.</p>
                  </div>
                  <div className="bar-list">
                    {data.byStatus.length === 0 && <p className="muted">Sin datos.</p>}
                    {data.byStatus.map((item) => (
                      <div className="bar-row" key={item.status}>
                        <div className="bar-label">
                          <span className={`badge ${tonoEstado(item.status as EstadoSolicitud)}`}>
                            {ETIQUETAS_ESTADO[item.status as EstadoSolicitud]}
                          </span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="bar-track">
                          <span
                            className={`bar-fill ${tonoEstado(item.status as EstadoSolicitud)}`}
                            style={{ width: `${(item.count / maxStatus) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Tarjeta>

                <Tarjeta>
                  <div className="card-heading">
                    <h2>Distribución por prioridad</h2>
                    <p>Volumen según criticidad declarada.</p>
                  </div>
                  <div className="bar-list">
                    {data.byPriority.length === 0 && <p className="muted">Sin datos.</p>}
                    {data.byPriority.map((item) => (
                      <div className="bar-row" key={item.priority}>
                        <div className="bar-label">
                          <span className={`badge ${tonoPrioridad(item.priority as Prioridad)}`}>
                            {ETIQUETAS_PRIORIDAD[item.priority as Prioridad]}
                          </span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="bar-track">
                          <span
                            className={`bar-fill ${tonoPrioridad(item.priority as Prioridad)}`}
                            style={{ width: `${(item.count / maxPriority) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Tarjeta>
              </div>

              {esResumen(data) && (
                <>
                                <Tarjeta>
                  <div className="card-heading">
                    <h2>Evolución del rango</h2>
                    <p>Creadas vs. resueltas por período.</p>
                  </div>
                  <div className="chart-legend">
                    <span><i className="legend-created" /> Creadas</span>
                    <span><i className="legend-resolved" /> Resueltas</span>
                  </div>
                  <div className="evolution-chart" aria-hidden="true">
                    {data.evolution.map((point) => (
                      <div className="evolution-column" key={point.date}>
                        <div className="evolution-bars">
                          <span
                            className="evolution-bar created"
                            style={{ height: `${(point.created / maxEvolution) * 100}%` }}
                            title={`${point.created} creadas`}
                          />
                          <span
                            className="evolution-bar resolved"
                            style={{ height: `${(point.resolved / maxEvolution) * 100}%` }}
                            title={`${point.resolved} resueltas`}
                          />
                        </div>
                        <small>{point.date.slice(5).replace('-', '/')}</small>
                      </div>
                    ))}
                  </div>
                  <table className="sr-only">
                    <caption>Evolución de solicitudes por período</caption>
                    <thead>
                      <tr><th>Período</th><th>Creadas</th><th>Resueltas</th></tr>
                    </thead>
                    <tbody>
                      {data.evolution.map((point) => (
                        <tr key={`accessible-${point.date}`}>
                          <th scope="row">{point.date}</th>
                          <td>{point.created}</td>
                          <td>{point.resolved}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Tarjeta>
  
  
                <Tarjeta>
                  <div className="card-heading">
                    <h2>Carga de técnicos</h2>
                    <p>Asignaciones vigentes frente a la capacidad máxima.</p>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Técnico</th>
                          <th>Carga</th>
                          <th>Capacidad</th>
                          <th>Ocupación</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.technicianLoad.length === 0 && (
                          <tr><td colSpan={4} className="muted">Sin técnicos registrados.</td></tr>
                        )}
                        {data.technicianLoad.map((tech) => {
                          const ratio = tech.capacity > 0 ? tech.active / tech.capacity : 0;
                          return (
                            <tr key={tech.technicianId}>
                              <td><strong>{tech.fullName}</strong></td>
                              <td>{tech.active}</td>
                              <td>{tech.capacity}</td>
                              <td>
                                <div className="capacity-cell">
                                  <div className="bar-track">
                                    <span
                                      className={`bar-fill ${ratio >= 0.9 ? 'danger' : ratio >= 0.7 ? 'warning' : 'success'}`}
                                      style={{ width: `${Math.min(ratio * 100, 100)}%` }}
                                    />
                                  </div>
                                  <span>{Math.round(ratio * 100)}%</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Tarjeta>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
