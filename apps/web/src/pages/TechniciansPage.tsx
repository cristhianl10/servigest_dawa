/**
 * apps/web/src/pages/TechniciansPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useEffect, useState, type FormEvent } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { usarAutenticacion } from '../auth/AuthContext';
import { usarAviso } from '../components/Toast';
import { BloqueVacio, BloqueError, BloqueCarga } from '../components/Feedback';
import { Etiqueta, Tarjeta, Modal, EncabezadoPagina, Paginacion } from '../components/Ui';
import { api } from '../lib/api';
import type { Especialidad, Tecnico, Usuario } from '../lib/types';
import { combinarClases, mensajeError, formatearFechaHora } from '../lib/utils';

/**
 * Constante LEVELS de configuración de TechniciansPage.
 */
/**
 * Constante LEVELS de configuración de TechniciansPage.
 */
const LEVELS = ['BASICO', 'INTERMEDIO', 'AVANZADO'] as const;
/**
 * Define el tipo NivelEspecialidad para TechniciansPage.
 */
type NivelEspecialidad = (typeof LEVELS)[number];

/**
 * Constante LEVEL_LABELS de configuración de TechniciansPage.
 */
/**
 * Constante LEVEL_LABELS de configuración de TechniciansPage.
 */
const LEVEL_LABELS: Record<NivelEspecialidad, string> = {
  BASICO: 'Básico',
  INTERMEDIO: 'Intermedio',
  AVANZADO: 'Avanzado',
};

/**
 * Describe la estructura de formulario tecnico usada en TechniciansPage.
 */
interface EstadoFormularioTecnico {
  userId: string;
  employeeCode: string;
  maxConcurrentLoad: number;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
}

/**
 * Constante EMPTY_FORM de configuración de TechniciansPage.
 */
/**
 * Constante EMPTY_FORM de configuración de TechniciansPage.
 */
const EMPTY_FORM: EstadoFormularioTecnico = {
  userId: '',
  employeeCode: '',
  maxConcurrentLoad: 5,
  availability: 'DISPONIBLE',
};

/**
 * Realiza la operación tecnicos en TechniciansPage.
 */
export function PaginaTecnicos() {
  const { user } = usarAutenticacion();
  const canManage = user?.role === 'ADMIN';
  const aviso = usarAviso();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState('');
  const [specialtyId, setSpecialtyId] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Tecnico | null>(null);
  const [form, setForm] = useState<EstadoFormularioTecnico>(EMPTY_FORM);
  const [selectedSpecialties, setSelectedSpecialties] = useState<Record<number, NivelEspecialidad>>({});
  const [saving, setSaving] = useState(false);

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.obtener<Especialidad[]>('/especialidades'),
  });

  const query = useQuery({
    queryKey: ['technicians', page, search, availability, specialtyId],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      // Condición: search.trim().
      if (search.trim()) params.set('search', search.trim());
      // Condición: availability.
      if (availability) params.set('availability', availability);
      // Condición: specialtyId.
      if (specialtyId) params.set('specialtyId', specialtyId);
      return api.listar<Tecnico>(`/tecnicos?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'technician-options'],
    queryFn: () => api.listar<Usuario>('/usuarios?role=TECNICO&status=ACTIVO&pageSize=100'),
    enabled: modalOpen && canManage && !editing,
  });

  useEffect(() => {
    setPage(1);
  }, [search, availability, specialtyId]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setSelectedSpecialties({});
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (technician: Tecnico) => {
    setForm({
      userId: technician.userId,
      employeeCode: technician.employeeCode,
      maxConcurrentLoad: technician.maxConcurrentLoad,
      availability: technician.availability,
    });
    setSelectedSpecialties(
      Object.fromEntries(technician.specialties.map((item) => [item.specialtyId, item.level]))
    );
    setEditing(technician);
    setModalOpen(true);
  };

  const toggleSpecialty = (id: number) => {
    setSelectedSpecialties((current) => {
      const next = { ...current };
      // Condición: next[id].
      if (next[id]) delete next[id];
      else next[id] = 'INTERMEDIO';
      return next;
    });
  };

  const setLevel = (id: number, level: NivelEspecialidad) => {
    setSelectedSpecialties((current) => ({ ...current, [id]: level }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const specialties = Object.entries(selectedSpecialties).map(([id, level]) => ({
      specialtyId: Number(id),
      level,
    }));

    // Condición: specialties.length === 0.
    if (specialties.length === 0) {
      aviso.fallo('Especialidades requeridas', 'Selecciona al menos una especialidad.');
      return;
    }

    setSaving(true);
    // Bloque con manejo controlado de errores.
    try {
      // Condición: editing.
      if (editing) {
        await api.actualizar(`/tecnicos/${editing.id}`, {
          employeeCode: form.employeeCode.trim(),
          maxConcurrentLoad: Number(form.maxConcurrentLoad),
          availability: form.availability,
        });
        await api.reemplazar(`/tecnicos/${editing.id}/especialidades`, { specialties });
        aviso.exito('Técnico actualizado');
      } else {
        await api.enviar('/tecnicos', {
          userId: form.userId,
          employeeCode: form.employeeCode.trim(),
          maxConcurrentLoad: Number(form.maxConcurrentLoad),
          availability: form.availability,
          specialties,
        });
        aviso.exito('Técnico registrado');
      }
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['technicians'] });
    } catch (err) {
      aviso.fallo('No se pudo guardar el técnico', mensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (technician: Tecnico) => {
    // Condición: !window.confirm(`¿Desactivar al técnico ${technician.user.fullName}?`).
    if (!window.confirm(`¿Desactivar al técnico ${technician.user.fullName}?`)) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.eliminar(`/tecnicos/${technician.id}`);
      aviso.exito('Técnico desactivado');
      void queryClient.invalidateQueries({ queryKey: ['technicians'] });
    } catch (err) {
      aviso.fallo('No se pudo desactivar el técnico', mensajeError(err));
    }
  };

  const toggleAvailability = async (technician: Tecnico) => {
    const next = technician.availability === 'DISPONIBLE' ? 'NO_DISPONIBLE' : 'DISPONIBLE';
    // Bloque con manejo controlado de errores.
    try {
      await api.actualizar(`/tecnicos/${technician.id}`, { availability: next });
      aviso.exito(next === 'DISPONIBLE' ? 'Técnico disponible' : 'Técnico no disponible');
      void queryClient.invalidateQueries({ queryKey: ['technicians'] });
    } catch (err) {
      aviso.fallo('No se pudo actualizar la disponibilidad', mensajeError(err));
    }
  };

  const activeSpecialties = (specialtiesQuery.data ?? []).filter((item) => item.status === 'ACTIVA');
  const availableUsers = (usersQuery.data?.data ?? []).filter(
    (candidate) => !query.data?.data.some((technician) => technician.userId === candidate.id)
  );

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow="Operación"
        title="Técnicos"
        description="Especialidades, disponibilidad y carga concurrente del equipo técnico."
        actions={canManage ? <button type="button" className="btn btn-primary" onClick={openCreate}>Nuevo técnico</button> : undefined}
      />

      <Tarjeta>
        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            placeholder="Buscar por nombre, correo o código…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select value={specialtyId} onChange={(event) => setSpecialtyId(event.target.value)} aria-label="Filtrar por especialidad">
            <option value="">Todas las especialidades</option>
            {activeSpecialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>{specialty.name}</option>
            ))}
          </select>
          <select value={availability} onChange={(event) => setAvailability(event.target.value)} aria-label="Filtrar por disponibilidad">
            <option value="">Toda disponibilidad</option>
            <option value="DISPONIBLE">Disponibles</option>
            <option value="NO_DISPONIBLE">No disponibles</option>
          </select>
        </div>

        {query.isLoading && <BloqueCarga label="Cargando técnicos…" />}
        {query.isError && <BloqueError error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && query.data.data.length === 0 && (
          <BloqueVacio title="Sin técnicos" description="No hay técnicos que coincidan con los filtros." icon="wrench" />
        )}
        {query.data && query.data.data.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Técnico</th>
                  <th>Especialidades</th>
                  <th>Carga</th>
                  <th>Disponibilidad</th>
                  <th>Estado</th>
                  {canManage && <th className="align-right">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((technician) => {
                  const loadRatio = technician.maxConcurrentLoad > 0
                    ? technician.activeLoad / technician.maxConcurrentLoad
                    : 0;
                  return (
                    <tr key={technician.id}>
                      <td>
                        <strong>{technician.user.fullName}</strong>
                        <small>{technician.employeeCode} · {technician.user.email}</small>
                      </td>
                      <td>
                        <div className="tag-list">
                          {technician.specialties.map((specialty) => (
                            <span className="tag" key={specialty.specialtyId}>
                              {specialty.name} · {LEVEL_LABELS[specialty.level]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="load-cell">
                          <span>{technician.activeLoad}/{technician.maxConcurrentLoad}</span>
                          <span className="load-bar">
                            <span
                              className={combinarClases('load-fill', loadRatio >= 1 && 'full', loadRatio >= 0.8 && 'high')}
                              style={{ width: `${Math.min(loadRatio * 100, 100)}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td>
                        <Etiqueta tone={technician.availability === 'DISPONIBLE' ? 'success' : 'neutral'}>
                          {technician.availability === 'DISPONIBLE' ? 'Disponible' : 'No disponible'}
                        </Etiqueta>
                      </td>
                      <td>
                        <Etiqueta tone={technician.user.status === 'ACTIVO' ? 'success' : 'neutral'}>
                          {technician.user.status === 'ACTIVO' ? 'Activo' : 'Inactivo'}
                        </Etiqueta>
                        <small>Alta: {formatearFechaHora(technician.createdAt)}</small>
                      </td>
                      {canManage && (
                        <td className="align-right">
                          <div className="row-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(technician)}>
                              Editar
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void toggleAvailability(technician)}>
                              {technician.availability === 'DISPONIBLE' ? 'Pausar' : 'Activar'}
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => void deactivate(technician)}>
                              Desactivar
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {query.data && (
          <Paginacion page={query.data.meta.page} totalPages={query.data.meta.totalPages} onChange={setPage} />
        )}
      </Tarjeta>

      <Modal
        open={modalOpen}
        title={editing ? 'Editar técnico' : 'Nuevo técnico'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" form="technician-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <form id="technician-form" className="form-stack" onSubmit={submit}>
          {!editing && (
            <label className="field">
              <span>Usuario técnico</span>
              <select
                value={form.userId}
                onChange={(event) => setForm({ ...form, userId: event.target.value })}
                required
              >
                <option value="">Selecciona un usuario activo…</option>
                {availableUsers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.fullName} · {candidate.email}
                  </option>
                ))}
              </select>
              {usersQuery.isLoading && <small>Buscando usuarios técnicos…</small>}
              {!usersQuery.isLoading && availableUsers.length === 0 && (
                <small>No hay usuarios técnicos activos disponibles. Crea primero el usuario.</small>
              )}
            </label>
          )}

          <div className="form-row">
            <label className="field">
              <span>Código de empleado</span>
              <input
                value={form.employeeCode}
                onChange={(event) => setForm({ ...form, employeeCode: event.target.value })}
                minLength={2}
                maxLength={20}
                required
              />
            </label>
            <label className="field">
              <span>Carga máxima concurrente</span>
              <input
                type="number"
                min={1}
                max={50}
                value={form.maxConcurrentLoad}
                onChange={(event) => setForm({ ...form, maxConcurrentLoad: Number(event.target.value) })}
                required
              />
            </label>
          </div>

          <label className="field">
            <span>Disponibilidad</span>
            <select
              value={form.availability}
              onChange={(event) => setForm({ ...form, availability: event.target.value as EstadoFormularioTecnico['availability'] })}
            >
              <option value="DISPONIBLE">Disponible</option>
              <option value="NO_DISPONIBLE">No disponible</option>
            </select>
          </label>

          <fieldset className="field">
            <legend>Especialidades</legend>
            <div className="specialty-picker">
              {activeSpecialties.map((specialty) => {
                const selected = selectedSpecialties[specialty.id];
                return (
                  <div key={specialty.id} className={combinarClases('specialty-option', selected && 'selected')}>
                    <label>
                      <input
                        type="checkbox"
                        checked={Boolean(selected)}
                        onChange={() => toggleSpecialty(specialty.id)}
                      />
                      <span>{specialty.name}</span>
                    </label>
                    {selected && (
                      <select
                        value={selected}
                        onChange={(event) => setLevel(specialty.id, event.target.value as NivelEspecialidad)}
                        aria-label={`Nivel de ${specialty.name}`}
                      >
                        {LEVELS.map((level) => (
                          <option key={level} value={level}>{LEVEL_LABELS[level]}</option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        </form>
      </Modal>
    </div>
  );
}
