/**
 * apps/web/e2e/auth-session.spec.ts
 * describe pruebas end-to-end con Playwright.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { expect, test } from '@playwright/test';
import { createHmac } from 'node:crypto';

/**
 * Valor credenciales utilizado en auth-session.spec.
 */
/**
 * Valor credenciales utilizado en auth-session.spec.
 */
const credenciales = {
  email: 'admin@servigest.ec',
  password: 'ServiGest2026*',
};
/**
 * Constante URL_API de configuración de auth-session.spec.
 */
/**
 * Constante URL_API de configuración de auth-session.spec.
 */
const URL_API = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api';

/**
 * Realiza la operación acceso expirado en auth-session.spec.
 */
function tokenAccesoExpirado(): string {
  const codificar = (valor: object) => Buffer.from(JSON.stringify(valor)).toString('base64url');
  const cabecera = codificar({ alg: 'HS256', typ: 'JWT' });
  const cargaUtil = codificar({ sub: 'expired-e2e', role: 'ADMIN', exp: Math.floor(Date.now() / 1000) - 60 });
  const contenido = `${cabecera}.${cargaUtil}`;
  const firma = createHmac('sha256', 'super_secret_jwt_key_servigest_2026_dawa_development_only')
    .update(contenido)
    .digest('base64url');
  return `${contenido}.${firma}`;
}

test.describe('E2E de autenticación y sesión', () => {
  test('login permite mostrar la contraseña y acceder al dashboard', async ({ page }) => {
    await page.goto('/login');

    /**
     * Valor contrasena utilizado en auth-session.spec.
     */
/**
 * Valor contrasena utilizado en auth-session.spec.
 */
    const contrasena = page.locator('input[autocomplete="current-password"]');
    await expect(contrasena).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
    await expect(contrasena).toHaveAttribute('type', 'text');
    await expect(page.getByRole('button', { name: 'Ocultar contraseña' })).toBeVisible();

    await page.getByLabel('Correo electrónico').fill(credenciales.email);
    await contrasena.fill(credenciales.password);
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator('main h1', { hasText: 'Dashboard' })).toBeVisible();
  });

  test('cerrar sesión limpia la sesión y devuelve al login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico').fill(credenciales.email);
    await page.locator('input[autocomplete="current-password"]').fill(credenciales.password);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('banner').getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible();

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('renueva la sesión, rota el refresh token y lo invalida al cerrar sesión', async ({ request }) => {
    /**
     * Valor respuestaInicioSesion utilizado en auth-session.spec.
     */
/**
 * Valor respuestaInicioSesion utilizado en auth-session.spec.
 */
    const respuestaInicioSesion = await request.post(`${URL_API}/auth/login`, { data: credenciales });
    expect(respuestaInicioSesion.ok()).toBeTruthy();

    /**
     * Valor respuestaRenovada utilizado en auth-session.spec.
     */
/**
 * Valor respuestaRenovada utilizado en auth-session.spec.
 */
    const respuestaRenovada = await request.post(`${URL_API}/auth/refresh`);
    expect(respuestaRenovada.status()).toBe(200);
    expect((await respuestaRenovada.json()).data.accessToken).toBeTruthy();

    /**
     * Valor respuestaCierreSesion utilizado en auth-session.spec.
     */
/**
 * Valor respuestaCierreSesion utilizado en auth-session.spec.
 */
    const respuestaCierreSesion = await request.post(`${URL_API}/auth/logout`);
    expect(respuestaCierreSesion.status()).toBe(204);

    /**
     * Valor respuestaTrasCierreSesion utilizado en auth-session.spec.
     */
/**
 * Valor respuestaTrasCierreSesion utilizado en auth-session.spec.
 */
    const respuestaTrasCierreSesion = await request.post(`${URL_API}/auth/refresh`);
    expect(respuestaTrasCierreSesion.status()).toBe(401);
  });

  test('recuperación de contraseña no revela si el correo existe', async ({ request }) => {
    /**
     * Valor correoConocido utilizado en auth-session.spec.
     */
/**
 * Valor correoConocido utilizado en auth-session.spec.
 */
    const correoConocido = await request.post(`${URL_API}/auth/forgot-password`, {
      data: { email: credenciales.email },
    });
    /**
     * Valor correoDesconocido utilizado en auth-session.spec.
     */
/**
 * Valor correoDesconocido utilizado en auth-session.spec.
 */
    const correoDesconocido = await request.post(`${URL_API}/auth/forgot-password`, {
      data: { email: 'no-existe@servigest.ec' },
    });

    expect(correoConocido.status()).toBe(202);
    expect(correoDesconocido.status()).toBe(202);
    expect((await correoConocido.json()).data.message).toBe((await correoDesconocido.json()).data.message);
  });

  test('renueva automáticamente al recibir un access token expirado', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico').fill(credenciales.email);
    await page.locator('input[autocomplete="current-password"]').fill(credenciales.password);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    /**
     * Valor peticionExpirada utilizado en auth-session.spec.
     */
/**
 * Valor peticionExpirada utilizado en auth-session.spec.
 */
    let peticionExpirada = true;
    await page.route('**/api/auth/me', async (route) => {
      // Condición: !peticionExpirada.
      if (!peticionExpirada) return route.continue();
      peticionExpirada = false;
      return route.continue({ headers: { ...route.request().headers(), authorization: `Bearer ${tokenAccesoExpirado()}` } });
    });

    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator('main h1', { hasText: 'Dashboard' })).toBeVisible();
  });

  test('rechaza un refresh token manipulado', async ({ request }) => {
    /**
     * Valor respuesta utilizado en auth-session.spec.
     */
/**
 * Valor respuesta utilizado en auth-session.spec.
 */
    const respuesta = await request.post(`${URL_API}/auth/refresh`, {
      headers: { Cookie: 'refresh_token=refresh-token-manipulado' },
    });
    expect(respuesta.status()).toBe(401);
  });
});
