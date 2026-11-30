/**
 * apps/web/src/auth/AuthContext.tsx
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { UsuarioAutenticado, InicioSesionDto } from '@servigest/shared';
import {
  api,
  obtenerTokenAcceso,
  refrescarTokenAcceso,
  establecerTokenAcceso,
} from '../lib/api';
import type { Usuario } from '../lib/types';

/**
 * Describe la estructura de inicio sesion usada en AuthContext.
 */
interface ResultadoInicioSesion {
  accessToken: string;
  expiresIn: number;
  user: Usuario;
}

/**
 * Describe la estructura de contexto autenticacion usada en AuthContext.
 */
interface ValorContextoAutenticacion {
  user: Usuario | null;
  loading: boolean;
  iniciarSesion: (credentials: InicioSesionDto) => Promise<Usuario>;
  cerrarSesion: () => Promise<void>;
  actualizarUsuario: (user: Usuario) => void;
  refrescarUsuario: () => Promise<void>;
}

/**
 * Valor AuthContext utilizado en AuthContext.
 */
/**
 * Valor AuthContext utilizado en AuthContext.
 */
const AuthContext = createContext<ValorContextoAutenticacion | null>(null);

/**
 * Realiza la operación usuario en AuthContext.
 * @param user - Valor de user.
 */
function comoUsuario(user: UsuarioAutenticado | Usuario): Usuario {
  return { ...user, phone: 'phone' in user ? user.phone ?? null : null };
}

/**
 * Realiza la operación autenticacion en AuthContext.
 */
export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    /**
     * Realiza la operación bootstrap en AuthContext.
     */
    async function bootstrap() {
      // Bloque con manejo controlado de errores.
      try {
        const token = await refrescarTokenAcceso();
        // Condición: !token || !active.
        if (!token || !active) return;
        const profile = await api.obtener<Usuario>('/auth/me');
        // Condición: active.
        if (active) setUser(profile);
      } catch {
        establecerTokenAcceso(null);
        // Condición: active.
        if (active) setUser(null);
      } finally {
        // Condición: active.
        if (active) setLoading(false);
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const iniciarSesion = useCallback(async (credentials: InicioSesionDto) => {
    const result = await api.enviar<ResultadoInicioSesion>('/auth/login', credentials, {
      auth: false,
    });
    establecerTokenAcceso(result.accessToken);
    const profile = comoUsuario(result.user);
    setUser(profile);
    return profile;
  }, []);

  const cerrarSesion = useCallback(async () => {
    // Bloque con manejo controlado de errores.
    try {
      await api.enviar('/auth/logout');
    } catch {
      // La sesión local se limpia incluso si el servidor no responde.
    } finally {
      establecerTokenAcceso(null);
      setUser(null);
    }
  }, []);

  const refrescarUsuario = useCallback(async () => {
    // Condición: !obtenerTokenAcceso().
    if (!obtenerTokenAcceso()) return;
    const profile = await api.obtener<Usuario>('/auth/me');
    setUser(profile);
  }, []);

  const value = useMemo(
    () => ({ user, loading, iniciarSesion, cerrarSesion, actualizarUsuario: setUser, refrescarUsuario }),
    [user, loading, iniciarSesion, cerrarSesion, refrescarUsuario]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Usa autenticacion en AuthContext.
 */
export function usarAutenticacion(): ValorContextoAutenticacion {
  const context = useContext(AuthContext);
  // Condición: !context.
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}
