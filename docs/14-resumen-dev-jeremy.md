# 14 — Resumen de ejecución de la rama `dev/jeremy`

**Fecha:** 2026-11-30  
**Rama de trabajo:** `dev/jeremy`  
**Base:** `origin/master` en `9137244` (`feat: diferenciar menú por rol autenticado`)  
**Respaldo:** rama local `backup/dev-jeremy-2026-11-29` con el trabajo previo.

Este documento describe **qué se hizo** en la rama y **qué falta todavía**, con suficiente detalle para que otra persona pueda continuar sin reconstruir el contexto.

---

## 1. Cambios aplicados (en orden)

| Cambio | Commit | Qué se hizo |
| :--- | :--- | :--- |
| 3 | `b0016d9` | Refactor de identificadores a español en `packages/shared`, `apps/api` y `apps/web` (110 archivos). Clases, interfaces, tipos, esquemas Zod, servicios, controladores, repositorios, hooks, páginas y métodos CRUD. Ejemplos: `CreateRequestDto → RegistrarSolicitudDto`, `RequestsService → ServicioSolicitudes`, `createRequest → registrarSolicitud`, `LoginPage → PaginaInicioSesion`. Se conservaron rutas HTTP, campos JSON, nombres de Prisma, variables de entorno y clases CSS. |
| 4 | `2574b5f` | Migración inicial de Prisma (`apps/api/prisma/migrations/20261129000000_init/`) y `README.md` raíz con instalación, desarrollo, Docker, credenciales y pendientes. |
| 5 | `c6385e0` | `apps/web/Dockerfile` + `nginx.conf`: build Vite y proxy `/api` hacia el contenedor `api`, con `proxy_buffering off` para SSE. `docker compose up --build` levanta db + api + web. |
| 6 | `db5757e` | Envío real de correo de recuperación mediante SMTP (`apps/api/src/infrastructure/mail/mailer.ts`), cableado desde `crearRutasAutenticacion`. Variables `SMTP_*` y `LOG_RESET_LINK`. Prueba `TC-COR-01`. |
| 7 | `4600b89` | Saneado de nombres de adjuntos independiente del sistema operativo: se normaliza `\\` antes de extraer el nombre, corrigiendo `TC-ADJ-02` en Windows. |
| 8 | `28bf829` | Cabeceras de seguridad con `helmet` (CSP desactivada por Swagger UI) y prueba `TC-SEC-03` de cabeceras + CORS. |
| 9 | `45d8761` | Actualización de `docs/12`, `docs/13` y `docs/README.md` con el estado real. |
| 10 | `4b37a11` | Suite de integración contra PostgreSQL (`tests/integration/api-integration.test.ts`) y script `test:integration` con `cross-env`. |
| 11 | `2087c44` | Prueba de rendimiento `TC-PERF-01`: 10 000 solicitudes, 20 muestras, p95 < 2 s. Script `test:performance`. |
| 12 | `0e4fb88` | Ejecución E2E (14/14) y corrección del contrato `meta.unreadCount`, que el refactor había renombrado por error a `cantidadNoLeidas` en el frontend. Estado local en español, clave JSON restaurada. |
| 13 | `6ae15e5` | Terminación de renombres: métodos de `MotorSla` (`calculateDueAt → calcularFechaVencimiento`, etc.), constantes `ESTADOS_ABIERTOS/CERRADOS`, métodos de repositorio de autenticación, helpers E2E (`expiredAccessToken → tokenAccesoExpirado`, `users → usuarios`, `login → iniciarSesion`). Agregado `@types/node` al web y `"node"` en `tsconfig.json`. |
| 14 | `5484261` | JSDoc en español para clases, interfaces, tipos, esquemas, constantes, funciones y métodos en 100 archivos. |
| 15 | `24f86a0` | `apps/web/e2e/tsconfig.json` con tipos de Node; script `typecheck:e2e`; corrección del tipo `requestId`. |
| 16 | `d8386f1` | `.vscode/settings.json` fijando el TypeScript del workspace (5.9.3) y exclusiones en `.gitignore`. |
| 17 | `ffea4b5` | Configuración de despliegue: `render.yaml` con `preDeployCommand` de migraciones y variables SMTP, `vercel.json` corregido, sección 10.1 en `docs/08` y README actualizado. |
| 18 | `58c16ed` | Verificación de producción local: API compilada con `NODE_ENV=production` + `vite preview`, health `db: UP`, 14/14 E2E. Documentación de que `VITE_API_URL` se hornea en el build. |
| 19 | `d57f35e` | Comentarios de bloque en 121 archivos: cabecera por archivo y comentario antes de cada `if`, ciclo, `try/catch` y `switch`, indicando la condición real. |
| 20 | (este commit) | Este documento de resumen. |

---

## 2. Estado de la verificación

| Prueba | Resultado |
| :--- | :--- |
| `corepack pnpm -r typecheck` | ✅ shared, api y web |
| `corepack pnpm --filter @servigest/web typecheck:e2e` | ✅ |
| Pruebas unitarias API | **100/100** ✅ |
| Pruebas de integración API ↔ PostgreSQL | **4/4** ✅ |
| Rendimiento `TC-PERF-01` (10 000 solicitudes) | p95 **176 ms**, objetivo < 2000 ms ✅ |
| E2E Playwright (Chromium) | **14/14** ✅ |
| Builds de shared, API y web | ✅ |
| Verificación de producción local (`node dist/main.js` + `vite preview`) | ✅ health `db: UP`, 14/14 E2E |

### Lo que cubren los E2E

- **E2E-01:** registro → aprobación → asignación → atención → notificación SSE.
- **E2E-02:** consulta → cierre → bloqueo de transición inválida → reapertura → historial.
- **E2E-03:** evento SSE `CAMBIO_ESTADO` con `requestId` correcto.
- Autenticación: login, mostrar contraseña, logout, renovación/rotación de refresh, token expirado, token manipulado, recuperación sin revelar existencia del correo.
- Matriz de autorización por rol e IDOR (401/403/200).
- Accesibilidad responsive automatizada: 360/768/1024/1440 px, foco y `Escape` en modales, `prefers-reduced-motion`.

---

## 3. Contratos preservados

Durante el refactor se mantuvieron deliberadamente:

- Rutas HTTP (`/api/auth/login`, `/api/solicitudes/...`, etc.).
- Nombres de campos JSON (`status`, `requestId`, `unreadCount`, `accessToken`, `email`, `password`, …).
- Esquema Prisma y nombres de tablas/columnas.
- Variables de entorno (`DATABASE_URL`, `JWT_SECRET`, `SMTP_*`, `VITE_API_URL`, …).
- Clases CSS y APIs de terceros.

Se detectaron y corrigieron dos rupturas accidentales de este tipo: `meta.unreadCount` (cambio 12) y `requestId` en el tipo del evento SSE (cambio 15).

---

## 4. Lo que falta por hacer (específico)

### 4.1 Publicación real del sistema — **bloqueante externo**

- No existe URL pública. La configuración está lista, pero hay que:
  1. Crear la base PostgreSQL administrada y copiar su `DATABASE_URL`.
  2. Crear el Blueprint de Render desde `render.yaml`.
  3. Cargar el seed **una sola vez** con `psql "$DATABASE_URL" -f database/01-init-schema.sql` y `database/02-seed-data.sql` (la migración crea tablas, pero no roles/estados ni cuentas demo).
  4. Configurar `CORS_ORIGIN` y `WEB_URL` con la URL de Vercel, y `SMTP_*`.
  5. Crear el proyecto en Vercel; definir `VITE_API_URL=https://<api-render>/api` **antes del build**.
  6. Cambiar las credenciales demo `ServiGest2026*` antes de publicar.
- Requiere las credenciales de Render/Vercel del equipo.

### 4.2 Evidencia manual de accesibilidad — **revisión humana**

- Los specs automatizados cubren foco, teclado, `Escape`, `prefers-reduced-motion` y ausencia de desbordamiento.
- Falta verificar manualmente con **lector de pantalla** y **contraste percibido** en las pantallas restantes, especialmente dashboard y modales.

### 4.3 Cobertura y pruebas de UI — **implementable sin credenciales**

- No hay reporte de cobertura que acredite **≥ 80 % en `domain` y `services`** (criterio `docs/05-pruebas.md` §9.3).
- No existen `apps/web/tests/components`, `tests/ui` ni `tests/contract`.
- Falta consolidar el informe de pruebas con evidencias adjuntas.

### 4.4 Seguridad operativa — **parcial**

Ya implementado: `helmet`, rate limit de login, CORS restringido, JWT, hash bcrypt, validación Zod, SWAGGER desactivado en producción.

Pendiente:
- HTTPS obligatorio en el proveedor.
- Secretos en gestor del proveedor (no en el repositorio).
- Copias automáticas con restauración probada.
- `pnpm audit` y revisión de dependencias.
- Rotación/deshabilitación de las cuentas demo en producción.

### 4.5 Entrega

- Manuales de usuario/operación y video de demostración como archivos adjuntos (`docs/08` §11).

---

## 5. Cómo verificar todo uno mismo

```powershell
corepack pnpm -r typecheck
corepack pnpm --filter @servigest/web typecheck:e2e

$env:DATABASE_URL='postgresql://servigest@127.0.0.1:5434/servigest?schema=public'
$env:JWT_SECRET='clave_de_prueba_integracion_servigest_2026'
corepack pnpm --filter @servigest/api test
corepack pnpm --filter @servigest/api test:integration
corepack pnpm --filter @servigest/api test:performance

$env:E2E_BASE_URL='http://127.0.0.1:5174'
$env:E2E_API_URL='http://127.0.0.1:3000/api'
corepack pnpm --filter @servigest/web test:e2e
```

Para ver la interfaz: `http://127.0.0.1:5174` con `admin@servigest.ec` / `ServiGest2026*` (o cualquiera de las cuentas demo).

---

## 6. Reversión

Si algo de lo subido a `master` no se acepta, la forma segura en equipo es:

```powershell
git checkout master
git pull origin master
git revert <hash-del-commit>
git push origin master
```

Para revertir un merge: `git revert -m 1 <hash-del-merge>`. Evitar `reset --hard` + `push --force` si otra persona ya descargó los commits.
