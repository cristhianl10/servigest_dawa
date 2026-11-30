/**
 * apps/api/src/presentation/routes/health.routes.ts
 * contiene middleware y rutas de la capa de presentación HTTP.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Router, Request, Response } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';

/**
 * Define el tipo EstadoBaseDatos para health.routes.
 */
export type EstadoBaseDatos = 'UP' | 'DOWN';

/**
 * Describe la estructura de base datos usada en health.routes.
 */
export interface SondaBaseDatos {
  /**
   * Realiza la operación raw en health.routes.
   * @param query - Valor de query.
   * @param values - Valor de values.
   */
  $queryRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<unknown>;
}

/**
 * Describe la estructura de salud usada en health.routes.
 */
export interface RespuestaSalud {
  status: 'UP' | 'DOWN';
  db: EstadoBaseDatos;
  uptime: number;
  version: string;
  service: string;
  timestamp: string;
}

/**
 * Realiza la operación database en health.routes.
 * @param probe - Valor de probe.
 * @param timeoutMs - Valor de timeoutMs.
 */
export async function checkDatabase(
  probe: SondaBaseDatos,
  timeoutMs = 2000
): Promise<EstadoBaseDatos> {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<EstadoBaseDatos>((resolve) => {
    timer = setTimeout(() => resolve('DOWN'), timeoutMs);
    timer.unref?.();
  });

  const query = probe
    .$queryRaw`SELECT 1`
    .then(() => 'UP' as EstadoBaseDatos)
    .catch(() => 'DOWN' as EstadoBaseDatos);

  // Bloque con manejo controlado de errores.
  try {
    return await Promise.race([query, timeout]);
  } finally {
    // Condición: timer.
    if (timer) clearTimeout(timer);
  }
}

/**
 * Construye el payload de salud con el estado de la base de datos.
 * @param db - Valor de db.
 * @param uptime - Valor de uptime.
 * @param timestamp - Valor de timestamp.
 */
export function construirRespuestaSalud(
  db: EstadoBaseDatos,
  uptime: number = process.uptime(),
  timestamp: Date = new Date()
): RespuestaSalud {
  return {
    status: db === 'UP' ? 'UP' : 'DOWN',
    db,
    uptime,
    version: '1.0.0',
    service: 'servigest-api',
    timestamp: timestamp.toISOString(),
  };
}

/**
 * Crea rutas salud en health.routes.
 * @param check - Valor de check.
 */
export function crearRutasSalud(
  check: () => Promise<EstadoBaseDatos> = () => checkDatabase(prisma)
): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response) => {
    const db = await check().catch(() => 'DOWN' as EstadoBaseDatos);
    const payload = construirRespuestaSalud(db);
    res.status(db === 'UP' ? 200 : 503).json(payload);
  });

  return router;
}


/**
 * Valor rutasSalud utilizado en health.routes.
 */
export const rutasSalud = crearRutasSalud();
