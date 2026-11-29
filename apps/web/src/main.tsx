import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Aplicacion } from './app/App';
import { ProveedoresAplicacion } from './app/providers';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProveedoresAplicacion>
      <BrowserRouter>
        <Aplicacion />
      </BrowserRouter>
    </ProveedoresAplicacion>
  </StrictMode>
);
