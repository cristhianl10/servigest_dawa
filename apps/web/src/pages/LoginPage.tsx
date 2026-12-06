/**
 * apps/web/src/pages/LoginPage.tsx
 * define una pantalla del frontend React.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { usarAutenticacion } from '../auth/AuthContext';
import { ErrorApi } from '../lib/api';
import { mensajeError } from '../lib/utils';
import { CampoContrasena } from '../components/PasswordField';
import { Icono } from '../components/Icon';
import Aurora from '../components/bits/Aurora';
import GradientText from '../components/bits/GradientText';
import StarBorder from '../components/bits/StarBorder';

/**
 * Realiza la operación inicio sesion en LoginPage.
 */
export function PaginaInicioSesion() {
  const { user, loading, iniciarSesion } = usarAutenticacion();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Condición: !loading && user.
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setRequestId(null);
    setSubmitting(true);
    // Bloque con manejo controlado de errores.
    try {
      await iniciarSesion({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(mensajeError(err));
      // Condición: err instanceof ErrorApi.
      if (err instanceof ErrorApi) setRequestId(err.requestId ?? null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-aurora">
          <Aurora
            colorStops={['#0f766e', '#22d3ee', '#f59e0b']}
            amplitude={1.15}
            blend={0.55}
            speed={0.45}
            height={0.62}
            scale={1.15}
            glow={0.95}
            brightness={1.05}
            layers={2}
            direction="top"
            mouseInteraction
            intro
            opacity={0.9}
          />
        </div>
        <div className="auth-hero-veil" />

        <div className="auth-brand">
          <span className="brand-mark brand-mark-light">SG</span>
          <span>ServiGest Ecuador</span>
          <span className="auth-brand-chip">Operaciones en vivo</span>
        </div>
        <div className="auth-copy">
          <span className="auth-kicker">Bitácora de servicio · 2026</span>
          <h1>
            <GradientText
              colors={['#5eead4', '#7dd3fc', '#fbbf24']}
              animationSpeed={5}
              variant="flow"
              direction="diagonal"
              scale={2.4}
              yoyo
              glow={0.35}
            >
              Cada solicitud,
              <br />
              en su lugar.
            </GradientText>
          </h1>
          <p>
            Registra incidencias, asigna técnicos y sigue el cumplimiento de SLA desde un
            solo expediente operativo.
          </p>
          <ul className="auth-points">
            <li>Flujo auditable de estados</li>
            <li>Notificaciones en tiempo real</li>
            <li>Indicadores de carga y cumplimiento</li>
          </ul>
        </div>
        <div className="auth-doc-code">
          <span className="auth-status-dot" />
          BITÁCORA / SG-EC · GUAYAQUIL
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-mobile-brand">
          <span className="brand-mark">SG</span>
          <span>ServiGest Ecuador</span>
        </div>
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-card-icon" aria-hidden="true">
              <Icono name="shield" size={18} />
            </span>
            <h2>Inicia sesión</h2>
            <p>Usa las credenciales asignadas por tu coordinador.</p>
            <span className="auth-seal">
              <span className="auth-seal-dot" />
              Acceso restringido
            </span>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
              {requestId && <small>Referencia: {requestId}</small>}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                placeholder="nombre@empresa.ec"
              />
            </label>
            <CampoContrasena
              label="Contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              placeholder="••••••••••"
            />
            <StarBorder
              as="button"
              type="submit"
              className="auth-submit"
              disabled={submitting}
              color="#5eead4"
              trailColor="#22d3ee"
              backgroundColor="transparent"
              textColor="#f0fdfa"
              borderColor="rgba(94, 234, 212, 0.42)"
              radius={12}
              thickness={1}
              duration={5}
              trailLength={0.35}
              glow={0.85}
              sparkle
              hover="brighten"
            >
              {submitting ? (
                <>
                  <span className="spinner spinner-sm" /> Ingresando…
                </>
              ) : (
                <>
                  Ingresar <Icono name="chevronRight" size={16} />
                </>
              )}
            </StarBorder>
          </form>

          <div className="auth-links">
            <Link to="/forgot-password">¿Olvidaste tu contraseña?</Link>
          </div>
        </div>
        <p className="auth-footnote">ServiGest Ecuador · Proyecto DAW 2026</p>
      </section>
    </div>
  );
}
