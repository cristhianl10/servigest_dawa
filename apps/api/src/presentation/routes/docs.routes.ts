/**
 * apps/api/src/presentation/routes/docs.routes.ts
 * contiene middleware y rutas de la capa de presentación HTTP.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Request, Response, Router } from 'express';
import { documentoOpenApi } from '../../docs/openapi.ts';

/**
 * Valor rutasOpenapi utilizado en docs.routes.
 */
export const rutasOpenapi = Router();

rutasOpenapi.get('/openapi.json', (_req: Request, res: Response) => {
  res.status(200).json(documentoOpenApi);
});

rutasOpenapi.get('/docs', (_req: Request, res: Response) => {
  // Condición: process.env.NODE_ENV === 'production'.
  if (process.env.NODE_ENV === 'production') {
    res.status(404).json({ error: { code: 'RECURSO_NO_ENCONTRADO', message: 'No disponible.' } });
    return;
  }

  res.status(200).type('html').send(`<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>ServiGest Ecuador API</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/api/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        displayRequestDuration: true,
      });
    </script>
  </body>
</html>`);
});
