/**
 * apps/api/src/modules/dashboard/dashboard.repository.ts
 * implementa el módulo dashboard (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { PrismaClient } from '@prisma/client';
import type { Prioridad, EstadoSolicitud } from '@servigest/shared';

/**
 * Describe la estructura de panel usada en dashboard.repository.
 */
export interface FiltrosPanel {
  from: Date;
  to: Date;
  clientId?: string;
  categoryId?: number;
}

/**
 * Describe la estructura de panel usada en dashboard.repository.
 */
export interface AlcancePanel {
  clientId?: string;
  technicianId?: string;
}

/**
 * Describe la estructura de solicitud panel usada en dashboard.repository.
 */
export interface RegistroSolicitudPanel {
  id: string;
  clientId: string;
  categoryId: number;
  assignedTechnicianId: string | null;
  status: EstadoSolicitud;
  priority: Prioridad;
  createdAt: Date;
  resolvedAt: Date | null;
  dueAt: Date;
  slaPausedMinutes: number;
}

/**
 * Describe la estructura de carga tecnico usada en dashboard.repository.
 */
export interface RegistroCargaTecnico {
  technicianId: string;
  fullName: string;
  active: number;
  capacity: number;
}

/**
 * Describe la estructura de repositorio panel usada en dashboard.repository.
 */
export interface IRepositorioPanel {
  /**
   * Busca solicitudes en dashboard.repository.
   * @param filters - Valor de filters.
   * @param scope - Valor de scope.
   */
  buscarSolicitudes(
    filters: FiltrosPanel,
    scope?: AlcancePanel
  ): Promise<RegistroSolicitudPanel[]>;
  /**
   * Cuenta vencidas en dashboard.repository.
   * @param filters - Valor de filters.
   * @param now - Valor de now.
   * @param scope - Valor de scope.
   */
  contarVencidas(
    filters: FiltrosPanel,
    now: Date,
    scope?: AlcancePanel
  ): Promise<number>;
  /**
   * Lista carga tecnicos en dashboard.repository.
   */
  listarCargaTecnicos(): Promise<RegistroCargaTecnico[]>;
}

/**
 * Representa panel prisma del módulo dashboard.repository.
 */
export class RepositorioPanelPrisma implements IRepositorioPanel {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Busca solicitudes en dashboard.repository.
   * @param filters - Valor de filters.
   * @param scope - Valor de scope.
   */
  public async buscarSolicitudes(
    filters: FiltrosPanel,
    scope: AlcancePanel = {}
  ): Promise<RegistroSolicitudPanel[]> {
    const rows = await this.prisma.serviceRequest.findMany({
      where: {
        ...(filters.clientId ? { clientId: filters.clientId } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        ...(scope.clientId ? { clientId: scope.clientId } : {}),
        ...(scope.technicianId ? { assignedTechnicianId: scope.technicianId } : {}),
        OR: [
          { createdAt: { gte: filters.from, lt: filters.to } },
          { resolvedAt: { gte: filters.from, lt: filters.to } },
        ],
      },
      select: {
        id: true,
        clientId: true,
        categoryId: true,
        assignedTechnicianId: true,
        priority: true,
        createdAt: true,
        resolvedAt: true,
        dueAt: true,
        slaPausedMinutes: true,
        status: { select: { code: true } },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      clientId: row.clientId,
      categoryId: row.categoryId,
      assignedTechnicianId: row.assignedTechnicianId,
      status: row.status.code as EstadoSolicitud,
      priority: row.priority as Prioridad,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
      dueAt: row.dueAt,
      slaPausedMinutes: row.slaPausedMinutes,
    }));
  }

  /**
   * Cuenta vencidas en dashboard.repository.
   * @param filters - Valor de filters.
   * @param now - Valor de now.
   * @param scope - Valor de scope.
   */
  public contarVencidas(
    filters: FiltrosPanel,
    now: Date,
    scope: AlcancePanel = {}
  ): Promise<number> {
    return this.prisma.serviceRequest.count({
      where: {
        ...(filters.clientId ? { clientId: filters.clientId } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        ...(scope.clientId ? { clientId: scope.clientId } : {}),
        ...(scope.technicianId ? { assignedTechnicianId: scope.technicianId } : {}),
        dueAt: { lt: now },
        resolvedAt: null,
        status: { code: { notIn: ['RESUELTA', 'CERRADA', 'CANCELADA'] } },
      },
    });
  }

  /**
   * Lista carga tecnicos en dashboard.repository.
   */
  public async listarCargaTecnicos(): Promise<RegistroCargaTecnico[]> {
    const rows = await this.prisma.technician.findMany({
      select: {
        id: true,
        maxConcurrentLoad: true,
        user: { select: { fullName: true } },
        _count: {
          select: { assignments: { where: { status: 'VIGENTE' } } },
        },
      },
    });

    return rows.map((row) => ({
      technicianId: row.id,
      fullName: row.user.fullName,
      active: row._count.assignments,
      capacity: row.maxConcurrentLoad,
    }));
  }
}

/**
 * Describe la estructura de panel usada en dashboard.repository.
 */
export interface SemillaPanel {
  requests?: RegistroSolicitudPanel[];
  technicianLoad?: RegistroCargaTecnico[];
}

/**
 * Representa panel memoria del módulo dashboard.repository.
 */
export class RepositorioPanelMemoria implements IRepositorioPanel {
  private readonly requests: RegistroSolicitudPanel[];
  private readonly technicianLoad: RegistroCargaTecnico[];

  constructor(seed: SemillaPanel = {}) {
    this.requests = seed.requests ?? [];
    this.technicianLoad = seed.technicianLoad ?? [];
  }

  /**
   * Busca solicitudes en dashboard.repository.
   * @param filters - Valor de filters.
   * @param scope - Valor de scope.
   */
  public async buscarSolicitudes(
    filters: FiltrosPanel,
    scope: AlcancePanel = {}
  ): Promise<RegistroSolicitudPanel[]> {
    return this.requests.filter((request) => {
      // Condición: filters.clientId && request.clientId !== filters.clientId.
      if (filters.clientId && request.clientId !== filters.clientId) return false;
      // Condición: filters.categoryId && request.categoryId !== filters.categoryId.
      if (filters.categoryId && request.categoryId !== filters.categoryId) return false;
      // Condición: scope.clientId && request.clientId !== scope.clientId.
      if (scope.clientId && request.clientId !== scope.clientId) return false;
      // Condición: scope.technicianId && request.assignedTechnicianId !== scope.technicianId.
      if (scope.technicianId && request.assignedTechnicianId !== scope.technicianId) {
        return false;
      }

      const createdInRange =
        request.createdAt >= filters.from && request.createdAt < filters.to;
      const resolvedInRange =
        request.resolvedAt !== null &&
        request.resolvedAt >= filters.from &&
        request.resolvedAt < filters.to;

      return createdInRange || resolvedInRange;
    });
  }

  /**
   * Cuenta vencidas en dashboard.repository.
   * @param filters - Valor de filters.
   * @param now - Valor de now.
   * @param scope - Valor de scope.
   */
  public async contarVencidas(
    filters: FiltrosPanel,
    now: Date,
    scope: AlcancePanel = {}
  ): Promise<number> {
    return this.requests.filter((request) => {
      // Condición: filters.clientId && request.clientId !== filters.clientId.
      if (filters.clientId && request.clientId !== filters.clientId) return false;
      // Condición: filters.categoryId && request.categoryId !== filters.categoryId.
      if (filters.categoryId && request.categoryId !== filters.categoryId) return false;
      // Condición: scope.clientId && request.clientId !== scope.clientId.
      if (scope.clientId && request.clientId !== scope.clientId) return false;
      // Condición: scope.technicianId && request.assignedTechnicianId !== scope.technicianId.
      if (scope.technicianId && request.assignedTechnicianId !== scope.technicianId) {
        return false;
      }
      return (
        request.dueAt < now &&
        request.resolvedAt === null &&
        request.status !== 'RESUELTA' &&
        request.status !== 'CERRADA' &&
        request.status !== 'CANCELADA'
      );
    }).length;
  }

  /**
   * Lista carga tecnicos en dashboard.repository.
   */
  public async listarCargaTecnicos(): Promise<RegistroCargaTecnico[]> {
    return this.technicianLoad.map((item) => ({ ...item }));
  }
}
