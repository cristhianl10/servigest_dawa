/**
 * apps/web/src/components/Layout.tsx
 * define un componente reutilizable de interfaz.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { Rol } from '@servigest/shared';
import { usarAutenticacion } from '../auth/AuthContext';
import { usarNotificaciones } from '../hooks/useNotifications';
import { ETIQUETAS_ROL, combinarClases } from '../lib/utils';
import { Icono, type NombreIcono } from './Icon';
import ShinyText from './bits/ShinyText';

/**
 * Define el tipo SeccionNavegacion para Layout.
 */
type SeccionNavegacion = 'Operación' | 'Bandeja' | 'Administración' | 'Cuenta';

/**
 * Describe la estructura de navegacion usada en Layout.
 */
interface ElementoNavegacion {
  to: string;
  label: string;
  icon: NombreIcono;
  section: SeccionNavegacion;
  roles?: Rol[];
}

/**
 * Constante NAV_SECTIONS de configuración de Layout.
 */
/**
 * Constante NAV_SECTIONS de configuración de Layout.
 */
const NAV_SECTIONS: SeccionNavegacion[] = ['Operación', 'Bandeja', 'Administración', 'Cuenta'];

/**
 * Constante NAV_ITEMS de configuración de Layout.
 */
/**
 * Constante NAV_ITEMS de configuración de Layout.
 */
const NAV_ITEMS: ElementoNavegacion[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', section: 'Operación' },
  { to: '/solicitudes', label: 'Solicitudes', icon: 'ticket', section: 'Operación' },
  { to: '/solicitudes/nueva', label: 'Nueva solicitud', icon: 'plus', section: 'Operación', roles: ['CLIENTE', 'COORDINADOR', 'ADMIN'] },
  { to: '/notificaciones', label: 'Notificaciones', icon: 'bell', section: 'Bandeja' },
  { to: '/admin/usuarios', label: 'Usuarios', icon: 'users', section: 'Administración', roles: ['ADMIN'] },
  { to: '/admin/clientes', label: 'Clientes', icon: 'building', section: 'Administración', roles: ['ADMIN', 'COORDINADOR'] },
  { to: '/admin/tecnicos', label: 'Técnicos', icon: 'wrench', section: 'Administración', roles: ['ADMIN', 'COORDINADOR'] },
  { to: '/admin/catalogos', label: 'Catálogos', icon: 'book', section: 'Administración', roles: ['ADMIN', 'COORDINADOR'] },
  { to: '/perfil', label: 'Mi perfil', icon: 'user', section: 'Cuenta' },
];

/**
 * Constante TITLES de configuración de Layout.
 */
/**
 * Constante TITLES de configuración de Layout.
 */
const TITLES: Array<{ match: RegExp; title: string }> = [
  { match: /^\/dashboard/, title: 'Dashboard' },
  { match: /^\/solicitudes\/nueva/, title: 'Nueva solicitud' },
  { match: /^\/solicitudes\/[^/]+/, title: 'Detalle de solicitud' },
  { match: /^\/solicitudes/, title: 'Solicitudes' },
  { match: /^\/notificaciones/, title: 'Notificaciones' },
  { match: /^\/admin\/usuarios/, title: 'Usuarios' },
  { match: /^\/admin\/clientes/, title: 'Clientes y sedes' },
  { match: /^\/admin\/tecnicos/, title: 'Técnicos' },
  { match: /^\/admin\/catalogos/, title: 'Catálogos y parámetros' },
  { match: /^\/perfil/, title: 'Mi perfil' },
];

/**
 * Realiza la operación Estructura en Layout.
 */
export function Estructura() {
  const { user, cerrarSesion } = usarAutenticacion();
  const { cantidadNoLeidas, conectado } = usarNotificaciones();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Condición: !user.
  if (!user) return null;

  const title = TITLES.find((item) => item.match.test(location.pathname))?.title ?? 'ServiGest';
  const items = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user.role));
  const groups = NAV_SECTIONS.map((section, index) => ({
    section,
    index,
    items: items.filter((item) => item.section === section),
  })).filter((group) => group.items.length > 0);
  const today = new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const handleLogout = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <div className={combinarClases('app-shell', `role-${user.role.toLowerCase()}`)}>
      <aside className={combinarClases('sidebar', menuOpen && 'sidebar-open')}>
        <div className="brand">
          <span className="brand-mark">SG</span>
          <div>
            <ShinyText
              className="brand-name"
              text="ServiGest"
              color="#f0fdfa"
              shineColor="#5eead4"
              speed={5}
              shineWidth={24}
              softness={0.85}
            />
            <small>Bitácora de servicio</small>
          </div>
        </div>
        <div className="role-marker" aria-label={`Rol activo: ${ETIQUETAS_ROL[user.role]}`}>
          <span className="role-marker-dot" aria-hidden="true" />
          <span>Sesión · {ETIQUETAS_ROL[user.role]}</span>
        </div>

        <nav className="nav" aria-label="Navegación principal">
          {groups.map((group) => (
            <div className="nav-group" key={group.section}>
              <span className="nav-group-label">
                <span>{String(group.index + 1).padStart(2, '0')}</span>
                {group.section}
              </span>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/solicitudes'}
                  className={({ isActive }) => combinarClases('nav-link', isActive && 'active')}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-index" aria-hidden="true">
                    {String(items.indexOf(item) + 1).padStart(2, '0')}
                  </span>
                  <Icono name={item.icon} />
                  <span>{item.label}</span>
                  {item.to === '/notificaciones' && cantidadNoLeidas > 0 && (
                    <span className="nav-badge" aria-label={`${cantidadNoLeidas} sin leer`}>
                      {cantidadNoLeidas > 99 ? '99+' : cantidadNoLeidas}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-note">
            Servicio técnico
            <span>Guayaquil · Ecuador</span>
          </div>
          <div className="connection">
            <span className={combinarClases('dot', conectado ? 'dot-online' : 'dot-offline')} />
            {conectado ? 'Notificaciones en vivo' : 'Reconectando…'}
          </div>
          <button type="button" className="nav-link logout" onClick={handleLogout}>
            <Icono name="logout" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Cerrar menú"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Abrir menú"
          >
            <Icono name="menu" />
          </button>
          <div className="topbar-doc">
            <h2>{title}</h2>
            <span className="topbar-folio">Registro operativo · {today}</span>
          </div>
          <NavLink
            to="/notificaciones"
            className="topbar-bell"
            aria-label={`Notificaciones${cantidadNoLeidas > 0 ? `, ${cantidadNoLeidas} sin leer` : ''}`}
          >
            <Icono name="bell" size={18} />
            {cantidadNoLeidas > 0 && (
              <span className="topbar-bell-badge">{cantidadNoLeidas > 99 ? '99+' : cantidadNoLeidas}</span>
            )}
          </NavLink>
          <div className="topbar-user">
            <span className="avatar" aria-hidden="true">
              {user.fullName
                .split(' ')
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase()}
            </span>
            <div className="topbar-user-info">
              <strong>{user.fullName}</strong>
              <span>{ETIQUETAS_ROL[user.role]}</span>
            </div>
          </div>
          <button type="button" className="topbar-logout" onClick={handleLogout} aria-label="Cerrar sesión">
            <Icono name="logout" size={16} />
            <span>Cerrar sesión</span>
          </button>
        </header>

        {user.mustChangePassword && (
          <div className="banner banner-warning" role="status">
            Debes cambiar tu contraseña temporal antes de continuar.{' '}
            <NavLink to="/perfil">Ir a mi perfil</NavLink>
          </div>
        )}

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
