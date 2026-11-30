/**
 * apps/api/src/modules/attachments/attachments.controller.ts
 * implementa el módulo attachments (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { NextFunction, Request, Response } from 'express';
import type { ContextoActor } from '../../domain/state-machine/transitions.ts';
import type { RegistroAdjunto } from './attachments.repository.ts';
import { ServicioAdjuntos } from './attachments.service.ts';

/**
 * Realiza la operación salida en attachments.controller.
 * @param attachment - Valor de attachment.
 */
function aSalida(attachment: RegistroAdjunto) {
  return {
    id: attachment.id,
    requestId: attachment.requestId,
    uploadedBy: attachment.uploadedBy,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    createdAt: attachment.createdAt,
  };
}

/**
 * Realiza la operación contenido en attachments.controller.
 * @param fileName - Valor de fileName.
 */
function disposicionContenido(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * Representa adjuntos del módulo attachments.controller.
 */
export class ControladorAdjuntos {
  constructor(private readonly service: ServicioAdjuntos) {}

  public subir = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user as ContextoActor;
      const attachment = await this.service.subir(req.params.id, req.file, actor);
      res
        .status(201)
        .location(`/api/solicitudes/${req.params.id}/adjuntos/${attachment.id}`)
        .json({ data: aSalida(attachment) });
    } catch (err) {
      next(err);
    }
  };

  public listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user as ContextoActor;
      const attachments = await this.service.listar(req.params.id, actor);
      res.status(200).json({ data: attachments.map(aSalida) });
    } catch (err) {
      next(err);
    }
  };

  public descargar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user as ContextoActor;
      const { attachment, content } = await this.service.descargar(
        req.params.id,
        req.params.attachmentId,
        actor
      );

      res.setHeader('Content-Type', attachment.mimeType);
      res.setHeader('Content-Length', String(content.length));
      res.setHeader('Content-Disposition', disposicionContenido(attachment.fileName));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(200).send(content);
    } catch (err) {
      next(err);
    }
  };

  public eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Bloque con manejo controlado de errores.
    try {
      const actor = res.locals.user as ContextoActor;
      await this.service.eliminar(req.params.id, req.params.attachmentId, actor);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}

