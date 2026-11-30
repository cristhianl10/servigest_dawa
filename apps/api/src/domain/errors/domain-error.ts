/**
 * apps/api/src/domain/errors/domain-error.ts
 * contiene reglas de dominio puras, sin dependencias de infraestructura.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { CodigoError, DetalleErrorApi } from '@servigest/shared';

/**
 * Representa dominio del módulo domain-error.
 */
export class ErrorDominio extends Error {
  public readonly code: CodigoError | string;
  public readonly httpStatus: number;
  public readonly details?: DetalleErrorApi[];

  constructor(
    code: CodigoError | string,
    httpStatus: number = 400,
    message?: string,
    details?: DetalleErrorApi[]
  ) {
    super(message ?? code);
    this.name = 'DomainError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
    Object.setPrototypeOf(this, ErrorDominio.prototype);
  }
}
