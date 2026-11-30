/**
 * apps/web/src/components/Feedback.tsx
 * define un componente reutilizable de interfaz.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { ReactNode } from 'react';
import { ErrorApi } from '../lib/api';
import { Icono, type NombreIcono } from './Icon';

/**
 * Realiza la operación pantalla completa en Feedback.
 */
export function CargadorPantallaCompleta({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="full-page-center" role="status" aria-live="polite">
      <span className="spinner spinner-lg" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

/**
 * Realiza la operación carga en Feedback.
 */
export function BloqueCarga({ label = 'Cargando información…' }: { label?: string }) {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/**
 * Realiza la operación error en Feedback.
 */
export function BloqueError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const apiError = error instanceof ErrorApi ? error : null;
  return (
    <div className="alert alert-error" role="alert">
      <div>
        <strong>{apiError?.message ?? 'No fue posible cargar la información.'}</strong>
        {apiError?.requestId && (
          <div className="alert-meta">Referencia: {apiError.requestId}</div>
        )}
      </div>
      {onRetry && (
        <button className="btn btn-ghost btn-sm" onClick={onRetry} type="button">
          Reintentar
        </button>
      )}
    </div>
  );
}

/**
 * Realiza la operación vacio en Feedback.
 */
export function EstadoVacio({
  icon = 'ticket',
  title,
  message,
  action,
}: {
  icon?: NombreIcono;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true"><Icono name={icon} size={26} /></span>
      <h2>{title}</h2>
      <p>{message}</p>
      {action}
    </div>
  );
}

/**
 * Realiza la operación vacio en Feedback.
 */
export function BloqueVacio({
  title,
  description,
  icon = 'ticket',
}: {
  title: string;
  description: string;
  icon?: NombreIcono;
}) {
  return <EstadoVacio icon={icon} title={title} message={description} />;
}
