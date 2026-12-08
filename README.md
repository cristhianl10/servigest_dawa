# ServiGest Ecuador

Sistema de gestión de solicitudes de servicio técnico para el Proyecto Integrador DAWA P1.

Monorepo con tres paquetes:

| Paquete | Descripción |
| :--- | :--- |
| `packages/shared` | Contratos Zod y tipos compartidos entre API y frontend. |
| `apps/api` | API REST Node + Express + Prisma/PostgreSQL, SSE y OpenAPI. |
| `apps/web` | Frontend React + Vite + TypeScript. |

La documentación completa (especificación, arquitectura, contratos, pruebas y despliegue) está en [`docs/README.md`](docs/README.md).

## Qué problema resuelve

ServiGest centraliza la atención de solicitudes de servicio técnico de una empresa: el cliente registra una falla en una sede o equipo, el coordinador la aprueba y asigna al técnico adecuado, el técnico documenta el trabajo y el cliente cierra la solicitud. El sistema controla el ciclo de vida completo, calcula plazos de SLA en horario laboral, registra auditoría inmutable y notifica cambios en tiempo real.

Sin el sistema, esas solicitudes se pierden entre correos, hojas de cálculo y mensajes: no hay trazabilidad, no se mide el cumplimiento de plazos y no se balancea la carga de los técnicos.

## Inicio rápido

```bash
corepack pnpm install --frozen-lockfile
cp .env.example .env
cp .env.example apps/api/.env
docker compose up -d db
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm dev:api
corepack pnpm dev:web
```

> En Windows/PowerShell use `Copy-Item .env.example .env -Force` y `Copy-Item .env.example apps/api/.env -Force`. Si `pnpm` no está en el `PATH`, use `corepack pnpm` en todos los comandos.

Guía detallada: [`docs/16-guia-instalacion.md`](docs/16-guia-instalacion.md).

## Documentación por objetivo

| Necesitas… | Documento |
| :--- | :--- |
| Instalar y ejecutar | [`docs/16-guia-instalacion.md`](docs/16-guia-instalacion.md) |
| Consumir la API | [`docs/04-contratos-api.md`](docs/04-contratos-api.md) y `/api/docs` |
| Entender tablas y reglas | [`docs/15-diccionario-datos.md`](docs/15-diccionario-datos.md) |
| Contribuir con código | [`docs/17-estandares-flujo-trabajo.md`](docs/17-estandares-flujo-trabajo.md) |
| Desplegar o revertir | [`docs/18-ci-cd.md`](docs/18-ci-cd.md) y [`docs/19-runbooks.md`](docs/19-runbooks.md) |
| Entender decisiones técnicas | [`docs/adr/README.md`](docs/adr/README.md) |
| Usar la aplicación | [`docs/09-manual-usuario.md`](docs/09-manual-usuario.md) |

## Requisitos

- Node.js 20 o superior.
- pnpm (se recomienda habilitar Corepack: `corepack enable`).
- PostgreSQL 16 (o Docker para levantarlo con `docker compose`).

> Si `pnpm` no está en el PATH, reemplace `pnpm` por `corepack pnpm` en todos los comandos.

## Instalación local

```bash
corepack pnpm install --frozen-lockfile
cp .env.example .env
cp .env.example apps/api/.env
```

Ajuste `DATABASE_URL` y `JWT_SECRET` en `apps/api/.env`. Los valores incluidos son **solo de desarrollo**. Con Docker Compose, la base se expone en `localhost:5433` (puerto interno `5432`), así que `DATABASE_URL` debe usar `5433`.

Para recuperación de contraseña configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`. Sin SMTP el endpoint sigue respondiendo `202` pero no envía correo; en desarrollo puede activar `LOG_RESET_LINK=true` para imprimir el enlace en los logs. Nunca habilite esa opción en producción.

### Base de datos

**Opción A — Docker (recomendada).** El contenedor ejecuta automáticamente `database/01-init-schema.sql` y `database/02-seed-data.sql` al crear un volumen nuevo:

```bash
docker compose up -d db
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api exec prisma migrate resolve --applied 20261129000000_init --schema prisma/schema.prisma
```

No ejecute `prisma migrate deploy` sobre una base que ya tiene las tablas creadas por los SQL.

**Opción B — PostgreSQL vacío con Prisma:**

```bash
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api exec prisma migrate deploy
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/01-init-schema.sql
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/02-seed-data.sql
```

La migración inicial está en `apps/api/prisma/migrations/` y crea las tablas, pero no inserta roles, estados ni parámetros: por eso se cargan los SQL de `database/`. Ambos son idempotentes. Si la base ya está inicializada, no ejecute migraciones ni seed; solo verifique con `prisma migrate status`.

Las pruebas de integración requieren `DATABASE_URL` y `JWT_SECRET` apuntando a una base de prueba; se ejecutan con `corepack pnpm --filter @servigest/api test:integration` y se omiten automáticamente en `test` normal. Las pruebas solo leen datos, pero conviene usar una base desechable para no depender del estado de la base de desarrollo.

`test:performance` inserta 10 000 solicitudes con prefijo `PERF-` y las elimina al terminar; mide 20 llamadas a `/api/dashboard/indicadores` y exige p95 < 2 s. Resultado obtenido en entorno local: **p95 231 ms**.

Para E2E, levante API y frontend y defina `E2E_API_URL` (por ejemplo `http://127.0.0.1:3000/api`) y `E2E_BASE_URL` (por defecto `http://127.0.0.1:5174`). Resultado obtenido: **14/14 pruebas Playwright en verde** con Chromium, incluyendo E2E-01/02/03, matriz de autorización y accesibilidad responsive. Use una base desechable: los flujos crean solicitudes y renuevan tokens de refresh. Para evitar el límite de intentos de login durante la matriz, configure `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` alto en el entorno de pruebas.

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

La base PostgreSQL de Render ya está creada, migrada y sembrada (verificada el 2026-12-04) y `render.yaml` contiene su cadena de conexión con `sslmode=require`, además de un `preDeployCommand` que ejecuta Prisma directamente desde la imagen. La configuración del frontend está en `vercel.json`.

Para crear el servicio de la API: importar `render.yaml` como Blueprint en Render y completar `CORS_ORIGIN`/`WEB_URL` con la URL de Vercel. Después verificar con `.\scripts\verificar-despliegue.ps1 -ApiUrl https://servigest-api.onrender.com`. El detalle está en `docs/08-despliegue.md` §10.1.

Siguen pendientes, con evidencia documentada en `docs/12-verificacion-local.md`, `docs/13-auditoria-pendientes.md` y `docs/14-resumen-dev-jeremy.md`:

- ejecutar el Blueprint con la cuenta de Render del equipo y publicar el frontend en Vercel (rotar antes las credenciales demo);
- checklist de seguridad operativa y migración a S3 para adjuntos;
- cobertura ≥80 % en dominio/servicios y pruebas de componentes UI;
- evidencia manual de accesibilidad con lector de pantalla y contraste percibido;
- manuales y video de entrega.
