/**
 * apps/web/src/pages/NotFoundPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { Link } from 'react-router-dom';
import { Icono } from '../components/Icon';

/**
 * Realiza la operación no encontrada en NotFoundPage.
 */
export function PaginaNoEncontrada() {
  return (
    <div className="page">
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true"><Icono name="search" size={26} /></span>
        <span className="eyebrow">Error 404</span>
        <h1>Página no encontrada</h1>
        <p>La dirección que buscas no existe o fue movida.</p>
        <Link to="/dashboard" className="btn btn-primary">Volver al dashboard</Link>
      </div>
    </div>
  );
}
