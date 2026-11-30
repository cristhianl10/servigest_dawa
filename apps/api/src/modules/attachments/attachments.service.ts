/**
 * apps/api/src/modules/attachments/attachments.service.ts
 * implementa el módulo attachments (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { randomUUID } from 'node:crypto';
import {
  TIPOS_MIME_ADJUNTO_PERMITIDOS,
  TAMANO_MAXIMO_ADJUNTO_BYTES,
  type EstadoSolicitud,
} from '@servigest/shared';
import type { ContextoActor } from '../../domain/state-machine/transitions.ts';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import type {
  RegistroAdjunto,
  EntradaCrearAdjunto,
  IRepositorioAdjuntos,
} from './attachments.repository.ts';
import type { IAlmacenamientoAdjuntos } from './attachments.storage.ts';

/**
 * Describe la estructura de acceso solicitud usada en attachments.service.
 */
export interface RegistroAccesoSolicitud {
  id: string;
  clientId: string;
  status: EstadoSolicitud;
  assignedTechnicianId?: string | null;
}

/**
 * Describe la estructura de servicio acceso solicitudes usada en attachments.service.
 */
export interface IServicioAccesoSolicitudes {
  /**
   * Obtiene solicitud por id en attachments.service.
   * @param requestId - Valor de requestId.
   * @param actor - Valor de actor.
   */
  obtenerSolicitudPorId(requestId: string, actor: ContextoActor): Promise<RegistroAccesoSolicitud>;
}

/**
 * Describe la estructura de subido usada en attachments.service.
 */
export interface ArchivoSubido {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

/**
 * Constante EXTENSIONS de configuración de attachments.service.
 */
/**
 * Constante EXTENSIONS de configuración de attachments.service.
 */
const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/**
 * Detecta tipo mime en attachments.service.
 * @param buffer - Valor de buffer.
 */
function detectarTipoMime(buffer: Buffer): string | null {
  // Condición: buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-'.
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  // Condición: buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 && .
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // Condición: buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff.
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // Condición: buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('.
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Realiza la operación nombre archivo en attachments.service.
 * @param fileName - Valor de fileName.
 * @param extension - Valor de extension.
 */
function sanitizarNombreArchivo(fileName: string, extension: string): string {
  // Usar siempre separadores POSIX: path.basename depende del sistema operativo y en Windows
  // descarta también la parte del nombre que contiene '\\'.
  const base = fileName
    .split('/')
    .pop()!
    .replace(/[\u0000-\u001f\u007f"\\/]/g, '_')
    .trim()
    .slice(0, 250);
  return base || `adjunto.${extension}`;
}

/**
 * Representa adjuntos del módulo attachments.service.
 */
export class ServicioAdjuntos {
  constructor(
    private readonly repository: IRepositorioAdjuntos,
    private readonly requests: IServicioAccesoSolicitudes,
    private readonly storage: IAlmacenamientoAdjuntos
  ) {}

  /**
   * Sube subir en attachments.service.
   * @param requestId - Valor de requestId.
   * @param file - Valor de file.
   * @param actor - Valor de actor.
   */
  public async subir(
    requestId: string,
    file: ArchivoSubido | undefined,
    actor: ContextoActor
  ): Promise<RegistroAdjunto> {
    const request = await this.requests.obtenerSolicitudPorId(requestId, actor);
    this.assertMutable(request.status);

    // Condición: !file || !file.buffer || file.size <= 0.
    if (!file || !file.buffer || file.size <= 0) {
      throw new ErrorDominio(
        'ADJUNTO_INVALIDO',
        422,
        'Debe adjuntar un archivo válido.'
      );
    }

    // Condición: file.size > TAMANO_MAXIMO_ADJUNTO_BYTES.
    if (file.size > TAMANO_MAXIMO_ADJUNTO_BYTES) {
      throw new ErrorDominio(
        'ADJUNTO_INVALIDO',
        422,
        'El archivo supera el tamaño máximo de 10 MB.'
      );
    }

    // Condición: !TIPOS_MIME_ADJUNTO_PERMITIDOS.includes( file.mimetype as (typeof TIPOS_MIME_ADJUNTO_PERMITIDOS)[number] ).
    if (
      !TIPOS_MIME_ADJUNTO_PERMITIDOS.includes(
        file.mimetype as (typeof TIPOS_MIME_ADJUNTO_PERMITIDOS)[number]
      )
    ) {
      throw new ErrorDominio(
        'ADJUNTO_INVALIDO',
        422,
        'Tipo de archivo no permitido. Use PDF, PNG, JPEG o WebP.'
      );
    }

    const detected = detectarTipoMime(file.buffer);
    // Condición: !detected || detected !== file.mimetype.
    if (!detected || detected !== file.mimetype) {
      throw new ErrorDominio(
        'ADJUNTO_INVALIDO',
        422,
        'El contenido del archivo no coincide con su tipo declarado.'
      );
    }

    const extension = EXTENSIONS[detected];
    const storageKey = `requests/${request.id}/${randomUUID()}.${extension}`;
    const fileName = sanitizarNombreArchivo(file.originalname, extension);

    await this.storage.save(storageKey, file.buffer);

    const input: EntradaCrearAdjunto = {
      requestId: request.id,
      uploadedBy: actor.id,
      fileName,
      mimeType: detected,
      sizeBytes: file.size,
      storageKey,
    };

    // Bloque con manejo controlado de errores.
    try {
      return await this.repository.crear(input);
    } catch (err) {
      await this.storage.eliminar(storageKey);
      throw err;
    }
  }

  /**
   * Lista listar en attachments.service.
   * @param requestId - Valor de requestId.
   * @param actor - Valor de actor.
   */
  public async listar(requestId: string, actor: ContextoActor): Promise<RegistroAdjunto[]> {
    await this.requests.obtenerSolicitudPorId(requestId, actor);
    return this.repository.listar(requestId);
  }

  /**
   * Descarga descargar en attachments.service.
   * @param requestId - Valor de requestId.
   * @param attachmentId - Valor de attachmentId.
   * @param actor - Valor de actor.
   */
  public async descargar(
    requestId: string,
    attachmentId: string,
    actor: ContextoActor
  ): Promise<{ attachment: RegistroAdjunto; content: Buffer }> {
    await this.requests.obtenerSolicitudPorId(requestId, actor);
    const attachment = await this.buscarAdjunto(requestId, attachmentId);
    const content = await this.storage.read(attachment.storageKey);
    return { attachment, content };
  }

  /**
   * Elimina eliminar en attachments.service.
   * @param requestId - Valor de requestId.
   * @param attachmentId - Valor de attachmentId.
   * @param actor - Valor de actor.
   */
  public async eliminar(
    requestId: string,
    attachmentId: string,
    actor: ContextoActor
  ): Promise<void> {
    const request = await this.requests.obtenerSolicitudPorId(requestId, actor);
    const attachment = await this.buscarAdjunto(requestId, attachmentId);

    const isManager = actor.role === 'ADMIN' || actor.role === 'COORDINADOR';
    // Condición: !isManager && attachment.uploadedBy !== actor.id.
    if (!isManager && attachment.uploadedBy !== actor.id) {
      throw new ErrorDominio(
        'SIN_PERMISO',
        403,
        'Solo el autor o un coordinador puede eliminar el adjunto.'
      );
    }

    this.assertMutable(request.status);
    await this.repository.eliminar(attachment.id);
    await this.storage.eliminar(attachment.storageKey);
  }

  /**
   * Busca adjunto en attachments.service.
   * @param requestId - Valor de requestId.
   * @param attachmentId - Valor de attachmentId.
   */
  private async buscarAdjunto(
    requestId: string,
    attachmentId: string
  ): Promise<RegistroAdjunto> {
    const attachment = await this.repository.buscarPorId(attachmentId);
    // Condición: !attachment || attachment.requestId !== requestId.
    if (!attachment || attachment.requestId !== requestId) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Adjunto no encontrado.');
    }
    return attachment;
  }

  /**
   * Realiza la operación mutable en attachments.service.
   * @param status - Valor de status.
   */
  private assertMutable(status: EstadoSolicitud): void {
    // Condición: status === 'CERRADA' || status === 'CANCELADA'.
    if (status === 'CERRADA' || status === 'CANCELADA') {
      throw new ErrorDominio(
        'SOLICITUD_CERRADA',
        409,
        'No se pueden modificar adjuntos de una solicitud cerrada.'
      );
    }
  }
}
