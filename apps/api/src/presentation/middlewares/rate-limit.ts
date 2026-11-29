import { Request, Response, NextFunction } from 'express';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

interface Cubeta {
  count: number;
  resetAt: number;
}

const WINDOW_MS = Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000);
const MAX_ATTEMPTS = Number(process.env.LOGIN_RATE_LIMIT_MAX_ATTEMPTS ?? 5);
const buckets = new Map<string, Cubeta>();

function clavePara(req: Request): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : 'anonimo';
  return `${req.ip ?? 'desconocida'}:${email}`;
}

function limpieza(now: number): void {
  if (buckets.size < 1000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function limitadorInicioSesion(req: Request, _res: Response, next: NextFunction): void {
  const now = Date.now();
  limpieza(now);

  const key = clavePara(req);
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  if (current.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.ceil((current.resetAt - now) / 1000);
    next(
      new ErrorDominio(
        'DEMASIADOS_INTENTOS',
        429,
        'Se superó el límite de intentos de inicio de sesión. Intente más tarde.',
        [{ field: 'retryAfterSeconds', issue: String(retryAfterSeconds) }]
      )
    );
    return;
  }

  current.count += 1;
  next();
}

export function reiniciarLimiteInicioSesion(req: Request): void {
  buckets.delete(clavePara(req));
}
