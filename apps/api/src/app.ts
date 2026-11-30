/**
 * apps/api/src/app.ts
 * configura la aplicación Express: seguridad, CORS, middlewares y rutas.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { middlewareIdSolicitud } from './presentation/middlewares/request-id';
import { registradorHttp } from './infrastructure/logging/http-logger.ts';
import { middlewareManejadorErrores } from './presentation/middlewares/error-handler';
import { rutasSalud } from './presentation/routes/health.routes.ts';
import { rutasOpenapi } from './presentation/routes/docs.routes.ts';
import { rutasNotificaciones } from './modules/notifications/notifications.routes.ts';
import { rutasPanel } from './modules/dashboard/dashboard.routes.ts';
import { rutasAutenticacion } from './modules/auth/auth.routes.ts';
import { rutasSolicitudes } from './modules/requests/requests.routes.ts';
import { rutasRoles, rutasUsuarios } from './modules/users/users.routes.ts';
import { rutasEquipos, rutasClientes, rutasSedes } from './modules/clients/clients.routes.ts';
import { rutasTecnicos } from './modules/technicians/technicians.routes.ts';
import {
  rutasFeriados,
  rutasParametros,
  rutasCategoriasServicio,
  rutasEspecialidades,
  rutasEstados,
} from './modules/catalogs/catalogs.routes.ts';

/**
 * Configura y devuelve la aplicación Express con middlewares y rutas.
 */
export function crearAplicacion(): Express {
  const app = express();

  // Cabeceras de seguridad. CSP se desactiva porque Swagger UI carga recursos desde unpkg.
  app.use(helmet({ contentSecurityPolicy: false }));

  // Configuración de CORS
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Last-Event-ID'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(middlewareIdSolicitud);
  app.use(registradorHttp);

  // Registro de Rutas
  app.use('/api/health', rutasSalud);
  app.use('/api', rutasOpenapi);
  app.use('/api/auth', rutasAutenticacion);
  app.use('/api/usuarios', rutasUsuarios);
  app.use('/api/roles', rutasRoles);
  app.use('/api/clientes', rutasClientes);
  app.use('/api/sedes', rutasSedes);
  app.use('/api/equipos', rutasEquipos);
  app.use('/api/tecnicos', rutasTecnicos);
  app.use('/api/especialidades', rutasEspecialidades);
  app.use('/api/categorias-servicio', rutasCategoriasServicio);
  app.use('/api/estados', rutasEstados);
  app.use('/api/parametros', rutasParametros);
  app.use('/api/feriados', rutasFeriados);
  app.use('/api/solicitudes', rutasSolicitudes);
  app.use('/api/notificaciones', rutasNotificaciones);
  app.use('/api/dashboard', rutasPanel);

  // Middleware de Errores centralizado
  app.use(middlewareManejadorErrores);

  return app;
}
