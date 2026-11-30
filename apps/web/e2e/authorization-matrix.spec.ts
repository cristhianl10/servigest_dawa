/**
 * apps/web/e2e/authorization-matrix.spec.ts
 * describe pruebas end-to-end con Playwright.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { expect, test, type APIRequestContext } from '@playwright/test';
import { createHmac } from 'node:crypto';

/**
 * Constante URL_API de configuración de authorization-matrix.spec.
 */
/**
 * Constante URL_API de configuración de authorization-matrix.spec.
 */
const URL_API = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api';
/**
 * Valor contrasena utilizado en authorization-matrix.spec.
 */
/**
 * Valor contrasena utilizado en authorization-matrix.spec.
 */
const contrasena = 'ServiGest2026*';
/**
 * Valor usuarios utilizado en authorization-matrix.spec.
 */
/**
 * Valor usuarios utilizado en authorization-matrix.spec.
 */
const usuarios = {
  administrador: 'admin@servigest.ec',
  coordinador: 'coordinador@servigest.ec',
  tecnico: 'tecnico@servigest.ec',
  cliente: 'cliente@servigest.ec',
};

/**
 * Realiza la operación expirado en authorization-matrix.spec.
 */
function tokenExpirado(): string {
  const codificar = (valor: object) => Buffer.from(JSON.stringify(valor)).toString('base64url');
  const cabecera = codificar({ alg: 'HS256', typ: 'JWT' });
  const cargaUtil = codificar({ sub: 'expired-e2e', role: 'ADMIN', exp: Math.floor(Date.now() / 1000) - 60 });
  const contenido = `${cabecera}.${cargaUtil}`;
  const firma = createHmac('sha256', 'super_secret_jwt_key_servigest_2026_dawa_development_only')
    .update(contenido)
    .digest('base64url');
  return `${contenido}.${firma}`;
}

/**
 * Obtiene token en authorization-matrix.spec.
 * @param api - Valor de api.
 * @param email - Valor de email.
 */
async function obtenerToken(api: APIRequestContext, email: string): Promise<string> {
  const respuesta = await api.post(`${URL_API}/auth/login`, { data: { email, password: contrasena } });
  expect(respuesta.ok()).toBeTruthy();
  return (await respuesta.json()).data.accessToken;
}

/**
 * Realiza la operación estado en authorization-matrix.spec.
 * @param api - Valor de api.
 * @param accessToken - Valor de accessToken.
 * @param path - Valor de path.
 * @param method - Valor de method.
 */
async function estado(
  api: APIRequestContext,
  accessToken: string | undefined,
  path: string,
  method = 'GET'
): Promise<number> {
  const respuesta = await api.fetch(`${URL_API}${path}`, {
    method,
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  return respuesta.status();
}

test('matriz de autorización por rol e IDOR', async ({ request }) => {
  /**
   * Valor administrador utilizado en authorization-matrix.spec.
   */
/**
 * Valor administrador utilizado en authorization-matrix.spec.
 */
  const administrador = await obtenerToken(request, usuarios.administrador);
  /**
   * Valor coordinador utilizado en authorization-matrix.spec.
   */
/**
 * Valor coordinador utilizado en authorization-matrix.spec.
 */
  const coordinador = await obtenerToken(request, usuarios.coordinador);
  /**
   * Valor tecnico utilizado en authorization-matrix.spec.
   */
/**
 * Valor tecnico utilizado en authorization-matrix.spec.
 */
  const tecnico = await obtenerToken(request, usuarios.tecnico);
  /**
   * Valor cliente utilizado en authorization-matrix.spec.
   */
/**
 * Valor cliente utilizado en authorization-matrix.spec.
 */
  const cliente = await obtenerToken(request, usuarios.cliente);

  await expect(estado(request, undefined, '/usuarios')).resolves.toBe(401);
  await expect(estado(request, administrador, '/usuarios')).resolves.toBe(200);
  await expect(estado(request, coordinador, '/usuarios')).resolves.toBe(403);
  await expect(estado(request, tecnico, '/usuarios')).resolves.toBe(403);
  await expect(estado(request, cliente, '/usuarios')).resolves.toBe(403);

  expect([400, 422]).toContain(await estado(request, administrador, '/dashboard/indicadores'));
  expect([400, 422]).toContain(await estado(request, coordinador, '/dashboard/indicadores'));
  await expect(estado(request, tecnico, '/dashboard/indicadores')).resolves.toBe(403);
  await expect(estado(request, cliente, '/dashboard/indicadores')).resolves.toBe(403);

  await expect(estado(request, administrador, '/clientes')).resolves.toBe(200);
  await expect(estado(request, coordinador, '/clientes')).resolves.toBe(200);
  await expect(estado(request, cliente, '/clientes')).resolves.toBe(403);

/**
 * Valor path utilizado en authorization-matrix.spec.
 */
  for (const path of [
    '/especialidades',
    '/categorias-servicio',
    '/estados',
    '/parametros',
    '/feriados',
    '/notificaciones',
    '/roles',
  ]) {
    await expect(estado(request, administrador, path)).resolves.toBe(200);
    await expect(estado(request, cliente, path)).resolves.toBe(200);
  }

/**
 * Valor path utilizado en authorization-matrix.spec.
 */
  for (const path of ['/dashboard/carga-tecnicos', '/dashboard/evolucion']) {
    expect([200, 400, 422]).toContain(await estado(request, administrador, path));
    expect([200, 400, 422]).toContain(await estado(request, coordinador, path));
    await expect(estado(request, tecnico, path)).resolves.toBe(403);
    await expect(estado(request, cliente, path)).resolves.toBe(403);
  }

  expect([200, 422]).toContain(await estado(request, tecnico, '/dashboard/mi-resumen'));
  expect([200, 422]).toContain(await estado(request, cliente, '/dashboard/mi-resumen'));
  await expect(estado(request, administrador, '/dashboard/mi-resumen')).resolves.toBe(403);

/**
 * Valor path utilizado en authorization-matrix.spec.
 */
  for (const path of ['/usuarios', '/tecnicos', '/clientes']) {
    await expect(estado(request, cliente, path, 'POST')).resolves.toBe(403);
    await expect(estado(request, tecnico, path, 'POST')).resolves.toBe(403);
  }

  /**
   * Valor mutableGuards utilizado en authorization-matrix.spec.
   */
/**
 * Valor mutableGuards utilizado en authorization-matrix.spec.
 */
  const mutableGuards: Array<[string, string]> = [
    ['/usuarios/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/usuarios/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/clientes/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/clientes/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/sedes/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/sedes/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/equipos/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/tecnicos/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/tecnicos/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/tecnicos/00000000-0000-0000-0000-000000000000/especialidades', 'PUT'],
    ['/especialidades/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/especialidades/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/categorias-servicio/00000000-0000-0000-0000-000000000000', 'PATCH'],
    ['/categorias-servicio/00000000-0000-0000-0000-000000000000', 'DELETE'],
    ['/parametros/PRUEBA_E2E', 'PUT'],
    ['/feriados', 'POST'],
    ['/feriados/2099-01-01', 'DELETE'],
  ];

  // Bucle: for (const [path, method] of mutableGuards) { .
  for (const [path, method] of mutableGuards) {
    await expect(estado(request, cliente, path, method), `${method} ${path} CLIENTE`).resolves.toBe(403);
    await expect(estado(request, tecnico, path, method), `${method} ${path} TECNICO`).resolves.toBe(403);
  }

  await expect(estado(request, administrador, '/solicitudes')).resolves.toBe(200);
  await expect(estado(request, coordinador, '/solicitudes')).resolves.toBe(200);
  await expect(estado(request, tecnico, '/solicitudes')).resolves.toBe(200);
  await expect(estado(request, cliente, '/solicitudes')).resolves.toBe(200);

  // Solicitud seed del cliente: un técnico no asignado no puede leerla por IDOR.
  /**
   * Valor seededRequest utilizado en authorization-matrix.spec.
   */
/**
 * Valor seededRequest utilizado en authorization-matrix.spec.
 */
  const seededRequest = '/solicitudes/22222222-aaaa-aaaa-aaaa-222222222222';
  await expect(estado(request, cliente, seededRequest)).resolves.toBe(200);
  await expect(estado(request, tecnico, seededRequest)).resolves.toBe(404);
  await expect(estado(request, coordinador, `${seededRequest}/historial`)).resolves.toBe(200);
  await expect(estado(request, tecnico, `${seededRequest}/historial`)).resolves.toBe(404);

  await expect(estado(request, 'not-a-jwt', '/usuarios')).resolves.toBe(401);
  await expect(estado(request, 'eyJhbGciOiJIUzI1NiJ9.invalid.signature', '/usuarios')).resolves.toBe(401);
  await expect(estado(request, tokenExpirado(), '/usuarios')).resolves.toBe(401);
});
