# ADR-007 — Historial append-only

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y datos

## Contexto

La auditoría exige saber quién cambió una solicitud, cuándo, desde qué estado y hacia cuál. Un historial editable pierde valor probatorio. Además, la rúbrica pide trazabilidad de transiciones.

## Decisión

Usar `request_history` como bitácora **append-only**:

- Solo se insertan filas; no hay endpoints de actualización ni borrado.
- Cada transición, asignación, reapertura o evento relevante inserta un registro dentro de la misma transacción que el cambio.
- Campos: `request_id`, `actor_id` (nullable para eventos del sistema), `action`, `from_status`, `to_status`, `comment`, `metadata`, `created_at`.
- Índice por (`request_id`, `created_at`).
- Opcionalmente, un trigger de base de datos bloquea `UPDATE`/`DELETE`.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Logs de aplicación | Se rotan, no son consultables por solicitud y no garantizan integridad |
| Tabla editable con `updated_at` | Permite reescribir la historia |
| Event sourcing completo | Potente, pero sobredimensionado para el alcance |
| Auditoría solo en frontend | No es confiable ni autoritativa |

## Consecuencias

**Ventajas**

- Trazabilidad inmutable y consultable.
- La UI puede mostrar una línea de tiempo.
- Sirve como evidencia para la defensa y para depurar incidentes.

**Costos**

- Crecimiento lineal; requiere indexación y políticas de retención.
- Si se agrega un trigger, las migraciones deben considerarlo.
- No corrige datos: si un evento fue erróneo, se registra otro evento que lo compensa.

## Referencias

- [`apps/api/prisma/schema.prisma`](../../apps/api/prisma/schema.prisma) (`RequestHistory`)
- [`docs/02-modelo-dominio.md § 3.13`](../02-modelo-dominio.md)
- [`docs/04-contratos-api.md § 4.5`](../04-contratos-api.md)
