# ADR-008 — SLA en horas laborables con pausas

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y negocio

## Contexto

El cumplimiento de SLA no puede medirse en horas corridas: la operación es de lunes a viernes, 08:00–17:00, con feriados y pausas cuando se espera información del cliente. El cálculo debe ser consistente y auditable, no dependiente del reloj del navegador.

## Decisión

Calcular el SLA en el **backend** con un motor de dominio puro:

- Calendario laboral: lunes a viernes, 08:00–17:00, zona `America/Guayaquil`.
- Feriados configurables en `holidays`.
- Horas por prioridad en `system_parameters` (`sla.critica.hours`, `sla.alta.hours`, etc.).
- Al pasar a `PENDIENTE_INFO`: `paused_at = now()`.
- Al reanudar: acumular `sla_paused_minutes`, limpiar `paused_at` y recalcular `due_at`.
- Cambio de prioridad: recalcular `due_at` desde `created_at` con la nueva prioridad y las pausas acumuladas.
- `isOverdue = now > due_at` y estado no terminal.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Horas corridas | No refleja la operación real; subestima el SLA |
| Cálculo en frontend | Manipulable y dependiente del reloj del cliente |
| Job periódico que actualiza vencimientos | Útil para alertas, pero no reemplaza el cálculo autoritativo |
| Feriados hardcodeados | Difíciles de mantener; deben ser configurables |

## Consecuencias

**Ventajas**

- Cálculo reproducible y testeable.
- Feriados y parámetros ajustables sin desplegar código.
- El dashboard y las alertas usan la misma fuente.

**Costos**

- Requiere pruebas de borde: viernes, fin de semana, feriado, pausa, cambio de prioridad.
- La zona horaria debe ser consistente en todos los ambientes.
- Los cambios de parámetros deben auditarse.

## Referencias

- [`apps/api/src/domain/sla`](../../apps/api/src/domain/sla)
- [`docs/02-modelo-dominio.md § 5`](../02-modelo-dominio.md)
- [`docs/07-implementacion.md`](../07-implementacion.md)
