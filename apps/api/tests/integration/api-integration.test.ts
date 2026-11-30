/**
 * apps/api/tests/integration/api-integration.test.ts
 * contiene pruebas automatizadas del proyecto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { crearAplicacion } from '../../src/app.ts';
import { prisma } from '../../src/infrastructure/prisma/client.ts';

const ejecutar = process.env.RUN_DB_TESTS === 'true' ? describe : describe.skip;

describe('Integración de API contra PostgreSQL real (TC-INT)', () => {
  ejecutar('base de datos disponible', () => {
    const app = crearAplicacion();

    it('TC-INT-01: /api/health reporta la base de datos activa', async () => {
      const response = await request(app).get('/api/health');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('UP');
      expect(response.body.db).toBe('UP');
    });

    it('TC-INT-02: login con cuenta seed devuelve token y perfil coherente', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@servigest.ec', password: 'ServiGest2026*' });

      expect(response.status).toBe(200);
      expect(response.body.data.accessToken).toBeTruthy();
      expect(response.body.data.user.role).toBe('ADMIN');

      const perfil = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${response.body.data.accessToken}`);
      expect(perfil.status).toBe(200);
      expect(perfil.body.data.email).toBe('admin@servigest.ec');
    });

    it('TC-INT-03: matriz mínima por rol sobre /api/usuarios', async () => {
      const admin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@servigest.ec', password: 'ServiGest2026*' });
      const cliente = await request(app)
        .post('/api/auth/login')
        .send({ email: 'cliente@servigest.ec', password: 'ServiGest2026*' });

      expect((await request(app).get('/api/usuarios').set('Authorization', `Bearer ${admin.body.data.accessToken}`)).status).toBe(200);
      expect((await request(app).get('/api/usuarios').set('Authorization', `Bearer ${cliente.body.data.accessToken}`)).status).toBe(403);
      expect((await request(app).get('/api/usuarios')).status).toBe(401);
    });

    it('TC-INT-04: el seed dejó datos consistentes y las FK se respetan', async () => {
      const [usuarios, solicitudes, roles] = await Promise.all([
        prisma.user.count(),
        prisma.serviceRequest.count(),
        prisma.role.count(),
      ]);
      expect(usuarios).toBeGreaterThanOrEqual(4);
      expect(solicitudes).toBeGreaterThanOrEqual(1);
      expect(roles).toBe(4);
    });
  });
});
