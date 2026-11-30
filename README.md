# ServiGest Ecuador

Sistema de gestión de solicitudes de servicio técnico para el Proyecto Integrador DAWA P1.

Monorepo con tres paquetes:

| Paquete | Descripción |
| :--- | :--- |
| `packages/shared` | Contratos Zod y tipos compartidos entre API y frontend. |
| `apps/api` | API REST Node + Express + Prisma/PostgreSQL, SSE y OpenAPI. |
| `apps/web` | Frontend React + Vite + TypeScript. |

La documentación completa (especificación, arquitectura, contratos, pruebas y despliegue) está en [`docs/README.md`](docs/README.md).

## Requisitos

- Node.js 20 o superior.
- pnpm (se recomienda habilitar Corepack: `corepack enable`).
- PostgreSQL 16 (o Docker para levantarlo con `docker compose`).

> Si `pnpm` no está en el PATH, reemplace `pnpm` por `corepack pnpm` en todos los comandos.

## Instalación local

```bash
corepack pnpm install --frozen-lockfile
cp .env.example .env
```

Ajuste `DATABASE_URL` y `JWT_SECRET` en `.env`. Los valores incluidos son **solo de desarrollo**.

Para recuperación de contraseña configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`. Sin SMTP el endpoint sigue respondiendo `202` pero no envía correo; en desarrollo puede activar `LOG_RESET_LINK=true` para imprimir el enlace en los logs. Nunca habilite esa opción en producción.

### Base de datos

```bash
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api exec prisma migrate deploy
```

La migración inicial está en `apps/api/prisma/migrations/`. El esquema y los datos seed SQL alternativos están en `database/`. Para cargarlos en una base vacía, ejecute `01-init-schema.sql` y luego `02-seed-data.sql` (el primero inserta roles y estados que la migración no incluye).

Las pruebas de integración requieren `DATABASE_URL` y `JWT_SECRET` apuntando a una base de prueba; se ejecutan con `corepack pnpm --filter @servigest/api test:integration` y se omiten automáticamente en `test` normal. Las pruebas solo leen datos, pero conviene usar una base desechable para no depender del estado de la base de desarrollo.

`test:performance` inserta 10 000 solicitudes con prefijo `PERF-` y las elimina al terminar; mide 20 llamadas a `/api/dashboard/indicadores` y exige p95 < 2 s. Resultado obtenido en entorno local: **p95 231 ms**.

Para E2E, levante API y frontend y defina `E2E_API_URL` (por ejemplo `http://127.0.0.1:3000/api`) y `E2E_BASE_URL` (por defecto `http://127.0.0.1:5174`). Resultado obtenido: **14/14 pruebas Playwright en verde** con Chromium, incluyendo E2E-01/02/03, matriz de autorización y accesibilidad responsive. Use una base desechable: los flujos crean solicitudes y renuevan tokens de refresh. Para evitar el límite de intentos de login durante la matriz, configure `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` alto en el entorno de pruebas.

También puede levantar PostgreSQL con Docker:

```bash
docker compose up -d db
```

El puerto expuesto es `5433` (interno `5432`).

### Desarrollo

```bash
corepack pnpm dev:api   # http://localhost:3000
corepack pnpm dev:web   # http://localhost:5173
```

La API expone `GET /api/health` y la documentación OpenAPI en `/api/docs`.

### Build y verificación

```bash
corepack pnpm -r typecheck
corepack pnpm --filter @servigest/api test
corepack pnpm --filter @servigest/api test:integration
corepack pnpm --filter @servigest/api test:performance
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/web test:e2e
corepack pnpm --filter @servigest/api build
corepack pnpm --filter @servigest/web build
```

## Docker

```bash
docker compose up --build
```

Los tres servicios (`db`, `api` y `web`) quedan disponibles. El frontend se sirve en `http://localhost:8080` y nginx redirige `/api` hacia el contenedor `api`, por lo que no se requiere CORS ni configurar `VITE_API_URL` (por defecto `/api`). Para apuntar a otra API, use el argumento de build `VITE_API_URL`.

## Cuentas de demostración (solo desarrollo)

Contraseña para todas: `ServiGest2026*`

| Rol | Correo |
| :--- | :--- |
| ADMIN | `admin@servigest.ec` |
| COORDINADOR | `coordinador@servigest.ec` |
| TECNICO | `tecnico@servigest.ec` |
| CLIENTE | `cliente@servigest.ec` |

Deshabilite o cambie estas cuentas en cualquier ambiente público.

## Estado y pendientes

El backend y el frontend están implementados, renombrados a español y documentados con JSDoc. Verificación actual: 100 pruebas unitarias, 4 de integración, 1 de rendimiento (p95 176 ms) y 14 E2E en verde; typecheck y builds correctos.

La configuración de despliegue está lista en `render.yaml` (API) y `vercel.json` (frontend). Siguen pendientes, con evidencia documentada en `docs/12-verificacion-local.md` y `docs/13-auditoria-pendientes.md`:

- publicación efectiva en Render/Vercel (requiere credenciales de las cuentas del equipo) y checklist de seguridad operativa;
- cobertura ≥80 % en dominio/servicios y pruebas de componentes UI;
- evidencia manual de accesibilidad con lector de pantalla y contraste percibido;
- manuales y video de entrega.
