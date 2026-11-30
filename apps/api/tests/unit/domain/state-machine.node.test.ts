/**
 * apps/api/tests/unit/domain/state-machine.node.test.ts
 * contiene reglas de dominio puras, sin dependencias de infraestructura.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  validarTransicion,
  type InstantaneaSolicitudServicio,
  type ContextoActor,
} from '../../../src/domain/state-machine/transitions.ts';
import { ErrorDominio } from '../../../src/domain/errors/domain-error.ts';

describe('Máquina de Estados y Reglas de Negocio (RN-01 a RN-08 / T-051)', () => {
  const baseRequest: InstantaneaSolicitudServicio = {
    id: 'req-001',
    status: 'REGISTRADA',
    clientId: 'cli-001',
    assignedTechnicianId: null,
    resolution: null,
    version: 1,
  };

  const coordinadorActor: ContextoActor = {
    id: 'usr-coord',
    role: 'COORDINADOR',
    clientId: null,
    technicianId: null,
  };

  const tecnicoActor: ContextoActor = {
    id: 'usr-tec-1',
    role: 'TECNICO',
    clientId: null,
    technicianId: 'tec-001',
  };

  const clienteActor: ContextoActor = {
    id: 'usr-cli-1',
    role: 'CLIENTE',
    clientId: 'cli-001',
    technicianId: null,
  };

  it('permite a un COORDINADOR aprobar una solicitud REGISTRADA', () => {
    const rule = validarTransicion(
      baseRequest,
      { action: 'aprobar', version: 1 },
      coordinadorActor
    );
    assert.strictEqual(rule.to, 'APROBADA');
  });

  it('rechaza una transición no válida desde el estado actual (ej. REGISTRADA a EN_PROCESO)', () => {
    assert.throws(
      () => validarTransicion(baseRequest, { action: 'iniciar', version: 1 }, tecnicoActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'TRANSICION_INVALIDA' && err.httpStatus === 409
    );
  });

  it('RN-08: rechaza con CONFLICTO_VERSION si la versión no coincide', () => {
    assert.throws(
      () => validarTransicion(baseRequest, { action: 'aprobar', version: 2 }, coordinadorActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'CONFLICTO_VERSION' && err.httpStatus === 409
    );
  });

  it('rechaza con SIN_PERMISO si el rol no tiene autorización (CLIENTE aprobando)', () => {
    assert.throws(
      () => validarTransicion(baseRequest, { action: 'aprobar', version: 1 }, clienteActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'SIN_PERMISO' && err.httpStatus === 403
    );
  });

  it('RN-02: rechaza con SIN_ASIGNACION si un técnico intenta iniciar solicitud no asignada a él', () => {
    const assignedRequest: InstantaneaSolicitudServicio = {
      ...baseRequest,
      status: 'ASIGNADA',
      assignedTechnicianId: 'tec-OTRO',
      version: 2,
    };

    assert.throws(
      () => validarTransicion(assignedRequest, { action: 'iniciar', version: 2 }, tecnicoActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'SIN_ASIGNACION' && err.httpStatus === 403
    );
  });

  it('RN-01: rechaza el cierre si no existe resolución documentada (mínimo 30 caracteres)', () => {
    const resueltaSinResolucion: InstantaneaSolicitudServicio = {
      ...baseRequest,
      status: 'RESUELTA',
      resolution: null,
      version: 4,
    };

    assert.throws(
      () => validarTransicion(resueltaSinResolucion, { action: 'cerrar', version: 4 }, coordinadorActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'RESOLUCION_REQUERIDA' && err.httpStatus === 422
    );
  });

  it('RN-04: rechaza cualquier modificación en solicitud CERRADA excepto reapertura autorizada', () => {
    const closedRequest: InstantaneaSolicitudServicio = {
      ...baseRequest,
      status: 'CERRADA',
      resolution: 'Resolución válida previa con más de 30 caracteres documentados.',
      version: 5,
    };

    assert.throws(
      () => validarTransicion(closedRequest, { action: 'iniciar', version: 5 }, tecnicoActor),
      (err: any) => err instanceof ErrorDominio && err.code === 'SOLICITUD_CERRADA' && err.httpStatus === 409
    );
  });

  it('RN-04: permite reapertura de solicitud CERRADA con motivo justificado >= 20 caracteres', () => {
    const closedRequest: InstantaneaSolicitudServicio = {
      ...baseRequest,
      status: 'CERRADA',
      resolution: 'Resolución previa documentada válida para el caso de prueba.',
      version: 5,
    };

    const rule = validarTransicion(
      closedRequest,
      {
        action: 'reapertura',
        reason: 'El cliente reporta que la falla eléctrica persiste tras el cierre.',
        version: 5,
      },
      coordinadorActor
    );

    assert.strictEqual(rule.to, 'APROBADA');
  });
});
