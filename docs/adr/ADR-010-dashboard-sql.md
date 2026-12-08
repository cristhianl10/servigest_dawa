# ADR-010 — Dashboard con SQL agregado

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y datos

## Contexto

El dashboard debe mostrar indicadores reales (por estado, prioridad, carga por técnico, tiempo promedio, cumplimiento de SLA, vencidas y evolución temporal) con filtros de fecha. Se prohíben datos simulados y se exige rendimiento aceptable con volumen representativo.

## Decisión

Calcular los indicadores en **PostgreSQL** mediante consultas agregadas y exponerlos por endpoints:

- `GET /api/dashboard/indicadores`
- `GET /api/dashboard/carga-tecnicos`
- `GET /api/dashboard/evolucion`
- `GET /api/dashboard/mi-resumen`

Reglas:

- Rango obligatorio `from`/`to`, máximo 366 días.
- Filtros opcionales por cliente y categoría.
- Sin datos: arreglos vacíos y ceros, no `null`.
- Índices en `status_id`, `priority`, `created_at`, `due_at` y (`assigned_technician_id`, `status_id`).
- Prueba de rendimiento con 10 000 solicitudes y p95 < 2 s.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Agregar en el frontend | Descarga demasiados datos y permite manipulación |
| Agregar en memoria en la API | No escala y consume memoria |
| Tabla materializada | Rápida, pero requiere refresco y complejidad operativa |
| BI externo | Fuera de alcance y dependencia adicional |

## Consecuencias

**Ventajas**

- Una sola fuente de verdad: la base.
- Consultas optimizables con índices y `EXPLAIN`.
- Respuestas pequeñas para el frontend.

**Costos**

- SQL específico de PostgreSQL; no es portable a otro motor sin cambios.
- Requiere mantener índices y probar con volumen.
- Un rango muy amplio puede ser lento; se limita a 366 días.

**Mitigación**

- Prueba `TC-PERF-01`.
- Caché en memoria opcional de 60 s si el volumen lo justifica.
- Revisión de planes de ejecución antes de agregar filtros.

## Referencias

- [`apps/api/src/modules/dashboard`](../../apps/api/src/modules/dashboard)
- [`apps/api/tests/performance/dashboard.performance.test.ts`](../../apps/api/tests/performance/dashboard.performance.test.ts)
- [`docs/04-contratos-api.md § 4.7`](../04-contratos-api.md)
