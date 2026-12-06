/**
 * ContadorAnimado.tsx
 * Adaptación ligera del componente CountUp de React Bits (reactbits.dev).
 *
 * Anima la parte numérica de un valor conservando prefijos y sufijos
 * (por ejemplo "93.2 %" o "12.4 h") sin añadir dependencias externas.
 */

import { useEffect, useMemo, useRef, useState } from 'react';

interface ContadorAnimadoProps {
  value: string | number;
  duration?: number;
  className?: string;
}

interface ValorDescompuesto {
  prefix: string;
  numero: number;
  suffix: string;
  decimals: number;
}

function descomponerValor(value: string | number): ValorDescompuesto | null {
  const texto = String(value);
  const match = texto.match(/^(\D*?)(-?\d+(?:[.,]\d+)?)([\s\S]*)$/);
  if (!match) return null;

  const numero = Number(match[2].replace(',', '.'));
  if (!Number.isFinite(numero)) return null;

  const decimals = match[2].includes('.') || match[2].includes(',') ? 1 : 0;

  return {
    prefix: match[1],
    numero,
    suffix: match[3],
    decimals,
  };
}

function formatear(numero: number, decimals: number) {
  return numero.toFixed(decimals);
}

export function ContadorAnimado({ value, duration = 900, className }: ContadorAnimadoProps) {
  const descompuesto = useMemo(() => descomponerValor(value), [value]);
  const [mostrado, setMostrado] = useState(() => (descompuesto ? 0 : String(value)));
  const elementoRef = useRef<HTMLSpanElement>(null);
  const yaAnimadoRef = useRef(false);

  useEffect(() => {
    const elemento = elementoRef.current;
    if (!elemento || !descompuesto) {
      setMostrado(String(value));
      return undefined;
    }

    yaAnimadoRef.current = false;
    setMostrado(formatear(0, descompuesto.decimals));

    const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducirMovimiento) {
      setMostrado(formatear(descompuesto.numero, descompuesto.decimals));
      return undefined;
    }

    let frame = 0;
    let inicio = 0;
    const objetivo = descompuesto.numero;

    const animar = (ahora: number) => {
      if (!inicio) inicio = ahora;
      const progreso = Math.min(1, (ahora - inicio) / duration);
      // Curva easeOutExpo, similar al comportamiento de CountUp.
      const suavizado = progreso === 1 ? 1 : 1 - Math.pow(2, -10 * progreso);
      setMostrado(formatear(objetivo * suavizado, descompuesto.decimals));
      if (progreso < 1) frame = requestAnimationFrame(animar);
    };

    const iniciar = () => {
      if (yaAnimadoRef.current) return;
      yaAnimadoRef.current = true;
      frame = requestAnimationFrame(animar);
    };

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          iniciar();
          observador.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observador.observe(elemento);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [descompuesto, duration, value]);

  if (!descompuesto) {
    return <span className={className}>{String(value)}</span>;
  }

  return (
    <span ref={elementoRef} className={className}>
      {descompuesto.prefix}
      {mostrado}
      {descompuesto.suffix}
    </span>
  );
}
