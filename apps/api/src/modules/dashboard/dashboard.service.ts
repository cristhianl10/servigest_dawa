/**
 * apps/api/src/modules/dashboard/dashboard.service.ts
 * implementa el módulo dashboard (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import {
  PRIORIDADES,
  ESTADOS_SOLICITUD,
  type EvolucionPanel,
  type ResumenPanel,
  type ConsultaPanel,
  type MiResumen,
  type Prioridad,
  type EstadoSolicitud,
  type Rol,
  type ElementoCargaTecnico,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';
import type {
  RegistroSolicitudPanel,
  IRepositorioPanel,
  RegistroCargaTecnico,
} from './dashboard.repository.ts';

/**
 * Constante DAY_MS de configuración de dashboard.service.
 */
/**
 * Constante DAY_MS de configuración de dashboard.service.
 */
const DAY_MS = 86_400_000;

/**
 * Describe la estructura de panel usada en dashboard.service.
 */
export interface ActorPanel {
  id: string;
  role: Rol;
  clientId?: string | null;
  technicianId?: string | null;
}

/**
 * Describe la estructura de normalizado usada en dashboard.service.
 */
interface RangoNormalizado {
  from: Date;
  to: Date;
  toExclusive: Date;
  fromLabel: string;
  toLabel: string;
}

/**
 * Realiza la operación dia utc en dashboard.service.
 * @param date - Valor de date.
 */
function inicioDiaUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/**
 * Realiza la operación semana utc en dashboard.service.
 * @param date - Valor de date.
 */
function inicioSemanaUtc(date: Date): Date {
  const start = inicioDiaUtc(date);
  const day = start.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(start.getTime() + diff * DAY_MS);
}

/**
 * Realiza la operación dias en dashboard.service.
 * @param date - Valor de date.
 * @param days - Valor de days.
 */
function agregarDias(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/**
 * Formatea una fecha a una representación textual legible.
 * @param date - Valor de date.
 */
function formatearFecha(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Realiza la operación redondear2 en dashboard.service.
 * @param value - Valor de value.
 */
function redondear2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Representa panel del módulo dashboard.service.
 */
export class ServicioPanel {
  constructor(private readonly repository: IRepositorioPanel) {}

  /**
   * Obtiene resumen en dashboard.service.
   * @param query - Valor de query.
   * @param now - Valor de now.
   */
  public async obtenerResumen(
    query: ConsultaPanel,
    now: Date = new Date()
  ): Promise<ResumenPanel> {
    const range = this.normalizeRange(query);
    const filters = {
      from: range.from,
      to: range.toExclusive,
      clientId: query.clientId,
      categoryId: query.categoryId,
    };

    const [requests, technicianLoad, overdue] = await Promise.all([
      this.repository.buscarSolicitudes(filters),
      this.repository.listarCargaTecnicos(),
      this.repository.contarVencidas(filters, now),
    ]);

    const created = this.filterCreated(requests, range);
    const resolved = this.filterResolved(requests, range);

    return {
      range: { from: range.fromLabel, to: range.toLabel },
      byStatus: this.groupByStatus(created),
      byPriority: this.groupByPriority(created),
      technicianLoad: technicianLoad.map(({ technicianId, fullName, active, capacity }) => ({
        technicianId,
        fullName,
        active,
        capacity,
      })),
      avgResolutionHours: this.averageResolutionHours(resolved),
      slaCompliance: this.slaCompliance(resolved),
      overdue,
      evolution: this.buildEvolution(created, resolved, range, query.granularity),
    };
  }

  /**
   * Obtiene evolucion en dashboard.service.
   * @param query - Valor de query.
   */
  public async obtenerEvolucion(query: ConsultaPanel): Promise<EvolucionPanel> {
    const range = this.normalizeRange(query);
    const requests = await this.repository.buscarSolicitudes({
      from: range.from,
      to: range.toExclusive,
      clientId: query.clientId,
      categoryId: query.categoryId,
    });

    return {
      range: { from: range.fromLabel, to: range.toLabel },
      granularity: query.granularity,
      evolution: this.buildEvolution(
        this.filterCreated(requests, range),
        this.filterResolved(requests, range),
        range,
        query.granularity
      ),
    };
  }

  /**
   * Obtiene carga tecnicos en dashboard.service.
   */
  public async obtenerCargaTecnicos(): Promise<ElementoCargaTecnico[]> {
    const rows = await this.repository.listarCargaTecnicos();
    return [...rows]
      .sort((a, b) => b.active - a.active || a.fullName.localeCompare(b.fullName))
      .map((row) => ({
        technicianId: row.technicianId,
        fullName: row.fullName,
        active: row.active,
        capacity: row.capacity,
        available: Math.max(row.capacity - row.active, 0),
      }));
  }

  /**
   * Obtiene mi resumen en dashboard.service.
   * @param actor - Valor de actor.
   * @param query - Valor de query.
   * @param now - Valor de now.
   */
  public async obtenerMiResumen(
    actor: ActorPanel,
    query: ConsultaPanel,
    now: Date = new Date()
  ): Promise<MiResumen> {
    const scope = this.resolveScope(actor);
    const range = this.normalizeRange(query);
    const filters = {
      from: range.from,
      to: range.toExclusive,
      clientId: query.clientId,
      categoryId: query.categoryId,
    };

    const [requests, overdue] = await Promise.all([
      this.repository.buscarSolicitudes(filters, scope),
      this.repository.contarVencidas(filters, now, scope),
    ]);

    const created = this.filterCreated(requests, range);
    const resolved = this.filterResolved(requests, range);

    return {
      range: { from: range.fromLabel, to: range.toLabel },
      total: created.length,
      byStatus: this.groupByStatus(created),
      byPriority: this.groupByPriority(created),
      overdue,
      avgResolutionHours: this.averageResolutionHours(resolved),
      slaCompliance: this.slaCompliance(resolved),
    };
  }

  /**
   * Realiza la operación scope en dashboard.service.
   * @param actor - Valor de actor.
   */
  private resolveScope(actor: ActorPanel): { clientId?: string; technicianId?: string } {
    // Condición: actor.role === 'TECNICO'.
    if (actor.role === 'TECNICO') {
      // Condición: !actor.technicianId.
      if (!actor.technicianId) {
        throw new ErrorDominio(
          'SIN_PERMISO',
          403,
          'El usuario técnico no tiene perfil de técnico asociado.'
        );
      }
      return { technicianId: actor.technicianId };
    }

    // Condición: actor.role === 'CLIENTE'.
    if (actor.role === 'CLIENTE') {
      // Condición: !actor.clientId.
      if (!actor.clientId) {
        throw new ErrorDominio(
          'SIN_PERMISO',
          403,
          'El usuario cliente no tiene empresa asociada.'
        );
      }
      return { clientId: actor.clientId };
    }

    throw new ErrorDominio('SIN_PERMISO', 403, 'Resumen no disponible para este rol.');
  }

  /**
   * Realiza la operación range en dashboard.service.
   * @param query - Valor de query.
   */
  private normalizeRange(query: ConsultaPanel): RangoNormalizado {
    const from = inicioDiaUtc(query.from);
    const to = inicioDiaUtc(query.to);
    const days = Math.floor((to.getTime() - from.getTime()) / DAY_MS) + 1;

    // Condición: from > to || days > 366.
    if (from > to || days > 366) {
      throw new ErrorDominio('RANGO_INVALIDO', 400, 'El rango de fechas no es válido.');
    }

    return {
      from,
      to,
      toExclusive: agregarDias(to, 1),
      fromLabel: formatearFecha(from),
      toLabel: formatearFecha(to),
    };
  }

  /**
   * Realiza la operación created en dashboard.service.
   * @param requests - Valor de requests.
   * @param range - Valor de range.
   */
  private filterCreated(
    requests: RegistroSolicitudPanel[],
    range: RangoNormalizado
  ): RegistroSolicitudPanel[] {
    return requests.filter(
      (request) => request.createdAt >= range.from && request.createdAt < range.toExclusive
    );
  }

  /**
   * Realiza la operación resolved en dashboard.service.
   * @param requests - Valor de requests.
   * @param range - Valor de range.
   */
  private filterResolved(
    requests: RegistroSolicitudPanel[],
    range: RangoNormalizado
  ): RegistroSolicitudPanel[] {
    return requests.filter(
      (request) =>
        request.resolvedAt !== null &&
        request.resolvedAt >= range.from &&
        request.resolvedAt < range.toExclusive
    );
  }

  /**
   * Realiza la operación by status en dashboard.service.
   * @param requests - Valor de requests.
   */
  private groupByStatus(
    requests: RegistroSolicitudPanel[]
  ): Array<{ status: EstadoSolicitud; count: number }> {
    return ESTADOS_SOLICITUD.map((status) => ({
      status,
      count: requests.filter((request) => request.status === status).length,
    })).filter((item) => item.count > 0);
  }

  /**
   * Realiza la operación by priority en dashboard.service.
   * @param requests - Valor de requests.
   */
  private groupByPriority(
    requests: RegistroSolicitudPanel[]
  ): Array<{ priority: Prioridad; count: number }> {
    return PRIORIDADES.map((priority) => ({
      priority,
      count: requests.filter((request) => request.priority === priority).length,
    })).filter((item) => item.count > 0);
  }

  /**
   * Realiza la operación resolution hours en dashboard.service.
   * @param requests - Valor de requests.
   */
  private averageResolutionHours(requests: RegistroSolicitudPanel[]): number {
    const resolved = requests.filter((request) => request.resolvedAt !== null);
    // Condición: resolved.length === 0.
    if (resolved.length === 0) return 0;

    const totalHours = resolved.reduce((total, request) => {
      const elapsedMs =
        request.resolvedAt!.getTime() - request.createdAt.getTime();
      const pausedMs = request.slaPausedMinutes * 60_000;
      return total + Math.max(elapsedMs - pausedMs, 0) / 3_600_000;
    }, 0);

    return redondear2(totalHours / resolved.length);
  }

  /**
   * Realiza la operación compliance en dashboard.service.
   * @param requests - Valor de requests.
   */
  private slaCompliance(requests: RegistroSolicitudPanel[]): {
    within: number;
    total: number;
    percentage: number;
  } {
    const total = requests.length;
    // Condición: total === 0.
    if (total === 0) return { within: 0, total: 0, percentage: 0 };

    const within = requests.filter(
      (request) => request.resolvedAt !== null && request.resolvedAt <= request.dueAt
    ).length;

    return { within, total, percentage: redondear2((within / total) * 100) };
  }

  /**
   * Realiza la operación evolution en dashboard.service.
   * @param created - Valor de created.
   * @param resolved - Valor de resolved.
   * @param range - Valor de range.
   * @param granularity - Valor de granularity.
   */
  private buildEvolution(
    created: RegistroSolicitudPanel[],
    resolved: RegistroSolicitudPanel[],
    range: RangoNormalizado,
    granularity: 'day' | 'week'
  ): Array<{ date: string; created: number; resolved: number }> {
    const step = granularity === 'week' ? 7 : 1;
    const bucketOf = (date: Date): Date =>
      granularity === 'week' ? inicioSemanaUtc(date) : inicioDiaUtc(date);

    const createdCounts = new Map<string, number>();
    const resolvedCounts = new Map<string, number>();

    // Bucle: for (const request of created) { .
    for (const request of created) {
      const key = formatearFecha(bucketOf(request.createdAt));
      createdCounts.set(key, (createdCounts.get(key) ?? 0) + 1);
    }

    // Bucle: for (const request of resolved) { .
    for (const request of resolved) {
      const key = formatearFecha(bucketOf(request.resolvedAt!));
      resolvedCounts.set(key, (resolvedCounts.get(key) ?? 0) + 1);
    }

    const evolution: Array<{ date: string; created: number; resolved: number }> = [];
    const end = bucketOf(range.to);

    // Bucle: for ( .
    for (
      let cursor = bucketOf(range.from);
      cursor <= end;
      cursor = agregarDias(cursor, step)
    ) {
      const key = formatearFecha(cursor);
      evolution.push({
        date: key,
        created: createdCounts.get(key) ?? 0,
        resolved: resolvedCounts.get(key) ?? 0,
      });
    }

    return evolution;
  }
}
