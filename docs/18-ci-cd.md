# 18 — Guía de despliegue y CI/CD

**Objetivo:** describir cómo un cambio pasa de una rama local a pruebas y producción, qué valida cada etapa y cómo revertir con seguridad.

**Estado actual del repositorio:**

- La integración continua está definida en [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): instala, compila contratos, ejecuta typecheck, pruebas unitarias, build y pruebas de integración contra PostgreSQL.
- El despliegue de la API está preparado para **Render** mediante [`render.yaml`](../render.yaml) y el `Dockerfile` de `apps/api`.
- El despliegue del frontend está preparado para **Vercel** mediante [`vercel.json`](../vercel.json).
- El despliegue público aún requiere ejecutar el Blueprint con la cuenta del equipo, configurar dominios y rotar credenciales demo.

---

## 1. Modelo de ambientes

| Ambiente | Rama / origen | Base de datos | Frontend | API | Propósito |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Local | cualquiera | PostgreSQL local o Docker | Vite `5173` | Express `3000` | Desarrollo y depuración |
| CI | push / PR | PostgreSQL efímero del job | build estático | build | Validar antes de integrar |
| Staging (recomendado) | `master` o rama de release | PostgreSQL administrada | Vercel Preview | Render staging | Validación previa a producción |
| Producción | `master` | PostgreSQL administrada | Vercel Production | Render Production | Entrega |

> El proyecto no tiene hoy un ambiente de staging formal. Se recomienda crear uno en Render/Vercel antes de una entrega pública.

---

## 2. Pipeline de integración continua

### 2.1. Disparadores

```yaml
on:
  push:
    branches: [master, 'dev/**']
  pull_request:
    branches: [master]
```

- Cada push a una rama personal ejecuta la validación.
- Cada PR hacia `master` ejecuta la misma validación.
- La concurrencia cancela ejecuciones antiguas de la misma referencia.

### 2.2. Job `quality`

| Paso | Comando | Qué falla si no se cumple |
| :--- | :--- | :--- |
| Instalar | `pnpm install --frozen-lockfile` | Lockfile desactualizado o dependencia inconsistente |
| Compilar shared | `pnpm --filter @servigest/shared build` | Contratos con errores de tipos |
| Generar Prisma | `pnpm --filter @servigest/api prisma:generate` | Esquema inválido o engines no disponibles |
| Typecheck | `pnpm -r typecheck` | Errores de TypeScript en API, web o shared |
| Unitarias | `pnpm --filter @servigest/api test` | Reglas de dominio o servicios rotos |
| Build API | `pnpm --filter @servigest/api build` | La API no compila para producción |
| Build web | `pnpm --filter @servigest/web build` | El frontend no compila |

### 2.3. Job `integration`

Se ejecuta después de `quality` y levanta un servicio PostgreSQL 16:

1. Aplica `prisma migrate deploy`.
2. Carga `database/01-init-schema.sql` (roles, estados, parámetros).
3. Carga `database/02-seed-data.sql` (datos demo).
4. Ejecuta `pnpm --filter @servigest/api test:integration`.

Las pruebas de integración usan `RUN_DB_TESTS=true`, que el script ya define. El job configura `LOGIN_RATE_LIMIT_MAX_ATTEMPTS=1000` para no bloquear la matriz de autenticación.

### 2.4. Qué no ejecuta el CI

- **E2E Playwright:** requiere API y frontend levantados; se documenta como puerta manual o workflow separado.
- **Rendimiento:** inserta 10 000 solicitudes y tarda demasiado para cada push; se ejecuta antes de una entrega.
- **Despliegue:** el CI no publica. Render/Vercel pueden desplegar automáticamente al integrar en `master`, o mediante un job adicional con deploy hooks.

### 2.5. Workflow opcional de E2E

Si desea automatizar E2E en GitHub Actions, cree `.github/workflows/e2e.yml` con `workflow_dispatch` y un job que:

1. Levante PostgreSQL y cargue migraciones + SQL.
2. Compile shared, genere Prisma y compile la API.
3. Arranque la API en `3001` con `CORS_ORIGIN=http://127.0.0.1:5174`.
4. Arranque Vite en `5174` con `VITE_PROXY_TARGET=http://127.0.0.1:3001`.
5. Ejecute `pnpm exec playwright install --with-deps chromium`.
6. Ejecute `pnpm --filter @servigest/web test:e2e` con `E2E_API_URL=http://127.0.0.1:3001/api` y `E2E_BASE_URL=http://127.0.0.1:5174`.
7. Publique `apps/web/playwright-report` como artefacto si falla.

Comandos locales equivalentes:

```powershell
$env:E2E_API_URL='http://127.0.0.1:3000/api'
$env:E2E_BASE_URL='http://127.0.0.1:5173'
$env:LOGIN_RATE_LIMIT_MAX_ATTEMPTS='1000'
corepack pnpm --filter @servigest/web test:e2e
```

---

## 3. Despliegue de la API en Render

### 3.1. Arquitectura

```text
GitHub (master)
   │
   ├── Render Blueprint ──► API Docker (Node 20) ──► PostgreSQL administrada
   │                              │
   │                              └── health check /api/health
   │
   └── Vercel ──► frontend estático ──► consume VITE_API_URL
```

### 3.2. Crear el servicio

1. En Render, cree un **Blueprint** apuntando al repositorio.
2. Seleccione `render.yaml`. Se crea el servicio `servigest-api` con `runtime: docker`.
3. Render construye `apps/api/Dockerfile` con contexto en la raíz del monorepo.
4. El `preDeployCommand` ejecuta las migraciones:

```text
cd /app/apps/api && ./node_modules/.bin/prisma migrate deploy
```

5. El health check apunta a `/api/health` y debe responder `status: UP`, `db: UP`.

### 3.3. Variables de entorno

| Variable | Origen | Nota |
| :--- | :--- | :--- |
| `DATABASE_URL` | Render / secreto | Debe incluir `sslmode=require` para conexiones externas |
| `JWT_SECRET` | `generateValue: true` | Render lo genera; no lo fije en el repositorio |
| `CORS_ORIGIN` | `sync: false` | URL exacta de Vercel, sin barra final |
| `WEB_URL` | `sync: false` | URL del frontend para enlaces de correo |
| `NODE_ENV` | `production` | — |
| `PORT` | `3000` | — |
| `APP_TIMEZONE` | `America/Guayaquil` | Cálculo de SLA |
| `STORAGE_DRIVER` | `local` | El almacenamiento local es efímero en Render |
| `STORAGE_LOCAL_PATH` | `/app/apps/api/storage` | Volumen efímero |
| `SMTP_*` | `sync: false` | Opcional; sin SMTP no se envían correos |
| `LOG_RESET_LINK` | `false` | Nunca activar en producción |
| `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` | `5` | — |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | `900000` | 15 minutos |

> **Seguridad:** `render.yaml` contiene actualmente una cadena de conexión de demostración con credenciales reales. Antes de publicar el repositorio o entregar el proyecto, rote la contraseña en Render y reemplace el valor por `sync: false` o un secreto del panel. No versionar credenciales reales.

### 3.4. Verificación posterior

```powershell
.\scripts\verificar-despliegue.ps1 -ApiUrl https://servigest-api.onrender.com
```

El script comprueba:

1. `/api/health` con `status: UP` y `db: UP`.
2. `/api/openapi.json` con rutas declaradas.
3. Login con una cuenta demo y `accessToken`.

Después verifique manualmente:

- Login con cada rol.
- Registro y recorrido de una solicitud.
- Notificación SSE sin recargar.
- Dashboard con datos reales.
- Logs sin errores 5xx.

---

## 4. Despliegue del frontend en Vercel

`vercel.json` define:

```json
{
  "buildCommand": "corepack pnpm --filter @servigest/web build",
  "outputDirectory": "apps/web/dist",
  "installCommand": "corepack enable && corepack pnpm install --frozen-lockfile",
  "framework": "vite",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Pasos:

1. Importe el repositorio en Vercel.
2. Configure `VITE_API_URL` con la URL pública de la API, por ejemplo `https://servigest-api.onrender.com/api`.
3. Ejecute el build. `VITE_API_URL` se incorpora al bundle en tiempo de build; cambiarla después no afecta a un bundle ya generado.
4. Configure el dominio de Vercel en `CORS_ORIGIN` y `WEB_URL` de Render.
5. Verifique login, SSE y dashboard desde el dominio público.

> Si usa el proxy de Vercel hacia la API, puede mantener `VITE_API_URL=/api`, pero requiere una regla de rewrite/proxy adicional. La configuración actual asume una API separada y CORS explícito.

---

## 5. Estrategia de ramas y releases

```text
dev/<integrante> ──PR──► master ──► deploy automático (Render/Vercel)
```

Recomendación:

1. Desarrolle en `dev/<integrante>`.
2. Abra PR hacia `master`; el CI debe estar en verde.
3. Un revisor aprueba.
4. Al integrar en `master`, Render y Vercel despliegan.
5. Etiquete la entrega: `v1.0.0`, `v1.0.1`, etc.

Versionado sugerido: **SemVer** para hitos de entrega; los cambios internos pueden no etiquetarse.

---

## 6. Migraciones y datos en producción

Reglas:

- Use `prisma migrate deploy`, nunca `db push`, en producción.
- Genere migraciones en desarrollo con `prisma migrate dev --name <descripcion>`.
- Antes de una migración destructiva, haga respaldo:

```bash
pg_dump "$DATABASE_URL" -Fc -f backup_$(date +%Y%m%d_%H%M).dump
```

- Mantenga compatibilidad hacia atrás cuando sea posible: agregue columnas nullable, despliegue código compatible y luego limpie.
- No ejecute el seed demo en producción con datos reales.
- Si la base se inicializó con los SQL y no con Prisma, registre la migración una sola vez:

```powershell
corepack pnpm --filter @servigest/api exec prisma migrate resolve --applied 20261129000000_init --schema prisma/schema.prisma
```

---

## 7. Rollback

### 7.1. Rollback de aplicación

1. En Render, seleccione el deploy anterior y ejecute **Rollback**.
2. En Vercel, promueva el deployment anterior a Production.
3. Verifique `/api/health`, login y una pantalla crítica.

### 7.2. Rollback de base de datos

Si la migración es incompatible:

1. Detenga el tráfico o active mantenimiento.
2. Restaure el respaldo previo:

```bash
pg_restore --clean --if-exists -d "$DATABASE_URL" backup_20261207_1200.dump
```

3. Redespliegue la versión de aplicación compatible con el esquema restaurado.
4. Documente el incidente y agregue una prueba de regresión.

> `pg_restore --clean` elimina objetos existentes. Úselo solo con un respaldo verificado y en una ventana controlada.

---

## 8. Seguridad del pipeline

- Secretos en GitHub Actions: `Settings → Secrets and variables → Actions`.
- Nunca imprimir `DATABASE_URL`, `JWT_SECRET` ni tokens en logs.
- Limitar permisos del `GITHUB_TOKEN` (`permissions: contents: read`).
- Proteger `master`: PR obligatorio, revisión y CI en verde.
- Rotar credenciales demo antes de publicar.
- Auditar dependencias:

```bash
pnpm audit
```

- Mantener Swagger deshabilitado o protegido en producción.
- Configurar HTTPS y cookies `Secure` en el proveedor.

---

## 9. Checklist de despliegue

- [ ] CI en verde en `master`.
- [ ] Variables de entorno completas en Render y Vercel.
- [ ] `CORS_ORIGIN` y `WEB_URL` coinciden con el dominio real.
- [ ] `DATABASE_URL` usa TLS (`sslmode=require`).
- [ ] Migraciones aplicadas sin errores.
- [ ] Health check `db: UP`.
- [ ] Login demo funciona (o cuentas rotadas).
- [ ] SSE llega sin recargar.
- [ ] Dashboard responde con datos reales.
- [ ] Logs sin 5xx.
- [ ] Respaldo reciente disponible.
- [ ] Rollback probado o documentado.
- [ ] Credenciales demo rotadas/deshabilitadas.

---

## 10. Referencias

- [08 — Despliegue y operación](08-despliegue.md)
- [16 — Guía de instalación](16-guia-instalacion.md)
- [19 — Runbooks](19-runbooks.md)
- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
- [`render.yaml`](../render.yaml)
- [`vercel.json`](../vercel.json)
