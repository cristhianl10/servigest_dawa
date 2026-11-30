/**
 * apps/api/src/domain/state-machine/transitions.ts
 * contiene reglas de dominio puras, sin dependencias de infraestructura.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { EstadoSolicitud } from '@servigest/shared';
import type { Rol } from '@servigest/shared';
import type { AccionTransicion } from '@servigest/shared';
import type { TransicionDto } from '@servigest/shared';
import { ErrorDominio } from '../errors/domain-error.ts';

/**
 * Describe la estructura de transicion usada en transitions.
 */
export interface ReglaTransicion {
  from: readonly EstadoSolicitud[];
  to: EstadoSolicitud;
  roles: readonly Rol[];
  requiresAssignment?: boolean;
  requiredFields?: Array<'comment' | 'resolution' | 'reason'>;
  minLength?: Record<string, number>;
}

/**
 * Constante TRANSICIONES de configuración de transitions.
 */
export const TRANSICIONES: Record<AccionTransicion, ReglaTransicion> = {
  aprobar: {
    from: ['REGISTRADA'],
    to: 'APROBADA',
    roles: ['ADMIN', 'COORDINADOR'],
  },
  cancelar: {
    from: ['REGISTRADA', 'APROBADA', 'ASIGNADA', 'EN_PROCESO', 'PENDIENTE_INFO'],
    to: 'CANCELADA',
    roles: ['ADMIN', 'COORDINADOR', 'CLIENTE'],
    requiredFields: ['reason'],
    minLength: { reason: 10 },
  },
  asignar: {
    from: ['APROBADA'],
    to: 'ASIGNADA',
    roles: ['ADMIN', 'COORDINADOR'],
  },
  iniciar: {
    from: ['ASIGNADA'],
    to: 'EN_PROCESO',
    roles: ['TECNICO'],
    requiresAssignment: true,
  },
  solicitar_info: {
    from: ['ASIGNADA', 'EN_PROCESO'],
    to: 'PENDIENTE_INFO',
    roles: ['TECNICO', 'COORDINADOR'],
    requiresAssignment: true,
    requiredFields: ['comment'],
    minLength: { comment: 10 },
  },
  reanudar: {
    from: ['PENDIENTE_INFO'],
    to: 'EN_PROCESO',
    roles: ['TECNICO', 'COORDINADOR'],
    requiresAssignment: true,
  },
  resolver: {
    from: ['EN_PROCESO'],
    to: 'RESUELTA',
    roles: ['TECNICO'],
    requiresAssignment: true,
    requiredFields: ['resolution'],
    minLength: { resolution: 30 },
  },
  cerrar: {
    from: ['RESUELTA'],
    to: 'CERRADA',
    roles: ['ADMIN', 'COORDINADOR', 'CLIENTE'],
  },
  reabrir_trabajo: {
    from: ['RESUELTA'],
    to: 'EN_PROCESO',
    roles: ['COORDINADOR'],
    requiredFields: ['reason'],
    minLength: { reason: 10 },
  },
  reapertura: {
    from: ['CERRADA'],
    to: 'APROBADA',
    roles: ['ADMIN', 'COORDINADOR'],
    requiredFields: ['reason'],
    minLength: { reason: 20 },
  },
};

/**
 * Describe la estructura de actor usada en transitions.
 */
export interface ContextoActor {
  id: string;
  role: Rol;
  clientId?: string | null;
  technicianId?: string | null;
}

/**
 * Describe la estructura de solicitud servicio usada en transitions.
 */
export interface InstantaneaSolicitudServicio {
  id: string;
  status: EstadoSolicitud;
  clientId: string;
  assignedTechnicianId?: string | null;
  resolution?: string | null;
  version: number;
}

/**
 * Valida transicion en transitions.
 * @param request - Valor de request.
 * @param input - Valor de input.
 * @param actor - Valor de actor.
 */
export function validarTransicion(
  request: InstantaneaSolicitudServicio,
  input: TransicionDto,
  actor: ContextoActor
): ReglaTransicion {
  // 1. Control de versión / concurrencia optimista (RN-08)
  if (request.version !== input.version) {
    throw new ErrorDominio('CONFLICTO_VERSION', 409, 'La solicitud fue modificada por otro usuario. Recargue los datos.');
  }

  // 2. Regla de transición
  const rule = TRANSICIONES[input.action];
  // Condición: !rule.
  if (!rule) {
    throw new ErrorDominio('TRANSICION_INVALIDA', 409, `La acción '${input.action}' no es reconocida.`);
  }

  // 3. Estado origen permitido
  if (!rule.from.includes(request.status)) {
    // Condición: request.status === 'CERRADA' && input.action !== 'reapertura'.
    if (request.status === 'CERRADA' && input.action !== 'reapertura') {
      throw new ErrorDominio('SOLICITUD_CERRADA', 409, 'Una solicitud cerrada no puede modificarse sin reapertura autorizada.');
    }
    throw new ErrorDominio(
      'TRANSICION_INVALIDA',
      409,
      `No se puede ejecutar '${input.action}' desde el estado '${request.status}'.`
    );
  }

  // 4. Rol con permiso
  if (!rule.roles.includes(actor.role)) {
    throw new ErrorDominio('SIN_PERMISO', 403, `El rol ${actor.role} no tiene permiso para la acción '${input.action}'.`);
  }

  // 5. Restricción de cliente (solo puede cerrar o cancelar sus propias solicitudes - RN-03)
  if (actor.role === 'CLIENTE' && request.clientId !== actor.clientId) {
    throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Solicitud no encontrada.');
  }

  // 6. Restricción de técnico (RN-02)
  if (rule.requiresAssignment) {
    // Condición: !actor.technicianId || request.assignedTechnicianId !== actor.technicianId.
    if (!actor.technicianId || request.assignedTechnicianId !== actor.technicianId) {
      // Condición: actor.role === 'TECNICO'.
      if (actor.role === 'TECNICO') {
        throw new ErrorDominio('SIN_ASIGNACION', 403, 'Solo el técnico asignado a la solicitud puede realizar esta acción.');
      }
    }
  }

  // 7. Validación de campos obligatorios y longitudes mínimas
  if (rule.requiredFields) {
    // Bucle: for (const field of rule.requiredFields) { .
    for (const field of rule.requiredFields) {
      const val = (input as Record<string, unknown>)[field];
      // Condición: typeof val !== 'string' || val.trim().length === 0.
      if (typeof val !== 'string' || val.trim().length === 0) {
        throw new ErrorDominio(
          field === 'resolution' ? 'RESOLUCION_REQUERIDA' : 'MOTIVO_REQUERIDO',
          422,
          `El campo '${field}' es obligatorio para la acción '${input.action}'.`
        );
      }
      const min = rule.minLength?.[field] ?? 0;
      // Condición: val.trim().length < min.
      if (val.trim().length < min) {
        throw new ErrorDominio(
          'VALIDACION_FALLIDA',
          422,
          `El campo '${field}' debe tener al menos ${min} caracteres.`
        );
      }
    }
  }

  // 8. Validación de cierre (RN-01: No cerrar solicitudes sin resolución documentada previa)
  if (rule.to === 'CERRADA') {
    // Condición: !request.resolution || request.resolution.trim().length < 30.
    if (!request.resolution || request.resolution.trim().length < 30) {
      throw new ErrorDominio('RESOLUCION_REQUERIDA', 422, 'No se puede cerrar una solicitud sin resolución documentada (mínimo 30 caracteres).');
    }
  }

  return rule;
}
