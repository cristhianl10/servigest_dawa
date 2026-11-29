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

const DAY_MS = 86_400_000;

export interface ActorPanel {
  id: string;
  role: Rol;
  clientId?: string | null;
  technicianId?: string | null;
}

interface RangoNormalizado {
  from: Date;
  to: Date;
  toExclusive: Date;
  fromLabel: string;
  toLabel: string;
}

function inicioDiaUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function inicioSemanaUtc(date: Date): Date {
  const start = inicioDiaUtc(date);
  const day = start.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(start.getTime() + diff * DAY_MS);
}

function agregarDias(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function formatearFecha(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function redondear2(value: number): number {
  return Math.round(value * 100) / 100;
}

export class ServicioPanel {
  constructor(private readonly repository: IRepositorioPanel) {}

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

  private resolveScope(actor: ActorPanel): { clientId?: string; technicianId?: string } {
    if (actor.role === 'TECNICO') {
      if (!actor.technicianId) {
        throw new ErrorDominio(
          'SIN_PERMISO',
          403,
          'El usuario técnico no tiene perfil de técnico asociado.'
        );
      }
      return { technicianId: actor.technicianId };
    }

    if (actor.role === 'CLIENTE') {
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

  private normalizeRange(query: ConsultaPanel): RangoNormalizado {
    const from = inicioDiaUtc(query.from);
    const to = inicioDiaUtc(query.to);
    const days = Math.floor((to.getTime() - from.getTime()) / DAY_MS) + 1;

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

  private filterCreated(
    requests: RegistroSolicitudPanel[],
    range: RangoNormalizado
  ): RegistroSolicitudPanel[] {
    return requests.filter(
      (request) => request.createdAt >= range.from && request.createdAt < range.toExclusive
    );
  }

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

  private groupByStatus(
    requests: RegistroSolicitudPanel[]
  ): Array<{ status: EstadoSolicitud; count: number }> {
    return ESTADOS_SOLICITUD.map((status) => ({
      status,
      count: requests.filter((request) => request.status === status).length,
    })).filter((item) => item.count > 0);
  }

  private groupByPriority(
    requests: RegistroSolicitudPanel[]
  ): Array<{ priority: Prioridad; count: number }> {
    return PRIORIDADES.map((priority) => ({
      priority,
      count: requests.filter((request) => request.priority === priority).length,
    })).filter((item) => item.count > 0);
  }

  private averageResolutionHours(requests: RegistroSolicitudPanel[]): number {
    const resolved = requests.filter((request) => request.resolvedAt !== null);
    if (resolved.length === 0) return 0;

    const totalHours = resolved.reduce((total, request) => {
      const elapsedMs =
        request.resolvedAt!.getTime() - request.createdAt.getTime();
      const pausedMs = request.slaPausedMinutes * 60_000;
      return total + Math.max(elapsedMs - pausedMs, 0) / 3_600_000;
    }, 0);

    return redondear2(totalHours / resolved.length);
  }

  private slaCompliance(requests: RegistroSolicitudPanel[]): {
    within: number;
    total: number;
    percentage: number;
  } {
    const total = requests.length;
    if (total === 0) return { within: 0, total: 0, percentage: 0 };

    const within = requests.filter(
      (request) => request.resolvedAt !== null && request.resolvedAt <= request.dueAt
    ).length;

    return { within, total, percentage: redondear2((within / total) * 100) };
  }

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

    for (const request of created) {
      const key = formatearFecha(bucketOf(request.createdAt));
      createdCounts.set(key, (createdCounts.get(key) ?? 0) + 1);
    }

    for (const request of resolved) {
      const key = formatearFecha(bucketOf(request.resolvedAt!));
      resolvedCounts.set(key, (resolvedCounts.get(key) ?? 0) + 1);
    }

    const evolution: Array<{ date: string; created: number; resolved: number }> = [];
    const end = bucketOf(range.to);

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
