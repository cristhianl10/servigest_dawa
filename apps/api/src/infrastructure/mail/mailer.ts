/**
 * apps/api/src/infrastructure/mail/mailer.ts
 * agrupa adaptadores de infraestructura (Prisma, correo, logging, SSE).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import nodemailer, { type Transporter } from 'nodemailer';
import { registrador } from '../logging/logger.ts';

/**
 * Describe la estructura de correo usada en mailer.
 */
export interface ServicioCorreo {
  /**
   * Enviar restablecimiento en mailer.
   * @param correo - Valor de correo.
   * @param token - Valor de token.
   */
  enviarRestablecimiento(correo: string, token: string): Promise<void>;
}

/**
 * Construye transportador en mailer.
 */
function construirTransportador(): Transporter | null {
  const host = process.env.SMTP_HOST;
  // Condición: !host.
  if (!host) return null;

  const puerto = Number(process.env.SMTP_PORT ?? 587);
  const usuario = process.env.SMTP_USER;

  return nodemailer.createTransport({
    host,
    port: puerto,
    secure: process.env.SMTP_SECURE === 'true' || puerto === 465,
    auth: usuario ? { user: usuario, pass: process.env.SMTP_PASS ?? '' } : undefined,
  });
}

/**
 * Construye enlace en mailer.
 * @param token - Valor de token.
 */
function construirEnlace(token: string): string {
  const base = (process.env.WEB_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

/**
 * Crea el servicio de correo SMTP para recuperación de contraseña.
 */
export function crearServicioCorreo(): ServicioCorreo {
  const transportador = construirTransportador();
  const remitente = process.env.SMTP_FROM || 'ServiGest Ecuador <no-reply@servigest.ec>';

  return {
    /**
     * Enviar restablecimiento en mailer.
     * @param correo - Valor de correo.
     * @param token - Valor de token.
     */
    async enviarRestablecimiento(correo: string, token: string): Promise<void> {
      const enlace = construirEnlace(token);

      // Condición: !transportador.
      if (!transportador) {
        // Condición: process.env.LOG_RESET_LINK === 'true'.
        if (process.env.LOG_RESET_LINK === 'true') {
          registrador.info({ correo }, `Enlace de restablecimiento (solo desarrollo): ${enlace}`);
        } else {
          registrador.warn('No se envió el correo de restablecimiento: SMTP no está configurado.');
        }
        return;
      }

      await transportador.sendMail({
        from: remitente,
        to: correo,
        subject: 'Restablece tu contraseña de ServiGest',
        text: [
          'Recibimos una solicitud para restablecer tu contraseña.',
          `Abre este enlace dentro de los próximos 30 minutos: ${enlace}`,
          'Si no fuiste tú, ignora este mensaje.',
        ].join('\n'),
        html: [
          '<p>Recibimos una solicitud para restablecer tu contraseña.</p>',
          `<p><a href="${enlace}">Restablecer contraseña</a></p>`,
          '<p>El enlace vence en 30 minutos. Si no fuiste tú, ignora este mensaje.</p>',
        ].join(''),
      });
    },
  };
}
