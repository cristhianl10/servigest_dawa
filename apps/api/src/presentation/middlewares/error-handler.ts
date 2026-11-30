/**
 * apps/api/src/presentation/middlewares/error-handler.ts
 * contiene middleware y rutas de la capa de presentación HTTP.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { RespuestaErrorApi } from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

/**
 * Traduce error conocido en error-handler.
 * @param err - Valor de err.
 */
export function traducirErrorConocido(err: unknown): ErrorDominio | null {
  // Condición: err instanceof Prisma.PrismaClientKnownRequestError.
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Condición: err.code === 'P2002'.
    if (err.code === 'P2002') {
      return new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'Ya existe un registro con los mismos datos únicos.'
      );
    }
    // Condición: err.code === 'P2003'.
    if (err.code === 'P2003') {
      return new ErrorDominio(
        'ENTIDAD_EN_USO',
        409,
        'La entidad está referenciada por otros registros.'
      );
    }
    // Condición: err.code === 'P2025'.
    if (err.code === 'P2025') {
      return new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'El recurso no existe.');
    }
  }

  // Condición: err instanceof SyntaxError && 'body' in err && (err as SyntaxError & { type?: string }).type === 'entity.parse.
  if (
    err instanceof SyntaxError &&
    'body' in err &&
    (err as SyntaxError & { type?: string }).type === 'entity.parse.failed'
  ) {
    return new ErrorDominio('VALIDACION_FALLIDA', 422, 'El cuerpo JSON no es válido.');
  }

  return null;
}

/**
 * Realiza la operación manejador errores en error-handler.
 * @param err - Valor de err.
 * @param req - Valor de req.
 * @param res - Valor de res.
 * @param _next - Valor de _next.
 */
export function middlewareManejadorErrores(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = (res.locals.requestId as string) || (req.header('X-Request-Id') ?? 'unknown');

  // 1. Error de Dominio conocido
  if (err instanceof ErrorDominio) {
    const response: RespuestaErrorApi = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        requestId,
      },
    };
    res.status(err.httpStatus).json(response);
    return;
  }

  // 2. Errores conocidos de Prisma o del parser de JSON
  const translated = traducirErrorConocido(err);
  // Condición: translated.
  if (translated) {
    const response: RespuestaErrorApi = {
      error: {
        code: translated.code,
        message: translated.message,
        requestId,
      },
    };
    res.status(translated.httpStatus).json(response);
    return;
  }

  // 3. Error de Validación Zod
  if (err instanceof ZodError) {
    const details = err.errors.map((e) => ({
      field: e.path.join('.'),
      issue: e.message,
    }));
    const response: RespuestaErrorApi = {
      error: {
        code: 'VALIDACION_FALLIDA',
        message: 'La solicitud contiene campos inválidos.',
        details,
        requestId,
      },
    };
    res.status(422).json(response);
    return;
  }

  // 4. Error Inesperado / 500
  console.error(`[Error 500][RequestId: ${requestId}]`, err);
  const response: RespuestaErrorApi = {
    error: {
      code: 'ERROR_INTERNO',
      message: 'Ocurrió un error interno en el servidor.',
      requestId,
    },
  };
  res.status(500).json(response);
}
