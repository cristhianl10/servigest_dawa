/**
 * apps/api/src/main.ts
 * es el punto de entrada: carga entorno, crea la aplicación y abre el puerto.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import dotenv from 'dotenv';
dotenv.config();

import { crearAplicacion } from './app';

/**
 * Valor port utilizado en main.
 */
/**
 * Valor port utilizado en main.
 */
const port = process.env.PORT || 3000;
/**
 * Valor app utilizado en main.
 */
/**
 * Valor app utilizado en main.
 */
const app = crearAplicacion();

app.listen(port, () => {
  console.log(`[ServiGest API] Servidor ejecutándose en http://localhost:${port}`);
  console.log(`[ServiGest API] Entorno: ${process.env.NODE_ENV || 'development'}`);
});
