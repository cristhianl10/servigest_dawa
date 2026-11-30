import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Rol } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error';

/**
 * Describe la estructura de util jwt usada en auth.
 */
export interface CargaUtilJwt {
  sub: string;
  role: Rol;
  clientId: string | null;
  technicianId?: string | null;
  jti?: string;
  iss?: string;
  aud?: string;
}

/**
 * Autentica autenticar en auth.
 * @param req - Valor de req.
 * @param res - Valor de res.
 * @param next - Valor de next.
 */
export function autenticar(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(new ErrorDominio('TOKEN_INVALIDO', 401, 'Cabecera Authorization no proporcionada.'));
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ErrorDominio('TOKEN_INVALIDO', 401, 'Esquema de autenticación debe ser Bearer.'));
  }

  const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_servigest_2026_dawa_development_only';
  const issuer = process.env.JWT_ISSUER || 'servigest-api';
  const audience = process.env.JWT_AUDIENCE || 'servigest-web';

  try {
    const payload = jwt.verify(token, secret, {
      issuer,
      audience,
    }) as CargaUtilJwt;

    res.locals.user = {
      id: payload.sub,
      role: payload.role,
      clientId: payload.clientId,
      technicianId: payload.technicianId ?? null,
    };

    next();
  } catch (_err) {
    next(new ErrorDominio('TOKEN_INVALIDO', 401, 'El token es inválido o ha expirado.'));
  }
}

/**
 * Autoriza autorizar en auth.
 */
export const autorizar = (...roles: Rol[]) => {
  return (_req: Request, res: Response, next: NextFunction): void => {
    /**
     * Valor user utilizado en auth.
     */
/**
 * Valor user utilizado en auth.
 */
    const user = res.locals.user;
    if (!user || !roles.includes(user.role)) {
      return next(new ErrorDominio('SIN_PERMISO', 403, 'No tiene permisos para acceder a este recurso.'));
    }
    next();
  };
};
