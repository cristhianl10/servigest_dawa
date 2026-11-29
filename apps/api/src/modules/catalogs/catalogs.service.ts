import type {
  CrearFeriadoDto,
  CrearCategoriaServicioDto,
  CrearEspecialidadDto,
  Prioridad,
  ActualizarParametroDto,
  ActualizarCategoriaServicioDto,
  ActualizarEspecialidadDto,
} from '@servigest/shared';
import { ErrorDominio } from '../../domain/errors/domain-error.ts';

export interface RegistroEspecialidad {
  id: number;
  code: string;
  name: string;
  description: string | null;
  status: 'ACTIVA' | 'INACTIVA';
}

export interface RegistroCategoriaServicio {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  specialty: { id: number; code: string; name: string } | null;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

export interface RegistroEstadoSolicitud {
  id: number;
  code: string;
  name: string;
  isTerminal: boolean;
  sortOrder: number;
}

export interface RegistroParametroSistema {
  key: string;
  value: unknown;
  description: string | null;
  updatedBy: string | null;
  updatedAt: Date;
}

export interface RegistroFeriado {
  date: string;
  name: string;
}

export interface IRepositorioCatalogos {
  listarEspecialidades(): Promise<RegistroEspecialidad[]>;
  buscarEspecialidadPorId(id: number): Promise<RegistroEspecialidad | null>;
  buscarEspecialidadPorCodigo(code: string): Promise<RegistroEspecialidad | null>;
  buscarEspecialidadPorNombre(name: string): Promise<RegistroEspecialidad | null>;
  crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad>;
  actualizarEspecialidad(id: number, input: ActualizarEspecialidadDto): Promise<RegistroEspecialidad>;

  listarCategorias(): Promise<RegistroCategoriaServicio[]>;
  buscarCategoriaPorId(id: number): Promise<RegistroCategoriaServicio | null>;
  buscarCategoriaPorCodigo(code: string): Promise<RegistroCategoriaServicio | null>;
  crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio>;
  actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio>;

  listarEstados(): Promise<RegistroEstadoSolicitud[]>;

  listarParametros(): Promise<RegistroParametroSistema[]>;
  buscarParametroPorClave(key: string): Promise<RegistroParametroSistema | null>;
  actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema>;

  listarFeriados(): Promise<RegistroFeriado[]>;
  buscarFeriado(date: string): Promise<RegistroFeriado | null>;
  crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado>;
  eliminarFeriado(date: string): Promise<void>;
}

export class ServicioCatalogos {
  constructor(private readonly repository: IRepositorioCatalogos) {}

  public listarEspecialidades(): Promise<RegistroEspecialidad[]> {
    return this.repository.listarEspecialidades();
  }

  public async crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad> {
    const code = input.code.trim().toUpperCase();
    if (await this.repository.buscarEspecialidadPorCodigo(code)) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de especialidad ya existe.');
    }
    if (await this.repository.buscarEspecialidadPorNombre(input.name.trim())) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El nombre de especialidad ya existe.');
    }
    return this.repository.crearEspecialidad({ ...input, code, name: input.name.trim() });
  }

  public async actualizarEspecialidad(
    id: number,
    input: ActualizarEspecialidadDto
  ): Promise<RegistroEspecialidad> {
    const current = await this.repository.buscarEspecialidadPorId(id);
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Especialidad no encontrada.');
    }

    if (input.code) {
      const duplicated = await this.repository.buscarEspecialidadPorCodigo(input.code.trim().toUpperCase());
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de especialidad ya existe.');
      }
    }
    if (input.name) {
      const duplicated = await this.repository.buscarEspecialidadPorNombre(input.name.trim());
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El nombre de especialidad ya existe.');
      }
    }

    return this.repository.actualizarEspecialidad(id, {
      ...input,
      ...(input.code !== undefined ? { code: input.code.trim().toUpperCase() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    });
  }

  public async desactivarEspecialidad(id: number): Promise<void> {
    const current = await this.repository.buscarEspecialidadPorId(id);
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Especialidad no encontrada.');
    }
    if (current.status === 'INACTIVA') return;
    await this.repository.actualizarEspecialidad(id, { status: 'INACTIVA' });
  }

  public listarCategorias(): Promise<RegistroCategoriaServicio[]> {
    return this.repository.listarCategorias();
  }

  public async crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio> {
    const code = input.code.trim().toUpperCase();
    if (await this.repository.buscarCategoriaPorCodigo(code)) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de categoría ya existe.');
    }
    await this.validarEspecialidad(input.specialtyId);
    return this.repository.crearCategoria({ ...input, code, name: input.name.trim() });
  }

  public async actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio> {
    const current = await this.repository.buscarCategoriaPorId(id);
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Categoría de servicio no encontrada.');
    }

    if (input.code) {
      const duplicated = await this.repository.buscarCategoriaPorCodigo(
        input.code.trim().toUpperCase()
      );
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de categoría ya existe.');
      }
    }
    if (input.specialtyId !== undefined) {
      await this.validarEspecialidad(input.specialtyId);
    }

    return this.repository.actualizarCategoria(id, {
      ...input,
      ...(input.code !== undefined ? { code: input.code.trim().toUpperCase() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    });
  }

  public async desactivarCategoria(id: number): Promise<void> {
    const current = await this.repository.buscarCategoriaPorId(id);
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Categoría de servicio no encontrada.');
    }
    if (current.status === 'INACTIVA') return;
    await this.repository.actualizarCategoria(id, { status: 'INACTIVA' });
  }

  public listarEstados(): Promise<RegistroEstadoSolicitud[]> {
    return this.repository.listarEstados();
  }

  public listarParametros(): Promise<RegistroParametroSistema[]> {
    return this.repository.listarParametros();
  }

  public async actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema> {
    const current = await this.repository.buscarParametroPorClave(key);
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Parámetro no encontrado.');
    }
    return this.repository.actualizarParametro(key, input, updatedBy);
  }

  public listarFeriados(): Promise<RegistroFeriado[]> {
    return this.repository.listarFeriados();
  }

  public async crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado> {
    const existing = await this.repository.buscarFeriado(input.date);
    if (existing) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'La fecha ya está registrada como feriado.');
    }
    return this.repository.crearFeriado({ ...input, name: input.name.trim() });
  }

  public async eliminarFeriado(date: string): Promise<void> {
    const existing = await this.repository.buscarFeriado(date);
    if (!existing) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Feriado no encontrado.');
    }
    await this.repository.eliminarFeriado(date);
  }

  private async validarEspecialidad(id: number): Promise<void> {
    const specialty = await this.repository.buscarEspecialidadPorId(id);
    if (!specialty) {
      throw new ErrorDominio(
        'VALIDACION_FALLIDA',
        422,
        'La especialidad indicada no existe.',
        [{ field: 'specialtyId', issue: 'Especialidad inexistente' }]
      );
    }
  }
}
