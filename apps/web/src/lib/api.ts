/**
 * apps/web/src/lib/api.ts
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import type { RespuestaLista } from './types';

/**
 * Constante API_URL de configuración de api.
 */
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

/**
 * Valor accessToken utilizado en api.
 */
/**
 * Valor accessToken utilizado en api.
 */
let accessToken: string | null = null;
/**
 * Valor refreshPromise utilizado en api.
 */
/**
 * Valor refreshPromise utilizado en api.
 */
let refreshPromise: Promise<string | null> | null = null;

/**
 * Establece token acceso en api.
 * @param token - Valor de token.
 */
export function establecerTokenAcceso(token: string | null): void {
  accessToken = token;
}

/**
 * Obtiene token acceso en api.
 */
export function obtenerTokenAcceso(): string | null {
  return accessToken;
}

/**
 * Representa api del módulo api.
 */
export class ErrorApi extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field: string; issue: string }>;
  public readonly requestId?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ field: string; issue: string }>,
    requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

/**
 * Describe la estructura de solicitud usada en api.
 */
interface OpcionesSolicitud {
  method?: string;
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
  retry?: boolean;
  headers?: Record<string, string>;
}

/**
 * Procesa respuesta en api.
 * @param response - Valor de response.
 */
async function procesarRespuesta(response: Response): Promise<unknown> {
  // Condición: response.status === 204.
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') ?? '';
  // Condición: contentType.includes('application/json').
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

/**
 * Renueva token acceso en api.
 */
export async function refrescarTokenAcceso(): Promise<string | null> {
  // Condición: refreshPromise.
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    // Bloque con manejo controlado de errores.
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      // Condición: !response.ok.
      if (!response.ok) {
        accessToken = null;
        return null;
      }
      const payload = (await response.json()) as { data?: { accessToken?: string } };
      accessToken = payload.data?.accessToken ?? null;
      return accessToken;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Realiza una petición HTTP a la API y devuelve el cuerpo procesado.
 * @param path - Valor de path.
 * @param options - Valor de options.
 */
export async function solicitarApi<T>(path: string, options: OpcionesSolicitud = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    formData,
    auth = true,
    retry = true,
    headers = {},
  } = options;

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  // Condición: auth && accessToken.
  if (auth && accessToken) {
    finalHeaders.Authorization = `Bearer ${accessToken}`;
  }

  let payload: BodyInit | undefined;
  // Condición: formData.
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: finalHeaders,
    body: payload,
    credentials: 'include',
  });

  const retryableAuthPath = !['/auth/login', '/auth/refresh', '/auth/logout'].includes(path);
  // Condición: response.status === 401 && auth && retry && retryableAuthPath.
  if (response.status === 401 && auth && retry && retryableAuthPath) {
    const renewed = await refrescarTokenAcceso();
    // Condición: renewed.
    if (renewed) {
      return solicitarApi<T>(path, { ...options, retry: false });
    }
  }

  const data = await procesarRespuesta(response);

  // Condición: !response.ok.
  if (!response.ok) {
    const error = (data as any)?.error;
    throw new ErrorApi(
      response.status,
      error?.code ?? 'ERROR_INTERNO',
      error?.message ?? 'No fue posible completar la operación.',
      error?.details,
      error?.requestId
    );
  }

  return data as T;
}

/**
 * Extrae el contenido de la propiedad data de una respuesta de la API.
 * @param response - Valor de response.
 */
function desenvolver<T>(response: unknown): T {
  return (response as { data?: T } | null)?.data as T;
}

/**
 * Valor api utilizado en api.
 */
export const api = {
  /**
   * Obtiene obtener en api.
   * @param path - Valor de path.
   */
  obtener<T>(path: string): Promise<T> {
    return solicitarApi<{ data: T }>(path).then((response) => desenvolver<T>(response));
  },
  /**
   * Lista listar en api.
   * @param path - Valor de path.
   */
  listar<T>(path: string): Promise<RespuestaLista<T>> {
    return solicitarApi<RespuestaLista<T>>(path);
  },
  /**
   * Enviar enviar en api.
   * @param path - Valor de path.
   * @param body - Valor de body.
   * @param options - Valor de options.
   */
  enviar<T>(path: string, body?: unknown, options: Partial<OpcionesSolicitud> = {}): Promise<T> {
    return solicitarApi<{ data: T }>(path, { ...options, method: 'POST', body }).then(
      (response) => desenvolver<T>(response)
    );
  },
  /**
   * Actualiza actualizar en api.
   * @param path - Valor de path.
   * @param body - Valor de body.
   */
  actualizar<T>(path: string, body?: unknown): Promise<T> {
    return solicitarApi<{ data: T }>(path, { method: 'PATCH', body }).then(
      (response) => desenvolver<T>(response)
    );
  },
  /**
   * Reemplaza reemplazar en api.
   * @param path - Valor de path.
   * @param body - Valor de body.
   */
  reemplazar<T>(path: string, body?: unknown): Promise<T> {
    return solicitarApi<{ data: T }>(path, { method: 'PUT', body }).then(
      (response) => desenvolver<T>(response)
    );
  },
  /**
   * Elimina eliminar en api.
   * @param path - Valor de path.
   */
  eliminar(path: string): Promise<void> {
    return solicitarApi<null>(path, { method: 'DELETE' }).then(() => undefined);
  },
  /**
   * Sube subir en api.
   * @param path - Valor de path.
   * @param file - Valor de file.
   */
  subir<T>(path: string, file: File): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);
    return solicitarApi<{ data: T }>(path, { method: 'POST', formData }).then(
      (response) => desenvolver<T>(response)
    );
  },
};

/**
 * Descarga api en api.
 * @param path - Valor de path.
 * @param retry - Valor de retry.
 */
export async function descargarApi(path: string, retry = true): Promise<Blob> {
  const headers: Record<string, string> = { Accept: '*/*' };
  // Condición: accessToken.
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(`${API_URL}${path}`, {
    headers,
    credentials: 'include',
  });

  // Condición: response.status === 401 && retry.
  if (response.status === 401 && retry) {
    const renewed = await refrescarTokenAcceso();
    // Condición: renewed.
    if (renewed) return descargarApi(path, false);
  }

  // Condición: !response.ok.
  if (!response.ok) {
    throw new ErrorApi(response.status, 'ERROR_DESCARGA', 'No fue posible descargar el archivo.');
  }

  return response.blob();
}
