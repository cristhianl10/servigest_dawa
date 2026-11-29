import { z } from 'zod';
import { PRIORIDADES } from './priorities.ts';

export const esquemaEstadoCliente = z.enum(['ACTIVO', 'INACTIVO']);
export const esquemaEstadoSede = z.enum(['ACTIVA', 'INACTIVA']);
export const esquemaEstadoEquipo = z.enum(['OPERATIVO', 'FUERA_SERVICIO']);
export const esquemaDisponibilidadTecnico = z.enum(['DISPONIBLE', 'NO_DISPONIBLE']);
export const esquemaEstadoCatalogo = z.enum(['ACTIVA', 'INACTIVA']);
export const esquemaNivelEspecialidad = z.enum(['BASICO', 'INTERMEDIO', 'AVANZADO']);

const paginationSchema = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

const rucSchema = z
  .string()
  .regex(/^\d{13}$/, 'El RUC debe tener 13 dígitos numéricos');

export const esquemaCrearCliente = z.object({
  ruc: rucSchema,
  businessName: z.string().min(3).max(160),
  tradeName: z.string().max(160).nullable().optional(),
  email: z.string().email('Correo electrónico no válido'),
  phone: z.string().max(20).nullable().optional(),
  address: z.string().max(500).nullable().optional(),
});
export type CrearClienteDto = z.infer<typeof esquemaCrearCliente>;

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
export type ActualizarClienteDto = z.infer<typeof esquemaActualizarCliente>;

export const esquemaFiltroListaClientes = z.object({
  ...paginationSchema,
  search: z.string().trim().max(160).optional(),
  status: esquemaEstadoCliente.optional(),
});
export type FiltroListaClientes = z.infer<typeof esquemaFiltroListaClientes>;

export const esquemaCrearSede = z.object({
  name: z.string().min(2).max(120),
  address: z.string().min(5).max(500),
  city: z.string().max(80).default('Guayaquil'),
  contactName: z.string().max(120).nullable().optional(),
  contactPhone: z.string().max(20).nullable().optional(),
});
export type CrearSedeDto = z.infer<typeof esquemaCrearSede>;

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
export type ActualizarSedeDto = z.infer<typeof esquemaActualizarSede>;

export const esquemaCrearEquipo = z.object({
  code: z.string().min(2).max(40),
  name: z.string().min(2).max(120),
  assetType: z.string().max(60).nullable().optional(),
  serialNumber: z.string().max(80).nullable().optional(),
});
export type CrearEquipoDto = z.infer<typeof esquemaCrearEquipo>;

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
export type ActualizarEquipoDto = z.infer<typeof esquemaActualizarEquipo>;

export const esquemaEspecialidadTecnico = z.object({
  specialtyId: z.number().int().positive(),
  level: esquemaNivelEspecialidad.default('INTERMEDIO'),
});
export type EspecialidadTecnicoDto = z.infer<typeof esquemaEspecialidadTecnico>;

export const esquemaCrearTecnico = z.object({
  userId: z.string().uuid('Identificador de usuario no válido'),
  employeeCode: z.string().min(2).max(20),
  maxConcurrentLoad: z.number().int().positive().max(50).default(5),
  availability: esquemaDisponibilidadTecnico.default('DISPONIBLE'),
  specialties: z.array(esquemaEspecialidadTecnico).min(1, 'Debe registrar al menos una especialidad'),
});
export type CrearTecnicoDto = z.infer<typeof esquemaCrearTecnico>;

export const esquemaActualizarTecnico = z
  .object({
    employeeCode: z.string().min(2).max(20).optional(),
    maxConcurrentLoad: z.number().int().positive().max(50).optional(),
    availability: esquemaDisponibilidadTecnico.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debe enviar al menos un campo para actualizar',
  });
export type ActualizarTecnicoDto = z.infer<typeof esquemaActualizarTecnico>;

export const esquemaReemplazarEspecialidadesTecnico = z.object({
  specialties: z.array(esquemaEspecialidadTecnico).min(1, 'Debe registrar al menos una especialidad'),
});
export type ReemplazarEspecialidadesTecnicoDto = z.infer<
  typeof esquemaReemplazarEspecialidadesTecnico
>;

export const esquemaFiltroListaTecnicos = z.object({
  ...paginationSchema,
  specialtyId: z.coerce.number().int().positive().optional(),
  availability: esquemaDisponibilidadTecnico.optional(),
  status: z.enum(['ACTIVO', 'INACTIVO']).optional(),
  search: z.string().trim().max(120).optional(),
});
export type FiltroListaTecnicos = z.infer<typeof esquemaFiltroListaTecnicos>;

export const esquemaCrearEspecialidad = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(3).max(100),
  description: z.string().max(500).nullable().optional(),
});
export type CrearEspecialidadDto = z.infer<typeof esquemaCrearEspecialidad>;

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
export type ActualizarEspecialidadDto = z.infer<typeof esquemaActualizarEspecialidad>;

export const esquemaCrearCategoriaServicio = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(3).max(120),
  specialtyId: z.number().int().positive(),
  defaultPriority: z.enum(PRIORIDADES).default('MEDIA'),
});
export type CrearCategoriaServicioDto = z.infer<typeof esquemaCrearCategoriaServicio>;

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
export type ActualizarCategoriaServicioDto = z.infer<typeof esquemaActualizarCategoriaServicio>;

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
export type ActualizarParametroDto = z.infer<typeof esquemaActualizarParametro>;

export const esquemaCrearFeriado = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato esperado YYYY-MM-DD'),
  name: z.string().min(3).max(120),
});
export type CrearFeriadoDto = z.infer<typeof esquemaCrearFeriado>;
