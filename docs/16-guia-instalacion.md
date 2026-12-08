# 16 — Guía de configuración e instalación

**Objetivo:** dejar el proyecto operativo en un equipo nuevo, con PostgreSQL local o Docker, en el menor tiempo posible y sin depender de conocimiento tácito.

**Audiencia:** desarrolladores, QA y docentes que necesiten reproducir el entorno.

> Esta guía describe el estado real del repositorio. Cuando exista diferencia entre un documento antiguo y el código, prevalecen `package.json`, `apps/api/prisma/schema.prisma`, `database/` y los scripts de `package.json`.

---

## 1. Requisitos

| Herramienta | Versión recomendada | Uso |
| :--- | :--- | :--- |
| Node.js | 20 LTS o superior | API, frontend y tooling |
| pnpm | 9 o superior | Workspaces del monorepo |
| Corepack | incluido con Node 20 | Habilitar pnpm sin instalación global |
| PostgreSQL | 16 o superior | Base de datos |
| Docker + Compose | Docker 24 / Compose v2 | Alternativa para base y despliegue local |
| Git | 2.40 o superior | Control de versiones |
| Navegador moderno | Chrome, Edge o Firefox | Frontend y Playwright |

Versiones declaradas en el repositorio:

| Paquete | Versión |
| :--- | :--- |
| TypeScript | 5.4 |
| React | 18.3 |
| Vite | 5.4 |
| Express | 4.19 |
| Prisma | 5.12 |
| Zod | 3.22 |
| TanStack Query | 5.56 |
| Playwright | 1.65 |

### 1.1. Windows y PowerShell

En equipos donde `pnpm` no está en el `PATH`, todos los comandos funcionan reemplazando `pnpm` por `corepack pnpm`:

```powershell
corepack pnpm --version
corepack pnpm install --frozen-lockfile
```

Si PowerShell bloquea `npm.ps1` o `pnpm.ps1` por la política de ejecución:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
corepack enable
```

Cierre y vuelva a abrir la terminal. Si `corepack enable` falla por permisos, use una carpeta del usuario que ya esté en el `PATH`:

```powershell
corepack enable --install-directory "$env:APPDATA\npm"
```

> El archivo `bin/pnpm` del repositorio es un script de bash para Linux/macOS. No se usa en Windows.

---

## 2. Obtener el código e instalar dependencias

```powershell
git clone https://github.com/cristhianl10/servigest_dawa.git
cd servigest
corepack pnpm install --frozen-lockfile
```

El monorepo contiene tres paquetes:

| Paquete | Ruta | Contenido |
| :--- | :--- | :--- |
| `@servigest/shared` | `packages/shared` | Contratos Zod, enums y tipos compartidos |
| `@servigest/api` | `apps/api` | API REST, Prisma, SSE y OpenAPI |
| `@servigest/web` | `apps/web` | React + Vite + TypeScript |

El orden de construcción es `shared` → `api` → `web`.

---

## 3. Variables de entorno

### 3.1. Archivos `.env`

El repositorio versiona únicamente `.env.example`. Cree los archivos locales:

```powershell
Copy-Item .env.example .env -Force
Copy-Item .env.example apps/api/.env -Force
```

- `apps/api/.env` es el que carga la API (`dotenv.config()` se ejecuta desde `apps/api`).
- `apps/web` no necesita `.env` para desarrollo: Vite usa `/api` por defecto y el proxy de `vite.config.ts` lo redirige a `http://localhost:3000`.
- El `.env` de la raíz se usa como referencia y para Docker Compose.
- Nunca versione `.env`, `apps/api/.env` ni secretos reales.

### 3.2. Variables del backend

| Variable | Obligatoria | Valor de desarrollo | Descripción |
| :--- | :-: | :--- | :--- |
| `NODE_ENV` | Sí | `development` | `development`, `test` o `production` |
| `PORT` | Sí | `3000` | Puerto de la API |
| `DATABASE_URL` | Sí | `postgresql://servigest:servigest@localhost:5433/servigest?schema=public` | Cadena Prisma; use `5433` si la base corre con Docker Compose |
| `JWT_SECRET` | Sí | cadena aleatoria ≥ 32 caracteres | Firma del access token |
| `JWT_ISSUER` | Sí | `servigest-api` | Emisor del JWT |
| `JWT_AUDIENCE` | Sí | `servigest-web` | Audiencia del JWT |
| `ACCESS_TOKEN_TTL` | No | `15m` | Vigencia del access token |
| `REFRESH_TOKEN_TTL_DAYS` | No | `7` | Vigencia del refresh token |
| `CORS_ORIGIN` | Sí | `http://localhost:5173` | Origen permitido por CORS |
| `WEB_URL` | Sí | `http://localhost:5173` | Base para enlaces de correo |
| `APP_TIMEZONE` | Sí | `America/Guayaquil` | Zona de cálculo del SLA |
| `STORAGE_DRIVER` | No | `local` | Implementación actual: `local`. `s3` es una extensión prevista, no implementada |
| `STORAGE_LOCAL_PATH` | No | `./storage` | Directorio de adjuntos |
| `SMTP_HOST` | No | vacío | Servidor de correo para recuperación |
| `SMTP_PORT` | No | `587` | Puerto SMTP |
| `SMTP_SECURE` | No | `false` | TLS implícito |
| `SMTP_USER` / `SMTP_PASS` | No | vacío | Credenciales SMTP |
| `SMTP_FROM` | No | `ServiGest Ecuador <no-reply@servigest.ec>` | Remitente |
| `LOG_RESET_LINK` | No | `false` | Imprime el enlace de recuperación en logs; solo desarrollo |
| `LOG_LEVEL` | No | `info` | Nivel de logs |
| `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` | No | `5` | Intentos de login por ventana |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | No | `900000` | Ventana de bloqueo (15 minutos) |

> Los nombres reales de rate limit son `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` y `LOGIN_RATE_LIMIT_WINDOW_MS`. Los nombres antiguos `RATE_LIMIT_LOGIN_*` no los lee el código.

Genere un secreto con Node si no tiene `openssl`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

### 3.3. Variables del frontend

| Variable | Obligatoria | Valor por defecto | Descripción |
| :--- | :-: | :--- | :--- |
| `VITE_API_URL` | No | `/api` | Base de la API. En desarrollo el proxy de Vite resuelve `/api` |
| `VITE_APP_NAME` | No | `ServiGest Ecuador` | Nombre visible |
| `VITE_PROXY_TARGET` | No | `http://localhost:3000` | Destino del proxy de Vite |

Si usa `VITE_API_URL=http://localhost:3000/api`, la API debe permitir el origen del frontend en `CORS_ORIGIN`. Si usa `/api` con el proxy, las peticiones son del mismo origen.

---

## 4. Preparar la base de datos

Hay dos caminos válidos. **No los mezcle sobre la misma base sin entender el estado de `_prisma_migrations`.**

### 4.1. Opción A — Docker Compose (recomendada)

`docker-compose.yml` monta `./database` en `/docker-entrypoint-initdb.d`, por lo que un volumen nuevo ejecuta automáticamente:

1. `database/01-init-schema.sql` (esquema, roles, estados y parámetros).
2. `database/02-seed-data.sql` (clientes, sedes, técnicos, usuarios demo y una solicitud).

```powershell
docker compose up -d db
docker compose ps
```

La base queda en `localhost:5433` (el puerto interno es `5432`). Ajuste `DATABASE_URL` en `apps/api/.env` a `localhost:5433`.

Como el esquema lo crearon los SQL y no Prisma, registre la migración inicial una sola vez para que `prisma migrate status` sea coherente:

```powershell
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api exec prisma migrate resolve --applied 20261129000000_init --schema prisma/schema.prisma
```

No ejecute `prisma migrate deploy` sobre una base que ya tiene las tablas creadas por los SQL: intentaría recrearlas.

### 4.2. Opción B — PostgreSQL local vacío con Prisma

Si prefiere que Prisma sea el dueño del esquema:

```powershell
# 1. Cree la base y el usuario en su PostgreSQL local
# 2. Configure DATABASE_URL en apps/api/.env
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api exec prisma migrate deploy
```

La migración crea las tablas, pero **no inserta roles, estados ni parámetros**. Cargue los SQL de referencia y el seed:

```powershell
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/01-init-schema.sql
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/02-seed-data.sql
```

Ambos archivos usan `ON CONFLICT DO NOTHING` y `CREATE ... IF NOT EXISTS`, por lo que son idempotentes.

### 4.3. Opción C — SQL puro con `psql`

```powershell
psql "postgresql://servigest:servigest@localhost:5433/servigest" -f database/01-init-schema.sql
psql "postgresql://servigest:servigest@localhost:5433/servigest" -f database/02-seed-data.sql
corepack pnpm --filter @servigest/api exec prisma migrate resolve --applied 20261129000000_init --schema prisma/schema.prisma
```

### 4.4. Base ya inicializada

Si la base ya tiene tablas y datos, **no** ejecute migraciones ni seed. Solo verifique:

```powershell
corepack pnpm --filter @servigest/api exec prisma migrate status --schema prisma/schema.prisma
```

Si el comando reporta la migración inicial como pendiente pero las tablas existen, aplique `migrate resolve --applied` como en la opción A.

### 4.5. Cuentas demo

Contraseña para todas: `ServiGest2026*`

| Rol | Correo |
| :--- | :--- |
| ADMIN | `admin@servigest.ec` |
| COORDINADOR | `coordinador@servigest.ec` |
| TECNICO | `tecnico@servigest.ec` |
| CLIENTE | `cliente@servigest.ec` |

Deshabilite o cambie estas cuentas en cualquier ambiente público.

---

## 5. Arrancar en desarrollo

En dos terminales, desde la raíz:

```powershell
# Terminal 1 — API
corepack pnpm dev:api
```

```powershell
# Terminal 2 — Frontend
corepack pnpm dev:web
```

| Servicio | URL |
| :--- | :--- |
| Frontend | `http://localhost:5173` |
| API | `http://localhost:3000/api` |
| Health | `http://localhost:3000/api/health` |
| Swagger UI | `http://localhost:3000/api/docs` |
| OpenAPI JSON | `http://localhost:3000/api/openapi.json` |

El proxy de Vite redirige `/api` a `http://localhost:3000`, así que el frontend no necesita CORS en desarrollo.

---

## 6. Verificación rápida

### 6.1. Salud de la API

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Respuesta esperada:

```json
{ "status": "UP", "db": "UP", "uptime": 12.3, "version": "1.0.0" }
```

### 6.2. Login

```powershell
$body = @{ email = 'admin@servigest.ec'; password = 'ServiGest2026*' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login `
  -ContentType 'application/json' -Body $body
```

Debe devolver `data.accessToken` y `data.user.role = "ADMIN"`.

### 6.3. Swagger

Abra `http://localhost:3000/api/docs` y compruebe que el documento carga y lista los recursos. En producción Swagger se desactiva salvo que se habilite explícitamente.

### 6.4. Frontend

Abra `http://localhost:5173`, inicie sesión con una cuenta demo y verifique que el panel del rol carga sin errores en la consola del navegador.

---

## 7. Pruebas

```powershell
# Typecheck de todos los paquetes
corepack pnpm -r typecheck

# Pruebas unitarias de la API (Vitest + node:test)
corepack pnpm --filter @servigest/api test

# Integración contra PostgreSQL real
$env:DATABASE_URL='postgresql://servigest:servigest@localhost:5433/servigest?schema=public'
$env:JWT_SECRET='clave_de_prueba_integracion_servigest_2026'
corepack pnpm --filter @servigest/api test:integration

# Rendimiento del dashboard (inserta y limpia 10 000 solicitudes)
corepack pnpm --filter @servigest/api test:performance

# E2E (requiere API y frontend levantados)
$env:E2E_API_URL='http://127.0.0.1:3000/api'
$env:E2E_BASE_URL='http://127.0.0.1:5173'
corepack pnpm --filter @servigest/web test:e2e
```

Notas:

- `test:integration` solo se ejecuta con `RUN_DB_TESTS=true`; el script ya lo define.
- `test:performance` solo se ejecuta con `RUN_PERF_TESTS=true`; el script ya lo define.
- Use una base desechable para integración, rendimiento y E2E: los flujos crean solicitudes y consumen tokens.
- Para E2E eleve `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` en el entorno de pruebas para no bloquear la matriz de autorización.
- Los E2E usan por defecto `http://127.0.0.1:3001/api` y `http://127.0.0.1:5174`; sobrescriba `E2E_API_URL` y `E2E_BASE_URL` si usa otros puertos.

---

## 8. Build de producción

```powershell
corepack pnpm --filter @servigest/shared build
corepack pnpm --filter @servigest/api prisma:generate
corepack pnpm --filter @servigest/api build
corepack pnpm --filter @servigest/web build
```

- API compilada: `apps/api/dist/main.js`; se arranca con `node dist/main.js`.
- Frontend compilado: `apps/web/dist`.
- `VITE_API_URL` se incorpora al bundle en tiempo de **build**, no al arrancar el servidor estático.

---

## 9. Docker completo

```powershell
docker compose up --build
```

| Servicio | URL |
| :--- | :--- |
| Web (nginx) | `http://localhost:8080` |
| API | `http://localhost:3000/api` |
| PostgreSQL | `localhost:5433` |

El frontend se sirve en el mismo origen y nginx redirige `/api` al contenedor `api`; no se requiere CORS ni `VITE_API_URL` (por defecto `/api`). El volumen `pgdata` conserva la base; si lo elimina, los SQL de `database/` se vuelven a ejecutar al crear el contenedor.

---

## 10. Problemas comunes

| Síntoma | Causa probable | Solución |
| :--- | :--- | :--- |
| `pnpm no se reconoce` | pnpm no está en el `PATH` | Use `corepack pnpm ...` o ejecute `corepack enable` y reabra la terminal |
| `npm.ps1 no se puede cargar` | Política de ejecución restringida | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force` |
| `ECONNREFUSED 127.0.0.1:5433` | PostgreSQL no está iniciado | `docker compose up -d db` o inicie su instancia local |
| `P1000` / autenticación fallida | `DATABASE_URL` incorrecta | Revise usuario, contraseña, puerto y base |
| `prisma migrate deploy` intenta crear tablas existentes | Base inicializada con los SQL | Use `prisma migrate resolve --applied 20261129000000_init` |
| `migrate status` reporta pendiente pero las tablas existen | Falta registrar la migración | `prisma migrate resolve --applied ...` |
| Login devuelve `CREDENCIALES_INVALIDAS` con cuentas demo | Seed no cargado o hash obsoleto | Cargue `database/02-seed-data.sql` |
| `CORS` bloquea el navegador | `CORS_ORIGIN` no coincide con el origen real | Ajuste `CORS_ORIGIN` o use el proxy `/api` |
| Vite arranca en `5174` | El puerto `5173` está ocupado | Libere `5173` o actualice `CORS_ORIGIN`/`WEB_URL` si usa llamadas directas |
| SSE no recibe eventos | Proxy con buffering | Desactive buffering y permita timeouts largos (ver `apps/web/nginx.conf`) |
| `prisma:generate` falla por binarios | Descarga de engines bloqueada | Verifique red/proxy y vuelva a ejecutar |

---

## 11. Checklist de instalación

- [ ] Node 20+ y `corepack pnpm` funcionan.
- [ ] `corepack pnpm install --frozen-lockfile` termina sin errores.
- [ ] `.env` y `apps/api/.env` existen y no están versionados.
- [ ] `DATABASE_URL` apunta a la base correcta.
- [ ] La base tiene tablas y datos de referencia.
- [ ] `@servigest/shared` está compilado.
- [ ] `prisma:generate` se ejecutó.
- [ ] `/api/health` responde `db: UP`.
- [ ] El login demo devuelve token.
- [ ] El frontend carga en `5173`.
- [ ] Swagger carga en `/api/docs`.

---

## 12. Referencias

- [README raíz](../README.md)
- [08 — Despliegue y operación](08-despliegue.md)
- [15 — Diccionario de datos](15-diccionario-datos.md)
- [17 — Estándares y flujo de trabajo](17-estandares-flujo-trabajo.md)
- [19 — Runbooks](19-runbooks.md)
