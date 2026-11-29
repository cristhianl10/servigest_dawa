import nodemailer, { type Transporter } from 'nodemailer';
import { registrador } from '../logging/logger.ts';

export interface ServicioCorreo {
  enviarRestablecimiento(correo: string, token: string): Promise<void>;
}

function construirTransportador(): Transporter | null {
  const host = process.env.SMTP_HOST;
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

function construirEnlace(token: string): string {
  const base = (process.env.WEB_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

export function crearServicioCorreo(): ServicioCorreo {
  const transportador = construirTransportador();
  const remitente = process.env.SMTP_FROM || 'ServiGest Ecuador <no-reply@servigest.ec>';

  return {
    async enviarRestablecimiento(correo: string, token: string): Promise<void> {
      const enlace = construirEnlace(token);

      if (!transportador) {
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
