/**
 * apps/api/src/modules/catalogs/catalogs.repository.ts
 * implementa el módulo catalogs (API Express/Prisma).
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  CrearFeriadoDto,
  CrearCategoriaServicioDto,
  CrearEspecialidadDto,
  Prioridad,
  ActualizarParametroDto,
  ActualizarCategoriaServicioDto,
  ActualizarEspecialidadDto,
} from '@servigest/shared';
import type {
  RegistroFeriado,
  IRepositorioCatalogos,
  RegistroEstadoSolicitud,
  RegistroCategoriaServicio,
  RegistroEspecialidad,
  RegistroParametroSistema,
} from './catalogs.service.ts';

/**
 * Define el tipo ClientePrismaSimilar para catalogs.repository.
 */
type ClientePrismaSimilar = Pick<
  PrismaClient,
  'specialty' | 'serviceCategory' | 'requestStatus' | 'systemParameter' | 'holiday'
>;

/**
 * Convierte especialidad en catalogs.repository.
 * @param row - Valor de row.
 */
function mapearEspecialidad(row: {
  id: number;
  code: string;
  name: string;
  description: string | null;
  status: string;
}): RegistroEspecialidad {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    status: row.status === 'ACTIVA' ? 'ACTIVA' : 'INACTIVA',
  };
}

/**
 * Convierte categoria en catalogs.repository.
 * @param row - Valor de row.
 */
function mapearCategoria(row: {
  id: number;
  code: string;
  name: string;
  specialtyId: number;
  defaultPriority: string;
  status: string;
  specialty?: { id: number; code: string; name: string } | null;
}): RegistroCategoriaServicio {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    specialtyId: row.specialtyId,
    specialty: row.specialty ?? null,
    defaultPriority: row.defaultPriority as Prioridad,
    status: row.status === 'ACTIVA' ? 'ACTIVA' : 'INACTIVA',
  };
}

/**
 * Realiza la operación fecha sin hora en catalogs.repository.
 * @param value - Valor de value.
 */
function aFechaSinHora(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Representa catalogos prisma del módulo catalogs.repository.
 */
export class RepositorioCatalogosPrisma implements IRepositorioCatalogos {
  constructor(private readonly client: ClientePrismaSimilar) {}

  /**
   * Lista especialidades en catalogs.repository.
   */
  public async listarEspecialidades(): Promise<RegistroEspecialidad[]> {
    const rows = await this.client.specialty.findMany({ orderBy: { id: 'asc' } });
    return rows.map(mapearEspecialidad);
  }

  /**
   * Busca especialidad por id en catalogs.repository.
   * @param id - Valor de id.
   */
  public async buscarEspecialidadPorId(id: number): Promise<RegistroEspecialidad | null> {
    const row = await this.client.specialty.findUnique({ where: { id } });
    return row ? mapearEspecialidad(row) : null;
  }

  /**
   * Busca especialidad por codigo en catalogs.repository.
   * @param code - Valor de code.
   */
  public async buscarEspecialidadPorCodigo(code: string): Promise<RegistroEspecialidad | null> {
    const row = await this.client.specialty.findUnique({ where: { code } });
    return row ? mapearEspecialidad(row) : null;
  }

  /**
   * Busca especialidad por nombre en catalogs.repository.
   * @param name - Valor de name.
   */
  public async buscarEspecialidadPorNombre(name: string): Promise<RegistroEspecialidad | null> {
    const row = await this.client.specialty.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
    return row ? mapearEspecialidad(row) : null;
  }

  /**
   * Crea especialidad en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad> {
    const row = await this.client.specialty.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description ?? null,
      },
    });
    return mapearEspecialidad(row);
  }

  /**
   * Actualiza especialidad en catalogs.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEspecialidad(
    id: number,
    input: ActualizarEspecialidadDto
  ): Promise<RegistroEspecialidad> {
    const row = await this.client.specialty.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });
    return mapearEspecialidad(row);
  }

  /**
   * Lista categorias en catalogs.repository.
   */
  public async listarCategorias(): Promise<RegistroCategoriaServicio[]> {
    const rows = await this.client.serviceCategory.findMany({
      include: { specialty: { select: { id: true, code: true, name: true } } },
      orderBy: { id: 'asc' },
    });
    return rows.map(mapearCategoria);
  }

  /**
   * Busca categoria por id en catalogs.repository.
   * @param id - Valor de id.
   */
  public async buscarCategoriaPorId(id: number): Promise<RegistroCategoriaServicio | null> {
    const row = await this.client.serviceCategory.findUnique({
      where: { id },
      include: { specialty: { select: { id: true, code: true, name: true } } },
    });
    return row ? mapearCategoria(row) : null;
  }

  /**
   * Busca categoria por codigo en catalogs.repository.
   * @param code - Valor de code.
   */
  public async buscarCategoriaPorCodigo(code: string): Promise<RegistroCategoriaServicio | null> {
    const row = await this.client.serviceCategory.findUnique({
      where: { code },
      include: { specialty: { select: { id: true, code: true, name: true } } },
    });
    return row ? mapearCategoria(row) : null;
  }

  /**
   * Crea categoria en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio> {
    const row = await this.client.serviceCategory.create({
      data: {
        code: input.code,
        name: input.name,
        specialtyId: input.specialtyId,
        defaultPriority: input.defaultPriority,
      },
      include: { specialty: { select: { id: true, code: true, name: true } } },
    });
    return mapearCategoria(row);
  }

  /**
   * Actualiza categoria en catalogs.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio> {
    const row = await this.client.serviceCategory.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.specialtyId !== undefined ? { specialtyId: input.specialtyId } : {}),
        ...(input.defaultPriority !== undefined
          ? { defaultPriority: input.defaultPriority }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
      include: { specialty: { select: { id: true, code: true, name: true } } },
    });
    return mapearCategoria(row);
  }

  /**
   * Lista estados en catalogs.repository.
   */
  public async listarEstados(): Promise<RegistroEstadoSolicitud[]> {
    const rows = await this.client.requestStatus.findMany({ orderBy: { sortOrder: 'asc' } });
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      isTerminal: row.isTerminal,
      sortOrder: row.sortOrder,
    }));
  }

  /**
   * Lista parametros en catalogs.repository.
   */
  public async listarParametros(): Promise<RegistroParametroSistema[]> {
    const rows = await this.client.systemParameter.findMany({ orderBy: { key: 'asc' } });
    return rows.map((row) => ({
      key: row.key,
      value: row.value,
      description: row.description,
      updatedBy: row.updatedBy,
      updatedAt: row.updatedAt,
    }));
  }

  /**
   * Busca parametro por clave en catalogs.repository.
   * @param key - Valor de key.
   */
  public async buscarParametroPorClave(key: string): Promise<RegistroParametroSistema | null> {
    const row = await this.client.systemParameter.findUnique({ where: { key } });
    // Condición: !row.
    if (!row) return null;
    return {
      key: row.key,
      value: row.value,
      description: row.description,
      updatedBy: row.updatedBy,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Actualiza parametro en catalogs.repository.
   * @param key - Valor de key.
   * @param input - Valor de input.
   * @param updatedBy - Valor de updatedBy.
   */
  public async actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema> {
    const row = await this.client.systemParameter.update({
      where: { key },
      data: {
        value: input.value as Prisma.InputJsonValue,
        ...(input.description !== undefined ? { description: input.description } : {}),
        updatedBy,
      },
    });
    return {
      key: row.key,
      value: row.value,
      description: row.description,
      updatedBy: row.updatedBy,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Lista feriados en catalogs.repository.
   */
  public async listarFeriados(): Promise<RegistroFeriado[]> {
    const rows = await this.client.holiday.findMany({ orderBy: { date: 'asc' } });
    return rows.map((row) => ({
      date: row.date.toISOString().slice(0, 10),
      name: row.name,
    }));
  }

  /**
   * Busca feriado en catalogs.repository.
   * @param date - Valor de date.
   */
  public async buscarFeriado(date: string): Promise<RegistroFeriado | null> {
    const row = await this.client.holiday.findUnique({ where: { date: aFechaSinHora(date) } });
    return row ? { date: row.date.toISOString().slice(0, 10), name: row.name } : null;
  }

  /**
   * Crea feriado en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado> {
    const row = await this.client.holiday.create({
      data: { date: aFechaSinHora(input.date), name: input.name },
    });
    return { date: row.date.toISOString().slice(0, 10), name: row.name };
  }

  /**
   * Elimina feriado en catalogs.repository.
   * @param date - Valor de date.
   */
  public async eliminarFeriado(date: string): Promise<void> {
    await this.client.holiday.delete({ where: { date: aFechaSinHora(date) } });
  }
}

/**
 * Representa catalogos memoria del módulo catalogs.repository.
 */
export class RepositorioCatalogosMemoria implements IRepositorioCatalogos {
  private specialties = new Map<number, RegistroEspecialidad>();
  private categories = new Map<number, RegistroCategoriaServicio>();
  private statuses: RegistroEstadoSolicitud[] = [];
  private parameters = new Map<string, RegistroParametroSistema>();
  private holidays = new Map<string, RegistroFeriado>();
  private nextSpecialtyId = 1;
  private nextCategoryId = 1;

  constructor(
    initial: {
      specialties?: RegistroEspecialidad[];
      categories?: RegistroCategoriaServicio[];
      statuses?: RegistroEstadoSolicitud[];
      parameters?: RegistroParametroSistema[];
      holidays?: RegistroFeriado[];
    } = {}
  ) {
    // Bucle: for (const specialty of initial.specialties ?? []) { .
    for (const specialty of initial.specialties ?? []) {
      this.specialties.set(specialty.id, { ...specialty });
      this.nextSpecialtyId = Math.max(this.nextSpecialtyId, specialty.id + 1);
    }
    // Bucle: for (const category of initial.categories ?? []) { .
    for (const category of initial.categories ?? []) {
      this.categories.set(category.id, { ...category });
      this.nextCategoryId = Math.max(this.nextCategoryId, category.id + 1);
    }
    this.statuses = (initial.statuses ?? []).map((status) => ({ ...status }));
    // Bucle: for (const parameter of initial.parameters ?? []) { .
    for (const parameter of initial.parameters ?? []) {
      this.parameters.set(parameter.key, { ...parameter });
    }
    // Bucle: for (const holiday of initial.holidays ?? []) { .
    for (const holiday of initial.holidays ?? []) {
      this.holidays.set(holiday.date, { ...holiday });
    }
  }

  /**
   * Lista especialidades en catalogs.repository.
   */
  public async listarEspecialidades(): Promise<RegistroEspecialidad[]> {
    return Array.from(this.specialties.values())
      .sort((a, b) => a.id - b.id)
      .map((row) => ({ ...row }));
  }

  /**
   * Busca especialidad por id en catalogs.repository.
   * @param id - Valor de id.
   */
  public async buscarEspecialidadPorId(id: number): Promise<RegistroEspecialidad | null> {
    const row = this.specialties.get(id);
    return row ? { ...row } : null;
  }

  /**
   * Busca especialidad por codigo en catalogs.repository.
   * @param code - Valor de code.
   */
  public async buscarEspecialidadPorCodigo(code: string): Promise<RegistroEspecialidad | null> {
    // Bucle: for (const row of this.specialties.values()) { .
    for (const row of this.specialties.values()) {
      // Condición: row.code.toLowerCase() === code.toLowerCase().
      if (row.code.toLowerCase() === code.toLowerCase()) return { ...row };
    }
    return null;
  }

  /**
   * Busca especialidad por nombre en catalogs.repository.
   * @param name - Valor de name.
   */
  public async buscarEspecialidadPorNombre(name: string): Promise<RegistroEspecialidad | null> {
    // Bucle: for (const row of this.specialties.values()) { .
    for (const row of this.specialties.values()) {
      // Condición: row.name.toLowerCase() === name.toLowerCase().
      if (row.name.toLowerCase() === name.toLowerCase()) return { ...row };
    }
    return null;
  }

  /**
   * Crea especialidad en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearEspecialidad(input: CrearEspecialidadDto): Promise<RegistroEspecialidad> {
    const row: RegistroEspecialidad = {
      id: this.nextSpecialtyId++,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      status: 'ACTIVA',
    };
    this.specialties.set(row.id, row);
    return { ...row };
  }

  /**
   * Actualiza especialidad en catalogs.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarEspecialidad(
    id: number,
    input: ActualizarEspecialidadDto
  ): Promise<RegistroEspecialidad> {
    const row = this.specialties.get(id);
    // Condición: !row.
    if (!row) throw new Error('ESPECIALIDAD_NO_ENCONTRADA');
    Object.assign(row, input);
    return { ...row };
  }

  /**
   * Lista categorias en catalogs.repository.
   */
  public async listarCategorias(): Promise<RegistroCategoriaServicio[]> {
    return Array.from(this.categories.values())
      .sort((a, b) => a.id - b.id)
      .map((row) => ({ ...row, specialty: row.specialty ? { ...row.specialty } : null }));
  }

  /**
   * Busca categoria por id en catalogs.repository.
   * @param id - Valor de id.
   */
  public async buscarCategoriaPorId(id: number): Promise<RegistroCategoriaServicio | null> {
    const row = this.categories.get(id);
    return row ? { ...row, specialty: row.specialty ? { ...row.specialty } : null } : null;
  }

  /**
   * Busca categoria por codigo en catalogs.repository.
   * @param code - Valor de code.
   */
  public async buscarCategoriaPorCodigo(code: string): Promise<RegistroCategoriaServicio | null> {
    // Bucle: for (const row of this.categories.values()) { .
    for (const row of this.categories.values()) {
      // Condición: row.code.toLowerCase() === code.toLowerCase().
      if (row.code.toLowerCase() === code.toLowerCase()) {
        return { ...row, specialty: row.specialty ? { ...row.specialty } : null };
      }
    }
    return null;
  }

  /**
   * Crea categoria en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearCategoria(input: CrearCategoriaServicioDto): Promise<RegistroCategoriaServicio> {
    const specialty = this.specialties.get(input.specialtyId);
    const row: RegistroCategoriaServicio = {
      id: this.nextCategoryId++,
      code: input.code,
      name: input.name,
      specialtyId: input.specialtyId,
      specialty: specialty ? { id: specialty.id, code: specialty.code, name: specialty.name } : null,
      defaultPriority: input.defaultPriority,
      status: 'ACTIVA',
    };
    this.categories.set(row.id, row);
    return { ...row, specialty: row.specialty ? { ...row.specialty } : null };
  }

  /**
   * Actualiza categoria en catalogs.repository.
   * @param id - Valor de id.
   * @param input - Valor de input.
   */
  public async actualizarCategoria(
    id: number,
    input: ActualizarCategoriaServicioDto
  ): Promise<RegistroCategoriaServicio> {
    const row = this.categories.get(id);
    // Condición: !row.
    if (!row) throw new Error('CATEGORIA_NO_ENCONTRADA');
    // Condición: input.specialtyId !== undefined.
    if (input.specialtyId !== undefined) {
      row.specialtyId = input.specialtyId;
      const specialty = this.specialties.get(input.specialtyId);
      row.specialty = specialty
        ? { id: specialty.id, code: specialty.code, name: specialty.name }
        : null;
    }
    // Condición: input.code !== undefined.
    if (input.code !== undefined) row.code = input.code;
    // Condición: input.name !== undefined.
    if (input.name !== undefined) row.name = input.name;
    // Condición: input.defaultPriority !== undefined.
    if (input.defaultPriority !== undefined) row.defaultPriority = input.defaultPriority;
    // Condición: input.status !== undefined.
    if (input.status !== undefined) row.status = input.status;
    return { ...row, specialty: row.specialty ? { ...row.specialty } : null };
  }

  /**
   * Lista estados en catalogs.repository.
   */
  public async listarEstados(): Promise<RegistroEstadoSolicitud[]> {
    return this.statuses.map((row) => ({ ...row }));
  }

  /**
   * Lista parametros en catalogs.repository.
   */
  public async listarParametros(): Promise<RegistroParametroSistema[]> {
    return Array.from(this.parameters.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((row) => ({ ...row }));
  }

  /**
   * Busca parametro por clave en catalogs.repository.
   * @param key - Valor de key.
   */
  public async buscarParametroPorClave(key: string): Promise<RegistroParametroSistema | null> {
    const row = this.parameters.get(key);
    return row ? { ...row } : null;
  }

  /**
   * Actualiza parametro en catalogs.repository.
   * @param key - Valor de key.
   * @param input - Valor de input.
   * @param updatedBy - Valor de updatedBy.
   */
  public async actualizarParametro(
    key: string,
    input: ActualizarParametroDto,
    updatedBy: string
  ): Promise<RegistroParametroSistema> {
    const row = this.parameters.get(key);
    // Condición: !row.
    if (!row) throw new Error('PARAMETRO_NO_ENCONTRADO');
    row.value = input.value;
    // Condición: input.description !== undefined.
    if (input.description !== undefined) row.description = input.description;
    row.updatedBy = updatedBy;
    row.updatedAt = new Date();
    return { ...row };
  }

  /**
   * Lista feriados en catalogs.repository.
   */
  public async listarFeriados(): Promise<RegistroFeriado[]> {
    return Array.from(this.holidays.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((row) => ({ ...row }));
  }

  /**
   * Busca feriado en catalogs.repository.
   * @param date - Valor de date.
   */
  public async buscarFeriado(date: string): Promise<RegistroFeriado | null> {
    const row = this.holidays.get(date);
    return row ? { ...row } : null;
  }

  /**
   * Crea feriado en catalogs.repository.
   * @param input - Valor de input.
   */
  public async crearFeriado(input: CrearFeriadoDto): Promise<RegistroFeriado> {
    const row: RegistroFeriado = { date: input.date, name: input.name };
    this.holidays.set(row.date, row);
    return { ...row };
  }

  /**
   * Elimina feriado en catalogs.repository.
   * @param date - Valor de date.
   */
  public async eliminarFeriado(date: string): Promise<void> {
    this.holidays.delete(date);
  }
}
