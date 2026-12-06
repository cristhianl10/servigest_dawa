/**
 * apps/web/src/components/Ui.tsx
 * define un componente reutilizable de interfaz.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useEffect, useRef, type ReactNode } from 'react';
import type { Prioridad, EstadoSolicitud } from '@servigest/shared';
import { Icono } from './Icon';
import {
  ETIQUETAS_PRIORIDAD,
  ETIQUETAS_ESTADO,
  combinarClases,
  tonoPrioridad,
  tonoEstado,
} from '../lib/utils';

/**
 * Realiza la operación Etiqueta en Ui.
 */
export function Etiqueta({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={combinarClases('badge', tone)}>{children}</span>;
}

/**
 * Realiza la operación estado en Ui.
 */
export function EtiquetaEstado({ status }: { status: EstadoSolicitud }) {
  return (
    <span className={combinarClases('badge', 'stamp', tonoEstado(status))}>
      {ETIQUETAS_ESTADO[status]}
    </span>
  );
}

/**
 * Realiza la operación prioridad en Ui.
 */
export function EtiquetaPrioridad({ priority }: { priority: Prioridad }) {
  return (
    <span className={combinarClases('badge', 'stamp', tonoPrioridad(priority))}>
      {ETIQUETAS_PRIORIDAD[priority]}
    </span>
  );
}

/**
 * Realiza la operación pagina en Ui.
 */
export function EncabezadoPagina({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <span className="page-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

/**
 * Realiza la operación Tarjeta en Ui.
 */
export function Tarjeta({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={combinarClases('card', className)}>{children}</section>;
}

/**
 * Realiza la operación estadistica en Ui.
 */
export function TarjetaEstadistica({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'danger' | 'success' | 'brand';
}) {
  return (
    <div className={combinarClases('stat-card', `stat-${tone}`)}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

/**
 * Realiza la operación Modal en Ui.
 */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Condición: !open.
    if (!open) return undefined;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const getFocusableElements = () => {
      // Condición: !modalRef.current.
      if (!modalRef.current) return [];
      return Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      // Condición: event.key === 'Escape'.
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      // Condición: event.key !== 'Tab'.
      if (event.key !== 'Tab') return;
      const focusable = getFocusableElements();
      // Condición: focusable.length === 0.
      if (focusable.length === 0) {
        event.preventDefault();
        modalRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      // Condición: event.shiftKey && document.activeElement === first.
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  // Condición: !open.
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        ref={modalRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button ref={closeButtonRef} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <Icono name="close" size={16} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>
  );
}

/**
 * Realiza la operación Paginacion en Ui.
 */
export function Paginacion({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  // Condición: totalPages <= 1.
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Paginación">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Anterior
      </button>
      <span>
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}
