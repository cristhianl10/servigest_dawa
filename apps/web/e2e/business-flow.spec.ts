/**
 * apps/web/e2e/business-flow.spec.ts
 * describe pruebas end-to-end con Playwright.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Constante URL_API de configuración de business-flow.spec.
 */
/**
 * Constante URL_API de configuración de business-flow.spec.
 */
const URL_API = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api';
/**
 * Valor contrasena utilizado en business-flow.spec.
 */
/**
 * Valor contrasena utilizado en business-flow.spec.
 */
const contrasena = 'ServiGest2026*';
/**
 * Valor usuarios utilizado en business-flow.spec.
 */
/**
 * Valor usuarios utilizado en business-flow.spec.
 */
const usuarios = {
  cliente: 'cliente@servigest.ec',
  coordinador: 'coordinador@servigest.ec',
  tecnico: 'tecnico@servigest.ec',
};

/**
 * Define el tipo Sesion para business-flow.spec.
 */
type Sesion = { accessToken: string; user: { id: string; role: string } };

/**
 * Abre flujo notificaciones en business-flow.spec.
 * @param tokenAcceso - Valor de tokenAcceso.
 */
async function abrirFlujoNotificaciones(tokenAcceso: string) {
  const controlador = new AbortController();
  const respuesta = await fetch(`${URL_API}/notificaciones/stream`, {
    headers: { Authorization: `Bearer ${tokenAcceso}`, Accept: 'text/event-stream' },
    signal: controlador.signal,
  });
  expect(respuesta.ok).toBeTruthy();
  const lector = respuesta.body!.getReader();
  const decodificador = new TextDecoder();
  let acumulado = '';
  let listo!: () => void;
  let notificar!: (evento: { type: string; requestId: string | null; title: string }) => void;
  const promesaLista = new Promise<void>((resolver) => { listo = resolver; });
  const promesaNotificacion = new Promise<{ type: string; requestId: string | null; title: string }>((resolver) => { notificar = resolver; });

  void (async () => {
    // Bloque con manejo controlado de errores.
    try {
      // Bucle mientras: !controlador.signal.aborted.
      while (!controlador.signal.aborted) {
        const { done: terminado, value: valor } = await lector.read();
        // Condición: terminado.
        if (terminado) break;
        acumulado += decodificador.decode(valor, { stream: true });
        let limite = acumulado.indexOf('\n\n');
        // Bucle mientras: limite >= 0.
        while (limite >= 0) {
          const fragmento = acumulado.slice(0, limite);
          acumulado = acumulado.slice(limite + 2);
          limite = acumulado.indexOf('\n\n');
          // Condición: fragmento.includes('event: ready').
          if (fragmento.includes('event: ready')) listo();
          // Condición: fragmento.includes('event: notification').
          if (fragmento.includes('event: notification')) {
            const data = fragmento.split('\n').find((linea) => linea.startsWith('data:'))?.slice(5).trim();
            // Condición: data.
            if (data) notificar(JSON.parse(data));
          }
        }
      }
    } catch {
      // El cierre controlado del stream termina la lectura con AbortError.
    }
  })();
  await promesaLista;
  return { notification: promesaNotificacion, close: () => controlador.abort() };
}

/**
 * Inicia sesion en business-flow.spec.
 * @param api - Valor de api.
 * @param email - Valor de email.
 */
async function iniciarSesion(api: APIRequestContext, email: string): Promise<Sesion> {
  const respuesta = await api.post(`${URL_API}/auth/login`, { data: { email, password: contrasena } });
  expect(respuesta.ok()).toBeTruthy();
  const body = await respuesta.json();
  return body.data;
}

/**
 * Realiza una petición HTTP a la API y devuelve el cuerpo procesado.
 * @param api - Valor de api.
 * @param tokenAcceso - Valor de tokenAcceso.
 * @param path - Valor de path.
 * @param options - Valor de options.
 */
async function solicitarApi(
  api: APIRequestContext,
  tokenAcceso: string,
  path: string,
  options: { method?: string; data?: unknown } = {}
) {
  const respuesta = await api.fetch(`${URL_API}${path}`, {
    method: options.method ?? 'GET',
    data: options.data,
    headers: { Authorization: `Bearer ${tokenAcceso}` },
  });
  expect(respuesta.ok(), `${options.method ?? 'GET'} ${path} failed`).toBeTruthy();
  return respuesta.json();
}

/**
 * Inicia sesion en navegador en business-flow.spec.
 * @param page - Valor de page.
 * @param email - Valor de email.
 */
async function iniciarSesionEnNavegador(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('E2E-01: registro, asignación, atención y trazabilidad', async ({ page, request }) => {
  /**
   * Valor cliente utilizado en business-flow.spec.
   */
/**
 * Valor cliente utilizado en business-flow.spec.
 */
  const cliente = await iniciarSesion(request, usuarios.cliente);
  /**
   * Valor coordinador utilizado en business-flow.spec.
   */
/**
 * Valor coordinador utilizado en business-flow.spec.
 */
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  /**
   * Valor tecnico utilizado en business-flow.spec.
   */
/**
 * Valor tecnico utilizado en business-flow.spec.
 */
  const tecnico = await iniciarSesion(request, usuarios.tecnico);

  /**
   * Valor creada utilizado en business-flow.spec.
   */
/**
 * Valor creada utilizado en business-flow.spec.
 */
  const creada = await solicitarApi(request, cliente.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      assetId: 'e1111111-1111-1111-1111-111111111111',
      categoryId: 1,
      priority: 'ALTA',
      description: `E2E ${Date.now()} — interrupción de conectividad en la sede principal.`,
    },
  });
  /**
   * Valor idSolicitud utilizado en business-flow.spec.
   */
/**
 * Valor idSolicitud utilizado en business-flow.spec.
 */
  const idSolicitud = creada.data.id as string;
  /**
   * Valor codigoSolicitud utilizado en business-flow.spec.
   */
/**
 * Valor codigoSolicitud utilizado en business-flow.spec.
 */
  const codigoSolicitud = creada.data.code as string;
  expect(creada.data.status).toBe('REGISTRADA');

  await iniciarSesionEnNavegador(page, usuarios.cliente);
  await page.goto('/solicitudes');
  await expect(page.getByText(codigoSolicitud)).toBeVisible();

  /**
   * Valor aprobada utilizado en business-flow.spec.
   */
/**
 * Valor aprobada utilizado en business-flow.spec.
 */
  const aprobada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  expect(aprobada.data.status).toBe('APROBADA');

  /**
   * Valor asignada utilizado en business-flow.spec.
   */
/**
 * Valor asignada utilizado en business-flow.spec.
 */
  const asignada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/asignaciones`, {
    method: 'POST',
    data: {
      technicianId: '11111111-aaaa-aaaa-aaaa-111111111111',
      version: aprobada.data.version,
    },
  });
  expect(asignada.data.status).toBe('VIGENTE');

  /**
   * Valor iniciada utilizado en business-flow.spec.
   */
/**
 * Valor iniciada utilizado en business-flow.spec.
 */
  const iniciada = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: aprobada.data.version + 1 },
  });
  expect(iniciada.data.status).toBe('EN_PROCESO');

  /**
   * Valor resuelta utilizado en business-flow.spec.
   */
/**
 * Valor resuelta utilizado en business-flow.spec.
 */
  const resuelta = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: {
      action: 'resolver',
      version: iniciada.data.version,
      resolution: 'Se reemplazó el enlace defectuoso y se validó conectividad estable.',
    },
  });
  expect(resuelta.data.status).toBe('RESUELTA');

  await expect(page.locator('.nav-badge')).toBeVisible({ timeout: 10_000 });

  /**
   * Valor historial utilizado en business-flow.spec.
   */
/**
 * Valor historial utilizado en business-flow.spec.
 */
  const historial = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/historial`);
  expect(historial.data.length).toBeGreaterThanOrEqual(5);
  expect(historial.data.map((item: { toStatus: string }) => item.toStatus)).toEqual(
    expect.arrayContaining(['REGISTRADA', 'APROBADA', 'ASIGNADA', 'EN_PROCESO', 'RESUELTA'])
  );
});

test('E2E-02: consulta, cierre, bloqueo y reapertura auditada', async ({ page, request }) => {
  /**
   * Valor cliente utilizado en business-flow.spec.
   */
/**
 * Valor cliente utilizado en business-flow.spec.
 */
  const cliente = await iniciarSesion(request, usuarios.cliente);
  /**
   * Valor coordinador utilizado en business-flow.spec.
   */
/**
 * Valor coordinador utilizado en business-flow.spec.
 */
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  /**
   * Valor tecnico utilizado en business-flow.spec.
   */
/**
 * Valor tecnico utilizado en business-flow.spec.
 */
  const tecnico = await iniciarSesion(request, usuarios.tecnico);

  /**
   * Valor creada utilizado en business-flow.spec.
   */
/**
 * Valor creada utilizado en business-flow.spec.
 */
  const creada = await solicitarApi(request, cliente.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'MEDIA',
      description: `E2E ${Date.now()} — revisión de punto de red para cierre y reapertura.`,
    },
  });
  /**
   * Valor idSolicitud utilizado en business-flow.spec.
   */
/**
 * Valor idSolicitud utilizado en business-flow.spec.
 */
  const idSolicitud = creada.data.id as string;

  /**
   * Valor aprobada utilizado en business-flow.spec.
   */
/**
 * Valor aprobada utilizado en business-flow.spec.
 */
  const aprobada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/asignaciones`, {
    method: 'POST',
    data: { technicianId: '11111111-aaaa-aaaa-aaaa-111111111111', version: aprobada.data.version },
  });
  /**
   * Valor iniciada utilizado en business-flow.spec.
   */
/**
 * Valor iniciada utilizado en business-flow.spec.
 */
  const iniciada = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: aprobada.data.version + 1 },
  });
  /**
   * Valor resuelta utilizado en business-flow.spec.
   */
/**
 * Valor resuelta utilizado en business-flow.spec.
 */
  const resuelta = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: {
      action: 'resolver',
      version: iniciada.data.version,
      resolution: 'Se corrigió el punto de red y se comprobó la disponibilidad del servicio.',
    },
  });

  await iniciarSesionEnNavegador(page, usuarios.cliente);
  await page.goto(`/solicitudes/${idSolicitud}`);
  await expect(page.locator('.status-resuelta').first()).toBeVisible();

  /**
   * Valor cerrada utilizado en business-flow.spec.
   */
/**
 * Valor cerrada utilizado en business-flow.spec.
 */
  const cerrada = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'cerrar', version: resuelta.data.version },
  });
  expect(cerrada.data.status).toBe('CERRADA');

  /**
   * Valor respuestaProhibida utilizado en business-flow.spec.
   */
/**
 * Valor respuestaProhibida utilizado en business-flow.spec.
 */
  const respuestaProhibida = await request.patch(`${URL_API}/solicitudes/${idSolicitud}/estado`, {
    data: { action: 'iniciar', version: cerrada.data.version },
    headers: { Authorization: `Bearer ${cliente.accessToken}` },
  });
  expect(respuestaProhibida.status()).toBe(409);

  /**
   * Valor reabierta utilizado en business-flow.spec.
   */
/**
 * Valor reabierta utilizado en business-flow.spec.
 */
  const reabierta = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/reabrir`, {
    method: 'POST',
    data: {
      version: cerrada.data.version,
      reason: 'El cliente reportó que la falla volvió a presentarse y requiere nueva atención.',
    },
  });
  expect(reabierta.data.status).toBe('APROBADA');

  /**
   * Valor historial utilizado en business-flow.spec.
   */
/**
 * Valor historial utilizado en business-flow.spec.
 */
  const historial = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/historial`);
  expect(historial.data.map((item: { action: string }) => item.action)).toContain('REAPERTURA');
});

test('E2E-03: SSE entrega la notificación del cambio de estado', async ({ request }) => {
  /**
   * Valor cliente utilizado en business-flow.spec.
   */
/**
 * Valor cliente utilizado en business-flow.spec.
 */
  const cliente = await iniciarSesion(request, usuarios.cliente);
  /**
   * Valor coordinador utilizado en business-flow.spec.
   */
/**
 * Valor coordinador utilizado en business-flow.spec.
 */
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  /**
   * Valor creada utilizado en business-flow.spec.
   */
/**
 * Valor creada utilizado en business-flow.spec.
 */
  const creada = await solicitarApi(request, cliente.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'BAJA',
      description: `E2E SSE ${Date.now()} — validación de evento de aprobación.`,
    },
  });
  /**
   * Valor stream utilizado en business-flow.spec.
   */
/**
 * Valor stream utilizado en business-flow.spec.
 */
  const stream = await abrirFlujoNotificaciones(cliente.accessToken);
  await solicitarApi(request, coordinador.accessToken, `/solicitudes/${creada.data.id}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  /**
   * Valor evento utilizado en business-flow.spec.
   */
/**
 * Valor evento utilizado en business-flow.spec.
 */
  const evento = await Promise.race([
    stream.notification,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('SSE no entregó la notificación')), 5_000)),
  ]);
  stream.close();
  expect(evento.requestId).toBe(creada.data.id);
  expect(evento.type).toBe('CAMBIO_ESTADO');
});
