# ADR-005 — Monorepo pnpm con contratos compartidos

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo completo

## Contexto

Frontend y backend deben coincidir en tipos, validaciones y enums. Mantener dos copias de los contratos provoca divergencias: el frontend acepta un payload que la API rechaza, o un estado nuevo no se refleja en la UI.

## Decisión

Usar un **monorepo con pnpm workspaces** y un paquete `@servigest/shared`:

```text
packages/shared/src/
├── roles.ts
├── statuses.ts
├── priorities.ts
├── actions.ts
├── auth.ts
├── requests.ts
├── dashboard.ts
├── notifications.ts
├── attachments.ts
├── master-data.ts
├── users.ts
└── errors.ts
```

- Esquemas Zod de entrada/salida.
- Enums y tipos derivados con `z.infer`.
- Tabla de transiciones para deshabilitar acciones en la UI.
- La API siempre revalida; el frontend no es autoritativo.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Repos separados | Duplicación de contratos y coordinación de versiones |
| OpenAPI como única fuente | Útil para documentar, pero no genera validación runtime por sí solo |
| Copiar tipos manualmente | Divergencia inevitable |
| Nx / Turborepo | Potente, pero sobredimensionado para tres paquetes |

## Consecuencias

**Ventajas**

- Un solo `pnpm install` para todo el monorepo.
- Contratos y validaciones consistentes.
- Refactorizaciones guiadas por TypeScript.

**Costos**

- Hay que compilar `shared` antes de la API.
- Un cambio incompatible afecta a ambos lados y requiere coordinación.
- El lockfile es único y debe mantenerse actualizado.

## Referencias

- [`packages/shared/src/index.ts`](../../packages/shared/src/index.ts)
- [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml)
- [`docs/17-estandares-flujo-trabajo.md § 4`](../17-estandares-flujo-trabajo.md)
