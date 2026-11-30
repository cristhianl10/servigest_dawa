/**
 * apps/api/src/infrastructure/logging/logger.ts
 * agrupa adaptadores de infraestructura (Prisma, correo, logging, SSE).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import pino from 'pino';

/**
 * Valor isTest utilizado en logger.
 */
/**
 * Valor isTest utilizado en logger.
 */
const isTest = process.env.NODE_ENV === 'test' || process.env.LOG_SILENT === 'true';

/**
 * Valor registrador utilizado en logger.
 */
export const registrador = pino({
  level: isTest ? 'silent' : process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'newPassword',
      'currentPassword',
      'temporaryPassword',
      'token',
      'refreshToken',
    ],
    censor: '[REDACTED]',
  },
});
