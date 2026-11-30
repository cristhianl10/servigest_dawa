/**
 * apps/api/src/infrastructure/prisma/client.ts
 * agrupa adaptadores de infraestructura (Prisma, correo, logging, SSE).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  /**
   * Valor __servigestPrisma utilizado en client.
   */
/**
 * Valor __servigestPrisma utilizado en client.
 */
  var __servigestPrisma: PrismaClient | undefined;
}

/**
 * Valor prisma utilizado en client.
 */
export const prisma =
  global.__servigestPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

// Condición: process.env.NODE_ENV !== 'production'.
if (process.env.NODE_ENV !== 'production') {
  global.__servigestPrisma = prisma;
}
