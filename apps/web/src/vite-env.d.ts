/// <reference types="vite/client" />

/**
 * Describe la estructura de meta env usada en vite-env.d.
 */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_APP_NAME?: string;
}
