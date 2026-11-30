/**
 * apps/api/src/presentation/middlewares/rate-limit.ts
 * contiene middleware y rutas de la capa de presentación HTTP.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

/**
 * Describe la estructura de Cubeta usada en rate-limit.
 */
interface Cubeta {
  count: number;
  resetAt: number;
}

/**
 * Constante WINDOW_MS de configuración de rate-limit.
 */
/**
 * Constante WINDOW_MS de configuración de rate-limit.
 */
const WINDOW_MS = Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000);
/**
 * Constante MAX_ATTEMPTS de configuración de rate-limit.
 */
/**
 * Constante MAX_ATTEMPTS de configuración de rate-limit.
 */
const MAX_ATTEMPTS = Number(process.env.LOGIN_RATE_LIMIT_MAX_ATTEMPTS ?? 5);
/**
 * Valor buckets utilizado en rate-limit.
 */
/**
 * Valor buckets utilizado en rate-limit.
 */
const buckets = new Map<string, Cubeta>();

/**
 * Realiza la operación para en rate-limit.
 * @param req - Valor de req.
 */
function clavePara(req: Request): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : 'anonimo';
  return `${req.ip ?? 'desconocida'}:${email}`;
}

/**
 * Realiza la operación limpieza en rate-limit.
 * @param now - Valor de now.
 */
function limpieza(now: number): void {
  // Condición: buckets.size < 1000.
  if (buckets.size < 1000) return;
  // Bucle: for (const [key, bucket] of buckets) { .
  for (const [key, bucket] of buckets) {
    // Condición: bucket.resetAt <= now.
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Realiza la operación inicio sesion en rate-limit.
 * @param req - Valor de req.
 * @param _res - Valor de _res.
 * @param next - Valor de next.
 */
export function limitadorInicioSesion(req: Request, _res: Response, next: NextFunction): void {
  const now = Date.now();
  limpieza(now);

  const key = clavePara(req);
  const current = buckets.get(key);

  // Condición: !current || current.resetAt <= now.
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  // Condición: current.count >= MAX_ATTEMPTS.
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

/**
 * Realiza la operación limite inicio sesion en rate-limit.
 * @param req - Valor de req.
 */
export function reiniciarLimiteInicioSesion(req: Request): void {
  buckets.delete(clavePara(req));
}
