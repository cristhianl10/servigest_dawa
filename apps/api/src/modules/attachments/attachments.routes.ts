/**
 * apps/api/src/modules/attachments/attachments.routes.ts
 * implementa el módulo attachments (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { TAMANO_MAXIMO_ADJUNTO_BYTES } from '@servigest/shared';
import { prisma } from '../../infrastructure/prisma/client.ts';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import { autenticar } from '../../presentation/middlewares/auth.ts';
import { ControladorAdjuntos } from './attachments.controller.ts';
import { RepositorioAdjuntosPrisma } from './attachments.repository.ts';
import { ServicioAdjuntos, type IServicioAccesoSolicitudes } from './attachments.service.ts';
import { AlmacenamientoAdjuntosLocal } from './attachments.storage.ts';

/**
 * Valor subir utilizado en attachments.routes.
 */
/**
 * Valor subir utilizado en attachments.routes.
 */
const subir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANO_MAXIMO_ADJUNTO_BYTES, files: 1 },
});

/**
 * Procesa subida en attachments.routes.
 * @param req - Valor de req.
 * @param res - Valor de res.
 * @param next - Valor de next.
 */
function procesarSubida(req: Request, res: Response, next: NextFunction): void {
  subir.single('file')(req, res, (err: unknown) => {
    // Condición: err instanceof multer.MulterError.
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'El archivo supera el tamaño máximo de 10 MB.'
          : 'No fue posible procesar el archivo adjunto.';
      return next(new ErrorDominio('ADJUNTO_INVALIDO', 422, message));
    }
    // Condición: err.
    if (err) return next(err);
    next();
  });
}

/**
 * Crea rutas adjuntos en attachments.routes.
 * @param requests - Valor de requests.
 * @param service - Valor de service.
 */
export function crearRutasAdjuntos(
  requests: IServicioAccesoSolicitudes,
  service?: ServicioAdjuntos
): Router {
  const router = Router({ mergeParams: true });
  const controller = new ControladorAdjuntos(
    service ??
      new ServicioAdjuntos(
        new RepositorioAdjuntosPrisma(prisma),
        requests,
        new AlmacenamientoAdjuntosLocal()
      )
  );

  router.use(autenticar);
  router.get('/', controller.listar);
  router.post('/', procesarSubida, controller.subir);
  router.get('/:attachmentId', controller.descargar);
  router.delete('/:attachmentId', controller.eliminar);

  return router;
}
