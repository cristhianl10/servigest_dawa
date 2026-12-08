# 19 — Runbooks y solución de problemas

**Objetivo:** dar pasos concretos, verificables y reversibles para diagnosticar y resolver fallos operativos, tanto en local como en producción.

**Audiencia:** soporte, QA, desarrolladores de guardia y responsables de despliegue.

**Regla general:** primero diagnostique, luego mitigue, después corrija la causa raíz. Todo incidente relevante se documenta con evidencia (hora, síntoma, comandos, resultado y acción).

---

## 1. Convenciones de incidentes

| Nivel | Criterio | Tiempo de respuesta sugerido |
| :--- | :--- | :--- |
| SEV-1 | API o frontend caídos; login imposible; pérdida de datos | Inmediato |
| SEV-2 | Función crítica degradada (SSE, dashboard, asignaciones) | < 30 min |
| SEV-3 | Error acotado con workaround | < 4 h |
| SEV-4 | Molestia menor o cosmética | Siguiente ciclo |

Plantilla de incidente:

```markdown
## Incidente YYYY-MM-DD-HHMM
- Severidad:
- Detectado por:
- Ambiente:
- Síntoma:
- Impacto:
- Diagnóstico:
- Acción aplicada:
- Verificación:
- Causa raíz:
- Prevención / prueba de regresión:
```

---

## 2. RB-01 — La API no responde

**Síntomas:** el frontend muestra error de red; `Invoke-RestMethod` falla; Render marca el servicio caído.

**Diagnóstico:**

```powershell
# 1. ¿El proceso escucha?
Test-NetConnection 127.0.0.1 -Port 3000

# 2. ¿El health responde?
Invoke-RestMethod http://127.0.0.1:3000/api/health

# 3. En Docker
docker compose ps
docker compose logs --tail=200 api
```

**Acciones:**

1. Si el proceso no existe, arránquelo:

```powershell
corepack pnpm dev:api
```

2. Si el puerto está ocupado, identifique el proceso:

```powershell
Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
Get-Process -Id <PID>
```

3. En Render, revise el evento de deploy y los logs. Si el contenedor reinicia, busque errores de variables o de conexión a la base.
4. Si el fallo comenzó tras un deploy, aplique rollback (RB-11).

**Verificación:** `/api/health` responde `status: UP`; el frontend vuelve a cargar.

---

## 3. RB-02 — Base de datos caída o inaccesible

**Síntomas:** health con `db: down`; errores `P1001`, `P1000` o `ECONNREFUSED`; login y consultas fallan.

**Diagnóstico:**

```powershell
# Docker local
docker compose ps db
docker compose exec db pg_isready -U servigest

# Prueba de conexión desde la API
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --stdin
# Escriba: SELECT 1;
```

**Acciones:**

1. Levante la base local:

```powershell
docker compose up -d db
```

2. Si usa PostgreSQL portable:

```powershell
.postgres-dev\iniciar-base.cmd
.postgres-dev\estado-base.cmd
```

3. Verifique `DATABASE_URL` en `apps/api/.env`:
   - Docker Compose: `localhost:5433`.
   - Contenedor API: `db:5432`.
   - Render: cadena externa con `sslmode=require`.
4. Si el proveedor está caído, espere o abra incidente; no reinicie migraciones a ciegas.
5. Si hay demasiadas conexiones, revise el pool y cierre clientes huérfanos.

**Verificación:** health `db: UP`; una consulta simple responde.

---

## 4. RB-03 — Migraciones desincronizadas

**Síntomas:** `prisma migrate status` reporta pendiente; `migrate deploy` intenta crear tablas existentes; `_prisma_migrations` no existe.

**Diagnóstico:**

```powershell
corepack pnpm --filter @servigest/api exec prisma migrate status --schema prisma/schema.prisma
```

**Causa típica:** la base se creó con `database/01-init-schema.sql` y `02-seed-data.sql`, no con Prisma.

**Acción (base ya inicializada):**

```powershell
corepack pnpm --filter @servigest/api exec prisma migrate resolve --applied 20261129000000_init --schema prisma/schema.prisma
corepack pnpm --filter @servigest/api exec prisma migrate status --schema prisma/schema.prisma
```

**Acción (base vacía):**

```powershell
corepack pnpm --filter @servigest/api exec prisma migrate deploy --schema prisma/schema.prisma
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/01-init-schema.sql
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/02-seed-data.sql
```

**Nunca** ejecute `prisma migrate reset` sobre una base con datos reales.

---

## 5. RB-04 — Login falla, 401 masivos o 429

### 5.1. `CREDENCIALES_INVALIDAS` con cuentas demo

**Causa:** seed no cargado o hash obsoleto.

**Acción:**

```powershell
corepack pnpm --filter @servigest/api exec prisma db execute --schema prisma/schema.prisma --file ../../database/02-seed-data.sql
```

Verifique que las cuatro cuentas existan y que `password_hash` corresponda a `ServiGest2026*`.

### 5.2. 401 masivos tras reinicio

**Causa probable:** `JWT_SECRET` cambió o los relojes están desfasados.

**Acción:** confirme que el secreto es el mismo en todas las instancias; sincronice relojes. Si rotó el secreto, es esperado que las sesiones anteriores queden inválidas: comunique y pida relogin.

### 5.3. 429 en login

**Causa:** rate limit por IP/correo o cuenta bloqueada por intentos fallidos.

**Acción:**

1. Revise `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` y `LOGIN_RATE_LIMIT_WINDOW_MS`.
2. En pruebas, eleve el límite.
3. Si es un usuario bloqueado, espere la ventana o limpie `failed_attempts` y `locked_until` con autorización.
4. Si es un ataque, bloquee la IP en el proveedor.

---

## 6. RB-05 — SSE no entrega notificaciones

**Síntomas:** la campana no se actualiza; la consola muestra reconexiones; el proxy corta la conexión.

**Diagnóstico:**

```powershell
# Prueba directa (reemplace el token)
curl.exe -N -H "Authorization: Bearer <accessToken>" `
  -H "Accept: text/event-stream" `
  http://127.0.0.1:3000/api/notificaciones/stream
```

**Acciones:**

1. Confirme que el proxy no hace buffering. En nginx debe existir:

```nginx
proxy_buffering off;
proxy_cache off;
proxy_read_timeout 3600s;
add_header X-Accel-Buffering no always;
```

2. En Render/Vercel, verifique timeouts del proveedor.
3. Revise que el heartbeat cada 25 s llegue (`: ping`).
4. Si la API se reinició, el cliente debe reconectar con `Last-Event-ID`.
5. Si hay varias instancias, el hub en memoria no comparte eventos; se requiere Redis Pub/Sub (ADR-004).

**Verificación:** un cambio de estado genera un evento `notification` sin recargar.

---

## 7. RB-06 — Dashboard lento o con timeouts

**Síntomas:** `/api/dashboard/indicadores` tarda más de 2 s; el frontend muestra carga indefinida.

**Diagnóstico:**

1. Mida el endpoint con un rango pequeño.
2. Revise índices y plan de consulta:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT ...;
```

3. Verifique el rango: máximo 366 días.
4. Ejecute la prueba de rendimiento:

```powershell
corepack pnpm --filter @servigest/api test:performance
```

**Acciones:**

- Reduzca el rango o agregue filtros.
- Cree índices faltantes en una migración revisada.
- Evite `SELECT *` y agregaciones sin filtro.
- Considere caché en memoria de 60 s si el volumen lo justifica.

---

## 8. RB-07 — Error 500 recurrente

**Diagnóstico:**

1. Obtenga el `requestId` de la respuesta o del header `X-Request-Id`.
2. Busque ese identificador en los logs.
3. Reproduzca en local con la misma carga.

**Acción:**

- Corrija la causa, agregue prueba de regresión y redespliegue.
- Si el error es de una dependencia externa (SMTP, storage), degrade la función y registre el aviso.
- No exponga stack traces al cliente.

---

## 9. RB-08 — Adjuntos fallan o se pierden

**Síntomas:** error al subir; descarga 404; archivos desaparecen tras un redeploy.

**Diagnóstico:**

```powershell
# Local
Get-ChildItem apps\api\storage -Recurse | Select-Object FullName, Length

# Docker
docker compose exec api ls -la /app/apps/api/storage
```

**Causas:**

- `STORAGE_LOCAL_PATH` incorrecto.
- Volumen no montado.
- En Render, el sistema de archivos es efímero.

**Acciones:**

1. Verifique que el directorio exista y tenga permisos.
2. En Docker, confirme el volumen `uploads`.
3. En producción, migre a almacenamiento de objetos (S3). **La implementación S3 está prevista en ADR-009 pero aún no está en el código**; planifíquela antes de usar adjuntos en producción.

---

## 10. RB-09 — Deploy de Render falla

**Diagnóstico:**

1. Revise el log de build: dependencias, `pnpm install`, `prisma generate`.
2. Revise el `preDeployCommand`: `prisma migrate deploy`.
3. Verifique variables obligatorias (`DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `WEB_URL`).
4. Confirme que el health check `/api/health` responde dentro del tiempo.

**Acciones:**

- Si falla la migración, revise RB-03.
- Si falla el build por memoria, reduzca el contexto o use la imagen ya construida.
- Si el contenedor arranca pero el health falla, revise `PORT` y logs de arranque.
- Si el deploy queda en mal estado, aplique rollback (RB-11).

---

## 11. RB-10 — Deploy de Vercel falla o el frontend no conecta

**Diagnóstico:**

1. Revise el log de build de Vercel.
2. Confirme `VITE_API_URL` en el ambiente correcto (Production/Preview).
3. Abra la consola del navegador: errores CORS, 401 o 404.
4. Verifique `CORS_ORIGIN` en Render con el dominio exacto.

**Acciones:**

- Rebuild después de cambiar `VITE_API_URL` (se incorpora en build).
- Agregue el dominio de Vercel a `CORS_ORIGIN` y `WEB_URL`.
- Si usa rutas profundas, confirme el rewrite SPA de `vercel.json`.

---

## 12. RB-11 — Rollback de aplicación

1. **Render:** Dashboard → servicio → Deploys → seleccione el deploy anterior → **Rollback**.
2. **Vercel:** Deployments → seleccione el deployment anterior → **Promote to Production**.
3. Verifique:

```powershell
.\scripts\verificar-despliegue.ps1 -ApiUrl https://servigest-api.onrender.com
```

4. Revise login, SSE y dashboard.
5. Documente el incidente y la versión restaurada.

---

## 13. RB-12 — Restauración de base de datos

**Requisitos:** respaldo verificado y ventana de mantenimiento.

```bash
# Crear respaldo antes de cualquier cambio
pg_dump "$DATABASE_URL" -Fc -f backup_$(date +%Y%m%d_%H%M).dump

# Restaurar
pg_restore --clean --if-exists -d "$DATABASE_URL" backup_20261207_1200.dump
```

**Después de restaurar:**

1. Ejecute `prisma migrate status`.
2. Verifique conteos de tablas críticas.
3. Pruebe login y un flujo completo.
4. Registre la causa y la acción.

---

## 14. RB-13 — PostgreSQL portable en Windows

El proyecto puede usar una instancia local aislada en `.postgres-dev/` (excluida de Git).

```powershell
.postgres-dev\iniciar-base.cmd
.postgres-dev\estado-base.cmd
```

Detener:

```powershell
.postgres-dev\detener-base.cmd
```

Si la instancia no arranca:

1. Revise que el puerto `5433` esté libre.
2. Revise el log de PostgreSQL en `.postgres-dev/`.
3. No borre el directorio sin respaldar; contiene los datos locales.

---

## 15. RB-14 — Rotación de credenciales

### 15.1. Cuentas demo

1. Cambie la contraseña de las cuatro cuentas o desactívelas.
2. Actualice `database/02-seed-data.sql` solo si es un ambiente de demo.
3. Nunca publique `ServiGest2026*` en producción.

### 15.2. `JWT_SECRET`

1. Genere un secreto nuevo:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

2. Actualícelo en el proveedor.
3. Redespliegue. Todas las sesiones anteriores quedarán inválidas; comunique a los usuarios.
4. Si necesita rotación sin cortar sesiones, implemente validación con múltiples secretos (no está implementado).

### 15.3. Base de datos

1. Rote la contraseña en el proveedor.
2. Actualice `DATABASE_URL` en el gestor de secretos.
3. Redespliegue y verifique health.
4. Elimine la cadena antigua de `render.yaml` si estaba versionada.

---

## 16. RB-15 — CORS bloquea el frontend

**Síntoma:** consola del navegador con `Access-Control-Allow-Origin`.

**Acción:**

1. Confirme el origen exacto del frontend (esquema, host y puerto).
2. Ajuste `CORS_ORIGIN` en la API.
3. Si usa el proxy `/api`, las peticiones son del mismo origen y CORS no aplica.
4. Reinicie la API tras cambiar la variable.

---

## 17. RB-16 — Puertos ocupados

| Puerto | Servicio | Comando de diagnóstico |
| :--- | :--- | :--- |
| 3000 | API | `Get-NetTCPConnection -LocalPort 3000` |
| 5173 | Vite | `Get-NetTCPConnection -LocalPort 5173` |
| 5433 | PostgreSQL Docker | `Get-NetTCPConnection -LocalPort 5433` |
| 8080 | Web Docker | `Get-NetTCPConnection -LocalPort 8080` |

Si Vite usa `5174`, actualice `CORS_ORIGIN`/`WEB_URL` solo si el navegador llama directamente a la API; con proxy no es necesario.

---

## 18. RB-17 — Prisma no genera el cliente

**Síntomas:** `@prisma/client did not initialize yet`; errores de binarios.

**Acción:**

```powershell
corepack pnpm --filter @servigest/api prisma:generate
```

Si falla por descarga de engines:

1. Verifique red/proxy/firewall.
2. Borre `node_modules/.prisma` y `node_modules/@prisma/client` y reinstale.
3. Confirme que la versión de `prisma` y `@prisma/client` coinciden.

---

## 19. Mantenimiento rutinario

| Tarea | Frecuencia | Comando / acción |
| :--- | :--- | :--- |
| Verificar health | Diario | `GET /api/health` |
| Revisar logs 5xx | Diario | Panel del proveedor |
| Respaldo de base | Diario | `pg_dump` |
| Prueba de restauración | Mensual | `pg_restore` en staging |
| Actualizar dependencias | Mensual | `pnpm outdated` / `pnpm audit` |
| Rotar secretos | Trimestral o ante incidente | RB-14 |
| Revisar cuentas demo | Antes de publicar | Deshabilitar/rotar |
| Ejecutar E2E | Antes de release | `pnpm --filter @servigest/web test:e2e` |

---

## 20. Referencias

- [08 — Despliegue y operación](08-despliegue.md)
- [16 — Guía de instalación](16-guia-instalacion.md)
- [18 — Guía de CI/CD](18-ci-cd.md)
- [scripts/verificar-despliegue.ps1](../scripts/verificar-despliegue.ps1)
