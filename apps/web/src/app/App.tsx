/**
 * apps/web/src/app/App.tsx
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RequiereAutenticacion } from '../auth/RequireAuth';
import { CargadorPantallaCompleta } from '../components/Feedback';
import { Estructura } from '../components/Layout';
import { PaginaNoEncontrada } from '../pages/NotFoundPage';

/**
 * Valor PaginaInicioSesion utilizado en App.
 */
/**
 * Valor PaginaInicioSesion utilizado en App.
 */
const PaginaInicioSesion = lazy(() => import('../pages/LoginPage').then((module) => ({ default: module.PaginaInicioSesion })));
/**
 * Valor PaginaOlvidarContrasena utilizado en App.
 */
/**
 * Valor PaginaOlvidarContrasena utilizado en App.
 */
const PaginaOlvidarContrasena = lazy(() => import('../pages/ForgotPasswordPage').then((module) => ({ default: module.PaginaOlvidarContrasena })));
/**
 * Valor PaginaRestablecerContrasena utilizado en App.
 */
/**
 * Valor PaginaRestablecerContrasena utilizado en App.
 */
const PaginaRestablecerContrasena = lazy(() => import('../pages/ResetPasswordPage').then((module) => ({ default: module.PaginaRestablecerContrasena })));
/**
 * Valor PaginaPanel utilizado en App.
 */
/**
 * Valor PaginaPanel utilizado en App.
 */
const PaginaPanel = lazy(() => import('../pages/DashboardPage').then((module) => ({ default: module.PaginaPanel })));
/**
 * Valor PaginaSolicitudes utilizado en App.
 */
/**
 * Valor PaginaSolicitudes utilizado en App.
 */
const PaginaSolicitudes = lazy(() => import('../pages/RequestsPage').then((module) => ({ default: module.PaginaSolicitudes })));
/**
 * Valor PaginaNuevaSolicitud utilizado en App.
 */
/**
 * Valor PaginaNuevaSolicitud utilizado en App.
 */
const PaginaNuevaSolicitud = lazy(() => import('../pages/NewRequestPage').then((module) => ({ default: module.PaginaNuevaSolicitud })));
/**
 * Valor PaginaDetalleSolicitud utilizado en App.
 */
/**
 * Valor PaginaDetalleSolicitud utilizado en App.
 */
const PaginaDetalleSolicitud = lazy(() => import('../pages/RequestDetailPage').then((module) => ({ default: module.PaginaDetalleSolicitud })));
/**
 * Valor PaginaNotificaciones utilizado en App.
 */
/**
 * Valor PaginaNotificaciones utilizado en App.
 */
const PaginaNotificaciones = lazy(() => import('../pages/NotificationsPage').then((module) => ({ default: module.PaginaNotificaciones })));
/**
 * Valor PaginaPerfil utilizado en App.
 */
/**
 * Valor PaginaPerfil utilizado en App.
 */
const PaginaPerfil = lazy(() => import('../pages/ProfilePage').then((module) => ({ default: module.PaginaPerfil })));
/**
 * Valor PaginaUsuarios utilizado en App.
 */
/**
 * Valor PaginaUsuarios utilizado en App.
 */
const PaginaUsuarios = lazy(() => import('../pages/UsersPage').then((module) => ({ default: module.PaginaUsuarios })));
/**
 * Valor PaginaClientes utilizado en App.
 */
/**
 * Valor PaginaClientes utilizado en App.
 */
const PaginaClientes = lazy(() => import('../pages/ClientsPage').then((module) => ({ default: module.PaginaClientes })));
/**
 * Valor PaginaTecnicos utilizado en App.
 */
/**
 * Valor PaginaTecnicos utilizado en App.
 */
const PaginaTecnicos = lazy(() => import('../pages/TechniciansPage').then((module) => ({ default: module.PaginaTecnicos })));
/**
 * Valor PaginaCatalogos utilizado en App.
 */
/**
 * Valor PaginaCatalogos utilizado en App.
 */
const PaginaCatalogos = lazy(() => import('../pages/CatalogsPage').then((module) => ({ default: module.PaginaCatalogos })));

/**
 * Realiza la operación Aplicacion en App.
 */
export function Aplicacion() {
  return (
    <Suspense fallback={<CargadorPantallaCompleta label="Cargando módulo…" />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<PaginaInicioSesion />} />
        <Route path="/forgot-password" element={<PaginaOlvidarContrasena />} />
        <Route path="/reset-password" element={<PaginaRestablecerContrasena />} />

        <Route
          element={
            <RequiereAutenticacion>
              <Estructura />
            </RequiereAutenticacion>
          }
        >
          <Route path="/dashboard" element={<PaginaPanel />} />
          <Route path="/solicitudes" element={<PaginaSolicitudes />} />
          <Route
            path="/solicitudes/nueva"
            element={
              <RequiereAutenticacion roles={['CLIENTE', 'COORDINADOR', 'ADMIN']}>
                <PaginaNuevaSolicitud />
              </RequiereAutenticacion>
            }
          />
          <Route path="/solicitudes/:id" element={<PaginaDetalleSolicitud />} />
          <Route path="/notificaciones" element={<PaginaNotificaciones />} />
          <Route path="/perfil" element={<PaginaPerfil />} />

          <Route
            path="/admin/usuarios"
            element={
              <RequiereAutenticacion roles={['ADMIN']}>
                <PaginaUsuarios />
              </RequiereAutenticacion>
            }
          />
          <Route
            path="/admin/clientes"
            element={
              <RequiereAutenticacion roles={['ADMIN', 'COORDINADOR']}>
                <PaginaClientes />
              </RequiereAutenticacion>
            }
          />
          <Route
            path="/admin/tecnicos"
            element={
              <RequiereAutenticacion roles={['ADMIN', 'COORDINADOR']}>
                <PaginaTecnicos />
              </RequiereAutenticacion>
            }
          />
          <Route
            path="/admin/catalogos"
            element={
              <RequiereAutenticacion roles={['ADMIN', 'COORDINADOR']}>
                <PaginaCatalogos />
              </RequiereAutenticacion>
            }
          />
        </Route>

        <Route path="*" element={<PaginaNoEncontrada />} />
      </Routes>
    </Suspense>
  );
}
