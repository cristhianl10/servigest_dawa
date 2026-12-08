# ADR-002 — PostgreSQL + Prisma Migrate

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo de datos y backend

## Contexto

El sistema necesita integridad referencial, restricciones, índices, transacciones y consultas agregadas para el dashboard. El enunciado exige una base relacional y migraciones versionadas. Además, el equipo quiere tipado fuerte y una única fuente de verdad para el esquema.

## Decisión

Usar **PostgreSQL 16+** como motor y **Prisma** como ORM y herramienta de migraciones.

- `apps/api/prisma/schema.prisma` define modelos, relaciones, índices y nombres físicos.
- Las migraciones viven en `apps/api/prisma/migrations/`.
- En desarrollo se usa `prisma migrate dev`; en producción, `prisma migrate deploy`.
- Las consultas analíticas complejas del dashboard se escriben con SQL parametrizado (`$queryRaw`).

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| MySQL / MariaDB | Menos soporte para `JSONB`, `CITEXT` y agregaciones avanzadas |
| SQLite | No representa restricciones, concurrencia ni tipos de producción |
| TypeORM / Sequelize | Menos tipado y migraciones menos predecibles para el equipo |
| SQL puro sin ORM | Máximo control, pero más código repetitivo y riesgo de divergencia con TypeScript |

## Consecuencias

**Ventajas**

- Esquema tipado y migraciones versionadas.
- Restricciones e índices declarativos.
- `JSONB` para metadatos y parámetros.
- Consultas SQL cuando el ORM no es suficiente.

**Costos**

- Las migraciones deben revisarse; un cambio destructivo requiere respaldo.
- `prisma migrate deploy` no ejecuta seed.
- La base inicializada con SQL debe registrar la migración con `migrate resolve`.

**Mitigaciones**

- Respaldo antes de migrar en producción.
- SQL canónico en `database/` para esquema, roles, estados y seed.
- Pruebas de integración contra PostgreSQL real.

## Referencias

- [`apps/api/prisma/schema.prisma`](../../apps/api/prisma/schema.prisma)
- [`docs/15-diccionario-datos.md`](../15-diccionario-datos.md)
- [`docs/08-despliegue.md`](../08-despliegue.md)
