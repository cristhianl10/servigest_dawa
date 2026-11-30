import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Rol } from '@servigest/shared';
import { usarAutenticacion } from './AuthContext';
import { Icono } from '../components/Icon';
import { CargadorPantallaCompleta } from '../components/Feedback';

/**
 * Realiza la operación autenticacion en RequireAuth.
 */
export function RequiereAutenticacion({
  roles,
  children,
}: {
  roles?: Rol[];
  children: ReactNode;
}) {
  const { user, loading } = usarAutenticacion();
  const location = useLocation();

  if (loading) return <CargadorPantallaCompleta label="Restaurando sesión…" />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="page">
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true"><Icono name="shield" size={26} /></span>
          <h1>Acceso restringido</h1>
          <p>Tu rol no tiene permisos para ver esta sección.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
