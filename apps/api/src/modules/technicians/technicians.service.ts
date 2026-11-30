/**
 * apps/api/src/modules/technicians/technicians.service.ts
 * implementa el módulo technicians (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type {
  CrearTecnicoDto,
  Rol,
  FiltroListaTecnicos,
  EspecialidadTecnicoDto,
  ActualizarTecnicoDto,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

/**
 * Describe la estructura de especialidad tecnico usada en technicians.service.
 */
export interface RegistroEspecialidadTecnico {
  specialtyId: number;
  code: string;
  name: string;
  level: 'BASICO' | 'INTERMEDIO' | 'AVANZADO';
}

/**
 * Describe la estructura de usuario tecnico usada en technicians.service.
 */
export interface RegistroUsuarioTecnico {
  id: string;
  fullName: string;
  email: string;
  role: Rol;
  status: 'ACTIVO' | 'INACTIVO';
}

/**
 * Describe la estructura de tecnico usada en technicians.service.
 */
export interface RegistroTecnico {
  id: string;
  userId: string;
  employeeCode: string;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  user: RegistroUsuarioTecnico;
  specialties: RegistroEspecialidadTecnico[];
  activeLoad: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Describe la estructura de lista tecnicos usada en technicians.service.
 */
export interface ResultadoListaTecnicos {
  items: RegistroTecnico[];
  total: number;
}

/**
 * Describe la estructura de tecnico usada en technicians.service.
 */
export interface CargaTecnico {
  vigentes: number;
  maximo: number;
  disponible: boolean;
  cuposDisponibles: number;
}

/**
 * Describe la estructura de crear tecnico usada en technicians.service.
 */
export interface EntradaCrearTecnico {
  userId: string;
  employeeCode: string;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  specialties: EspecialidadTecnicoDto[];
}

/**
 * Describe la estructura de repositorio tecnicos usada en technicians.service.
 */
export interface IRepositorioTecnicos {
  /**
   * Lista listar en technicians.service.
   * @param filter - Valor de filter.
   * @param scopeTechnicianId - Valor de scopeTechnicianId.
   */
  listar(filter: FiltroListaTecnicos, scopeTechnicianId?: string): Promise<ResultadoListaTecnicos>;
  /**
   * Busca por id en technicians.service.
   * @param id - Valor de id.
   */
  buscarPorId(id: string): Promise<RegistroTecnico | null>;
  /**
   * Busca por usuario id en technicians.service.
   * @param userId - Valor de userId.
   */
  buscarPorUsuarioId(userId: string): Promise<RegistroTecnico | null>;
  /**
   * Busca por codigo empleado en technicians.service.
   * @param code - Valor de code.
   */
  buscarPorCodigoEmpleado(code: string): Promise<RegistroTecnico | null>;
  /**
   * Busca usuario en technicians.service.
   * @param userId - Valor de userId.
   */
  buscarUsuario(userId: string): Promise<RegistroUsuarioTecnico | null>;
  /**
   * Busca ids especialidades existentes en technicians.service.
   * @param ids - Valor de ids.
   */
  buscarIdsEspecialidadesExistentes(ids: number[]): Promise<number[]>;
  /**
   * Crea crear en technicians.service.
   * @param input - Valor de input.
   */
  crear(input: EntradaCrearTecnico): Promise<RegistroTecnico>;
  /**
   * Actualiza actualizar en technicians.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico>;
  /**
   * Reemplaza especialidades en technicians.service.
   * @param id - Valor de id.
   * @param specialties - Valor de specialties.
   */
  reemplazarEspecialidades(id: string, specialties: EspecialidadTecnicoDto[]): Promise<RegistroTecnico>;
  /**
   * Cuenta asignaciones activas en technicians.service.
   * @param id - Valor de id.
   */
  contarAsignacionesActivas(id: string): Promise<number>;
  /**
   * Desactiva desactivar en technicians.service.
   * @param id - Valor de id.
   */
  desactivar(id: string): Promise<void>;
}

/**
 * Describe la estructura de actor usada en technicians.service.
 */
export interface SimilarActor {
  id: string;
  role: Rol;
  technicianId?: string | null;
}

/**
 * Representa tecnicos del módulo technicians.service.
 */
export class ServicioTecnicos {
  constructor(private readonly repository: IRepositorioTecnicos) {}

  /**
   * Lista listar en technicians.service.
   * @param filter - Valor de filter.
   * @param actor - Valor de actor.
   */
  public async listar(
    filter: FiltroListaTecnicos,
    actor: SimilarActor
  ): Promise<ResultadoListaTecnicos> {
    let scope: string | undefined;
    // Condición: actor.role === 'TECNICO'.
    if (actor.role === 'TECNICO') {
      // Condición: !actor.technicianId.
      if (!actor.technicianId) {
        return { items: [], total: 0 };
      }
      scope = actor.technicianId;
    }
    return this.repository.listar(filter, scope);
  }

  /**
   * Obtiene por id en technicians.service.
   * @param id - Valor de id.
   * @param actor - Valor de actor.
   */
  public async obtenerPorId(id: string, actor?: SimilarActor): Promise<RegistroTecnico> {
    // Condición: actor?.role === 'TECNICO' && actor.technicianId !== id.
    if (actor?.role === 'TECNICO' && actor.technicianId !== id) {
      throw new ErrorDominio('SIN_PERMISO', 403, 'Solo puede consultar su propio perfil técnico.');
    }
    const technician = await this.repository.buscarPorId(id);
    // Condición: !technician.
    if (!technician) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Técnico no encontrado.');
    }
    return technician;
  }

  /**
   * Crea crear en technicians.service.
   * @param input - Valor de input.
   */
  public async crear(input: CrearTecnicoDto): Promise<RegistroTecnico> {
    const user = await this.repository.buscarUsuario(input.userId);
    // Condición: !user.
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    // Condición: user.role !== 'TECNICO'.
    if (user.role !== 'TECNICO') {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'El usuario vinculado debe tener rol TECNICO.',
        [{ field: 'userId', issue: 'Rol distinto de TECNICO' }]
      );
    }
    // Condición: user.status !== 'ACTIVO'.
    if (user.status !== 'ACTIVO') {
      throw new ErrorDominio('TECNICO_NO_DISPONIBLE', 409, 'El usuario técnico está inactivo.');
    }

    const existingUser = await this.repository.buscarPorUsuarioId(input.userId);
    // Condición: existingUser.
    if (existingUser) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El usuario ya tiene un perfil de técnico.');
    }

    const existingCode = await this.repository.buscarPorCodigoEmpleado(input.employeeCode.trim());
    // Condición: existingCode.
    if (existingCode) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de empleado ya está registrado.');
    }

    await this.validarEspecialidades(input.specialties);

    return this.repository.crear({
      ...input,
      employeeCode: input.employeeCode.trim(),
    });
  }

  /**
   * Actualiza actualizar en technicians.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico> {
    await this.obtenerPorId(id);

    // Condición: input.employeeCode.
    if (input.employeeCode) {
      const existing = await this.repository.buscarPorCodigoEmpleado(input.employeeCode.trim());
      // Condición: existing && existing.id !== id.
      if (existing && existing.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de empleado ya está registrado.');
      }
    }

    return this.repository.actualizar(id, {
      ...input,
      ...(input.employeeCode !== undefined ? { employeeCode: input.employeeCode.trim() } : {}),
    });
  }

  /**
   * Reemplaza especialidades en technicians.service.
   * @param id - Valor de id.
   * @param specialties - Valor de specialties.
   */
  public async reemplazarEspecialidades(
    id: string,
    specialties: EspecialidadTecnicoDto[]
  ): Promise<RegistroTecnico> {
    await this.obtenerPorId(id);
    await this.validarEspecialidades(specialties);
    return this.repository.reemplazarEspecialidades(id, specialties);
  }

  /**
   * Desactiva desactivar en technicians.service.
   * @param id - Valor de id.
   */
  public async desactivar(id: string): Promise<void> {
    await this.obtenerPorId(id);
    await this.repository.desactivar(id);
  }

  /**
   * Obtiene carga en technicians.service.
   * @param id - Valor de id.
   * @param actor - Valor de actor.
   */
  public async obtenerCarga(id: string, actor?: SimilarActor): Promise<CargaTecnico> {
    const technician = await this.obtenerPorId(id, actor);
    const vigentes = await this.repository.contarAsignacionesActivas(id);
    return {
      vigentes,
      maximo: technician.maxConcurrentLoad,
      disponible: vigentes < technician.maxConcurrentLoad,
      cuposDisponibles: Math.max(0, technician.maxConcurrentLoad - vigentes),
    };
  }

  /**
   * Valida especialidades en technicians.service.
   * @param specialties - Valor de specialties.
   */
  private async validarEspecialidades(specialties: EspecialidadTecnicoDto[]): Promise<void> {
    // Condición: specialties.length === 0.
    if (specialties.length === 0) {
      throw new ErrorDominio(
        'TECNICO_SIN_ESPECIALIDAD',
        422,
        'El técnico debe tener al menos una especialidad.'
      );
    }

    const uniqueIds = Array.from(new Set(specialties.map((item) => item.specialtyId)));
    const existing = await this.repository.buscarIdsEspecialidadesExistentes(uniqueIds);
    const missing = uniqueIds.filter((id) => !existing.includes(id));
    // Condición: missing.length > 0.
    if (missing.length > 0) {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'Una o más especialidades no existen.',
        missing.map((id) => ({ field: 'specialties', issue: `Especialidad ${id} inexistente` }))
      );
    }
  }
}
