import type {
  CrearTecnicoDto,
  Rol,
  FiltroListaTecnicos,
  EspecialidadTecnicoDto,
  ActualizarTecnicoDto,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

export interface RegistroEspecialidadTecnico {
  specialtyId: number;
  code: string;
  name: string;
  level: 'BASICO' | 'INTERMEDIO' | 'AVANZADO';
}

export interface RegistroUsuarioTecnico {
  id: string;
  fullName: string;
  email: string;
  role: Rol;
  status: 'ACTIVO' | 'INACTIVO';
}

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

export interface ResultadoListaTecnicos {
  items: RegistroTecnico[];
  total: number;
}

export interface CargaTecnico {
  vigentes: number;
  maximo: number;
  disponible: boolean;
  cuposDisponibles: number;
}

export interface EntradaCrearTecnico {
  userId: string;
  employeeCode: string;
  availability: 'DISPONIBLE' | 'NO_DISPONIBLE';
  maxConcurrentLoad: number;
  specialties: EspecialidadTecnicoDto[];
}

export interface IRepositorioTecnicos {
  listar(filter: FiltroListaTecnicos, scopeTechnicianId?: string): Promise<ResultadoListaTecnicos>;
  buscarPorId(id: string): Promise<RegistroTecnico | null>;
  buscarPorUsuarioId(userId: string): Promise<RegistroTecnico | null>;
  buscarPorCodigoEmpleado(code: string): Promise<RegistroTecnico | null>;
  buscarUsuario(userId: string): Promise<RegistroUsuarioTecnico | null>;
  buscarIdsEspecialidadesExistentes(ids: number[]): Promise<number[]>;
  crear(input: EntradaCrearTecnico): Promise<RegistroTecnico>;
  actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico>;
  reemplazarEspecialidades(id: string, specialties: EspecialidadTecnicoDto[]): Promise<RegistroTecnico>;
  contarAsignacionesActivas(id: string): Promise<number>;
  desactivar(id: string): Promise<void>;
}

export interface SimilarActor {
  id: string;
  role: Rol;
  technicianId?: string | null;
}

export class ServicioTecnicos {
  constructor(private readonly repository: IRepositorioTecnicos) {}

  public async listar(
    filter: FiltroListaTecnicos,
    actor: SimilarActor
  ): Promise<ResultadoListaTecnicos> {
    let scope: string | undefined;
    if (actor.role === 'TECNICO') {
      if (!actor.technicianId) {
        return { items: [], total: 0 };
      }
      scope = actor.technicianId;
    }
    return this.repository.listar(filter, scope);
  }

  public async obtenerPorId(id: string, actor?: SimilarActor): Promise<RegistroTecnico> {
    if (actor?.role === 'TECNICO' && actor.technicianId !== id) {
      throw new ErrorDominio('SIN_PERMISO', 403, 'Solo puede consultar su propio perfil técnico.');
    }
    const technician = await this.repository.buscarPorId(id);
    if (!technician) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Técnico no encontrado.');
    }
    return technician;
  }

  public async crear(input: CrearTecnicoDto): Promise<RegistroTecnico> {
    const user = await this.repository.buscarUsuario(input.userId);
    if (!user) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Usuario no encontrado.');
    }
    if (user.role !== 'TECNICO') {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'El usuario vinculado debe tener rol TECNICO.',
        [{ field: 'userId', issue: 'Rol distinto de TECNICO' }]
      );
    }
    if (user.status !== 'ACTIVO') {
      throw new ErrorDominio('TECNICO_NO_DISPONIBLE', 409, 'El usuario técnico está inactivo.');
    }

    const existingUser = await this.repository.buscarPorUsuarioId(input.userId);
    if (existingUser) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El usuario ya tiene un perfil de técnico.');
    }

    const existingCode = await this.repository.buscarPorCodigoEmpleado(input.employeeCode.trim());
    if (existingCode) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de empleado ya está registrado.');
    }

    await this.validarEspecialidades(input.specialties);

    return this.repository.crear({
      ...input,
      employeeCode: input.employeeCode.trim(),
    });
  }

  public async actualizar(id: string, input: ActualizarTecnicoDto): Promise<RegistroTecnico> {
    await this.obtenerPorId(id);

    if (input.employeeCode) {
      const existing = await this.repository.buscarPorCodigoEmpleado(input.employeeCode.trim());
      if (existing && existing.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de empleado ya está registrado.');
      }
    }

    return this.repository.actualizar(id, {
      ...input,
      ...(input.employeeCode !== undefined ? { employeeCode: input.employeeCode.trim() } : {}),
    });
  }

  public async reemplazarEspecialidades(
    id: string,
    specialties: EspecialidadTecnicoDto[]
  ): Promise<RegistroTecnico> {
    await this.obtenerPorId(id);
    await this.validarEspecialidades(specialties);
    return this.repository.reemplazarEspecialidades(id, specialties);
  }

  public async desactivar(id: string): Promise<void> {
    await this.obtenerPorId(id);
    await this.repository.desactivar(id);
  }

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

  private async validarEspecialidades(specialties: EspecialidadTecnicoDto[]): Promise<void> {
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
