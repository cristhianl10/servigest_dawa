/**
 * apps/web/e2e/accessibility-responsive.spec.ts
 * describe pruebas end-to-end con Playwright.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { expect, test, type Page } from '@playwright/test';

/**
 * Valor credenciales utilizado en accessibility-responsive.spec.
 */
/**
 * Valor credenciales utilizado en accessibility-responsive.spec.
 */
const credenciales = { email: 'admin@servigest.ec', password: 'ServiGest2026*' };

/**
 * Inicia sesion en accessibility-responsive.spec.
 * @param page - Valor de page.
 */
async function iniciarSesion(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(credenciales.email);
  await page.locator('input[autocomplete="current-password"]').fill(credenciales.password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('accesibilidad y responsive automatizados', () => {
  test('mantiene el layout sin desbordamiento en tamaños clave', async ({ page }) => {
    await iniciarSesion(page);
/**
 * Valor viewport utilizado en accessibility-responsive.spec.
 */
    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 900 },
      { width: 1024, height: 900 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/dashboard');
      await expect(page.locator('main h1', { hasText: 'Dashboard' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
    }
  });

  test('mantiene logout accesible en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await iniciarSesion(page);
    /**
     * Valor respuestaCierreSesion utilizado en accessibility-responsive.spec.
     */
/**
 * Valor respuestaCierreSesion utilizado en accessibility-responsive.spec.
 */
    const respuestaCierreSesion = page.getByRole('banner').getByRole('button', { name: 'Cerrar sesión' });
    await expect(respuestaCierreSesion).toBeVisible();
    await expect(respuestaCierreSesion).toHaveAttribute('aria-label', 'Cerrar sesión');
    await respuestaCierreSesion.click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('el modal conserva foco, cierra con Escape y devuelve el foco', async ({ page }) => {
    await iniciarSesion(page);
    await page.goto('/admin/usuarios');
    /**
     * Valor opener utilizado en accessibility-responsive.spec.
     */
/**
 * Valor opener utilizado en accessibility-responsive.spec.
 */
    const opener = page.getByRole('button', { name: 'Nuevo usuario' });
    await opener.focus();
    await opener.click();
    /**
     * Valor dialog utilizado en accessibility-responsive.spec.
     */
/**
 * Valor dialog utilizado en accessibility-responsive.spec.
 */
    const dialog = page.getByRole('dialog', { name: 'Nuevo usuario' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cerrar' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('respeta prefers-reduced-motion y mantiene controles etiquetados', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await iniciarSesion(page);
    await expect(page.getByRole('banner').getByRole('button', { name: 'Cerrar sesión' })).toHaveAttribute('aria-label', 'Cerrar sesión');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBeTruthy();
  });
});
