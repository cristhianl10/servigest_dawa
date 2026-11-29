import { Router, Request, Response } from 'express';
import { prisma } from '../../infrastructure/prisma/client.ts';

export type EstadoBaseDatos = 'UP' | 'DOWN';

export interface SondaBaseDatos {
  $queryRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<unknown>;
}

export interface RespuestaSalud {
  status: 'UP' | 'DOWN';
  db: EstadoBaseDatos;
  uptime: number;
  version: string;
  service: string;
  timestamp: string;
}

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

  try {
    return await Promise.race([query, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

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


export const rutasSalud = crearRutasSalud();
