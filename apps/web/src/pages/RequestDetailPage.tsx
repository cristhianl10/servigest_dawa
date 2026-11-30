/**
 * apps/web/src/pages/RequestDetailPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AccionTransicion } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { usarAviso } from '../components/Toast';
import { BloqueError, BloqueCarga } from '../components/Feedback';
import { Icono } from '../components/Icon';
import { Tarjeta, Modal, EncabezadoPagina, EtiquetaPrioridad, EtiquetaEstado } from '../components/Ui';
import { api, descargarApi } from '../lib/api';
import type { Adjunto, DetalleSolicitud, Tecnico } from '../lib/types';
import {
  ETIQUETAS_ESTADO,
  mensajeError,
  formatearBytes,
  formatearFechaHora,
} from '../lib/utils';

/**
 * Describe la estructura de accion usada en RequestDetailPage.
 */
interface OpcionAccion {
  action: AccionTransicion | 'asignar' | 'reapertura';
  label: string;
  field?: 'comment' | 'reason' | 'resolution';
  minLength?: number;
  tone?: 'primary' | 'danger' | 'ghost';
}

/**
 * Constante ACTION_RULES de configuración de RequestDetailPage.
 */
/**
 * Constante ACTION_RULES de configuración de RequestDetailPage.
 */
const ACTION_RULES: Record<string, OpcionAccion[]> = {
  REGISTRADA: [
    { action: 'aprobar', label: 'Aprobar', tone: 'primary' },
    { action: 'cancelar', label: 'Cancelar', field: 'reason', minLength: 10, tone: 'danger' },
  ],
  APROBADA: [
    { action: 'asignar', label: 'Asignar técnico', tone: 'primary' },
    { action: 'cancelar', label: 'Cancelar', field: 'reason', minLength: 10, tone: 'danger' },
  ],
  ASIGNADA: [
    { action: 'iniciar', label: 'Iniciar trabajo', tone: 'primary' },
    { action: 'asignar', label: 'Reasignar', tone: 'ghost' },
    { action: 'solicitar_info', label: 'Solicitar información', field: 'comment', minLength: 10 },
    { action: 'cancelar', label: 'Cancelar', field: 'reason', minLength: 10, tone: 'danger' },
  ],
  EN_PROCESO: [
    { action: 'resolver', label: 'Resolver', field: 'resolution', minLength: 30, tone: 'primary' },
    { action: 'solicitar_info', label: 'Solicitar información', field: 'comment', minLength: 10 },
    { action: 'cancelar', label: 'Cancelar', field: 'reason', minLength: 10, tone: 'danger' },
  ],
  PENDIENTE_INFO: [
    { action: 'reanudar', label: 'Reanudar trabajo', tone: 'primary' },
    { action: 'cancelar', label: 'Cancelar', field: 'reason', minLength: 10, tone: 'danger' },
  ],
  RESUELTA: [
    { action: 'cerrar', label: 'Cerrar solicitud', tone: 'primary' },
    { action: 'reabrir_trabajo', label: 'Reabrir trabajo', field: 'reason', minLength: 10, tone: 'ghost' },
  ],
  CERRADA: [
    { action: 'reapertura', label: 'Reabrir solicitud', field: 'reason', minLength: 20, tone: 'ghost' },
  ],
};

/**
 * Constante ACTION_ROLES de configuración de RequestDetailPage.
 */
/**
 * Constante ACTION_ROLES de configuración de RequestDetailPage.
 */
const ACTION_ROLES: Record<string, string[]> = {
  aprobar: ['ADMIN', 'COORDINADOR'],
  cancelar: ['ADMIN', 'COORDINADOR', 'CLIENTE'],
  asignar: ['ADMIN', 'COORDINADOR'],
  iniciar: ['TECNICO'],
  solicitar_info: ['TECNICO', 'COORDINADOR'],
  reanudar: ['TECNICO', 'COORDINADOR'],
  resolver: ['TECNICO'],
  cerrar: ['ADMIN', 'COORDINADOR', 'CLIENTE'],
  reapertura: ['ADMIN', 'COORDINADOR'],
  reabrir_trabajo: ['COORDINADOR'],
};

/**
 * Realiza la operación detalle solicitud en RequestDetailPage.
 */
export function PaginaDetalleSolicitud() {
  const { id = '' } = useParams();
  const { user } = usarAutenticacion();
  const aviso = usarAviso();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['request', id],
    queryFn: () => api.obtener<DetalleSolicitud>(`/solicitudes/${id}`),
    enabled: Boolean(id),
  });

  const [selectedAction, setSelectedAction] = useState<OpcionAccion | null>(null);
  const [actionText, setActionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [technicianId, setTechnicianId] = useState('');
  const [assignReason, setAssignReason] = useState('');

  const [uploading, setUploading] = useState(false);

  const request = query.data;

  const techniciansQuery = useQuery({
    queryKey: ['technicians', 'assign', request?.category?.specialtyId],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '100', availability: 'DISPONIBLE' });
      // Condición: request?.category?.specialtyId.
      if (request?.category?.specialtyId) params.set('specialtyId', String(request.category.specialtyId));
      return api.listar<Tecnico>(`/tecnicos?${params.toString()}`);
    },
    enabled: assignOpen,
  });

  const actions = useMemo(() => {
    // Condición: !request || !user.
    if (!request || !user) return [];
    return (ACTION_RULES[request.status] ?? []).filter((option) =>
      ACTION_ROLES[option.action]?.includes(user.role)
    );
  }, [request, user]);

  const refresh = async () => {
    await query.refetch();
    void queryClient.invalidateQueries({ queryKey: ['requests'] });
  };

  const openAction = (option: OpcionAccion) => {
    setSelectedAction(option);
    setActionText('');
  };

  const submitAction = async (event: FormEvent) => {
    event.preventDefault();
    // Condición: !request || !selectedAction.
    if (!request || !selectedAction) return;

    const field = selectedAction.field;
    // Condición: field && actionText.trim().length < (selectedAction.minLength ?? 1).
    if (field && actionText.trim().length < (selectedAction.minLength ?? 1)) {
      aviso.fallo('Comentario demasiado corto', `Mínimo ${selectedAction.minLength} caracteres.`);
      return;
    }

    setSubmitting(true);
    // Bloque con manejo controlado de errores.
    try {
      // Condición: selectedAction.action === 'reapertura'.
      if (selectedAction.action === 'reapertura') {
        await api.enviar(`/solicitudes/${request.id}/reabrir`, {
          reason: actionText.trim(),
          version: request.version,
        });
      } else {
        const body: Record<string, unknown> = {
          action: selectedAction.action,
          version: request.version,
        };
        // Condición: field.
        if (field) body[field] = actionText.trim();
        await api.actualizar(`/solicitudes/${request.id}/estado`, body);
      }
      aviso.exito('Estado actualizado');
      setSelectedAction(null);
      await refresh();
    } catch (err) {
      aviso.fallo('No se pudo actualizar la solicitud', mensajeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitAssignment = async (event: FormEvent) => {
    event.preventDefault();
    // Condición: !request || !technicianId.
    if (!request || !technicianId) return;

    // Condición: request.currentAssignment && assignReason.trim().length < 10.
    if (request.currentAssignment && assignReason.trim().length < 10) {
      aviso.fallo('Motivo requerido', 'La reasignación exige un motivo de al menos 10 caracteres.');
      return;
    }

    setSubmitting(true);
    // Bloque con manejo controlado de errores.
    try {
      await api.enviar(`/solicitudes/${request.id}/asignaciones`, {
        technicianId,
        reason: assignReason.trim() || null,
        version: request.version,
      });
      aviso.exito('Técnico asignado');
      setAssignOpen(false);
      setTechnicianId('');
      setAssignReason('');
      await refresh();
    } catch (err) {
      aviso.fallo('No se pudo asignar el técnico', mensajeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const uploadAttachment = async (file: File | undefined) => {
    // Condición: !file || !request.
    if (!file || !request) return;
    // Condición: file.size > 10 * 1024 * 1024.
    if (file.size > 10 * 1024 * 1024) {
      aviso.fallo('Archivo demasiado grande', 'El máximo permitido es 10 MB.');
      return;
    }
    setUploading(true);
    // Bloque con manejo controlado de errores.
    try {
      await api.subir<Adjunto>(`/solicitudes/${request.id}/adjuntos`, file);
      aviso.exito('Adjunto cargado');
      await refresh();
    } catch (err) {
      aviso.fallo('No se pudo cargar el adjunto', mensajeError(err));
    } finally {
      setUploading(false);
    }
  };

  const downloadAttachment = async (attachment: Adjunto) => {
    // Bloque con manejo controlado de errores.
    try {
      const blob = await descargarApi(`/solicitudes/${id}/adjuntos/${attachment.id}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      aviso.fallo('No se pudo descargar el archivo', mensajeError(err));
    }
  };

  const deleteAttachment = async (attachment: Adjunto) => {
    // Condición: !window.confirm(`¿Eliminar el adjunto "${attachment.fileName}"?`).
    if (!window.confirm(`¿Eliminar el adjunto "${attachment.fileName}"?`)) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.eliminar(`/solicitudes/${id}/adjuntos/${attachment.id}`);
      aviso.exito('Adjunto eliminado');
      await refresh();
    } catch (err) {
      aviso.fallo('No se pudo eliminar el adjunto', mensajeError(err));
    }
  };

  // Condición: query.isLoading.
  if (query.isLoading) return <BloqueCarga label="Cargando expediente…" />;
  // Condición: query.isError.
  if (query.isError) return <BloqueError error={query.error} onRetry={() => void query.refetch()} />;
  // Condición: !request.
  if (!request) return null;

  const canDeleteAttachment = (attachment: Adjunto) =>
    request.status !== 'CERRADA' &&
    request.status !== 'CANCELADA' &&
    (user?.role === 'ADMIN' || user?.role === 'COORDINADOR' || attachment.uploadedBy === user?.id);

  return (
    <div className="page">
      <button type="button" className="back-link" onClick={() => navigate('/solicitudes')}>
        <Icono name="arrowLeft" size={15} /> Volver a solicitudes
      </button>

      <EncabezadoPagina
        title={request.category?.name ?? 'Solicitud de servicio'}
        description={`Expediente ${request.code} · Registrada el ${formatearFechaHora(request.createdAt)} · ${request.client?.businessName ?? ''} · ${request.site?.name ?? ''}`}
        actions={
          <div className="action-bar">
            {actions.map((option) => (
              <button
                key={option.action}
                type="button"
                className={`btn ${option.tone === 'danger' ? 'btn-danger' : option.tone === 'ghost' ? 'btn-ghost' : 'btn-primary'}`}
                onClick={() =>
                  option.action === 'asignar' ? setAssignOpen(true) : openAction(option)
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      {request.isOverdue && (
        <div className="alert alert-error" role="alert">
          <Icono name="alert" size={17} />
          <span>Esta solicitud superó su fecha límite de atención.</span>
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-main">
          <Tarjeta>
            <div className="card-heading">
              <h2>Descripción</h2>
            </div>
            <p className="description-text">{request.description}</p>
            {request.resolution && (
              <div className="callout callout-success">
                <strong>Resolución</strong>
                <p>{request.resolution}</p>
              </div>
            )}
            {request.cancellationReason && (
              <div className="callout callout-danger">
                <strong>Motivo de cancelación</strong>
                <p>{request.cancellationReason}</p>
              </div>
            )}
          </Tarjeta>

          <Tarjeta>
            <div className="card-heading row-between">
              <div>
                <h2>Adjuntos</h2>
                <p>Archivos PDF o imágenes de hasta 10 MB.</p>
              </div>
              {request.status !== 'CERRADA' && request.status !== 'CANCELADA' && (
                <label className={`btn btn-ghost btn-sm ${uploading ? 'disabled' : ''}`}>
                  <Icono name="paperclip" size={15} />
                  {uploading ? 'Cargando…' : 'Adjuntar'}
                  <input
                    type="file"
                    hidden
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={(event) => {
                      void uploadAttachment(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>

            {request.attachments.length === 0 ? (
              <p className="muted">Sin adjuntos registrados.</p>
            ) : (
              <ul className="attachment-list">
                {request.attachments.map((attachment) => (
                  <li key={attachment.id}>
                    <span className="attachment-icon"><Icono name="paperclip" size={16} /></span>
                    <div>
                      <strong>{attachment.fileName}</strong>
                      <small>{formatearBytes(attachment.sizeBytes)} · {formatearFechaHora(attachment.createdAt)}</small>
                    </div>
                    <div className="attachment-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Descargar ${attachment.fileName}`}
                        onClick={() => void downloadAttachment(attachment)}
                      >
                        <Icono name="download" size={17} />
                      </button>
                      {canDeleteAttachment(attachment) && (
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Eliminar ${attachment.fileName}`}
                          onClick={() => void deleteAttachment(attachment)}
                        >
                          <Icono name="trash" size={17} />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta>
            <div className="card-heading">
              <h2>Historial</h2>
              <p>Trazabilidad inmutable de la solicitud.</p>
            </div>
            <ol className="timeline">
              {request.history.length === 0 && (
                <li className="muted">
                  <p>Sin movimientos registrados.</p>
                </li>
              )}
              {request.history.map((event) => (
                <li key={event.id}>
                  <span className="timeline-dot" />
                  <div>
                    <strong>{event.action.replace(/_/g, ' ').toLowerCase()}</strong>
                    <span className="timeline-meta">
                      {formatearFechaHora(event.createdAt)} · {event.actor?.fullName ?? 'Sistema'}
                    </span>
                    {event.fromStatus && event.toStatus && (
                      <div className="timeline-status">
                        <EtiquetaEstado status={event.fromStatus} /> → <EtiquetaEstado status={event.toStatus} />
                      </div>
                    )}
                    {event.comment && <p>{event.comment}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Tarjeta>
        </div>

        <aside className="detail-side">
          <Tarjeta>
            <h2>Estado</h2>
            <div className="detail-status"><EtiquetaEstado status={request.status} /></div>
            <dl className="detail-list">
              <div><dt>Prioridad</dt><dd><EtiquetaPrioridad priority={request.priority} /></dd></div>
              <div><dt>Vence</dt><dd>{formatearFechaHora(request.dueAt)}</dd></div>
              <div><dt>Versión</dt><dd>{request.version}</dd></div>
              <div><dt>Cliente</dt><dd>{request.client?.businessName ?? '—'}</dd></div>
              <div><dt>Sede</dt><dd>{request.site?.name ?? '—'}</dd></div>
              <div><dt>Equipo</dt><dd>{request.asset ? `${request.asset.code} — ${request.asset.name}` : '—'}</dd></div>
            </dl>
          </Tarjeta>

          <Tarjeta>
            <h2>Técnico responsable</h2>
            {request.assignedTechnician ? (
              <div className="assigned-card">
                <span className="avatar">
                  {request.assignedTechnician.fullName.split(' ').slice(0, 2).map((part) => part[0]).join('')}
                </span>
                <div>
                  <strong>{request.assignedTechnician.fullName}</strong>
                  <small>{request.assignedTechnician.employeeCode}</small>
                </div>
              </div>
            ) : (
              <p className="muted">Aún no hay un técnico asignado.</p>
            )}
            {request.currentAssignment?.reason && (
              <p className="assignment-reason">{request.currentAssignment.reason}</p>
            )}
          </Tarjeta>

          <Tarjeta>
            <h2>Fechas clave</h2>
            <dl className="detail-list">
              <div><dt>Aprobada</dt><dd>{formatearFechaHora(request.approvedAt)}</dd></div>
              <div><dt>Asignada</dt><dd>{formatearFechaHora(request.assignedAt)}</dd></div>
              <div><dt>Iniciada</dt><dd>{formatearFechaHora(request.startedAt)}</dd></div>
              <div><dt>Resuelta</dt><dd>{formatearFechaHora(request.resolvedAt)}</dd></div>
              <div><dt>Cerrada</dt><dd>{formatearFechaHora(request.closedAt)}</dd></div>
            </dl>
          </Tarjeta>
        </aside>
      </div>

      <Modal
        open={Boolean(selectedAction)}
        title={selectedAction?.label ?? ''}
        onClose={() => setSelectedAction(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSelectedAction(null)}>
              Cancelar
            </button>
            <button type="submit" form="action-form" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Guardando…' : 'Confirmar'}
            </button>
          </>
        }
      >
        <form id="action-form" onSubmit={submitAction} className="form-stack">
          <p className="muted">
            Estado actual: <strong>{ETIQUETAS_ESTADO[request.status]}</strong> · versión {request.version}
          </p>
          {selectedAction?.field ? (
            <label className="field">
              <span>
                {selectedAction.field === 'resolution'
                  ? 'Resolución'
                  : selectedAction.field === 'reason'
                    ? 'Motivo'
                    : 'Comentario'}
              </span>
              <textarea
                value={actionText}
                onChange={(event) => setActionText(event.target.value)}
                rows={5}
                minLength={selectedAction.minLength}
                required
                placeholder={`Mínimo ${selectedAction.minLength} caracteres…`}
              />
            </label>
          ) : (
            <label className="field">
              <span>Comentario (opcional)</span>
              <textarea
                value={actionText}
                onChange={(event) => setActionText(event.target.value)}
                rows={3}
              />
            </label>
          )}
        </form>
      </Modal>

      <Modal
        open={assignOpen}
        title={request.currentAssignment ? 'Reasignar técnico' : 'Asignar técnico'}
        onClose={() => setAssignOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAssignOpen(false)}>
              Cancelar
            </button>
            <button type="submit" form="assign-form" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Asignando…' : 'Asignar'}
            </button>
          </>
        }
      >
        {techniciansQuery.isLoading ? (
          <BloqueCarga label="Buscando técnicos disponibles…" />
        ) : techniciansQuery.isError ? (
          <BloqueError error={techniciansQuery.error} onRetry={() => void techniciansQuery.refetch()} />
        ) : (
          <form id="assign-form" onSubmit={submitAssignment} className="form-stack">
            <label className="field">
              <span>Técnico disponible</span>
              <select value={technicianId} onChange={(event) => setTechnicianId(event.target.value)} required>
                <option value="">Selecciona un técnico…</option>
                {techniciansQuery.data?.data.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.user.fullName} · {technician.employeeCode} · {technician.activeLoad}/{technician.maxConcurrentLoad}
                  </option>
                ))}
              </select>
              {request.category?.specialtyId && (
                <small>Filtrado por la especialidad de la categoría.</small>
              )}
            </label>
            <label className="field">
              <span>{request.currentAssignment ? 'Motivo de reasignación' : 'Motivo (opcional)'}</span>
              <textarea
                value={assignReason}
                onChange={(event) => setAssignReason(event.target.value)}
                rows={3}
                required={Boolean(request.currentAssignment)}
                minLength={request.currentAssignment ? 10 : undefined}
              />
            </label>
          </form>
        )}
      </Modal>
    </div>
  );
}
