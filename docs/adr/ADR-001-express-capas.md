# ADR-001 — Express con capas explícitas

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend

## Contexto

El proyecto exige Node.js con Express o NestJS, defensa individual del código y una separación clara entre HTTP, reglas de negocio y persistencia. El equipo tiene experiencia limitada con NestJS y necesita que cualquier integrante pueda seguir el flujo de una petición sin depender de decoradores o convenciones ocultas.

## Decisión

Usar **Express + TypeScript** con capas explícitas:

```text
routes → middlewares → controllers → services → domain → repositories → Prisma
```

- `routes`: declara endpoints y aplica autenticación/RBAC/validación.
- `controllers`: traduce HTTP a DTO y devuelve respuestas.
- `services`: orquesta casos de uso y transacciones.
- `domain`: máquina de estados, SLA y errores puros, sin Express ni Prisma.
- `repositories`: encapsula Prisma.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| NestJS | Más estructura, pero mayor curva de aprendizaje y “magia” de DI/decoradores para el equipo |
| Express monolítico | Rápido al inicio, pero mezcla HTTP, negocio y SQL; difícil de probar y defender |
| Fastify | Buen rendimiento, pero el equipo ya conocía Express y el ecosistema de middlewares |

## Consecuencias

**Ventajas**

- Flujo explícito y fácil de explicar en la defensa.
- Dominio testeable sin levantar HTTP ni base de datos.
- Middlewares reutilizables para auth, validación y errores.

**Costos**

- La disciplina de capas es manual; no hay inyección de dependencias automática.
- Requiere revisión de código para evitar que un controlador acceda a Prisma.
- Más archivos por módulo.

**Mitigaciones**

- Reglas de capas en [17 — Estándares](../17-estandares-flujo-trabajo.md).
- Pruebas unitarias de dominio y servicios.
- Un único `error-handler` para traducir errores.

## Referencias

- [`apps/api/src/app.ts`](../../apps/api/src/app.ts)
- [`docs/03-arquitectura.md`](../03-arquitectura.md)
