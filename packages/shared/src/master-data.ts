/**
 * packages/shared/src/master-data.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';
import { PRIORIDADES } from './priorities.ts';

/**
 * Esquema de validación esquemaEstadoCliente para datos de master-data.
 */
export const esquemaEstadoCliente = z.enum(['ACTIVO', 'INACTIVO']);
/**
 * Esquema de validación esquemaEstadoSede para datos de master-data.
 */
export const esquemaEstadoSede = z.enum(['ACTIVA', 'INACTIVA']);
/**
 * Esquema de validación esquemaEstadoEquipo para datos de master-data.
 */
export const esquemaEstadoEquipo = z.enum(['OPERATIVO', 'FUERA_SERVICIO']);
/**
 * Esquema de validación esquemaDisponibilidadTecnico para datos de master-data.
 */
export const esquemaDisponibilidadTecnico = z.enum(['DISPONIBLE', 'NO_DISPONIBLE']);
/**
 * Esquema de validación esquemaEstadoCatalogo para datos de master-data.
 */
export const esquemaEstadoCatalogo = z.enum(['ACTIVA', 'INACTIVA']);
/**
 * Esquema de validación esquemaNivelEspecialidad para datos de master-data.
 */
export const esquemaNivelEspecialidad = z.enum(['BASICO', 'INTERMEDIO', 'AVANZADO']);

/**
 * Valor paginationSchema utilizado en master-data.
 */
/**
 * Valor paginationSchema utilizado en master-data.
 */
const paginationSchema = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

/**
 * Valor rucSchema utilizado en master-data.
 */
/**
 * Valor rucSchema utilizado en master-data.
 */
const rucSchema = z
  .string()
  .regex(/^\d{13}$/, 'El RUC debe tener 13 dígitos numéricos');

/**
 * Esquema de validación esquemaCrearCliente para datos de master-data.
 */
export const esquemaCrearCliente = z.object({
  ruc: rucSchema,
  businessName: z.string().min(3).max(160),
  tradeName: z.string().max(160).nullable().optional(),
  email: z.string().email('Correo electrónico no válido'),
  phone: z.string().max(20).nullable().optional(),
  address: z.string().max(500).nullable().optional(),
});
/**
 * Define el tipo CrearClienteDto para master-data.
 */
export type CrearClienteDto = z.infer<typeof esquemaCrearCliente>;

/**
 * Esquema de validación esquemaActualizarCliente para datos de master-data.
 */
export const esquemaActualizarCliente = z
  .object({
    ruc: rucSchema.optional(),
    businessName: z.string().min(3).max(160).optional(),
    tradeName: z.string().max(160).nullable().optional(),
    email: z.string().email('Correo electrónico no válido').optional(),
    phone: z.string().max(20).nullable().optional(),
    address: z.string().max(500).nullable().optional(),
    status: esquemaEstadoCliente.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarClienteDto para master-data.
 */
export type ActualizarClienteDto = z.infer<typeof esquemaActualizarCliente>;

/**
 * Esquema de validación esquemaFiltroListaClientes para datos de master-data.
 */
export const esquemaFiltroListaClientes = z.object({
  ...paginationSchema,
  search: z.string().trim().max(160).optional(),
  status: esquemaEstadoCliente.optional(),
});
/**
 * Define el tipo FiltroListaClientes para master-data.
 */
export type FiltroListaClientes = z.infer<typeof esquemaFiltroListaClientes>;

/**
 * Esquema de validación esquemaCrearSede para datos de master-data.
 */
export const esquemaCrearSede = z.object({
  name: z.string().min(2).max(120),
  address: z.string().min(5).max(500),
  city: z.string().max(80).default('Guayaquil'),
  contactName: z.string().max(120).nullable().optional(),
  contactPhone: z.string().max(20).nullable().optional(),
});
/**
 * Define el tipo CrearSedeDto para master-data.
 */
export type CrearSedeDto = z.infer<typeof esquemaCrearSede>;

/**
 * Esquema de validación esquemaActualizarSede para datos de master-data.
 */
export const esquemaActualizarSede = z
  .object({
    name: z.string().min(2).max(120).optional(),
    address: z.string().min(5).max(500).optional(),
    city: z.string().max(80).optional(),
    contactName: z.string().max(120).nullable().optional(),
    contactPhone: z.string().max(20).nullable().optional(),
    status: esquemaEstadoSede.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarSedeDto para master-data.
 */
export type ActualizarSedeDto = z.infer<typeof esquemaActualizarSede>;

/**
 * Esquema de validación esquemaCrearEquipo para datos de master-data.
 */
export const esquemaCrearEquipo = z.object({
  code: z.string().min(2).max(40),
  name: z.string().min(2).max(120),
  assetType: z.string().max(60).nullable().optional(),
  serialNumber: z.string().max(80).nullable().optional(),
});
/**
 * Define el tipo CrearEquipoDto para master-data.
 */
export type CrearEquipoDto = z.infer<typeof esquemaCrearEquipo>;

/**
 * Esquema de validación esquemaActualizarEquipo para datos de master-data.
 */
export const esquemaActualizarEquipo = z
  .object({
    code: z.string().min(2).max(40).optional(),
    name: z.string().min(2).max(120).optional(),
    assetType: z.string().max(60).nullable().optional(),
    serialNumber: z.string().max(80).nullable().optional(),
    status: esquemaEstadoEquipo.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarEquipoDto para master-data.
 */
export type ActualizarEquipoDto = z.infer<typeof esquemaActualizarEquipo>;

/**
 * Esquema de validación esquemaEspecialidadTecnico para datos de master-data.
 */
export const esquemaEspecialidadTecnico = z.object({
  specialtyId: z.number().int().positive(),
  level: esquemaNivelEspecialidad.default('INTERMEDIO'),
});
/**
 * Define el tipo EspecialidadTecnicoDto para master-data.
 */
export type EspecialidadTecnicoDto = z.infer<typeof esquemaEspecialidadTecnico>;

/**
 * Esquema de validación esquemaCrearTecnico para datos de master-data.
 */
export const esquemaCrearTecnico = z.object({
  userId: z.string().uuid('Identificador de usuario no válido'),
  employeeCode: z.string().min(2).max(20),
  maxConcurrentLoad: z.number().int().positive().max(50).default(5),
  availability: esquemaDisponibilidadTecnico.default('DISPONIBLE'),
  specialties: z.array(esquemaEspecialidadTecnico).min(1, 'Debe registrar al menos una especialidad'),
});
/**
 * Define el tipo CrearTecnicoDto para master-data.
 */
export type CrearTecnicoDto = z.infer<typeof esquemaCrearTecnico>;

/**
 * Esquema de validación esquemaActualizarTecnico para datos de master-data.
 */
export const esquemaActualizarTecnico = z
  .object({
    employeeCode: z.string().min(2).max(20).optional(),
    maxConcurrentLoad: z.number().int().positive().max(50).optional(),
    availability: esquemaDisponibilidadTecnico.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarTecnicoDto para master-data.
 */
export type ActualizarTecnicoDto = z.infer<typeof esquemaActualizarTecnico>;

/**
 * Esquema de validación esquemaReemplazarEspecialidadesTecnico para datos de master-data.
 */
export const esquemaReemplazarEspecialidadesTecnico = z.object({
  specialties: z.array(esquemaEspecialidadTecnico).min(1, 'Debe registrar al menos una especialidad'),
});
/**
 * Define el tipo ReemplazarEspecialidadesTecnicoDto para master-data.
 */
export type ReemplazarEspecialidadesTecnicoDto = z.infer<
  typeof esquemaReemplazarEspecialidadesTecnico
>;

/**
 * Esquema de validación esquemaFiltroListaTecnicos para datos de master-data.
 */
export const esquemaFiltroListaTecnicos = z.object({
  ...paginationSchema,
  specialtyId: z.coerce.number().int().positive().optional(),
  availability: esquemaDisponibilidadTecnico.optional(),
  status: z.enum(['ACTIVO', 'INACTIVO']).optional(),
  search: z.string().trim().max(120).optional(),
});
/**
 * Define el tipo FiltroListaTecnicos para master-data.
 */
export type FiltroListaTecnicos = z.infer<typeof esquemaFiltroListaTecnicos>;

/**
 * Esquema de validación esquemaCrearEspecialidad para datos de master-data.
 */
export const esquemaCrearEspecialidad = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(3).max(100),
  description: z.string().max(500).nullable().optional(),
});
/**
 * Define el tipo CrearEspecialidadDto para master-data.
 */
export type CrearEspecialidadDto = z.infer<typeof esquemaCrearEspecialidad>;

/**
 * Esquema de validación esquemaActualizarEspecialidad para datos de master-data.
 */
export const esquemaActualizarEspecialidad = z
  .object({
    code: z.string().min(2).max(30).optional(),
    name: z.string().min(3).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
    status: esquemaEstadoCatalogo.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarEspecialidadDto para master-data.
 */
export type ActualizarEspecialidadDto = z.infer<typeof esquemaActualizarEspecialidad>;

/**
 * Esquema de validación esquemaCrearCategoriaServicio para datos de master-data.
 */
export const esquemaCrearCategoriaServicio = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(3).max(120),
  specialtyId: z.number().int().positive(),
  defaultPriority: z.enum(PRIORIDADES).default('MEDIA'),
});
/**
 * Define el tipo CrearCategoriaServicioDto para master-data.
 */
export type CrearCategoriaServicioDto = z.infer<typeof esquemaCrearCategoriaServicio>;

/**
 * Esquema de validación esquemaActualizarCategoriaServicio para datos de master-data.
 */
export const esquemaActualizarCategoriaServicio = z
  .object({
    code: z.string().min(2).max(30).optional(),
    name: z.string().min(3).max(120).optional(),
    specialtyId: z.number().int().positive().optional(),
    defaultPriority: z.enum(PRIORIDADES).optional(),
    status: esquemaEstadoCatalogo.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
/**
 * Define el tipo ActualizarCategoriaServicioDto para master-data.
 */
export type ActualizarCategoriaServicioDto = z.infer<typeof esquemaActualizarCategoriaServicio>;

/**
 * Esquema de validación esquemaActualizarParametro para datos de master-data.
 */
export const esquemaActualizarParametro = z.object({
  value: z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.unknown()),
    z.record(z.unknown()),
  ]),
  description: z.string().max(300).nullable().optional(),
});
/**
 * Define el tipo ActualizarParametroDto para master-data.
 */
export type ActualizarParametroDto = z.infer<typeof esquemaActualizarParametro>;

/**
 * Esquema de validación esquemaCrearFeriado para datos de master-data.
 */
export const esquemaCrearFeriado = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato esperado YYYY-MM-DD'),
  name: z.string().min(3).max(120),
});
/**
 * Define el tipo CrearFeriadoDto para master-data.
 */
export type CrearFeriadoDto = z.infer<typeof esquemaCrearFeriado>;
