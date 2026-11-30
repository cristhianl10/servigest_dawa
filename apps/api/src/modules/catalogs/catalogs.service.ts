/**
 * apps/api/src/modules/catalogs/catalogs.service.ts
 * implementa el módulo catalogs (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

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

/**
 * Describe la estructura de especialidad usada en catalogs.service.
 */
export interface RegistroEspecialidad {
  id: number;
  code: string;
  name: string;
  description: string | null;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de categoria servicio usada en catalogs.service.
 */
export interface RegistroCategoriaServicio {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  specialty: { id: number; code: string; name: string } | null;
  defaultPriority: Prioridad;
  status: 'ACTIVA' | 'INACTIVA';
}

/**
 * Describe la estructura de estado solicitud usada en catalogs.service.
 */
export interface RegistroEstadoSolicitud {
  id: number;
  code: string;
  name: string;
  isTerminal: boolean;
  sortOrder: number;
}

/**
 * Describe la estructura de parametro sistema usada en catalogs.service.
 */
export interface RegistroParametroSistema {
  key: string;
  value: unknown;
  description: string | null;
  updatedBy: string | null;
  updatedAt: Date;
}

/**
 * Describe la estructura de feriado usada en catalogs.service.
 */
export interface RegistroFeriado {
  date: string;
  name: string;
}

/**
 * Describe la estructura de repositorio catalogos usada en catalogs.service.
 */
export interface IRepositorioCatalogos {
  /**
   * Lista especialidades en catalogs.service.
   */
  listarEspecialidades(): Promise<RegistroEspecialidad[]>;
  /**
   * Busca especialidad por id en catalogs.service.
   * @param id - Valor de id.
   */
  buscarEspecialidadPorId(id: number): Promise<RegistroEspecialidad | null>;
  /**
   * Busca especialidad por codigo en catalogs.service.
   * @param code - Valor de code.
   */
  buscarEspecialidadPorCodigo(code: string): Promise<RegistroEspecialidad | null>;
  /**
   * Busca especialidad por nombre en catalogs.service.
   * @param name - Valor de name.
   */
  buscarEspecialidadPorNombre(name: string): Promise<RegistroEspecialidad | null>;
  /**
   * Crea especialidad en catalogs.service.
   * @param input - Valor de input.
   */
  crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad>;
  /**
   * Actualiza especialidad en catalogs.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizarEspecialidad(id: number, input: ActualizarEspecialidadDto): Promise<RegistroEspecialidad>;

  /**
   * Lista categorias en catalogs.service.
   */
  listarCategorias(): Promise<RegistroCategoriaServicio[]>;
  /**
   * Busca categoria por id en catalogs.service.
   * @param id - Valor de id.
   */
  buscarCategoriaPorId(id: number): Promise<RegistroCategoriaServicio | null>;
  /**
   * Busca categoria por codigo en catalogs.service.
   * @param code - Valor de code.
   */
  buscarCategoriaPorCodigo(code: string): Promise<RegistroCategoriaServicio | null>;
  /**
   * Crea categoria en catalogs.service.
   * @param input - Valor de input.
   */
  crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio>;
  /**
   * Actualiza categoria en catalogs.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio>;

  /**
   * Lista estados en catalogs.service.
   */
  listarEstados(): Promise<RegistroEstadoSolicitud[]>;

  /**
   * Lista parametros en catalogs.service.
   */
  listarParametros(): Promise<RegistroParametroSistema[]>;
  /**
   * Busca parametro por clave en catalogs.service.
   * @param key - Valor de key.
   */
  buscarParametroPorClave(key: string): Promise<RegistroParametroSistema | null>;
  /**
   * Actualiza parametro en catalogs.service.
   * @param key - Valor de key.
   * @param input - Valor de input.
   * @param updatedBy - Valor de updatedBy.
   */
  actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema>;

  /**
   * Lista feriados en catalogs.service.
   */
  listarFeriados(): Promise<RegistroFeriado[]>;
  /**
   * Busca feriado en catalogs.service.
   * @param date - Valor de date.
   */
  buscarFeriado(date: string): Promise<RegistroFeriado | null>;
  /**
   * Crea feriado en catalogs.service.
   * @param input - Valor de input.
   */
  crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado>;
  /**
   * Elimina feriado en catalogs.service.
   * @param date - Valor de date.
   */
  eliminarFeriado(date: string): Promise<void>;
}

/**
 * Representa catalogos del módulo catalogs.service.
 */
export class ServicioCatalogos {
  constructor(private readonly repository: IRepositorioCatalogos) {}

  /**
   * Lista especialidades en catalogs.service.
   */
  public listarEspecialidades(): Promise<RegistroEspecialidad[]> {
    return this.repository.listarEspecialidades();
  }

  /**
   * Crea especialidad en catalogs.service.
   * @param input - Valor de input.
   */
  public async crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad> {
    const code = input.code.trim().toUpperCase();
    // Condición: await this.repository.buscarEspecialidadPorCodigo(code).
    if (await this.repository.buscarEspecialidadPorCodigo(code)) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de especialidad ya existe.');
    }
    // Condición: await this.repository.buscarEspecialidadPorNombre(input.name.trim()).
    if (await this.repository.buscarEspecialidadPorNombre(input.name.trim())) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El nombre de especialidad ya existe.');
    }
    return this.repository.crearEspecialidad({ ...input, code, name: input.name.trim() });
  }

  /**
   * Actualiza especialidad en catalogs.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEspecialidad(
    id: number,
    input: ActualizarEspecialidadDto
  ): Promise<RegistroEspecialidad> {
    const current = await this.repository.buscarEspecialidadPorId(id);
    // Condición: !current.
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Especialidad no encontrada.');
    }

    // Condición: input.code.
    if (input.code) {
      const duplicated = await this.repository.buscarEspecialidadPorCodigo(input.code.trim().toUpperCase());
      // Condición: duplicated && duplicated.id !== id.
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de especialidad ya existe.');
      }
    }
    // Condición: input.name.
    if (input.name) {
      const duplicated = await this.repository.buscarEspecialidadPorNombre(input.name.trim());
      // Condición: duplicated && duplicated.id !== id.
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

  /**
   * Desactiva especialidad en catalogs.service.
   * @param id - Valor de id.
   */
  public async desactivarEspecialidad(id: number): Promise<void> {
    const current = await this.repository.buscarEspecialidadPorId(id);
    // Condición: !current.
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Especialidad no encontrada.');
    }
    // Condición: current.status === 'INACTIVA'.
    if (current.status === 'INACTIVA') return;
    await this.repository.actualizarEspecialidad(id, { status: 'INACTIVA' });
  }

  /**
   * Lista categorias en catalogs.service.
   */
  public listarCategorias(): Promise<RegistroCategoriaServicio[]> {
    return this.repository.listarCategorias();
  }

  /**
   * Crea categoria en catalogs.service.
   * @param input - Valor de input.
   */
  public async crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio> {
    const code = input.code.trim().toUpperCase();
    // Condición: await this.repository.buscarCategoriaPorCodigo(code).
    if (await this.repository.buscarCategoriaPorCodigo(code)) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de categoría ya existe.');
    }
    await this.validarEspecialidad(input.specialtyId);
    return this.repository.crearCategoria({ ...input, code, name: input.name.trim() });
  }

  /**
   * Actualiza categoria en catalogs.service.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio> {
    const current = await this.repository.buscarCategoriaPorId(id);
    // Condición: !current.
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Categoría de servicio no encontrada.');
    }

    // Condición: input.code.
    if (input.code) {
      const duplicated = await this.repository.buscarCategoriaPorCodigo(
        input.code.trim().toUpperCase()
      );
      // Condición: duplicated && duplicated.id !== id.
      if (duplicated && duplicated.id !== id) {
        throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'El código de categoría ya existe.');
      }
    }
    // Condición: input.specialtyId !== undefined.
    if (input.specialtyId !== undefined) {
      await this.validarEspecialidad(input.specialtyId);
    }

    return this.repository.actualizarCategoria(id, {
      ...input,
      ...(input.code !== undefined ? { code: input.code.trim().toUpperCase() } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    });
  }

  /**
   * Desactiva categoria en catalogs.service.
   * @param id - Valor de id.
   */
  public async desactivarCategoria(id: number): Promise<void> {
    const current = await this.repository.buscarCategoriaPorId(id);
    // Condición: !current.
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Categoría de servicio no encontrada.');
    }
    // Condición: current.status === 'INACTIVA'.
    if (current.status === 'INACTIVA') return;
    await this.repository.actualizarCategoria(id, { status: 'INACTIVA' });
  }

  /**
   * Lista estados en catalogs.service.
   */
  public listarEstados(): Promise<RegistroEstadoSolicitud[]> {
    return this.repository.listarEstados();
  }

  /**
   * Lista parametros en catalogs.service.
   */
  public listarParametros(): Promise<RegistroParametroSistema[]> {
    return this.repository.listarParametros();
  }

  /**
   * Actualiza parametro en catalogs.service.
   * @param key - Valor de key.
   * @param input - Valor de input.
   * @param updatedBy - Valor de updatedBy.
   */
  public async actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema> {
    const current = await this.repository.buscarParametroPorClave(key);
    // Condición: !current.
    if (!current) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Parámetro no encontrado.');
    }
    return this.repository.actualizarParametro(key, input, updatedBy);
  }

  /**
   * Lista feriados en catalogs.service.
   */
  public listarFeriados(): Promise<RegistroFeriado[]> {
    return this.repository.listarFeriados();
  }

  /**
   * Crea feriado en catalogs.service.
   * @param input - Valor de input.
   */
  public async crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado> {
    const existing = await this.repository.buscarFeriado(input.date);
    // Condición: existing.
    if (existing) {
      throw new ErrorDominio('ENTIDAD_EN_USO', 409, 'La fecha ya está registrada como feriado.');
    }
    return this.repository.crearFeriado({ ...input, name: input.name.trim() });
  }

  /**
   * Elimina feriado en catalogs.service.
   * @param date - Valor de date.
   */
  public async eliminarFeriado(date: string): Promise<void> {
    const existing = await this.repository.buscarFeriado(date);
    // Condición: !existing.
    if (!existing) {
      throw new ErrorDominio('RECURSO_NO_ENCONTRADO', 404, 'Feriado no encontrado.');
    }
    await this.repository.eliminarFeriado(date);
  }

  /**
   * Valida especialidad en catalogs.service.
   * @param id - Valor de id.
   */
  private async validarEspecialidad(id: number): Promise<void> {
    const specialty = await this.repository.buscarEspecialidadPorId(id);
    // Condición: !specialty.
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
