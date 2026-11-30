/**
 * apps/api/tests/unit/mail/mailer.node.test.ts
 * contiene pruebas automatizadas del proyecto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { crearServicioCorreo } from '../../../src/infrastructure/mail/mailer.ts';

describe('Servicio de correo (TC-COR / RF-AUTH)', () => {
  it('TC-COR-01: sin SMTP el envío no rompe la respuesta de recuperación', async () => {
    const hostAnterior = process.env.SMTP_HOST;
    const enlaceAnterior = process.env.LOG_RESET_LINK;
    delete process.env.SMTP_HOST;
    process.env.LOG_RESET_LINK = 'false';

    // Bloque con manejo controlado de errores.
    try {
      const servicio = crearServicioCorreo();
      await assert.doesNotReject(() =>
        servicio.enviarRestablecimiento('cliente@servigest.ec', 'token-de-prueba')
      );
    } finally {
      // Condición: hostAnterior !== undefined.
      if (hostAnterior !== undefined) process.env.SMTP_HOST = hostAnterior;
      // Condición: enlaceAnterior !== undefined.
      if (enlaceAnterior !== undefined) process.env.LOG_RESET_LINK = enlaceAnterior;
    }
  });
});
