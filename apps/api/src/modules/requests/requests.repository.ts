/**
 * apps/api/src/modules/requests/requests.repository.ts
 * implementa el módulo requests (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Prisma, PrismaClient } from '@prisma/client';
import type { Prioridad } from '@servigest/shared';
import type { EstadoSolicitud } from '@servigest/shared';
import type { TipoNotificacion } from '@servigest/shared';
import type { Rol } from '@servigest/shared';

/**
 * Describe la estructura de solicitud servicio usada en requests.repository.
 */
export interface RegistroSolicitudServicio {
  id: string;
  code: string;
  clientId: string;
  siteId: string;
  assetId?: string | null;
  categoryId: number;
  priority: Prioridad;
  status: EstadoSolicitud;
  statusId: number;
  description: string;
  resolution?: string | null;
  cancellationReason?: string | null;
  createdBy: string;
  assignedTechnicianId?: string | null;
  dueAt: Date;
  slaPausedMinutes: number;
  pausedAt?: Date | null;
  approvedAt?: Date | null;
  assignedAt?: Date | null;
  startedAt?: Date | null;
  resolvedAt?: Date | null;
  closedAt?: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Describe la estructura de asignacion solicitud usada en requests.repository.
 */
export interface RegistroAsignacionSolicitud {
  id: string;
  requestId: string;
  technicianId: string;
  assignedBy: string;
  reason?: string | null;
  status: 'VIGENTE' | 'FINALIZADA';
  assignedAt: Date;
  endedAt?: Date | null;
}

/**
 * Describe la estructura de historial solicitud usada en requests.repository.
 */
export interface RegistroHistorialSolicitud {
  id: number;
  requestId: string;
  actorId?: string | null;
  action: 'CREACION' | 'TRANSICION' | 'ASIGNACION' | 'REASIGNACION' | 'REAPERTURA' | 'EDICION' | 'ADJUNTO';
  fromStatus?: EstadoSolicitud | null;
  toStatus?: EstadoSolicitud | null;
  comment?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
}

/**
 * Describe la estructura de detalle historial solicitud usada en requests.repository.
 */
export interface RegistroDetalleHistorialSolicitud extends RegistroHistorialSolicitud {
  actor?: {
    id: string;
    fullName: string;
    role: Rol;
  } | null;
}

/**
 * Describe la estructura de sede cliente usada en requests.repository.
 */
export interface RegistroSedeCliente {
  id: string;
  clientId: string;
  name: string;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de equipo usada en requests.repository.
 */
export interface RegistroEquipo {
  id: string;
  siteId: string;
  code: string;
  name: string;
  status: 'OPERATIVO' | 'FUERA_SERVICIO';
}

/**
 * Describe la estructura de categoria servicio usada en requests.repository.
 */
export interface RegistroCategoriaServicio {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de tecnico usada en requests.repository.
 */
export interface RegistroTecnico {
  id: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  userStatus: 'ACTIVO' | 'INACTIVO';
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  specialtyIds: number[];
}

/**
 * Describe la estructura de adjunto solicitud usada en requests.repository.
 */
export interface RegistroAdjuntoSolicitud {
  id: string;
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

/**
 * Describe la estructura de notificacion solicitud usada en requests.repository.
 */
export interface EntradaNotificacionSolicitud {
  userId: string;
  requestId?: string | null;
  type: TipoNotificacion;
  title: string;
  body: string;
}

/**
 * Describe la estructura de notificacion solicitud usada en requests.repository.
 */
export interface RegistroNotificacionSolicitud extends EntradaNotificacionSolicitud {
  id: string;
  readAt?: Date | null;
  createdAt: Date;
}

/**
 * Define el tipo OrdenSolicitud para requests.repository.
 */
export type OrdenSolicitud =
  | 'createdAt'
  | '-createdAt'
  | 'dueAt'
  | '-dueAt'
  | 'priority'
  | '-priority'
  | 'status'
  | '-status';

/**
 * Describe la estructura de lista solicitudes usada en requests.repository.
 */
export interface ConsultaListaSolicitudes {
  page: number;
  pageSize: number;
  clientId?: string;
  assignedTechnicianId?: string;
  status?: EstadoSolicitud | EstadoSolicitud[];
  priority?: Prioridad;
  categoryId?: number;
  overdue?: boolean;
  search?: string;
  from?: Date;
  to?: Date;
  sort?: OrdenSolicitud;
}

/**
 * Describe la estructura de lista solicitudes usada en requests.repository.
 */
export interface ElementoListaSolicitudes extends RegistroSolicitudServicio {
  client: { id: string; businessName: string };
  site: { id: string; name: string };
  category: { id: number; name: string };
  assignedTechnician: { id: string; fullName: string } | null;
  isOverdue: boolean;
}

/**
 * Describe la estructura de detalle solicitud usada en requests.repository.
 */
export interface RegistroDetalleSolicitud extends RegistroSolicitudServicio {
  client: { id: string; businessName: string };
  site: { id: string; name: string; address: string };
  asset: { id: string; code: string; name: string } | null;
  category: { id: number; name: string; specialtyId: number };
  assignedTechnician: { id: string; fullName: string; employeeCode: string } | null;
  currentAssignment: RegistroAsignacionSolicitud | null;
  history: RegistroDetalleHistorialSolicitud[];
  attachments: RegistroAdjuntoSolicitud[];
  isOverdue: boolean;
}

/**
 * Describe la estructura de repositorio solicitudes usada en requests.repository.
 */
export interface IRepositorioSolicitudes {
  /**
   * Realiza la operación transaction en requests.repository.
   * @param work - Valor de work.
   */
  transaction<T>(work: (repo: IRepositorioSolicitudes) => Promise<T>): Promise<T>;

  // Solicitudes
  /**
   * Registra solicitud en requests.repository.
   * @param request - Valor de request.
   */
  registrarSolicitud(request: Omit<RegistroSolicitudServicio, 'id'>): Promise<RegistroSolicitudServicio>;
  /**
   * Busca solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  buscarSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null>;
  /**
   * Realiza la operación solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  bloquearSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null>;
  /**
   * Actualiza solicitud en requests.repository.
   * @param id - Valor de id.
   * @param updates - Valor de updates.
   */
  actualizarSolicitud(id: string, updates: Partial<RegistroSolicitudServicio>): Promise<RegistroSolicitudServicio>;
  /**
   * Lista solicitudes en requests.repository.
   * @param query - Valor de query.
   */
  listarSolicitudes(query: ConsultaListaSolicitudes): Promise<{ data: ElementoListaSolicitudes[]; total: number }>;
  /**
   * Obtiene detalle solicitud en requests.repository.
   * @param id - Valor de id.
   */
  obtenerDetalleSolicitud(id: string): Promise<RegistroDetalleSolicitud | null>;

  // Correlativo mensual
  /**
   * Obtiene siguiente codigo en requests.repository.
   * @param period - Valor de period.
   */
  obtenerSiguienteCodigo(period: string): Promise<string>;

  // Asignaciones
  /**
   * Crea asignacion en requests.repository.
   * @param assignment - Valor de assignment.
   */
  crearAsignacion(assignment: Omit<RegistroAsignacionSolicitud, 'id'>): Promise<RegistroAsignacionSolicitud>;
  /**
   * Busca asignacion activa en requests.repository.
   * @param requestId - Valor de requestId.
   */
  buscarAsignacionActiva(requestId: string): Promise<RegistroAsignacionSolicitud | null>;
  /**
   * Cierra asignacion en requests.repository.
   * @param assignmentId - Valor de assignmentId.
   * @param endedAt - Valor de endedAt.
   */
  cerrarAsignacion(assignmentId: string, endedAt: Date): Promise<void>;
  /**
   * Cuenta asignaciones activas tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  contarAsignacionesActivasTecnico(technicianId: string): Promise<number>;

  // Historial inmutable
  /**
   * Crea historial en requests.repository.
   * @param event - Valor de event.
   */
  crearHistorial(event: Omit<RegistroHistorialSolicitud, 'id'>): Promise<RegistroHistorialSolicitud>;
  /**
   * Lista historial en requests.repository.
   * @param requestId - Valor de requestId.
   */
  listarHistorial(requestId: string): Promise<RegistroDetalleHistorialSolicitud[]>;

  // Catálogos auxiliares de validación
  /**
   * Busca sede en requests.repository.
   * @param siteId - Valor de siteId.
   */
  buscarSede(siteId: string): Promise<RegistroSedeCliente | null>;
  /**
   * Busca equipo en requests.repository.
   * @param assetId - Valor de assetId.
   */
  buscarEquipo(assetId: string): Promise<RegistroEquipo | null>;
  /**
   * Busca categoria en requests.repository.
   * @param categoryId - Valor de categoryId.
   */
  buscarCategoria(categoryId: number): Promise<RegistroCategoriaServicio | null>;
  /**
   * Busca tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  buscarTecnico(technicianId: string): Promise<RegistroTecnico | null>;
  /**
   * Obtiene id estado en requests.repository.
   * @param code - Valor de code.
   */
  obtenerIdEstado(code: EstadoSolicitud): Promise<number>;

  // Configuración de SLA
  /**
   * Obtiene feriados en requests.repository.
   */
  obtenerFeriados(): Promise<Set<string>>;
  /**
   * Obtiene horas sla en requests.repository.
   */
  obtenerHorasSla(): Promise<Partial<Record<Prioridad, number>>>;

  // Notificaciones transaccionales
  /**
   * Busca ids usuarios por roles en requests.repository.
   * @param roles - Valor de roles.
   */
  buscarIdsUsuariosPorRoles(roles: Rol[]): Promise<string[]>;
  /**
   * Obtiene usuario id tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  obtenerUsuarioIdTecnico(technicianId: string): Promise<string | null>;
  /**
   * Crea notificaciones en requests.repository.
   * @param inputs - Valor de inputs.
   */
  crearNotificaciones(inputs: EntradaNotificacionSolicitud[]): Promise<RegistroNotificacionSolicitud[]>;
}

/**
 * Constante STATUS_IDS de configuración de requests.repository.
 */
/**
 * Constante STATUS_IDS de configuración de requests.repository.
 */
const STATUS_IDS: Record<EstadoSolicitud, number> = {
  REGISTRADA: 1,
  APROBADA: 2,
  ASIGNADA: 3,
  EN_PROCESO: 4,
  PENDIENTE_INFO: 5,
  RESUELTA: 6,
  CERRADA: 7,
  CANCELADA: 8,
};

/**
 * Constante ESTADOS_CERRADOS de configuración de requests.repository.
 */
/**
 * Constante ESTADOS_CERRADOS de configuración de requests.repository.
 */
const ESTADOS_CERRADOS: readonly EstadoSolicitud[] = ['RESUELTA', 'CERRADA', 'CANCELADA'];
/**
 * Constante PRIORITY_ORDER de configuración de requests.repository.
 */
/**
 * Constante PRIORITY_ORDER de configuración de requests.repository.
 */
const PRIORITY_ORDER: Record<Prioridad, number> = {
  CRITICA: 0,
  ALTA: 1,
  MEDIA: 2,
  BAJA: 3,
};

/**
 * Define el tipo BaseDatosPrisma para requests.repository.
 */
type BaseDatosPrisma = PrismaClient | Prisma.TransactionClient;

/**
 * Define el tipo FilaSolicitud para requests.repository.
 */
type FilaSolicitud = Prisma.ServiceRequestGetPayload<{ include: { status: true } }>;

/**
 * Convierte una fila de base de datos en un registro del dominio.
 * @param row - Valor de row.
 */
function mapearSolicitud(row: FilaSolicitud): RegistroSolicitudServicio {
  return {
    id: row.id,
    code: row.code,
    clientId: row.clientId,
    siteId: row.siteId,
    assetId: row.assetId,
    categoryId: row.categoryId,
    priority: row.priority as Prioridad,
    status: row.status.code as EstadoSolicitud,
    statusId: row.statusId,
    description: row.description,
    resolution: row.resolution,
    cancellationReason: row.cancellationReason,
    createdBy: row.createdBy,
    assignedTechnicianId: row.assignedTechnicianId,
    dueAt: row.dueAt,
    slaPausedMinutes: row.slaPausedMinutes,
    pausedAt: row.pausedAt,
    approvedAt: row.approvedAt,
    assignedAt: row.assignedAt,
    startedAt: row.startedAt,
    resolvedAt: row.resolvedAt,
    closedAt: row.closedAt,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Convierte asignacion en requests.repository.
 * @param row - Valor de row.
 */
function mapearAsignacion(row: {
  id: string;
  requestId: string;
  technicianId: string;
  assignedBy: string;
  reason: string | null;
  status: string;
  assignedAt: Date;
  endedAt: Date | null;
}): RegistroAsignacionSolicitud {
  return {
    id: row.id,
    requestId: row.requestId,
    technicianId: row.technicianId,
    assignedBy: row.assignedBy,
    reason: row.reason,
    status: row.status as 'VIGENTE' | 'FINALIZADA',
    assignedAt: row.assignedAt,
    endedAt: row.endedAt,
  };
}

/**
 * Representa solicitudes prisma del módulo requests.repository.
 */
export class RepositorioSolicitudesPrisma implements IRepositorioSolicitudes {
  constructor(
    private readonly db: PrismaClient,
    private readonly tx?: Prisma.TransactionClient
  ) {}

  private get client(): BaseDatosPrisma {
    return this.tx ?? this.db;
  }

  /**
   * Realiza la operación transaction en requests.repository.
   * @param work - Valor de work.
   */
  public async transaction<T>(work: (repo: IRepositorioSolicitudes) => Promise<T>): Promise<T> {
    // Condición: this.tx.
    if (this.tx) {
      return work(new RepositorioSolicitudesPrisma(this.db, this.tx));
    }
    return this.db.$transaction((tx) => work(new RepositorioSolicitudesPrisma(this.db, tx)));
  }

  /**
   * Realiza la operación request row en requests.repository.
   * @param id - Valor de id.
   */
  private async findRequestRow(id: string): Promise<FilaSolicitud | null> {
    return this.client.serviceRequest.findUnique({
      where: { id },
      include: { status: true },
    });
  }

  /**
   * Registra solicitud en requests.repository.
   * @param data - Valor de data.
   */
  public async registrarSolicitud(data: Omit<RegistroSolicitudServicio, 'id'>): Promise<RegistroSolicitudServicio> {
    const created = await this.client.serviceRequest.create({
      data: {
        code: data.code,
        clientId: data.clientId,
        siteId: data.siteId,
        assetId: data.assetId ?? null,
        categoryId: data.categoryId,
        priority: data.priority,
        statusId: data.statusId,
        description: data.description,
        resolution: data.resolution ?? null,
        cancellationReason: data.cancellationReason ?? null,
        createdBy: data.createdBy,
        assignedTechnicianId: data.assignedTechnicianId ?? null,
        dueAt: data.dueAt,
        slaPausedMinutes: data.slaPausedMinutes,
        pausedAt: data.pausedAt ?? null,
        approvedAt: data.approvedAt ?? null,
        assignedAt: data.assignedAt ?? null,
        startedAt: data.startedAt ?? null,
        resolvedAt: data.resolvedAt ?? null,
        closedAt: data.closedAt ?? null,
        version: data.version,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      },
      include: { status: true },
    });
    return mapearSolicitud(created);
  }

  /**
   * Busca solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  public async buscarSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null> {
    const row = await this.findRequestRow(id);
    return row ? mapearSolicitud(row) : null;
  }

  /**
   * Realiza la operación solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  public async bloquearSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null> {
    await this.client.$queryRaw`SELECT id FROM service_requests WHERE id = ${id}::uuid FOR UPDATE`;
    return this.buscarSolicitudPorId(id);
  }

  /**
   * Actualiza solicitud en requests.repository.
   * @param id - Valor de id.
   * @param updates - Valor de updates.
   */
  public async actualizarSolicitud(
    id: string,
    updates: Partial<RegistroSolicitudServicio>
  ): Promise<RegistroSolicitudServicio> {
    const data: Record<string, unknown> = {};

    const scalarFields = [
      'clientId',
      'siteId',
      'assetId',
      'categoryId',
      'priority',
      'description',
      'resolution',
      'cancellationReason',
      'createdBy',
      'assignedTechnicianId',
      'dueAt',
      'slaPausedMinutes',
      'pausedAt',
      'approvedAt',
      'assignedAt',
      'startedAt',
      'resolvedAt',
      'closedAt',
      'version',
    ] as const;

    // Bucle: for (const field of scalarFields) { .
    for (const field of scalarFields) {
      // Condición: updates[field] !== undefined.
      if (updates[field] !== undefined) {
        data[field] = updates[field];
      }
    }

    // Condición: updates.statusId !== undefined.
    if (updates.statusId !== undefined) {
      data.statusId = updates.statusId;
    } else if (updates.status !== undefined) {
      data.statusId = STATUS_IDS[updates.status];
    }

    const updated = await this.client.serviceRequest.update({
      where: { id },
      data,
      include: { status: true },
    });
    return mapearSolicitud(updated);
  }

  /**
   * Lista solicitudes en requests.repository.
   * @param query - Valor de query.
   */
  public async listarSolicitudes(query: ConsultaListaSolicitudes): Promise<{ data: ElementoListaSolicitudes[]; total: number }> {
    const where: Prisma.ServiceRequestWhereInput = {};

    // Condición: query.clientId.
    if (query.clientId) where.clientId = query.clientId;
    // Condición: query.assignedTechnicianId.
    if (query.assignedTechnicianId) where.assignedTechnicianId = query.assignedTechnicianId;
    // Condición: query.priority.
    if (query.priority) where.priority = query.priority;
    // Condición: query.categoryId.
    if (query.categoryId) where.categoryId = query.categoryId;

    // Condición: query.status.
    if (query.status) {
      const statuses = Array.isArray(query.status) ? query.status : [query.status];
      where.status = { code: { in: statuses } };
    }

    // Condición: query.overdue.
    if (query.overdue) {
      where.dueAt = { lt: new Date() };
      where.status = {
        ...(where.status as object),
        code: { notIn: ['RESUELTA', 'CERRADA', 'CANCELADA'] },
      };
    }

    // Condición: query.search.
    if (query.search) {
      where.OR = [
        { code: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Condición: query.from || query.to.
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: query.from } : {}),
        ...(query.to ? { lte: query.to } : {}),
      };
    }

    const orderBy = this.construirOrden(query.sort);

    const [total, rows] = await Promise.all([
      this.client.serviceRequest.count({ where }),
      this.client.serviceRequest.findMany({
        where,
        include: {
          status: true,
          client: { select: { id: true, businessName: true } },
          site: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          assignedTechnician: {
            select: { id: true, user: { select: { fullName: true } } },
          },
        },
        orderBy,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    const now = new Date();
    return {
      total,
      data: rows.map((row) => {
        const item = mapearSolicitud(row);
        return {
          ...item,
          client: row.client,
          site: row.site,
          category: row.category,
          assignedTechnician: row.assignedTechnician
            ? { id: row.assignedTechnician.id, fullName: row.assignedTechnician.user.fullName }
            : null,
          isOverdue: this.estaVencida(item, now),
        };
      }),
    };
  }

  /**
   * Obtiene detalle solicitud en requests.repository.
   * @param id - Valor de id.
   */
  public async obtenerDetalleSolicitud(id: string): Promise<RegistroDetalleSolicitud | null> {
    const row = await this.client.serviceRequest.findUnique({
      where: { id },
      include: {
        status: true,
        client: { select: { id: true, businessName: true } },
        site: { select: { id: true, name: true, address: true } },
        asset: { select: { id: true, code: true, name: true } },
        category: { select: { id: true, name: true, specialtyId: true } },
        assignedTechnician: {
          select: {
            id: true,
            employeeCode: true,
            user: { select: { fullName: true } },
          },
        },
        assignments: {
          where: { status: 'VIGENTE' },
          take: 1,
        },
        history: {
          include: {
            actor: {
              include: { role: { select: { code: true } } },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        attachments: { orderBy: { createdAt: 'asc' } },
      },
    });

    // Condición: !row.
    if (!row) return null;

    const item = mapearSolicitud(row);
    return {
      ...item,
      client: row.client,
      site: row.site,
      asset: row.asset,
      category: row.category,
      assignedTechnician: row.assignedTechnician
        ? {
            id: row.assignedTechnician.id,
            fullName: row.assignedTechnician.user.fullName,
            employeeCode: row.assignedTechnician.employeeCode,
          }
        : null,
      currentAssignment: row.assignments[0] ? mapearAsignacion(row.assignments[0]) : null,
      history: row.history.map((event) => ({
        id: Number(event.id),
        requestId: event.requestId,
        actorId: event.actorId,
        action: event.action as RegistroHistorialSolicitud['action'],
        fromStatus: event.fromStatus as EstadoSolicitud | null,
        toStatus: event.toStatus as EstadoSolicitud | null,
        comment: event.comment,
        metadata: event.metadata as Record<string, unknown> | null,
        createdAt: event.createdAt,
        actor: event.actor
          ? {
              id: event.actor.id,
              fullName: event.actor.fullName,
              role: event.actor.role.code as Rol,
            }
          : null,
      })),
      attachments: row.attachments.map((attachment) => ({
        id: attachment.id,
        requestId: attachment.requestId,
        uploadedBy: attachment.uploadedBy,
        fileName: attachment.fileName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        createdAt: attachment.createdAt,
      })),
      isOverdue: this.estaVencida(item, new Date()),
    };
  }

  /**
   * Obtiene siguiente codigo en requests.repository.
   * @param period - Valor de period.
   */
  public async obtenerSiguienteCodigo(period: string): Promise<string> {
    const sequence = await this.client.requestCodeSequence.upsert({
      where: { period },
      create: { period, lastValue: 1 },
      update: { lastValue: { increment: 1 } },
    });
    return `SOL-${period}-${String(sequence.lastValue).padStart(5, '0')}`;
  }

  /**
   * Crea asignacion en requests.repository.
   * @param assignment - Valor de assignment.
   */
  public async crearAsignacion(
    assignment: Omit<RegistroAsignacionSolicitud, 'id'>
  ): Promise<RegistroAsignacionSolicitud> {
    const created = await this.client.requestAssignment.create({
      data: {
        requestId: assignment.requestId,
        technicianId: assignment.technicianId,
        assignedBy: assignment.assignedBy,
        reason: assignment.reason ?? null,
        status: assignment.status,
        assignedAt: assignment.assignedAt,
        endedAt: assignment.endedAt ?? null,
      },
    });
    return mapearAsignacion(created);
  }

  /**
   * Busca asignacion activa en requests.repository.
   * @param requestId - Valor de requestId.
   */
  public async buscarAsignacionActiva(requestId: string): Promise<RegistroAsignacionSolicitud | null> {
    const assignment = await this.client.requestAssignment.findFirst({
      where: { requestId, status: 'VIGENTE' },
    });
    return assignment ? mapearAsignacion(assignment) : null;
  }

  /**
   * Cierra asignacion en requests.repository.
   * @param assignmentId - Valor de assignmentId.
   * @param endedAt - Valor de endedAt.
   */
  public async cerrarAsignacion(assignmentId: string, endedAt: Date): Promise<void> {
    await this.client.requestAssignment.update({
      where: { id: assignmentId },
      data: { status: 'FINALIZADA', endedAt },
    });
  }

  /**
   * Cuenta asignaciones activas tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async contarAsignacionesActivasTecnico(technicianId: string): Promise<number> {
    return this.client.requestAssignment.count({
      where: {
        technicianId,
        status: 'VIGENTE',
        request: {
          status: { code: { notIn: ['RESUELTA', 'CERRADA', 'CANCELADA'] } },
        },
      },
    });
  }

  /**
   * Crea historial en requests.repository.
   * @param event - Valor de event.
   */
  public async crearHistorial(
    event: Omit<RegistroHistorialSolicitud, 'id'>
  ): Promise<RegistroHistorialSolicitud> {
    const created = await this.client.requestHistory.create({
      data: {
        requestId: event.requestId,
        actorId: event.actorId ?? null,
        action: event.action,
        fromStatus: event.fromStatus ?? null,
        toStatus: event.toStatus ?? null,
        comment: event.comment ?? null,
        metadata: (event.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        createdAt: event.createdAt,
      },
    });
    return {
      id: Number(created.id),
      requestId: created.requestId,
      actorId: created.actorId,
      action: created.action as RegistroHistorialSolicitud['action'],
      fromStatus: created.fromStatus as EstadoSolicitud | null,
      toStatus: created.toStatus as EstadoSolicitud | null,
      comment: created.comment,
      metadata: created.metadata as Record<string, unknown> | null,
      createdAt: created.createdAt,
    };
  }

  /**
   * Lista historial en requests.repository.
   * @param requestId - Valor de requestId.
   */
  public async listarHistorial(requestId: string): Promise<RegistroDetalleHistorialSolicitud[]> {
    const rows = await this.client.requestHistory.findMany({
      where: { requestId },
      include: {
        actor: { include: { role: { select: { code: true } } } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((event) => ({
      id: Number(event.id),
      requestId: event.requestId,
      actorId: event.actorId,
      action: event.action as RegistroHistorialSolicitud['action'],
      fromStatus: event.fromStatus as EstadoSolicitud | null,
      toStatus: event.toStatus as EstadoSolicitud | null,
      comment: event.comment,
      metadata: event.metadata as Record<string, unknown> | null,
      createdAt: event.createdAt,
      actor: event.actor
        ? {
            id: event.actor.id,
            fullName: event.actor.fullName,
            role: event.actor.role.code as Rol,
          }
        : null,
    }));
  }

  /**
   * Busca sede en requests.repository.
   * @param siteId - Valor de siteId.
   */
  public async buscarSede(siteId: string): Promise<RegistroSedeCliente | null> {
    const site = await this.client.clientSite.findUnique({ where: { id: siteId } });
    // Condición: !site.
    if (!site) return null;
    return {
      id: site.id,
      clientId: site.clientId,
      name: site.name,
      status: site.status as RegistroSedeCliente['status'],
    };
  }

  /**
   * Busca equipo en requests.repository.
   * @param assetId - Valor de assetId.
   */
  public async buscarEquipo(assetId: string): Promise<RegistroEquipo | null> {
    const asset = await this.client.asset.findUnique({ where: { id: assetId } });
    // Condición: !asset.
    if (!asset) return null;
    return {
      id: asset.id,
      siteId: asset.siteId,
      code: asset.code,
      name: asset.name,
      status: asset.status as RegistroEquipo['status'],
    };
  }

  /**
   * Busca categoria en requests.repository.
   * @param categoryId - Valor de categoryId.
   */
  public async buscarCategoria(categoryId: number): Promise<RegistroCategoriaServicio | null> {
    const category = await this.client.serviceCategory.findUnique({ where: { id: categoryId } });
    // Condición: !category.
    if (!category) return null;
    return {
      id: category.id,
      code: category.code,
      name: category.name,
      specialtyId: category.specialtyId,
      defaultPriority: category.defaultPriority as Prioridad,
      status: category.status as RegistroCategoriaServicio['status'],
    };
  }

  /**
   * Busca tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async buscarTecnico(technicianId: string): Promise<RegistroTecnico | null> {
    const technician = await this.client.technician.findUnique({
      where: { id: technicianId },
      include: {
        user: { select: { id: true, fullName: true, status: true } },
        specialties: { select: { specialtyId: true } },
      },
    });
    // Condición: !technician.
    if (!technician) return null;
    return {
      id: technician.id,
      userId: technician.userId,
      employeeCode: technician.employeeCode,
      fullName: technician.user.fullName,
      userStatus: technician.user.status as RegistroTecnico['userStatus'],
      availability: technician.availability as RegistroTecnico['availability'],
      maxConcurrentLoad: technician.maxConcurrentLoad,
      specialtyIds: technician.specialties.map((item) => item.specialtyId),
    };
  }

  /**
   * Obtiene id estado en requests.repository.
   * @param code - Valor de code.
   */
  public async obtenerIdEstado(code: EstadoSolicitud): Promise<number> {
    const status = await this.client.requestStatus.findUnique({ where: { code } });
    // Condición: !status.
    if (!status) throw new Error(`Estado desconocido: ${code}`);
    return status.id;
  }

  /**
   * Obtiene feriados en requests.repository.
   */
  public async obtenerFeriados(): Promise<Set<string>> {
    const rows = await this.client.holiday.findMany({ select: { date: true } });
    return new Set(rows.map((row) => row.date.toISOString().slice(0, 10)));
  }

  /**
   * Obtiene horas sla en requests.repository.
   */
  public async obtenerHorasSla(): Promise<Partial<Record<Prioridad, number>>> {
    const rows = await this.client.systemParameter.findMany({
      where: { key: { in: ['sla.critica.hours', 'sla.alta.hours', 'sla.media.hours', 'sla.baja.hours'] } },
    });

    const map: Partial<Record<Prioridad, number>> = {};
    const keys: Record<string, Prioridad> = {
      'sla.critica.hours': 'CRITICA',
      'sla.alta.hours': 'ALTA',
      'sla.media.hours': 'MEDIA',
      'sla.baja.hours': 'BAJA',
    };

    // Bucle: for (const row of rows) { .
    for (const row of rows) {
      const priority = keys[row.key];
      const value = typeof row.value === 'number' ? row.value : Number(row.value);
      // Condición: priority && Number.isFinite(value) && value > 0.
      if (priority && Number.isFinite(value) && value > 0) {
        map[priority] = value;
      }
    }
    return map;
  }

  /**
   * Busca ids usuarios por roles en requests.repository.
   * @param roles - Valor de roles.
   */
  public async buscarIdsUsuariosPorRoles(roles: Rol[]): Promise<string[]> {
    const users = await this.client.user.findMany({
      where: {
        status: 'ACTIVO',
        role: { code: { in: roles } },
      },
      select: { id: true },
    });
    return users.map((user) => user.id);
  }

  /**
   * Obtiene usuario id tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async obtenerUsuarioIdTecnico(technicianId: string): Promise<string | null> {
    const technician = await this.client.technician.findUnique({
      where: { id: technicianId },
      select: { userId: true },
    });
    return technician?.userId ?? null;
  }

  /**
   * Crea notificaciones en requests.repository.
   * @param inputs - Valor de inputs.
   */
  public async crearNotificaciones(
    inputs: EntradaNotificacionSolicitud[]
  ): Promise<RegistroNotificacionSolicitud[]> {
    // Condición: inputs.length === 0.
    if (inputs.length === 0) return [];

    const created = await this.client.notification.createManyAndReturn({
      data: inputs.map((input) => ({
        userId: input.userId,
        requestId: input.requestId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
      })),
    });

    return created.map((row) => ({
      id: row.id,
      userId: row.userId,
      requestId: row.requestId,
      type: row.type as TipoNotificacion,
      title: row.title,
      body: row.body,
      readAt: row.readAt,
      createdAt: row.createdAt,
    }));
  }

  /**
   * Construye orden en requests.repository.
   * @param sort - Valor de sort.
   */
  private construirOrden(sort?: OrdenSolicitud): Prisma.ServiceRequestOrderByWithRelationInput {
    // Selección según sort.
    switch (sort) {
      case 'dueAt':
        return { dueAt: 'asc' };
      case '-dueAt':
        return { dueAt: 'desc' };
      case 'priority':
        return { priority: 'asc' };
      case '-priority':
        return { priority: 'desc' };
      case 'status':
        return { status: { sortOrder: 'asc' } };
      case '-status':
        return { status: { sortOrder: 'desc' } };
      case 'createdAt':
        return { createdAt: 'asc' };
      case '-createdAt':
      default:
        return { createdAt: 'desc' };
    }
  }

  /**
   * Indica si una solicitud superó su SLA teniendo en cuenta su estado.
   * @param request - Valor de request.
   * @param now - Valor de now.
   */
  private estaVencida(request: RegistroSolicitudServicio, now: Date): boolean {
    // Condición: ESTADOS_CERRADOS.includes(request.status).
    if (ESTADOS_CERRADOS.includes(request.status)) return false;
    return now.getTime() > request.dueAt.getTime();
  }
}

/**
 * Describe la estructura de memoria usada en requests.repository.
 */
interface UsuarioMemoria {
  id: string;
  fullName: string;
  role: Rol;
  status: 'ACTIVO' | 'INACTIVO';
}

/**
 * Representa solicitudes memoria del módulo requests.repository.
 */
export class RepositorioSolicitudesMemoria implements IRepositorioSolicitudes {
  private requests: Map<string, RegistroSolicitudServicio> = new Map();
  private assignments: Map<string, RegistroAsignacionSolicitud> = new Map();
  private history: RegistroHistorialSolicitud[] = [];
  private notifications: RegistroNotificacionSolicitud[] = [];
  private sequences: Map<string, number> = new Map();

  private sites: Map<string, RegistroSedeCliente> = new Map();
  private assets: Map<string, RegistroEquipo> = new Map();
  private categories: Map<number, RegistroCategoriaServicio> = new Map();
  private technicians: Map<string, RegistroTecnico> = new Map();
  private users: Map<string, UsuarioMemoria> = new Map();

  private holidays: Set<string> = new Set();
  private slaHours: Partial<Record<Prioridad, number>> = {};

  constructor() {
    this.initDefaultCatalogs();
  }

  /**
   * Realiza la operación default catalogs en requests.repository.
   */
  private initDefaultCatalogs() {
    this.sites.set('site-001', {
      id: 'site-001',
      clientId: 'cli-001',
      name: 'Matriz Centro',
      status: 'ACTIVA',
    });
    this.assets.set('asset-001', {
      id: 'asset-001',
      siteId: 'site-001',
      code: 'SRV-01',
      name: 'Servidor Principal',
      status: 'OPERATIVO',
    });
    this.categories.set(1, {
      id: 1,
      code: 'FALLA_CONECTIVIDAD',
      name: 'Falla de Conectividad',
      specialtyId: 1,
      defaultPriority: 'ALTA',
      status: 'ACTIVA',
    });
    this.categories.set(3, {
      id: 3,
      code: 'CAIDA_SERVIDOR',
      name: 'Caída de Servidor Físico',
      specialtyId: 3,
      defaultPriority: 'CRITICA',
      status: 'ACTIVA',
    });
    this.technicians.set('tec-001', {
      id: 'tec-001',
      userId: 'usr-tec-1',
      employeeCode: 'TEC-001',
      fullName: 'Luis Vera',
      userStatus: 'ACTIVO',
      availability: 'DISPONIBLE',
      maxConcurrentLoad: 5,
      specialtyIds: [1, 3],
    });
    this.users.set('usr-admin', {
      id: 'usr-admin',
      fullName: 'Administrador General',
      role: 'ADMIN',
      status: 'ACTIVO',
    });
    this.users.set('usr-coord', {
      id: 'usr-coord',
      fullName: 'Ana Torres',
      role: 'COORDINADOR',
      status: 'ACTIVO',
    });
    this.users.set('usr-tec-1', {
      id: 'usr-tec-1',
      fullName: 'Luis Vera',
      role: 'TECNICO',
      status: 'ACTIVO',
    });
  }

  /**
   * Realiza la operación transaction en requests.repository.
   * @param work - Valor de work.
   */
  public async transaction<T>(work: (repo: IRepositorioSolicitudes) => Promise<T>): Promise<T> {
    return work(this);
  }

  /**
   * Registra solicitud en requests.repository.
   * @param data - Valor de data.
   */
  public async registrarSolicitud(data: Omit<RegistroSolicitudServicio, 'id'>): Promise<RegistroSolicitudServicio> {
    const id = `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const record: RegistroSolicitudServicio = { ...data, id };
    this.requests.set(id, record);
    return { ...record };
  }

  /**
   * Busca solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  public async buscarSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null> {
    const request = this.requests.get(id);
    return request ? { ...request } : null;
  }

  /**
   * Realiza la operación solicitud por id en requests.repository.
   * @param id - Valor de id.
   */
  public async bloquearSolicitudPorId(id: string): Promise<RegistroSolicitudServicio | null> {
    return this.buscarSolicitudPorId(id);
  }

  /**
   * Actualiza solicitud en requests.repository.
   * @param id - Valor de id.
   * @param updates - Valor de updates.
   */
  public async actualizarSolicitud(
    id: string,
    updates: Partial<RegistroSolicitudServicio>
  ): Promise<RegistroSolicitudServicio> {
    const current = this.requests.get(id);
    // Condición: !current.
    if (!current) throw new Error('Request not found');
    const updated = { ...current, ...updates, updatedAt: new Date() };
    this.requests.set(id, updated);
    return { ...updated };
  }

  /**
   * Lista solicitudes en requests.repository.
   * @param query - Valor de query.
   */
  public async listarSolicitudes(query: ConsultaListaSolicitudes): Promise<{ data: ElementoListaSolicitudes[]; total: number }> {
    let list = Array.from(this.requests.values());

    // Condición: query.clientId.
    if (query.clientId) list = list.filter((request) => request.clientId === query.clientId);
    // Condición: query.assignedTechnicianId.
    if (query.assignedTechnicianId) {
      list = list.filter((request) => request.assignedTechnicianId === query.assignedTechnicianId);
    }
    // Condición: query.priority.
    if (query.priority) list = list.filter((request) => request.priority === query.priority);
    // Condición: query.categoryId.
    if (query.categoryId) list = list.filter((request) => request.categoryId === query.categoryId);

    // Condición: query.status.
    if (query.status) {
      const statuses = Array.isArray(query.status) ? query.status : [query.status];
      list = list.filter((request) => statuses.includes(request.status));
    }

    // Condición: query.search.
    if (query.search) {
      const term = query.search.toLowerCase();
      list = list.filter(
        (request) =>
          request.code.toLowerCase().includes(term) ||
          request.description.toLowerCase().includes(term)
      );
    }

    // Condición: query.from.
    if (query.from) list = list.filter((request) => request.createdAt >= query.from!);
    // Condición: query.to.
    if (query.to) list = list.filter((request) => request.createdAt <= query.to!);
    // Condición: query.overdue.
    if (query.overdue) {
      const now = new Date();
      list = list.filter((request) => this.estaVencida(request, now));
    }

    list.sort((a, b) => this.compare(a, b, query.sort));

    const total = list.length;
    const start = (query.page - 1) * query.pageSize;
    const page = list.slice(start, start + query.pageSize);
    const now = new Date();

    return {
      total,
      data: page.map((request) => this.aElementoLista(request, now)),
    };
  }

  /**
   * Obtiene detalle solicitud en requests.repository.
   * @param id - Valor de id.
   */
  public async obtenerDetalleSolicitud(id: string): Promise<RegistroDetalleSolicitud | null> {
    const request = this.requests.get(id);
    // Condición: !request.
    if (!request) return null;

    const site = this.sites.get(request.siteId);
    const asset = request.assetId ? this.assets.get(request.assetId) : null;
    const category = this.categories.get(request.categoryId);
    const technician = request.assignedTechnicianId
      ? this.technicians.get(request.assignedTechnicianId)
      : null;
    const currentAssignment = Array.from(this.assignments.values()).find(
      (assignment) => assignment.requestId === id && assignment.status === 'VIGENTE'
    );

    return {
      ...request,
      client: { id: request.clientId, businessName: `Cliente ${request.clientId}` },
      site: site ? { id: site.id, name: site.name, address: site.name } : {
        id: request.siteId,
        name: request.siteId,
        address: '',
      },
      asset: asset ?? null,
      category: category
        ? { id: category.id, name: category.name, specialtyId: category.specialtyId }
        : { id: request.categoryId, name: `Categoría ${request.categoryId}`, specialtyId: 0 },
      assignedTechnician: technician
        ? {
            id: technician.id,
            fullName: technician.fullName,
            employeeCode: technician.employeeCode,
          }
        : null,
      currentAssignment: currentAssignment ? { ...currentAssignment } : null,
      history: await this.listarHistorial(id),
      attachments: [],
      isOverdue: this.estaVencida(request, new Date()),
    };
  }

  /**
   * Obtiene siguiente codigo en requests.repository.
   * @param period - Valor de period.
   */
  public async obtenerSiguienteCodigo(period: string): Promise<string> {
    const current = this.sequences.get(period) ?? 0;
    const nextVal = current + 1;
    this.sequences.set(period, nextVal);
    return `SOL-${period}-${String(nextVal).padStart(5, '0')}`;
  }

  /**
   * Crea asignacion en requests.repository.
   * @param assignment - Valor de assignment.
   */
  public async crearAsignacion(
    assignment: Omit<RegistroAsignacionSolicitud, 'id'>
  ): Promise<RegistroAsignacionSolicitud> {
    const id = `asg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const record: RegistroAsignacionSolicitud = { ...assignment, id };
    this.assignments.set(id, record);
    return { ...record };
  }

  /**
   * Busca asignacion activa en requests.repository.
   * @param requestId - Valor de requestId.
   */
  public async buscarAsignacionActiva(requestId: string): Promise<RegistroAsignacionSolicitud | null> {
    // Bucle: for (const assignment of this.assignments.values()) { .
    for (const assignment of this.assignments.values()) {
      // Condición: assignment.requestId === requestId && assignment.status === 'VIGENTE'.
      if (assignment.requestId === requestId && assignment.status === 'VIGENTE') {
        return { ...assignment };
      }
    }
    return null;
  }

  /**
   * Cierra asignacion en requests.repository.
   * @param assignmentId - Valor de assignmentId.
   * @param endedAt - Valor de endedAt.
   */
  public async cerrarAsignacion(assignmentId: string, endedAt: Date): Promise<void> {
    const assignment = this.assignments.get(assignmentId);
    // Condición: assignment.
    if (assignment) {
      assignment.status = 'FINALIZADA';
      assignment.endedAt = endedAt;
    }
  }

  /**
   * Cuenta asignaciones activas tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async contarAsignacionesActivasTecnico(technicianId: string): Promise<number> {
    let count = 0;
    // Bucle: for (const assignment of this.assignments.values()) { .
    for (const assignment of this.assignments.values()) {
      // Condición: assignment.technicianId !== technicianId || assignment.status !== 'VIGENTE'.
      if (assignment.technicianId !== technicianId || assignment.status !== 'VIGENTE') continue;
      const request = this.requests.get(assignment.requestId);
      // Condición: request && !ESTADOS_CERRADOS.includes(request.status).
      if (request && !ESTADOS_CERRADOS.includes(request.status)) count++;
    }
    return count;
  }

  /**
   * Crea historial en requests.repository.
   * @param event - Valor de event.
   */
  public async crearHistorial(
    event: Omit<RegistroHistorialSolicitud, 'id'>
  ): Promise<RegistroHistorialSolicitud> {
    const id = this.history.length + 1;
    const record: RegistroHistorialSolicitud = { ...event, id };
    this.history.push(record);
    return { ...record };
  }

  /**
   * Lista historial en requests.repository.
   * @param requestId - Valor de requestId.
   */
  public async listarHistorial(requestId: string): Promise<RegistroDetalleHistorialSolicitud[]> {
    return this.history
      .filter((event) => event.requestId === requestId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((event) => {
        const actor = event.actorId ? this.users.get(event.actorId) : null;
        return {
          ...event,
          actor: actor
            ? { id: actor.id, fullName: actor.fullName, role: actor.role }
            : null,
        };
      });
  }

  /**
   * Busca sede en requests.repository.
   * @param siteId - Valor de siteId.
   */
  public async buscarSede(siteId: string): Promise<RegistroSedeCliente | null> {
    return this.sites.get(siteId) ?? null;
  }

  /**
   * Busca equipo en requests.repository.
   * @param assetId - Valor de assetId.
   */
  public async buscarEquipo(assetId: string): Promise<RegistroEquipo | null> {
    return this.assets.get(assetId) ?? null;
  }

  /**
   * Busca categoria en requests.repository.
   * @param categoryId - Valor de categoryId.
   */
  public async buscarCategoria(categoryId: number): Promise<RegistroCategoriaServicio | null> {
    return this.categories.get(categoryId) ?? null;
  }

  /**
   * Busca tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async buscarTecnico(technicianId: string): Promise<RegistroTecnico | null> {
    return this.technicians.get(technicianId) ?? null;
  }

  /**
   * Obtiene id estado en requests.repository.
   * @param code - Valor de code.
   */
  public async obtenerIdEstado(code: EstadoSolicitud): Promise<number> {
    return STATUS_IDS[code];
  }

  /**
   * Obtiene feriados en requests.repository.
   */
  public async obtenerFeriados(): Promise<Set<string>> {
    return new Set(this.holidays);
  }

  /**
   * Obtiene horas sla en requests.repository.
   */
  public async obtenerHorasSla(): Promise<Partial<Record<Prioridad, number>>> {
    return { ...this.slaHours };
  }

  /**
   * Busca ids usuarios por roles en requests.repository.
   * @param roles - Valor de roles.
   */
  public async buscarIdsUsuariosPorRoles(roles: Rol[]): Promise<string[]> {
    return Array.from(this.users.values())
      .filter((user) => user.status === 'ACTIVO' && roles.includes(user.role))
      .map((user) => user.id);
  }

  /**
   * Obtiene usuario id tecnico en requests.repository.
   * @param technicianId - Valor de technicianId.
   */
  public async obtenerUsuarioIdTecnico(technicianId: string): Promise<string | null> {
    return this.technicians.get(technicianId)?.userId ?? null;
  }

  /**
   * Crea notificaciones en requests.repository.
   * @param inputs - Valor de inputs.
   */
  public async crearNotificaciones(
    inputs: EntradaNotificacionSolicitud[]
  ): Promise<RegistroNotificacionSolicitud[]> {
    return inputs.map((input) => {
      const record: RegistroNotificacionSolicitud = {
        ...input,
        id: `ntf-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        readAt: null,
        createdAt: new Date(),
      };
      this.notifications.push(record);
      return { ...record };
    });
  }

  /**
   * Realiza la operación elemento lista en requests.repository.
   * @param request - Valor de request.
   * @param now - Valor de now.
   */
  private aElementoLista(request: RegistroSolicitudServicio, now: Date): ElementoListaSolicitudes {
    const site = this.sites.get(request.siteId);
    const category = this.categories.get(request.categoryId);
    const technician = request.assignedTechnicianId
      ? this.technicians.get(request.assignedTechnicianId)
      : null;

    return {
      ...request,
      client: { id: request.clientId, businessName: `Cliente ${request.clientId}` },
      site: { id: request.siteId, name: site?.name ?? request.siteId },
      category: {
        id: request.categoryId,
        name: category?.name ?? `Categoría ${request.categoryId}`,
      },
      assignedTechnician: technician
        ? { id: technician.id, fullName: technician.fullName }
        : null,
      isOverdue: this.estaVencida(request, now),
    };
  }

  /**
   * Realiza la operación compare en requests.repository.
   * @param a - Valor de a.
   * @param b - Valor de b.
   * @param sort - Valor de sort.
   */
  private compare(a: RegistroSolicitudServicio, b: RegistroSolicitudServicio, sort?: OrdenSolicitud): number {
    const direction = sort?.startsWith('-') ? -1 : 1;
    const field = (sort ?? '-createdAt').replace(/^-/, '');

    // Condición: field === 'priority'.
    if (field === 'priority') {
      return (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) * direction;
    }
    // Condición: field === 'dueAt'.
    if (field === 'dueAt') {
      return (a.dueAt.getTime() - b.dueAt.getTime()) * direction;
    }
    // Condición: field === 'status'.
    if (field === 'status') {
      return (STATUS_IDS[a.status] - STATUS_IDS[b.status]) * direction;
    }
    return (a.createdAt.getTime() - b.createdAt.getTime()) * direction;
  }

  /**
   * Indica si una solicitud superó su SLA teniendo en cuenta su estado.
   * @param request - Valor de request.
   * @param now - Valor de now.
   */
  private estaVencida(request: RegistroSolicitudServicio, now: Date): boolean {
    // Condición: ESTADOS_CERRADOS.includes(request.status).
    if (ESTADOS_CERRADOS.includes(request.status)) return false;
    return now.getTime() > request.dueAt.getTime();
  }
}
