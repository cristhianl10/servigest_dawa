/**
 * apps/api/tests/unit/security/headers.node.test.ts
 * contiene pruebas automatizadas del proyecto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { crearAplicacion } from '../../../src/app.ts';

describe('Cabeceras de seguridad (TC-SEC-03 / NFR-SEG)', () => {
  it('TC-SEC-03: la API responde con cabeceras de helmet y CORS restringido', async () => {
    const app = crearAplicacion();
    const response = await request(app)
      .options('/api/openapi.json')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET');

    assert.strictEqual(response.status, 204);
    assert.match(response.headers['x-content-type-options'] ?? '', /nosniff/);
    assert.match(response.headers['x-frame-options'] ?? '', /SAMEORIGIN|DENY/);
    assert.strictEqual(response.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.match(response.headers['access-control-allow-methods'] ?? '', /GET/);
  });
});
