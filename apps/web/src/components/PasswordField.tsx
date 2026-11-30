/**
 * apps/web/src/components/PasswordField.tsx
 * define un componente reutilizable de interfaz.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useId, useState, type InputHTMLAttributes } from 'react';
import { Icono } from './Icon';

/**
 * Define el tipo PropiedadesCampoContrasena para PasswordField.
 */
type PropiedadesCampoContrasena = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  hint?: string;
};

/**
 * Realiza la operación contraseña en PasswordField.
 */
export function CampoContrasena({ label, hint, id, ...inputProps }: PropiedadesCampoContrasena) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const [visible, setVisible] = useState(false);

  return (
    <label className="field password-field" htmlFor={inputId}>
      <span>{label}</span>
      <span className="password-control">
        <input
          {...inputProps}
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-describedby={hintId}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Icono name={visible ? 'eyeOff' : 'eye'} size={17} />
        </button>
      </span>
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  );
}
