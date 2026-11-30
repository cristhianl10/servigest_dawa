/**
 * apps/web/src/components/Toast.tsx
 * define un componente reutilizable de interfaz.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * Define el tipo TonoAviso para Toast.
 */
type TonoAviso = 'info' | 'success' | 'error';

/**
 * Describe la estructura de Aviso usada en Toast.
 */
interface Aviso {
  id: number;
  titulo: string;
  mensaje?: string;
  tono: TonoAviso;
}

/**
 * Describe la estructura de contexto aviso usada en Toast.
 */
interface ValorContextoAviso {
  notificar: (aviso: Omit<Aviso, 'id'>) => void;
  exito: (titulo: string, mensaje?: string) => void;
  fallo: (titulo: string, mensaje?: string) => void;
}

/**
 * Valor ContextoAviso utilizado en Toast.
 */
/**
 * Valor ContextoAviso utilizado en Toast.
 */
const ContextoAviso = createContext<ValorContextoAviso | null>(null);
/**
 * Valor contador utilizado en Toast.
 */
/**
 * Valor contador utilizado en Toast.
 */
let contador = 0;

/**
 * Realiza la operación aviso en Toast.
 */
export function ProveedorAviso({ children }: { children: ReactNode }) {
  const [avisos, establecerAvisos] = useState<Aviso[]>([]);

  const descartar = useCallback((id: number) => {
    establecerAvisos((current) => current.filter((aviso) => aviso.id !== id));
  }, []);

  const notificar = useCallback(
    (aviso: Omit<Aviso, 'id'>) => {
      const id = ++contador;
      establecerAvisos((current) => [...current.slice(-4), { ...aviso, id }]);
      window.setTimeout(() => descartar(id), 5500);
    },
    [descartar]
  );

  const valor = useMemo<ValorContextoAviso>(
    () => ({
      notificar,
      exito: (titulo, mensaje) => notificar({ titulo, mensaje, tono: 'success' }),
      fallo: (titulo, mensaje) => notificar({ titulo, mensaje, tono: 'error' }),
    }),
    [notificar]
  );

  return (
    <ContextoAviso.Provider value={valor}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {avisos.map((aviso) => (
          <div key={aviso.id} className={`toast toast-${aviso.tono}`} role="status">
            <div>
              <strong>{aviso.titulo}</strong>
              {aviso.mensaje && <p>{aviso.mensaje}</p>}
            </div>
            <button
              type="button"
              className="toast-close"
              aria-label="Cerrar notificación"
              onClick={() => descartar(aviso.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ContextoAviso.Provider>
  );
}

/**
 * Usa aviso en Toast.
 */
export function usarAviso(): ValorContextoAviso {
  const context = useContext(ContextoAviso);
  // Condición: !context.
  if (!context) throw new Error('usarAviso debe usarse dentro de ProveedorAviso');
  return context;
}
