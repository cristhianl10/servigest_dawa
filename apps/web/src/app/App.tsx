import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RequiereAutenticacion } from '../auth/RequireAuth';
import { CargadorPantallaCompleta } from '../components/Feedback';
import { Estructura } from '../components/Layout';
import { PaginaNoEncontrada } from '../pages/NotFoundPage';

const PaginaInicioSesion = lazy(() => import('../pages/LoginPage').then((module) => ({ default: module.PaginaInicioSesion })));
const PaginaOlvidarContrasena = lazy(() => import('../pages/ForgotPasswordPage').then((module) => ({ default: module.PaginaOlvidarContrasena })));
const PaginaRestablecerContrasena = lazy(() => import('../pages/ResetPasswordPage').then((module) => ({ default: module.PaginaRestablecerContrasena })));
const PaginaPanel = lazy(() => import('../pages/DashboardPage').then((module) => ({ default: module.PaginaPanel })));
const PaginaSolicitudes = lazy(() => import('../pages/RequestsPage').then((module) => ({ default: module.PaginaSolicitudes })));
const PaginaNuevaSolicitud = lazy(() => import('../pages/NewRequestPage').then((module) => ({ default: module.PaginaNuevaSolicitud })));
const PaginaDetalleSolicitud = lazy(() => import('../pages/RequestDetailPage').then((module) => ({ default: module.PaginaDetalleSolicitud })));
const PaginaNotificaciones = lazy(() => import('../pages/NotificationsPage').then((module) => ({ default: module.PaginaNotificaciones })));
const PaginaPerfil = lazy(() => import('../pages/ProfilePage').then((module) => ({ default: module.PaginaPerfil })));
const PaginaUsuarios = lazy(() => import('../pages/UsersPage').then((module) => ({ default: module.PaginaUsuarios })));
const PaginaClientes = lazy(() => import('../pages/ClientsPage').then((module) => ({ default: module.PaginaClientes })));
const PaginaTecnicos = lazy(() => import('../pages/TechniciansPage').then((module) => ({ default: module.PaginaTecnicos })));
const PaginaCatalogos = lazy(() => import('../pages/CatalogsPage').then((module) => ({ default: module.PaginaCatalogos })));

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
