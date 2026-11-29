import type {
  Prioridad,
  EstadoSolicitud,
  Rol,
  ElementoCargaTecnico,
} from '@servigest/shared';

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

export interface Especialidad {
  id: number;
  code: string;
  name: string;
  description: string | null;
  status: 'ACTIVA' | 'INACTIVA';
}

export interface CategoriaServicio {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  specialty?: { id: number; code: string; name: string } | null;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

export interface ParametroSistema {
  key: string;
  value: unknown;
  description: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

export interface Feriado {
  date: string;
  name: string;
}

export interface CatalogoEstado {
  id: number;
  code: EstadoSolicitud;
  name: string;
  isTerminal: boolean;
  sortOrder: number;
}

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

export interface Adjunto {
  id: string;
  requestId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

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

export interface MetaLista {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  cantidadNoLeidas?: number;
}

export interface RespuestaLista<T> {
  data: T[];
  meta: MetaLista;
}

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
