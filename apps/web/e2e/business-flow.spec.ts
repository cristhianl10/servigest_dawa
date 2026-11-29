import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api';
const password = 'ServiGest2026*';
const users = {
  client: 'cliente@servigest.ec',
  coordinator: 'coordinador@servigest.ec',
  technician: 'tecnico@servigest.ec',
};

type Session = { accessToken: string; user: { id: string; role: string } };

async function openNotificationStream(token: string) {
  const controller = new AbortController();
  const response = await fetch(`${API_URL}/notificaciones/stream`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
    signal: controller.signal,
  });
  expect(response.ok).toBeTruthy();
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let ready!: () => void;
  let notify!: (event: { type: string; requestId: string | null; title: string }) => void;
  const readyPromise = new Promise<void>((resolve) => { ready = resolve; });
  const notificationPromise = new Promise<{ type: string; requestId: string | null; title: string }>((resolve) => { notify = resolve; });

  void (async () => {
    try {
      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n\n');
        while (boundary >= 0) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf('\n\n');
          if (chunk.includes('event: ready')) ready();
          if (chunk.includes('event: notification')) {
            const data = chunk.split('\n').find((line) => line.startsWith('data:'))?.slice(5).trim();
            if (data) notify(JSON.parse(data));
          }
        }
      }
    } catch {
      // El cierre controlado del stream termina la lectura con AbortError.
    }
  })();
  await readyPromise;
  return { notification: notificationPromise, close: () => controller.abort() };
}

async function login(api: APIRequestContext, email: string): Promise<Session> {
  const response = await api.post(`${API_URL}/auth/login`, { data: { email, password } });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.data;
}

async function solicitarApi(
  api: APIRequestContext,
  token: string,
  path: string,
  options: { method?: string; data?: unknown } = {}
) {
  const response = await api.fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    data: options.data,
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.ok(), `${options.method ?? 'GET'} ${path} failed`).toBeTruthy();
  return response.json();
}

async function loginInBrowser(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('E2E-01: registro, asignación, atención y trazabilidad', async ({ page, request }) => {
  const client = await login(request, users.client);
  const coordinator = await login(request, users.coordinator);
  const technician = await login(request, users.technician);

  const created = await solicitarApi(request, client.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      assetId: 'e1111111-1111-1111-1111-111111111111',
      categoryId: 1,
      priority: 'ALTA',
      description: `E2E ${Date.now()} — interrupción de conectividad en la sede principal.`,
    },
  });
  const requestId = created.data.id as string;
  const requestCode = created.data.code as string;
  expect(created.data.status).toBe('REGISTRADA');

  await loginInBrowser(page, users.client);
  await page.goto('/solicitudes');
  await expect(page.getByText(requestCode)).toBeVisible();

  const approved = await solicitarApi(request, coordinator.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: created.data.version },
  });
  expect(approved.data.status).toBe('APROBADA');

  const assigned = await solicitarApi(request, coordinator.accessToken, `/solicitudes/${requestId}/asignaciones`, {
    method: 'POST',
    data: {
      technicianId: '11111111-aaaa-aaaa-aaaa-111111111111',
      version: approved.data.version,
    },
  });
  expect(assigned.data.status).toBe('VIGENTE');

  const started = await solicitarApi(request, technician.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: approved.data.version + 1 },
  });
  expect(started.data.status).toBe('EN_PROCESO');

  const resolved = await solicitarApi(request, technician.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: {
      action: 'resolver',
      version: started.data.version,
      resolution: 'Se reemplazó el enlace defectuoso y se validó conectividad estable.',
    },
  });
  expect(resolved.data.status).toBe('RESUELTA');

  await expect(page.locator('.nav-badge')).toBeVisible({ timeout: 10_000 });

  const history = await solicitarApi(request, client.accessToken, `/solicitudes/${requestId}/historial`);
  expect(history.data.length).toBeGreaterThanOrEqual(5);
  expect(history.data.map((item: { toStatus: string }) => item.toStatus)).toEqual(
    expect.arrayContaining(['REGISTRADA', 'APROBADA', 'ASIGNADA', 'EN_PROCESO', 'RESUELTA'])
  );
});

test('E2E-02: consulta, cierre, bloqueo y reapertura auditada', async ({ page, request }) => {
  const client = await login(request, users.client);
  const coordinator = await login(request, users.coordinator);
  const technician = await login(request, users.technician);

  const created = await solicitarApi(request, client.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'MEDIA',
      description: `E2E ${Date.now()} — revisión de punto de red para cierre y reapertura.`,
    },
  });
  const requestId = created.data.id as string;

  const approved = await solicitarApi(request, coordinator.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: created.data.version },
  });
  await solicitarApi(request, coordinator.accessToken, `/solicitudes/${requestId}/asignaciones`, {
    method: 'POST',
    data: { technicianId: '11111111-aaaa-aaaa-aaaa-111111111111', version: approved.data.version },
  });
  const started = await solicitarApi(request, technician.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: { action: 'iniciar', version: approved.data.version + 1 },
  });
  const resolved = await solicitarApi(request, technician.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: {
      action: 'resolver',
      version: started.data.version,
      resolution: 'Se corrigió el punto de red y se comprobó la disponibilidad del servicio.',
    },
  });

  await loginInBrowser(page, users.client);
  await page.goto(`/solicitudes/${requestId}`);
  await expect(page.locator('.status-resuelta').first()).toBeVisible();

  const closed = await solicitarApi(request, client.accessToken, `/solicitudes/${requestId}/estado`, {
    method: 'PATCH',
    data: { action: 'cerrar', version: resolved.data.version },
  });
  expect(closed.data.status).toBe('CERRADA');

  const forbidden = await request.patch(`${API_URL}/solicitudes/${requestId}/estado`, {
    data: { action: 'iniciar', version: closed.data.version },
    headers: { Authorization: `Bearer ${client.accessToken}` },
  });
  expect(forbidden.status()).toBe(409);

  const reopened = await solicitarApi(request, coordinator.accessToken, `/solicitudes/${requestId}/reabrir`, {
    method: 'POST',
    data: {
      version: closed.data.version,
      reason: 'El cliente reportó que la falla volvió a presentarse y requiere nueva atención.',
    },
  });
  expect(reopened.data.status).toBe('APROBADA');

  const history = await solicitarApi(request, client.accessToken, `/solicitudes/${requestId}/historial`);
  expect(history.data.map((item: { action: string }) => item.action)).toContain('REAPERTURA');
});

test('E2E-03: SSE entrega la notificación del cambio de estado', async ({ request }) => {
  const client = await login(request, users.client);
  const coordinator = await login(request, users.coordinator);
  const created = await solicitarApi(request, client.accessToken, '/solicitudes', {
    method: 'POST',
    data: {
      siteId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      categoryId: 1,
      priority: 'BAJA',
      description: `E2E SSE ${Date.now()} — validación de evento de aprobación.`,
    },
  });
  const stream = await openNotificationStream(client.accessToken);
  await solicitarApi(request, coordinator.accessToken, `/solicitudes/${created.data.id}/estado`, {
    method: 'PATCH',
    data: { action: 'aprobar', version: created.data.version },
  });
  const event = await Promise.race([
    stream.notification,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('SSE no entregó la notificación')), 5_000)),
  ]);
  stream.close();
  expect(event.requestId).toBe(created.data.id);
  expect(event.type).toBe('CAMBIO_ESTADO');
});
