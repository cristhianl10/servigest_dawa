/**
 * apps/web/src/pages/ProfilePage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { esquemaContrasena } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { usarAviso } from '../components/Toast';
import { EncabezadoPagina, Tarjeta } from '../components/Ui';
import { api } from '../lib/api';
import type { Usuario } from '../lib/types';
import { ETIQUETAS_ROL, mensajeError, formatearFechaHora } from '../lib/utils';
import { CampoContrasena } from '../components/PasswordField';

/**
 * Realiza la operación perfil en ProfilePage.
 */
export function PaginaPerfil() {
  const { user, actualizarUsuario, cerrarSesion } = usarAutenticacion();
  const aviso = usarAviso();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Condición: !user.
  if (!user) return null;

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    // Bloque con manejo controlado de errores.
    try {
      const updated = await api.actualizar<Usuario>('/auth/me', {
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      });
      actualizarUsuario({ ...user, ...updated });
      aviso.exito('Perfil actualizado');
    } catch (err) {
      aviso.fallo('No se pudo actualizar el perfil', mensajeError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = esquemaContrasena.safeParse(newPassword);
    // Condición: !parsed.success.
    if (!parsed.success) {
      aviso.fallo('Contraseña inválida', parsed.error.errors[0]?.message);
      return;
    }
    // Condición: newPassword !== confirmation.
    if (newPassword !== confirmation) {
      aviso.fallo('Las contraseñas no coinciden');
      return;
    }

    setSavingPassword(true);
    // Bloque con manejo controlado de errores.
    try {
      await api.actualizar('/auth/me/password', { currentPassword, newPassword });
      aviso.exito('Contraseña actualizada', 'Inicia sesión nuevamente.');
      await cerrarSesion();
      navigate('/login', { replace: true });
    } catch (err) {
      aviso.fallo('No se pudo cambiar la contraseña', mensajeError(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page">
      <EncabezadoPagina
        eyebrow="Cuenta"
        title="Mi perfil"
        description="Actualiza tus datos de contacto y la seguridad de tu cuenta."
      />

      {user.mustChangePassword && (
        <div className="alert alert-warning" role="alert">
          Tienes una contraseña temporal pendiente de cambio.
        </div>
      )}

      <div className="grid grid-2">
        <Tarjeta>
          <div className="card-heading">
            <h2>Datos personales</h2>
            <p>Información visible para coordinación.</p>
          </div>
          <form className="form-stack" onSubmit={saveProfile}>
            <label className="field">
              <span>Nombre completo</span>
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                minLength={3}
                required
              />
            </label>
            <label className="field">
              <span>Correo electrónico</span>
              <input value={user.email} disabled />
              <small>El correo solo puede cambiarlo un administrador.</small>
            </label>
            <label className="field">
              <span>Teléfono</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0999999999"
                maxLength={20}
              />
            </label>
            <div className="definition-grid">
              <div>
                <span>Rol</span>
                <strong>{ETIQUETAS_ROL[user.role]}</strong>
              </div>
              {user.lastLoginAt && (
                <div>
                  <span>Último acceso</span>
                  <strong>{formatearFechaHora(user.lastLoginAt)}</strong>
                </div>
              )}
            </div>
            <button className="btn btn-primary" type="submit" disabled={savingProfile}>
              {savingProfile ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </form>
        </Tarjeta>

        <Tarjeta>
          <div className="card-heading">
            <h2>Seguridad</h2>
            <p>Al cambiar la contraseña se cerrará esta sesión.</p>
          </div>
          <form className="form-stack" onSubmit={changePassword}>
            <CampoContrasena
              label="Contraseña actual"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <CampoContrasena
              label="Nueva contraseña"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              required
              hint="Mínimo 10 caracteres con mayúscula, minúscula, número y símbolo."
            />
            <CampoContrasena
              label="Confirmar nueva contraseña"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              required
            />
            <button className="btn btn-primary" type="submit" disabled={savingPassword}>
              {savingPassword ? 'Actualizando…' : 'Cambiar contraseña'}
            </button>
          </form>
        </Tarjeta>
      </div>
    </div>
  );
}
