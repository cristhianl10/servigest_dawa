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

interface ResultadoInicioSesion {
  accessToken: string;
  expiresIn: number;
  user: Usuario;
}

interface ValorContextoAutenticacion {
  user: Usuario | null;
  loading: boolean;
  iniciarSesion: (credentials: InicioSesionDto) => Promise<Usuario>;
  cerrarSesion: () => Promise<void>;
  actualizarUsuario: (user: Usuario) => void;
  refrescarUsuario: () => Promise<void>;
}

const AuthContext = createContext<ValorContextoAutenticacion | null>(null);

function comoUsuario(user: UsuarioAutenticado | Usuario): Usuario {
  return { ...user, phone: 'phone' in user ? user.phone ?? null : null };
}

export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const token = await refrescarTokenAcceso();
        if (!token || !active) return;
        const profile = await api.obtener<Usuario>('/auth/me');
        if (active) setUser(profile);
      } catch {
        establecerTokenAcceso(null);
        if (active) setUser(null);
      } finally {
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

export function usarAutenticacion(): ValorContextoAutenticacion {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}
