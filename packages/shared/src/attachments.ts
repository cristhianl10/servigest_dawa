import { z } from 'zod';

export const TIPOS_MIME_ADJUNTO_PERMITIDOS = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export type TipoMimeAdjuntoPermitido = (typeof TIPOS_MIME_ADJUNTO_PERMITIDOS)[number];

export const TAMANO_MAXIMO_ADJUNTO_BYTES = 10 * 1024 * 1024;

export const esquemaAdjunto = z.object({
  id: z.string(),
  requestId: z.string(),
  uploadedBy: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  createdAt: z.string(),
});

export type Adjunto = z.infer<typeof esquemaAdjunto>;
