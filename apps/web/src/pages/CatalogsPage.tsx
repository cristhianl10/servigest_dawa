/**
 * apps/web/src/pages/CatalogsPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PRIORIDADES, type Prioridad } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { usarAviso } from '../components/Toast';
import { BloqueVacio, BloqueError, BloqueCarga } from '../components/Feedback';
import { Etiqueta, Tarjeta, Modal, EncabezadoPagina } from '../components/Ui';
import { api } from '../lib/api';
import type {
  Feriado,
  CategoriaServicio,
  Especialidad,
  ParametroSistema,
} from '../lib/types';
import { ETIQUETAS_PRIORIDAD, combinarClases, mensajeError, formatearFecha } from '../lib/utils';

/**
 * Define el tipo Pestana para CatalogsPage.
 */
type Pestana = 'especialidades' | 'categorias' | 'parametros' | 'feriados';

/**
 * Constante TABS de configuración de CatalogsPage.
 */
/**
 * Constante TABS de configuración de CatalogsPage.
 */
const TABS: Array<{ id: Pestana; label: string }> = [
  { id: 'especialidades', label: 'Especialidades' },
  { id: 'categorias', label: 'Categorías de servicio' },
  { id: 'parametros', label: 'Parámetros' },
  { id: 'feriados', label: 'Feriados' },
];

/**
 * Describe la estructura de formulario especialidad usada en CatalogsPage.
 */
interface EstadoFormularioEspecialidad {
  code: string;
  name: string;
  description: string;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de formulario categoria usada en CatalogsPage.
 */
interface EstadoFormularioCategoria {
  code: string;
  name: string;
  specialtyId: string;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Constante EMPTY_SPECIALTY de configuración de CatalogsPage.
 */
/**
 * Constante EMPTY_SPECIALTY de configuración de CatalogsPage.
 */
const EMPTY_SPECIALTY: EstadoFormularioEspecialidad = {
  code: '',
  name: '',
  description: '',
  status: 'ACTIVA',
};

/**
 * Constante EMPTY_CATEGORY de configuración de CatalogsPage.
 */
/**
 * Constante EMPTY_CATEGORY de configuración de CatalogsPage.
 */
const EMPTY_CATEGORY: EstadoFormularioCategoria = {
  code: '',
  name: '',
  specialtyId: '',
  defaultPriority: 'MEDIA',
  status: 'ACTIVA',
};

/**
 * Realiza la operación catalogos en CatalogsPage.
 */
export function PaginaCatalogos() {
  const { user } = usarAutenticacion();
  const canManage = user?.role === 'ADMIN';
  const aviso = usarAviso();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<Pestana>('especialidades');
  const [saving, setSaving] = useState(false);

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.obtener<Especialidad[]>('/especialidades'),
  });
  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.obtener<CategoriaServicio[]>('/categorias-servicio'),
  });
  const parametersQuery = useQuery({
    queryKey: ['parameters'],
    queryFn: () => api.obtener<ParametroSistema[]>('/parametros'),
  });
  const holidaysQuery = useQuery({
    queryKey: ['holidays'],
    queryFn: () => api.obtener<Feriado[]>('/feriados'),
  });

  const [specialtyModal, setSpecialtyModal] = useState<'create' | 'edit' | null>(null);
  const [specialtyForm, setSpecialtyForm] = useState<EstadoFormularioEspecialidad>(EMPTY_SPECIALTY);
  const [editingSpecialty, setEditingSpecialty] = useState<Especialidad | null>(null);

  const [categoryModal, setCategoryModal] = useState<'create' | 'edit' | null>(null);
  const [categoryForm, setCategoryForm] = useState<EstadoFormularioCategoria>(EMPTY_CATEGORY);
  const [editingCategory, setEditingCategory] = useState<CategoriaServicio | null>(null);

  const [parameter, setParameter] = useState<ParametroSistema | null>(null);
  const [parameterValue, setParameterValue] = useState('');

  const [holidayDate, setHolidayDate] = useState('');
  const [holidayName, setHolidayName] = useState('');

  const openCreateSpecialty = () => {
    setSpecialtyForm(EMPTY_SPECIALTY);
    setEditingSpecialty(null);
    setSpecialtyModal('create');
  };

  const openEditSpecialty = (specialty: Especialidad) => {
    setSpecialtyForm({
      code: specialty.code,
      name: specialty.name,
      description: specialty.description ?? '',
      status: specialty.status,
    });
    setEditingSpecialty(specialty);
    setSpecialtyModal('edit');
  };

  const submitSpecialty = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    // Bloque con manejo controlado de errores.
    try {
      const payload = {
        code: specialtyForm.code.trim().toUpperCase(),
        name: specialtyForm.name.trim(),
        description: specialtyForm.description.trim() || null,
      };
      // Condición: specialtyModal === 'create'.
      if (specialtyModal === 'create') {
        await api.enviar('/especialidades', payload);
        aviso.exito('Especialidad creada');
      } else if (editingSpecialty) {
        await api.actualizar(`/especialidades/${editingSpecialty.id}`, {
          ...payload,
          status: specialtyForm.status,
        });
        aviso.exito('Especialidad actualizada');
      }
      setSpecialtyModal(null);
      void queryClient.invalidateQueries({ queryKey: ['specialties'] });
    } catch (err) {
      aviso.fallo('No se pudo guardar la especialidad', mensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivateSpecialty = async (specialty: Especialidad) => {
    // Condición: !window.confirm(`¿Desactivar la especialidad ${specialty.name}?`).
    if (!window.confirm(`¿Desactivar la especialidad ${specialty.name}?`)) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.eliminar(`/especialidades/${specialty.id}`);
      aviso.exito('Especialidad desactivada');
      void queryClient.invalidateQueries({ queryKey: ['specialties'] });
    } catch (err) {
      aviso.fallo('No se pudo desactivar la especialidad', mensajeError(err));
    }
  };

  const openCreateCategory = () => {
    setCategoryForm({
      ...EMPTY_CATEGORY,
      specialtyId: String(specialtiesQuery.data?.[0]?.id ?? ''),
    });
    setEditingCategory(null);
    setCategoryModal('create');
  };

  const openEditCategory = (category: CategoriaServicio) => {
    setCategoryForm({
      code: category.code,
      name: category.name,
      specialtyId: String(category.specialtyId),
      defaultPriority: category.defaultPriority,
      status: category.status,
    });
    setEditingCategory(category);
    setCategoryModal('edit');
  };

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    // Bloque con manejo controlado de errores.
    try {
      const payload = {
        code: categoryForm.code.trim().toUpperCase(),
        name: categoryForm.name.trim(),
        specialtyId: Number(categoryForm.specialtyId),
        defaultPriority: categoryForm.defaultPriority,
      };
      // Condición: categoryModal === 'create'.
      if (categoryModal === 'create') {
        await api.enviar('/categorias-servicio', payload);
        aviso.exito('Categoría creada');
      } else if (editingCategory) {
        await api.actualizar(`/categorias-servicio/${editingCategory.id}`, {
          ...payload,
          status: categoryForm.status,
        });
        aviso.exito('Categoría actualizada');
      }
      setCategoryModal(null);
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      aviso.fallo('No se pudo guardar la categoría', mensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivateCategory = async (category: CategoriaServicio) => {
    // Condición: !window.confirm(`¿Desactivar la categoría ${category.name}?`).
    if (!window.confirm(`¿Desactivar la categoría ${category.name}?`)) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.eliminar(`/categorias-servicio/${category.id}`);
      aviso.exito('Categoría desactivada');
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      aviso.fallo('No se pudo desactivar la categoría', mensajeError(err));
    }
  };

  const openParameter = (item: ParametroSistema) => {
    setParameter(item);
    setParameterValue(JSON.stringify(item.value, null, 2));
  };

  const submitParameter = async (event: FormEvent) => {
    event.preventDefault();
    // Condición: !parameter.
    if (!parameter) return;
    let parsed: unknown;
    // Bloque con manejo controlado de errores.
    try {
      parsed = JSON.parse(parameterValue);
    } catch {
      aviso.fallo('JSON inválido', 'El valor debe ser un JSON válido (texto entre comillas, número, booleano, lista u objeto).');
      return;
    }
    setSaving(true);
    // Bloque con manejo controlado de errores.
    try {
      await api.reemplazar(`/parametros/${encodeURIComponent(parameter.key)}`, {
        value: parsed,
        description: parameter.description,
      });
      aviso.exito('Parámetro actualizado');
      setParameter(null);
      void queryClient.invalidateQueries({ queryKey: ['parameters'] });
    } catch (err) {
      aviso.fallo('No se pudo actualizar el parámetro', mensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const addHoliday = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    // Bloque con manejo controlado de errores.
    try {
      await api.enviar('/feriados', { date: holidayDate, name: holidayName.trim() });
      aviso.exito('Feriado agregado');
      setHolidayDate('');
      setHolidayName('');
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    } catch (err) {
      aviso.fallo('No se pudo agregar el feriado', mensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const removeHoliday = async (holiday: Feriado) => {
    // Condición: !window.confirm(`¿Eliminar el feriado ${holiday.name}?`).
    if (!window.confirm(`¿Eliminar el feriado ${holiday.name}?`)) return;
    // Bloque con manejo controlado de errores.
    try {
      await api.eliminar(`/feriados/${holiday.date}`);
      aviso.exito('Feriado eliminado');
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    } catch (err) {
      aviso.fallo('No se pudo eliminar el feriado', mensajeError(err));
    }
  };

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow="Configuración"
        title="Catálogos y parámetros"
        description="Datos maestros que gobiernan el flujo de servicio y los SLA."
      />

      <div className="tabs" role="tablist" aria-label="Catálogos">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={combinarClases('tab', tab === item.id && 'active')}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'especialidades' && (
        <Tarjeta>
          <div className="card-heading row-between">
            <div>
              <h2>Especialidades</h2>
              <p>Áreas de conocimiento que agrupan las categorías de servicio.</p>
            </div>
            {canManage && <button type="button" className="btn btn-primary btn-sm" onClick={openCreateSpecialty}>Nueva especialidad</button>}
          </div>
          {specialtiesQuery.isLoading && <BloqueCarga label="Cargando especialidades…" />}
          {specialtiesQuery.isError && <BloqueError error={specialtiesQuery.error} onRetry={() => void specialtiesQuery.refetch()} />}
          {specialtiesQuery.data && specialtiesQuery.data.length === 0 && (
            <BloqueVacio title="Sin especialidades" description="Registra la primera especialidad para comenzar." icon="book" />
          )}
          {specialtiesQuery.data && specialtiesQuery.data.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Código</th><th>Nombre</th><th>Descripción</th><th>Estado</th>{canManage && <th className="align-right">Acciones</th>}</tr>
                </thead>
                <tbody>
                  {specialtiesQuery.data.map((specialty) => (
                    <tr key={specialty.id}>
                      <td><strong>{specialty.code}</strong></td>
                      <td>{specialty.name}</td>
                      <td>{specialty.description || '—'}</td>
                      <td><Etiqueta tone={specialty.status === 'ACTIVA' ? 'success' : 'neutral'}>{specialty.status === 'ACTIVA' ? 'Activa' : 'Inactiva'}</Etiqueta></td>
                      {canManage && (
                        <td className="align-right">
                          <div className="row-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditSpecialty(specialty)}>Editar</button>
                            {specialty.status === 'ACTIVA' && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => void deactivateSpecialty(specialty)}>Desactivar</button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>
      )}

      {tab === 'categorias' && (
        <Tarjeta>
          <div className="card-heading row-between">
            <div>
              <h2>Categorías de servicio</h2>
              <p>Definen la especialidad requerida y la prioridad sugerida.</p>
            </div>
            {canManage && <button type="button" className="btn btn-primary btn-sm" onClick={openCreateCategory}>Nueva categoría</button>}
          </div>
          {categoriesQuery.isLoading && <BloqueCarga label="Cargando categorías…" />}
          {categoriesQuery.isError && <BloqueError error={categoriesQuery.error} onRetry={() => void categoriesQuery.refetch()} />}
          {categoriesQuery.data && categoriesQuery.data.length === 0 && (
            <BloqueVacio title="Sin categorías" description="Registra la primera categoría de servicio." icon="book" />
          )}
          {categoriesQuery.data && categoriesQuery.data.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Código</th><th>Categoría</th><th>Especialidad</th><th>Prioridad sugerida</th><th>Estado</th>{canManage && <th className="align-right">Acciones</th>}</tr>
                </thead>
                <tbody>
                  {categoriesQuery.data.map((category) => (
                    <tr key={category.id}>
                      <td><strong>{category.code}</strong></td>
                      <td>{category.name}</td>
                      <td>{category.specialty?.name ?? specialtiesQuery.data?.find((item) => item.id === category.specialtyId)?.name ?? '—'}</td>
                      <td><Etiqueta tone={`priority-${category.defaultPriority.toLowerCase()}`}>{ETIQUETAS_PRIORIDAD[category.defaultPriority]}</Etiqueta></td>
                      <td><Etiqueta tone={category.status === 'ACTIVA' ? 'success' : 'neutral'}>{category.status === 'ACTIVA' ? 'Activa' : 'Inactiva'}</Etiqueta></td>
                      {canManage && (
                        <td className="align-right">
                          <div className="row-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditCategory(category)}>Editar</button>
                            {category.status === 'ACTIVA' && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => void deactivateCategory(category)}>Desactivar</button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>
      )}

      {tab === 'parametros' && (
        <Tarjeta>
          <div className="card-heading">
            <h2>Parámetros del sistema</h2>
            <p>Valores de configuración del SLA, notificaciones y operación.</p>
          </div>
          {parametersQuery.isLoading && <BloqueCarga label="Cargando parámetros…" />}
          {parametersQuery.isError && <BloqueError error={parametersQuery.error} onRetry={() => void parametersQuery.refetch()} />}
          {parametersQuery.data && parametersQuery.data.length === 0 && (
            <p className="muted">No hay parámetros configurados.</p>
          )}
          {parametersQuery.data && parametersQuery.data.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Clave</th><th>Valor</th><th>Descripción</th>{canManage && <th className="align-right">Acciones</th>}</tr>
                </thead>
                <tbody>
                  {parametersQuery.data.map((item) => (
                    <tr key={item.key}>
                      <td><code>{item.key}</code></td>
                      <td><code className="value-code">{JSON.stringify(item.value)}</code></td>
                      <td>{item.description || '—'}</td>
                      {canManage && (
                        <td className="align-right">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => openParameter(item)}>Editar</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>
      )}

      {tab === 'feriados' && (
        <Tarjeta>
          <div className="card-heading">
            <h2>Feriados</h2>
            <p>Días excluidos del cómputo de SLA.</p>
          </div>

          {canManage && (
            <form className="inline-form" onSubmit={addHoliday}>
              <label className="field">
                <span>Fecha</span>
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(event) => setHolidayDate(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Nombre</span>
                <input
                  value={holidayName}
                  onChange={(event) => setHolidayName(event.target.value)}
                  minLength={3}
                  maxLength={120}
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={saving}>Agregar</button>
            </form>
          )}

          {holidaysQuery.isLoading && <BloqueCarga label="Cargando feriados…" />}
          {holidaysQuery.isError && <BloqueError error={holidaysQuery.error} onRetry={() => void holidaysQuery.refetch()} />}
          {holidaysQuery.data && holidaysQuery.data.length === 0 && (
            <p className="muted">No hay feriados registrados.</p>
          )}
          {holidaysQuery.data && holidaysQuery.data.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Fecha</th><th>Nombre</th>{canManage && <th className="align-right">Acciones</th>}</tr>
                </thead>
                <tbody>
                  {holidaysQuery.data.map((holiday) => (
                    <tr key={holiday.date}>
                      <td>{formatearFecha(holiday.date)}</td>
                      <td>{holiday.name}</td>
                      {canManage && (
                        <td className="align-right">
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeHoliday(holiday)}>Eliminar</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>
      )}

      <Modal
        open={specialtyModal !== null}
        title={specialtyModal === 'create' ? 'Nueva especialidad' : 'Editar especialidad'}
        onClose={() => setSpecialtyModal(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSpecialtyModal(null)}>Cancelar</button>
            <button type="submit" form="specialty-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
          </>
        }
      >
        <form id="specialty-form" className="form-stack" onSubmit={submitSpecialty}>
          <div className="form-row">
            <label className="field">
              <span>Código</span>
              <input value={specialtyForm.code} onChange={(event) => setSpecialtyForm({ ...specialtyForm, code: event.target.value })} minLength={2} maxLength={30} required />
            </label>
            <label className="field">
              <span>Nombre</span>
              <input value={specialtyForm.name} onChange={(event) => setSpecialtyForm({ ...specialtyForm, name: event.target.value })} minLength={3} maxLength={100} required />
            </label>
          </div>
          <label className="field">
            <span>Descripción</span>
            <textarea value={specialtyForm.description} onChange={(event) => setSpecialtyForm({ ...specialtyForm, description: event.target.value })} rows={3} maxLength={500} />
          </label>
          {specialtyModal === 'edit' && (
            <label className="field">
              <span>Estado</span>
              <select value={specialtyForm.status} onChange={(event) => setSpecialtyForm({ ...specialtyForm, status: event.target.value as EstadoFormularioEspecialidad['status'] })}>
                <option value="ACTIVA">Activa</option>
                <option value="INACTIVA">Inactiva</option>
              </select>
            </label>
          )}
        </form>
      </Modal>

      <Modal
        open={categoryModal !== null}
        title={categoryModal === 'create' ? 'Nueva categoría' : 'Editar categoría'}
        onClose={() => setCategoryModal(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCategoryModal(null)}>Cancelar</button>
            <button type="submit" form="category-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
          </>
        }
      >
        <form id="category-form" className="form-stack" onSubmit={submitCategory}>
          <div className="form-row">
            <label className="field">
              <span>Código</span>
              <input value={categoryForm.code} onChange={(event) => setCategoryForm({ ...categoryForm, code: event.target.value })} minLength={2} maxLength={30} required />
            </label>
            <label className="field">
              <span>Nombre</span>
              <input value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} minLength={3} maxLength={120} required />
            </label>
          </div>
          <div className="form-row">
            <label className="field">
              <span>Especialidad</span>
              <select value={categoryForm.specialtyId} onChange={(event) => setCategoryForm({ ...categoryForm, specialtyId: event.target.value })} required>
                <option value="">Selecciona una especialidad…</option>
                {specialtiesQuery.data?.filter((specialty) => specialty.status === 'ACTIVA').map((specialty) => (
                  <option key={specialty.id} value={specialty.id}>{specialty.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Prioridad sugerida</span>
              <select value={categoryForm.defaultPriority} onChange={(event) => setCategoryForm({ ...categoryForm, defaultPriority: event.target.value as Prioridad })}>
                {PRIORIDADES.map((priority) => <option key={priority} value={priority}>{ETIQUETAS_PRIORIDAD[priority]}</option>)}
              </select>
            </label>
          </div>
          {categoryModal === 'edit' && (
            <label className="field">
              <span>Estado</span>
              <select value={categoryForm.status} onChange={(event) => setCategoryForm({ ...categoryForm, status: event.target.value as EstadoFormularioCategoria['status'] })}>
                <option value="ACTIVA">Activa</option>
                <option value="INACTIVA">Inactiva</option>
              </select>
            </label>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(parameter)}
        title="Editar parámetro"
        onClose={() => setParameter(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setParameter(null)}>Cancelar</button>
            <button type="submit" form="parameter-form" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
          </>
        }
      >
        <form id="parameter-form" className="form-stack" onSubmit={submitParameter}>
          <p className="muted">Clave: <code>{parameter?.key}</code></p>
          {parameter?.description && <p>{parameter.description}</p>}
          <label className="field">
            <span>Valor (JSON)</span>
            <textarea
              value={parameterValue}
              onChange={(event) => setParameterValue(event.target.value)}
              rows={8}
              className="code-input"
              required
            />
            <small>Usa comillas para texto, por ejemplo: "08:00".</small>
          </label>
        </form>
      </Modal>
    </div>
  );
}
