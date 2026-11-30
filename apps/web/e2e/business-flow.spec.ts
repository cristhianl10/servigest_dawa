import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const URL_API = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api';
const contrasena = 'ServiGest2026*';
const usuarios = {
  cliente: 'cliente@servigest.ec',
  coordinador: 'coordinador@servigest.ec',
  tecnico: 'tecnico@servigest.ec',
};

type Sesion = { accessToken: string; user: { id: string; role: string } };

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
  let notificar!: (evento: { type: string; idSolicitud: string | null; title: string }) => void;
  const promesaLista = new Promise<void>((resolver) => { listo = resolver; });
  const promesaNotificacion = new Promise<{ type: string; idSolicitud: string | null; title: string }>((resolver) => { notificar = resolver; });

  void (async () => {
    try {
      while (!controlador.signal.aborted) {
        const { done: terminado, value: valor } = await lector.read();
        if (terminado) break;
        acumulado += decodificador.decode(valor, { stream: true });
        let limite = acumulado.indexOf('\n\n');
        while (limite >= 0) {
          const fragmento = acumulado.slice(0, limite);
          acumulado = acumulado.slice(limite + 2);
          limite = acumulado.indexOf('\n\n');
          if (fragmento.includes('event: ready')) listo();
          if (fragmento.includes('event: notification')) {
            const data = fragmento.split('\n').find((linea) => linea.startsWith('data:'))?.slice(5).trim();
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

async function iniciarSesion(api: APIRequestContext, email: string): Promise<Sesion> {
  const respuesta = await api.post(`${URL_API}/auth/login`, { data: { email, password: contrasena } });
  expect(respuesta.ok()).toBeTruthy();
  const body = await respuesta.json();
  return body.data;
}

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

async function iniciarSesionEnNavegador(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('E2E-01: registro, asignación, atención y trazabilidad', async ({ page, request }) => {
  const cliente = await iniciarSesion(request, usuarios.cliente);
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  const tecnico = await iniciarSesion(request, usuarios.tecnico);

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
  const idSolicitud = creada.data.id as string;
  const codigoSolicitud = creada.data.code as string;
  expect(creada.data.status).toBe('REGISTRADA');

  await iniciarSesionEnNavegador(page, usuarios.cliente);
  await page.goto('/solicitudes');
  await expect(page.getByText(codigoSolicitud)).toBeVisible();

  const aprobada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  expect(aprobada.data.status).toBe('APROBADA');

  const asignada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/asignaciones`, {
    method: 'POST',
    data: {
      technicianId: '11111111-aaaa-aaaa-aaaa-111111111111',
      version: aprobada.data.version,
    },
  });
  expect(asignada.data.status).toBe('VIGENTE');

  const iniciada = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: aprobada.data.version + 1 },
  });
  expect(iniciada.data.status).toBe('EN_PROCESO');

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

  const historial = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/historial`);
  expect(historial.data.length).toBeGreaterThanOrEqual(5);
  expect(historial.data.map((item: { toStatus: string }) => item.toStatus)).toEqual(
    expect.arrayContaining(['REGISTRADA', 'APROBADA', 'ASIGNADA', 'EN_PROCESO', 'RESUELTA'])
  );
});

test('E2E-02: consulta, cierre, bloqueo y reapertura auditada', async ({ page, request }) => {
  const cliente = await iniciarSesion(request, usuarios.cliente);
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  const tecnico = await iniciarSesion(request, usuarios.tecnico);

  const creada = await solicitarApi(request, cliente.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'MEDIA',
      description: `E2E ${Date.now()} — revisión de punto de red para cierre y reapertura.`,
    },
  });
  const idSolicitud = creada.data.id as string;

  const aprobada = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/asignaciones`, {
    method: 'POST',
    data: { technicianId: '11111111-aaaa-aaaa-aaaa-111111111111', version: aprobada.data.version },
  });
  const iniciada = await solicitarApi(request, tecnico.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: aprobada.data.version + 1 },
  });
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

  const cerrada = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/estado`, {
    method: 'PATCH',
    data: { action: 'cerrar', version: resuelta.data.version },
  });
  expect(cerrada.data.status).toBe('CERRADA');

  const respuestaProhibida = await request.patch(`${URL_API}/solicitudes/${idSolicitud}/estado`, {
    data: { action: 'iniciar', version: cerrada.data.version },
    headers: { Authorization: `Bearer ${cliente.accessToken}` },
  });
  expect(respuestaProhibida.status()).toBe(409);

  const reabierta = await solicitarApi(request, coordinador.accessToken, `/solicitudes/${idSolicitud}/reabrir`, {
    method: 'POST',
    data: {
      version: cerrada.data.version,
      reason: 'El cliente reportó que la falla volvió a presentarse y requiere nueva atención.',
    },
  });
  expect(reabierta.data.status).toBe('APROBADA');

  const historial = await solicitarApi(request, cliente.accessToken, `/solicitudes/${idSolicitud}/historial`);
  expect(historial.data.map((item: { action: string }) => item.action)).toContain('REAPERTURA');
});

test('E2E-03: SSE entrega la notificación del cambio de estado', async ({ request }) => {
  const cliente = await iniciarSesion(request, usuarios.cliente);
  const coordinador = await iniciarSesion(request, usuarios.coordinador);
  const creada = await solicitarApi(request, cliente.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'BAJA',
      description: `E2E SSE ${Date.now()} — validación de evento de aprobación.`,
    },
  });
  const stream = await abrirFlujoNotificaciones(cliente.accessToken);
  await solicitarApi(request, coordinador.accessToken, `/solicitudes/${creada.data.id}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: creada.data.version },
  });
  const evento = await Promise.race([
    stream.notification,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('SSE no entregó la notificación')), 5_000)),
  ]);
  stream.close();
  expect(evento.requestId).toBe(creada.data.id);
  expect(evento.type).toBe('CAMBIO_ESTADO');
});
