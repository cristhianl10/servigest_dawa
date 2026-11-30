/**
 * apps/api/src/infrastructure/logging/http-logger.ts
 * agrupa adaptadores de infraestructura (Prisma, correo, logging, SSE).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { NextFunction, Request, Response } from 'express';
import { registrador } from './logger.ts';

/**
 * Realiza la operación http en http-logger.
 * @param req - Valor de req.
 * @param res - Valor de res.
 * @param next - Valor de next.
 */
export function registradorHttp(req: Request, res: Response, next: NextFunction): void {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

    registrador[level](
      {
        requestId: res.locals.requestId,
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      },
      'request'
    );
  });

  next();
}
