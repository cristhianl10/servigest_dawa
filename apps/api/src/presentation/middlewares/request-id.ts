/**
 * apps/api/src/presentation/middlewares/request-id.ts
 * contiene middleware y rutas de la capa de presentación HTTP.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * Realiza la operación id solicitud en request-id.
 * @param req - Valor de req.
 * @param res - Valor de res.
 * @param next - Valor de next.
 */
export function middlewareIdSolicitud(req: Request, res: Response, next: NextFunction): void {
  const existingId = req.header('X-Request-Id');
  const requestId = existingId && existingId.trim().length > 0 ? existingId : uuidv4();
  
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-Id', requestId);
  res.locals.requestId = requestId;
  
  next();
}
