/**
 * apps/web/src/app/providers.tsx
 * agrupa código del proyecto ServiGest.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProveedorAutenticacion } from '../auth/AuthContext';
import { ProveedorAviso } from '../components/Toast';

/**
 * Realiza la operación aplicacion en providers.
 */
export function ProveedoresAplicacion({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 20_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ProveedorAviso>
        <ProveedorAutenticacion>{children}</ProveedorAutenticacion>
      </ProveedorAviso>
    </QueryClientProvider>
  );
}
