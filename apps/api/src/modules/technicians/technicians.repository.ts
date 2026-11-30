/**
 * apps/api/src/modules/technicians/technicians.repository.ts
 * implementa el módulo technicians (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Prisma, PrismaClient } from '@prisma/client';
import type {
  FiltroListaTecnicos,
  EspecialidadTecnicoDto,
  ActualizarTecnicoDto,
} from '@servigest/shared';
import type { Rol } from '@servigest/shared';
import type {
  EntradaCrearTecnico,
  IRepositorioTecnicos,
  ResultadoListaTecnicos,
  RegistroTecnico,
  RegistroEspecialidadTecnico,
  RegistroUsuarioTecnico,
} from './technicians.service.ts';

/**
 * Constante TECHNICIAN_INCLUDE de configuración de technicians.repository.
 */
/**
 * Constante TECHNICIAN_INCLUDE de configuración de technicians.repository.
 */
const TECHNICIAN_INCLUDE = {
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      status: true,
      role: { select: { code: true } },
    },
  },
  specialties: {
    include: {
      specialty: { select: { code: true, name: true } },
    },
  },
  assignments: {
    where: { status: 'VIGENTE' },
    select: { id: true },
  },
} as const;

/**
 * Define el tipo FilaTecnico para technicians.repository.
 */
type FilaTecnico = {
  id: string;
  userId: string;
  employeeCode: string;
  availability: string;
  maxConcurrentLoad: number;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    fullName: string;
    email: string;
    status: string;
    role: { code: string };
  };
  specialties: Array<{
    specialtyId: number;
    level: string;
    specialty: { code: string; name: string };
  }>;
  assignments: Array<{ id: string }>;
};

/**
 * Convierte tecnico en technicians.repository.
 * @param row - Valor de row.
 */
function mapearTecnico(row: FilaTecnico): RegistroTecnico {
  return {
    id: row.id,
    userId: row.userId,
    employeeCode: row.employeeCode,
    availability: row.availability === 'DISPONIBLE' ? 'DISPONIBLE' : 'NO_DISPONIBLE',
    maxConcurrentLoad: row.maxConcurrentLoad,
    user: {
      id: row.user.id,
      fullName: row.user.fullName,
      email: row.user.email,
      role: row.user.role.code as Rol,
      status: row.user.status === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO',
    },
    specialties: row.specialties.map((item) => ({
      specialtyId: item.specialtyId,
      code: item.specialty.code,
      name: item.specialty.name,
      level: item.level as RegistroEspecialidadTecnico['level'],
    })),
    activeLoad: row.assignments.length,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Representa tecnicos prisma del módulo technicians.repository.
 */
export class RepositorioTecnicosPrisma implements IRepositorioTecnicos {
  constructor(private readonly client: PrismaClient) {}

  /**
   * Lista listar en technicians.repository.
   * @param filter - Valor de filter.
   * @param scopeTechnicianId - Valor de scopeTechnicianId.
   */
  public async listar(
    filter: FiltroListaTecnicos,
    scopeTechnicianId?: string
  ): Promise<ResultadoListaTecnicos> {
    const where: Prisma.TechnicianWhereInput = {
      ...(scopeTechnicianId ? { id: scopeTechnicianId } : {}),
      ...(filter.availability ? { availability: filter.availability } : {}),
      ...(filter.status ? { user: { status: filter.status } } : {}),
      ...(filter.specialtyId
        ? { specialties: { some: { specialtyId: filter.specialtyId } } }
        : {}),
      ...(filter.search
        ? {
            OR: [
              { employeeCode: { contains: filter.search, mode: 'insensitive' } },
              { user: { fullName: { contains: filter.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.client.technician.findMany({
        where,
        include: TECHNICIAN_INCLUDE,
        orderBy: { employeeCode: 'asc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.client.technician.count({ where }),
    ]);

    return { items: rows.map(mapearTecnico), total };
  }

  /**
   * Busca por id en technicians.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroTecnico | null> {
    const row = await this.client.technician.findUnique({
      where: { id },
      include: TECHNICIAN_INCLUDE,
    });
    return row ? mapearTecnico(row) : null;
  }

  /**
   * Busca por usuario id en technicians.repository.
   * @param userId - Valor de userId.
   */
  public async buscarPorUsuarioId(userId: string): Promise<RegistroTecnico | null> {
    const row = await this.client.technician.findUnique({
      where: { userId },
      include: TECHNICIAN_INCLUDE,
    });
    return row ? mapearTecnico(row) : null;
  }

  /**
   * Busca por codigo empleado en technicians.repository.
   * @param code - Valor de code.
   */
  public async buscarPorCodigoEmpleado(code: string): Promise<RegistroTecnico | null> {
    const row = await this.client.technician.findUnique({
      where: { employeeCode: code },
      include: TECHNICIAN_INCLUDE,
    });
    return row ? mapearTecnico(row) : null;
  }

  /**
   * Busca usuario en technicians.repository.
   * @param userId - Valor de userId.
   */
  public async buscarUsuario(userId: string): Promise<RegistroUsuarioTecnico | null> {
    const user = await this.client.user.findUnique({
      where: { id: userId },
      include: { role: { select: { code: true } } },
    });
    // Condición: !user.
    if (!user) return null;
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role.code as Rol,
      status: user.status === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO',
    };
  }

  /**
   * Busca ids especialidades existentes en technicians.repository.
   * @param ids - Valor de ids.
   */
  public async buscarIdsEspecialidadesExistentes(ids: number[]): Promise<number[]> {
    const rows = await this.client.specialty.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  /**
   * Crea crear en technicians.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearTecnico): Promise<RegistroTecnico> {
    const row = await this.client.technician.create({
      data: {
        userId: input.userId,
        employeeCode: input.employeeCode,
        availability: input.availability,
        maxConcurrentLoad: input.maxConcurrentLoad,
        specialties: {
          create: input.specialties.map((item) => ({
            specialtyId: item.specialtyId,
            level: item.level,
          })),
        },
      },
      include: TECHNICIAN_INCLUDE,
    });
    return mapearTecnico(row);
  }

  /**
   * Actualiza actualizar en technicians.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico> {
    const row = await this.client.technician.update({
      where: { id },
      data: {
        ...(input.employeeCode !== undefined ? { employeeCode: input.employeeCode } : {}),
        ...(input.availability !== undefined ? { availability: input.availability } : {}),
        ...(input.maxConcurrentLoad !== undefined
          ? { maxConcurrentLoad: input.maxConcurrentLoad }
          : {}),
      },
      include: TECHNICIAN_INCLUDE,
    });
    return mapearTecnico(row);
  }

  /**
   * Reemplaza especialidades en technicians.repository.
   * @param id - Valor de id.
   * @param specialties - Valor de specialties.
   */
  public async reemplazarEspecialidades(
    id: string,
    specialties: EspecialidadTecnicoDto[]
  ): Promise<RegistroTecnico> {
    await this.client.$transaction(async (tx) => {
      await tx.technicianSpecialty.deleteMany({ where: { technicianId: id } });
      await tx.technicianSpecialty.createMany({
        data: specialties.map((item) => ({
          technicianId: id,
          specialtyId: item.specialtyId,
          level: item.level,
        })),
      });
    });

    const row = await this.buscarPorId(id);
    // Condición: !row.
    if (!row) {
      throw new Error('TECNICO_NO_ENCONTRADO');
    }
    return row;
  }

  /**
   * Cuenta asignaciones activas en technicians.repository.
   * @param id - Valor de id.
   */
  public async contarAsignacionesActivas(id: string): Promise<number> {
    return this.client.requestAssignment.count({
      where: { technicianId: id, status: 'VIGENTE' },
    });
  }

  /**
   * Desactiva desactivar en technicians.repository.
   * @param id - Valor de id.
   */
  public async desactivar(id: string): Promise<void> {
    await this.client.$transaction(async (tx) => {
      const technician = await tx.technician.update({
        where: { id },
        data: { availability: 'NO_DISPONIBLE' },
        select: { userId: true },
      });
      await tx.user.update({
        where: { id: technician.userId },
        data: { status: 'INACTIVO' },
      });
    });
  }
}

/**
 * Describe la estructura de semilla usada en technicians.repository.
 */
interface TecnicoSemilla {
  id: string;
  userId: string;
  employeeCode: string;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  createdAt: Date;
  updatedAt: Date;
  specialties: RegistroEspecialidadTecnico[];
}

/**
 * Representa tecnicos memoria del módulo technicians.repository.
 */
export class RepositorioTecnicosMemoria implements IRepositorioTecnicos {
  private technicians = new Map<string, TecnicoSemilla>();
  private users = new Map<string, RegistroUsuarioTecnico>();
  private specialties = new Map<number, { code: string; name: string }>();
  private activeLoads = new Map<string, number>();

  constructor(
    initial: {
      users?: RegistroUsuarioTecnico[];
      specialties?: Array<{ id: number; code: string; name: string }>;
      technicians?: TecnicoSemilla[];
      activeLoads?: Record<string, number>;
    } = {}
  ) {
    // Bucle: for (const user of initial.users ?? []) this.users.set(user.id, { ...user });.
    for (const user of initial.users ?? []) this.users.set(user.id, { ...user });
    // Bucle: for (const specialty of initial.specialties ?? []) { .
    for (const specialty of initial.specialties ?? []) {
      this.specialties.set(specialty.id, { code: specialty.code, name: specialty.name });
    }
    // Bucle: for (const technician of initial.technicians ?? []) { .
    for (const technician of initial.technicians ?? []) {
      this.technicians.set(technician.id, {
        ...technician,
        specialties: technician.specialties.map((item) => ({ ...item })),
      });
    }
    // Bucle: for (const [id, count] of Object.entries(initial.activeLoads ?? {})) { .
    for (const [id, count] of Object.entries(initial.activeLoads ?? {})) {
      this.activeLoads.set(id, count);
    }
  }

  /**
   * Lista listar en technicians.repository.
   * @param filter - Valor de filter.
   * @param scopeTechnicianId - Valor de scopeTechnicianId.
   */
  public async listar(
    filter: FiltroListaTecnicos,
    scopeTechnicianId?: string
  ): Promise<ResultadoListaTecnicos> {
    const search = filter.search?.toLowerCase();
    const rows = Array.from(this.technicians.values())
      .filter((technician) => !scopeTechnicianId || technician.id === scopeTechnicianId)
      .filter((technician) => !filter.availability || technician.availability === filter.availability)
      .filter((technician) => {
        const user = this.users.get(technician.userId);
        return !filter.status || user?.status === filter.status;
      })
      .filter(
        (technician) =>
          !filter.specialtyId ||
          technician.specialties.some((item) => item.specialtyId === filter.specialtyId)
      )
      .filter((technician) => {
        // Condición: !search.
        if (!search) return true;
        const user = this.users.get(technician.userId);
        return (
          technician.employeeCode.toLowerCase().includes(search) ||
          (user?.fullName ?? '').toLowerCase().includes(search)
        );
      })
      .sort((a, b) => a.employeeCode.localeCompare(b.employeeCode));

    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: rows.slice(start, start + filter.pageSize).map((row) => this.aRegistro(row)),
      total: rows.length,
    };
  }

  /**
   * Busca por id en technicians.repository.
   * @param id - Valor de id.
   */
  public async buscarPorId(id: string): Promise<RegistroTecnico | null> {
    const technician = this.technicians.get(id);
    return technician ? this.aRegistro(technician) : null;
  }

  /**
   * Busca por usuario id en technicians.repository.
   * @param userId - Valor de userId.
   */
  public async buscarPorUsuarioId(userId: string): Promise<RegistroTecnico | null> {
    // Bucle: for (const technician of this.technicians.values()) { .
    for (const technician of this.technicians.values()) {
      // Condición: technician.userId === userId.
      if (technician.userId === userId) return this.aRegistro(technician);
    }
    return null;
  }

  /**
   * Busca por codigo empleado en technicians.repository.
   * @param code - Valor de code.
   */
  public async buscarPorCodigoEmpleado(code: string): Promise<RegistroTecnico | null> {
    // Bucle: for (const technician of this.technicians.values()) { .
    for (const technician of this.technicians.values()) {
      // Condición: technician.employeeCode.toLowerCase() === code.toLowerCase().
      if (technician.employeeCode.toLowerCase() === code.toLowerCase()) {
        return this.aRegistro(technician);
      }
    }
    return null;
  }

  /**
   * Busca usuario en technicians.repository.
   * @param userId - Valor de userId.
   */
  public async buscarUsuario(userId: string): Promise<RegistroUsuarioTecnico | null> {
    const user = this.users.get(userId);
    return user ? { ...user } : null;
  }

  /**
   * Busca ids especialidades existentes en technicians.repository.
   * @param ids - Valor de ids.
   */
  public async buscarIdsEspecialidadesExistentes(ids: number[]): Promise<number[]> {
    return ids.filter((id) => this.specialties.has(id));
  }

  /**
   * Crea crear en technicians.repository.
   * @param input - Valor de input.
   */
  public async crear(input: EntradaCrearTecnico): Promise<RegistroTecnico> {
    const now = new Date();
    const technician: TecnicoSemilla = {
      id: `tec-${now.getTime()}-${Math.random().toString(36).substring(2, 7)}`,
      userId: input.userId,
      employeeCode: input.employeeCode,
      availability: input.availability,
      maxConcurrentLoad: input.maxConcurrentLoad,
      createdAt: now,
      updatedAt: now,
      specialties: input.specialties.map((item) => ({
        specialtyId: item.specialtyId,
        level: item.level,
        code: this.specialties.get(item.specialtyId)?.code ?? '',
        name: this.specialties.get(item.specialtyId)?.name ?? '',
      })),
    };
    this.technicians.set(technician.id, technician);
    return this.aRegistro(technician);
  }

  /**
   * Actualiza actualizar en technicians.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico> {
    const technician = this.technicians.get(id);
    // Condición: !technician.
    if (!technician) throw new Error('TECNICO_NO_ENCONTRADO');
    // Condición: input.employeeCode !== undefined.
    if (input.employeeCode !== undefined) technician.employeeCode = input.employeeCode;
    // Condición: input.availability !== undefined.
    if (input.availability !== undefined) technician.availability = input.availability;
    // Condición: input.maxConcurrentLoad !== undefined.
    if (input.maxConcurrentLoad !== undefined) {
      technician.maxConcurrentLoad = input.maxConcurrentLoad;
    }
    technician.updatedAt = new Date();
    return this.aRegistro(technician);
  }

  /**
   * Reemplaza especialidades en technicians.repository.
   * @param id - Valor de id.
   * @param specialties - Valor de specialties.
   */
  public async reemplazarEspecialidades(
    id: string,
    specialties: EspecialidadTecnicoDto[]
  ): Promise<RegistroTecnico> {
    const technician = this.technicians.get(id);
    // Condición: !technician.
    if (!technician) throw new Error('TECNICO_NO_ENCONTRADO');
    technician.specialties = specialties.map((item) => ({
      specialtyId: item.specialtyId,
      level: item.level,
      code: this.specialties.get(item.specialtyId)?.code ?? '',
      name: this.specialties.get(item.specialtyId)?.name ?? '',
    }));
    technician.updatedAt = new Date();
    return this.aRegistro(technician);
  }

  /**
   * Cuenta asignaciones activas en technicians.repository.
   * @param id - Valor de id.
   */
  public async contarAsignacionesActivas(id: string): Promise<number> {
    return this.activeLoads.get(id) ?? 0;
  }

  /**
   * Desactiva desactivar en technicians.repository.
   * @param id - Valor de id.
   */
  public async desactivar(id: string): Promise<void> {
    const technician = this.technicians.get(id);
    // Condición: !technician.
    if (!technician) throw new Error('TECNICO_NO_ENCONTRADO');
    technician.availability = 'NO_DISPONIBLE';
    const user = this.users.get(technician.userId);
    // Condición: user.
    if (user) user.status = 'INACTIVO';
  }

  /**
   * Realiza la operación registro en technicians.repository.
   * @param technician - Valor de technician.
   */
  private aRegistro(technician: TecnicoSemilla): RegistroTecnico {
    const user = this.users.get(technician.userId);
    return {
      ...technician,
      specialties: technician.specialties.map((item) => ({ ...item })),
      user:
        user ?? {
          id: technician.userId,
          fullName: '',
          email: '',
          role: 'TECNICO',
          status: 'ACTIVO',
        },
      activeLoad: this.activeLoads.get(technician.id) ?? 0,
    };
  }
}
