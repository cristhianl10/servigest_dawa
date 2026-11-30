/**
 * apps/api/tests/performance/dashboard.performance.test.ts
 * contiene pruebas automatizadas del proyecto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { crearAplicacion } from '../../src/app.ts';
import { prisma } from '../../src/infrastructure/prisma/client.ts';

const ejecutar = process.env.RUN_PERF_TESTS === 'true' ? describe : describe.skip;
const OBJETIVO_MS = 2000;
const MUESTRAS = 20;

function p95(valores: number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.ceil(ordenados.length * 0.95) - 1)];
}

describe('Rendimiento del dashboard (TC-PERF)', () => {
  ejecutar('con 10 000 solicitudes', () => {
    let token = '';
    const app = crearAplicacion();

    beforeAll(async () => {
      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@servigest.ec', password: 'ServiGest2026*' });
      token = login.body.data.accessToken;

      const clientId = '11111111-1111-1111-1111-111111111111';
      const siteId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
      const createdBy = '00000000-0000-0000-0000-000000000002';
      const lote = 1000;

      // Bucle: for (let loteIndex = 0; loteIndex < 10; loteIndex++) {.
      for (let loteIndex = 0; loteIndex < 10; loteIndex++) {
        const datos = Array.from({ length: lote }, (_, index) => {
          const n = loteIndex * lote + index;
          return {
            id: randomUUID(),
            code: `PERF-${String(n).padStart(6, '0')}`,
            clientId,
            siteId,
            categoryId: 1,
            priority: n % 4 === 0 ? 'CRITICA' : n % 3 === 0 ? 'ALTA' : 'MEDIA',
            statusId: (n % 8) + 1,
            description: 'Solicitud generada para prueba de rendimiento',
            createdBy,
            dueAt: new Date(Date.now() + 86_400_000),
          };
        });
        await prisma.serviceRequest.createMany({ data: datos, skipDuplicates: true });
      }
    });

    afterAll(async () => {
      await prisma.serviceRequest.deleteMany({ where: { code: { startsWith: 'PERF-' } } });
    });

    it('TC-PERF-01: /dashboard/indicadores responde con p95 menor a 2 s', async () => {
      const desde = '2026-01-01';
      const hasta = '2026-12-31';
      const tiempos: number[] = [];

      // Bucle: for (let i = 0; i < MUESTRAS; i++) {.
      for (let i = 0; i < MUESTRAS; i++) {
        const inicio = performance.now();
        const response = await request(app)
          .get(`/api/dashboard/indicadores?from=${desde}&to=${hasta}`)
          .set('Authorization', `Bearer ${token}`);
        tiempos.push(performance.now() - inicio);
        expect(response.status).toBe(200);
      }

      const resultado = p95(tiempos);
      console.log(`TC-PERF-01 p95: ${resultado.toFixed(1)} ms (${MUESTRAS} muestras)`);
      expect(resultado).toBeLessThan(OBJETIVO_MS);
    });
  });
});
