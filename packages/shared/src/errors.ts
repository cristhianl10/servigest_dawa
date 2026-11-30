/**
 * packages/shared/src/errors.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

export const CODIGOS_ERROR = {
  // Autenticación y Autorización
  CREDENCIALES_INVALIDAS: 'CREDENCIALES_INVALIDAS',
  USUARIO_INACTIVO: 'USUARIO_INACTIVO',
  DEMASIADOS_INTENTOS: 'DEMASIADOS_INTENTOS',
  TOKEN_INVALIDO: 'TOKEN_INVALIDO',
  REFRESH_INVALIDO: 'REFRESH_INVALIDO',
  SIN_PERMISO: 'SIN_PERMISO',
  SIN_ASIGNACION: 'SIN_ASIGNACION',
  
  // Recursos y Validación
  RECURSO_NO_ENCONTRADO: 'RECURSO_NO_ENCONTRADO',
  EMAIL_DUPLICADO: 'EMAIL_DUPLICADO',
  CLIENTE_DUPLICADO: 'CLIENTE_DUPLICADO',
  TECNICO_SIN_ESPECIALIDAD: 'TECNICO_SIN_ESPECIALIDAD',
  ADJUNTO_INVALIDO: 'ADJUNTO_INVALIDO',
  VALIDACION_FALLIDA: 'VALIDACION_FALLIDA',
  RANGO_INVALIDO: 'RANGO_INVALIDO',
  PASSWORD_DEBIL: 'PASSWORD_DEBIL',
  SEDE_NO_ENCONTRADA: 'SEDE_NO_ENCONTRADA',
  CATEGORIA_INVALIDA: 'CATEGORIA_INVALIDA',
  SEDE_NO_PERTENECE_AL_CLIENTE: 'SEDE_NO_PERTENECE_AL_CLIENTE',
  EQUIPO_INVALIDO: 'EQUIPO_INVALIDO',

  // Reglas de Negocio y Transiciones
  TRANSICION_INVALIDA: 'TRANSICION_INVALIDA',
  SOLICITUD_CERRADA: 'SOLICITUD_CERRADA',
  CONFLICTO_VERSION: 'CONFLICTO_VERSION',
  RESOLUCION_REQUERIDA: 'RESOLUCION_REQUERIDA',
  MOTIVO_REQUERIDO: 'MOTIVO_REQUERIDO',
  ESPECIALIDAD_INCOMPATIBLE: 'ESPECIALIDAD_INCOMPATIBLE',
  TECNICO_NO_DISPONIBLE: 'TECNICO_NO_DISPONIBLE',
  CARGA_EXCEDIDA: 'CARGA_EXCEDIDA',
  ASIGNACION_VIGENTE: 'ASIGNACION_VIGENTE',
  ENTIDAD_EN_USO: 'ENTIDAD_EN_USO',

  // Servidor
  ERROR_INTERNO: 'ERROR_INTERNO',
} as const;

/**
 * Define el tipo CodigoError para errors.
 */
export type CodigoError = (typeof CODIGOS_ERROR)[keyof typeof CODIGOS_ERROR];

/**
 * Describe la estructura de error api usada en errors.
 */
export interface DetalleErrorApi {
  field?: string;
  issue: string;
}

/**
 * Describe la estructura de error api usada en errors.
 */
export interface RespuestaErrorApi {
  error: {
    code: CodigoError | string;
    message: string;
    details?: DetalleErrorApi[];
    requestId?: string;
  };
}

/**
 * Describe la estructura de exitosa api usada en errors.
 */
export interface RespuestaExitosaApi<T> {
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}
