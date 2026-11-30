/**
 * apps/web/src/lib/types.ts
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type {
  Prioridad,
  EstadoSolicitud,
  Rol,
  ElementoCargaTecnico,
} from '@servigest/shared';

/**
 * Describe la estructura de Usuario usada en types.
 */
export interface Usuario {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Rol;
  clientId: string | null;
  status?: 'ACTIVO' | 'INACTIVO';
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

/**
 * Describe la estructura de Cliente usada en types.
 */
export interface Cliente {
  id: string;
  ruc: string;
  businessName: string;
  tradeName: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  status: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
  updatedAt: string;
  sites?: Sede[];
}

/**
 * Describe la estructura de Sede usada en types.
 */
export interface Sede {
  id: string;
  clientId: string;
  name: string;
  address: string;
  city: string;
  contactName: string | null;
  contactPhone: string | null;
  status: 'ACTIVA' | 'INACTIVA';
  createdAt: string;
  updatedAt: string;
}

/**
 * Describe la estructura de Equipo usada en types.
 */
export interface Equipo {
  id: string;
  siteId: string;
  code: string;
  name: string;
  assetType: string | null;
  serialNumber: string | null;
  status: 'OPERATIVO' | 'FUERA_SERVICIO';
  createdAt: string;
  updatedAt: string;
}

/**
 * Describe la estructura de Tecnico usada en types.
 */
export interface Tecnico {
  id: string;
  userId: string;
  employeeCode: string;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  activeLoad: number;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: Rol;
    status: 'ACTIVO' | 'INACTIVO';
  };
  specialties: Array<{
    specialtyId: number;
    code: string;
    name: string;
    level: 'BASICO' | 'INTERMEDIO' | 'AVANZADO';
  }>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Describe la estructura de Especialidad usada en types.
 */
export interface Especialidad {
  id: number;
  code: string;
  name: string;
  description: string | null;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de servicio usada en types.
 */
export interface CategoriaServicio {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  specialty?: { id: number; code: string; name: string } | null;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de sistema usada en types.
 */
export interface ParametroSistema {
  key: string;
  value: unknown;
  description: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

/**
 * Describe la estructura de Feriado usada en types.
 */
export interface Feriado {
  date: string;
  name: string;
}

/**
 * Describe la estructura de estado usada en types.
 */
export interface CatalogoEstado {
  id: number;
  code: EstadoSolicitud;
  name: string;
  isTerminal: boolean;
  sortOrder: number;
}

/**
 * Describe la estructura de solicitud usada en types.
 */
export interface ResumenSolicitud {
  id: string;
  code: string;
  clientId: string;
  siteId: string;
  assetId: string | null;
  categoryId: number;
  priority: Prioridad;
  status: EstadoSolicitud;
  statusId: number;
  description: string;
  resolution: string | null;
  cancellationReason: string | null;
  createdBy: string;
  assignedTechnicianId: string | null;
  dueAt: string;
  slaPausedMinutes: number;
  pausedAt: string | null;
  approvedAt: string | null;
  assignedAt: string | null;
  startedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  client?: { id: string; businessName: string };
  site?: { id: string; name: string; address: string };
  category?: { id: number; name: string; specialtyId: number };
  assignedTechnician?: { id: string; fullName: string } | null;
  isOverdue: boolean;
}

/**
 * Describe la estructura de historial usada en types.
 */
export interface EventoHistorial {
  id: number;
  requestId: string;
  actorId: string | null;
  action: string;
  fromStatus: EstadoSolicitud | null;
  toStatus: EstadoSolicitud | null;
  comment: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; fullName: string; role: Rol } | null;
}

/**
 * Describe la estructura de Adjunto usada en types.
 */
export interface Adjunto {
  id: string;
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/**
 * Describe la estructura de solicitud usada en types.
 */
export interface DetalleSolicitud extends ResumenSolicitud {
  asset?: { id: string; code: string; name: string } | null;
  assignedTechnician?: {
    id: string;
    fullName: string;
    employeeCode: string;
  } | null;
  currentAssignment: {
    id: string;
    requestId: string;
    technicianId: string;
    assignedBy: string;
    reason: string | null;
    status: string;
    assignedAt: string;
    endedAt: string | null;
  } | null;
  history: EventoHistorial[];
  attachments: Adjunto[];
}

/**
 * Describe la estructura de lista usada en types.
 */
export interface MetaLista {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  unreadCount?: number;
}

/**
 * Describe la estructura de lista usada en types.
 */
export interface RespuestaLista<T> {
  data: T[];
  meta: MetaLista;
}

/**
 * Describe la estructura de notificacion usada en types.
 */
export interface ElementoNotificacion {
  id: string;
  type: string;
  title: string;
  body: string;
  requestId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export type { ElementoCargaTecnico };
