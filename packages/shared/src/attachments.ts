/**
 * packages/shared/src/attachments.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';

/**
 * Constante TIPOS_MIME_ADJUNTO_PERMITIDOS de configuración de attachments.
 */
export const TIPOS_MIME_ADJUNTO_PERMITIDOS = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

/**
 * Define el tipo TipoMimeAdjuntoPermitido para attachments.
 */
export type TipoMimeAdjuntoPermitido = (typeof TIPOS_MIME_ADJUNTO_PERMITIDOS)[number];

/**
 * Constante TAMANO_MAXIMO_ADJUNTO_BYTES de configuración de attachments.
 */
export const TAMANO_MAXIMO_ADJUNTO_BYTES = 10 * 1024 * 1024;

/**
 * Esquema de validación esquemaAdjunto para datos de attachments.
 */
export const esquemaAdjunto = z.object({
  id: z.string(),
  requestId: z.string(),
  uploadedBy: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  createdAt: z.string(),
});

/**
 * Define el tipo Adjunto para attachments.
 */
export type Adjunto = z.infer<typeof esquemaAdjunto>;
