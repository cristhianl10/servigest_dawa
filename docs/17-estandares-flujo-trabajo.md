# 17 — Estándares y flujo de trabajo

**Objetivo:** que cualquier integrante produzca cambios coherentes con la arquitectura, las convenciones y el proceso de revisión del proyecto.

**Documentos normativos relacionados:** [00 — Constitución](00-constitucion.md), [03 — Arquitectura](03-arquitectura.md), [05 — Pruebas](05-pruebas.md) y [11 — Plan de equipo](11-plan-equipo.md).

---

## 1. Principios de trabajo

1. **Trazabilidad:** todo cambio referencia un requisito (`RF-*`), una regla (`RN-*`) o una tarea (`T-*`).
2. **Contratos primero:** si cambia un payload, se actualizan `packages/shared`, la API, el frontend y `docs/04-contratos-api.md` en el mismo cambio.
3. **Backend autoritativo:** el servidor valida reglas, permisos y cálculos; la UI solo mejora la experiencia.
4. **Cambios pequeños:** commits atómicos y PR acotados son más fáciles de revisar y revertir.
5. **Documentación viva:** el documento se actualiza en el mismo commit que el código que lo invalida.
6. **Sin secretos:** nunca se versionan `.env`, tokens, contraseñas ni cadenas de conexión reales.

---

## 2. Estructura del repositorio

```text
servigest/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── src/
│   │   │   ├── domain/            # reglas puras: estados, SLA, errores
│   │   │   ├── modules/           # auth, users, clients, requests, dashboard...
│   │   │   ├── infrastructure/    # Prisma, SSE, correo, logs
│   │   │   ├── presentation/      # rutas, middlewares, OpenAPI
│   │   │   ├── app.ts             # composición de Express
│   │   │   └── main.ts            # arranque y dotenv
│   │   └── tests/
│   │       ├── unit/
│   │       ├── integration/
│   │       └── performance/
│   └── web/
│       ├── src/                   # páginas, componentes, hooks, API client
│       ├── e2e/                   # Playwright
│       └── nginx.conf
├── packages/shared/src/           # contratos Zod y tipos compartidos
├── database/                      # esquema y seed SQL canónicos
├── docs/                          # especificación, arquitectura, guías y ADR
├── scripts/                       # verificación de despliegue y diagramas
├── docker-compose.yml
├── render.yaml
└── vercel.json
```

### 2.1. Capas del backend

| Capa | Ruta | Responsabilidad | Regla |
| :--- | :--- | :--- | :--- |
| Dominio | `src/domain` | Máquina de estados, SLA, errores de negocio | Sin Express, Prisma ni I/O |
| Aplicación | `src/modules/*/\*.service.ts` | Casos de uso, transacciones, autorización fina | No conoce `req`/`res` |
| Infraestructura | `src/infrastructure`, `*.repository.ts` | Prisma, SSE, correo, archivos | No decide permisos |
| Presentación | `src/presentation`, `*.routes.ts`, `*.controller.ts` | HTTP, validación, DTO, middlewares | No accede a Prisma directamente |

Flujo de una petición:

```text
route → middleware (auth/RBAC/validación) → controller → service → domain
      → repository → PostgreSQL
      → historial/notificación → respuesta HTTP
```

Reglas concretas:

- Los controladores no contienen reglas de negocio; delegan en servicios.
- Los servicios no reciben `Request` ni `Response`.
- Toda escritura que afecte varias tablas usa transacción Prisma.
- Los errores de dominio se lanzan como `ErrorDominio` y se traducen en un único `error-handler`.
- Los repositorios no aplican autorización; la autorización se valida antes, en middleware o servicio.

---

## 3. Convenciones de nombres

| Elemento | Convención | Ejemplo |
| :--- | :--- | :--- |
| Archivos | `kebab-case` o `dominio.capa.ts` | `auth.routes.ts`, `state-machine/transitions.ts` |
| Clases y tipos | `PascalCase` | `ServicioAutenticacion`, `EstadoSolicitud` |
| Funciones y variables | `camelCase` | `crearAplicacion`, `tokenAcceso` |
| Constantes | `UPPER_SNAKE_CASE` | `TRANSICIONES` |
| Rutas HTTP | `kebab-case` en español | `/api/categorias-servicio` |
| JSON de API | `camelCase` en inglés | `businessName`, `dueAt`, `priority` |
| Tablas y columnas | `snake_case` en inglés | `service_requests`, `due_at` |
| Estados y enums | `UPPER_SNAKE_CASE` | `EN_PROCESO`, `PENDIENTE_INFO` |
| Identificadores de documentación | Prefijo + número | `RF-SOL-01`, `RN-04`, `T-024`, `ADR-003` |

> El código de dominio usa nombres en español (`crearSolicitud`, `ServicioSolicitudes`) y la API expone rutas en español con campos JSON en inglés. Mantenga esa convención para no romper contratos existentes.

### 3.1. Formato de código

- TypeScript estricto (`strict: true`) en API y frontend.
- Evite `any`; si es inevitable, justifique con un comentario y acote el alcance.
- Prefiera tipos derivados de Zod (`z.infer`) antes que interfaces duplicadas.
- Funciones pequeñas, nombres explícitos y sin efectos secundarios ocultos.
- No deje `console.log` de depuración; use el logger de la API.
- Comentarios y JSDoc en español, orientados a explicar el *por qué*, no a repetir el código.
- No mezcle cambios de formato masivo con cambios funcionales en el mismo commit.

---

## 4. Contratos compartidos

`packages/shared` es la fuente única de verdad para:

- Enums de roles, estados, prioridades y acciones.
- Esquemas Zod de entrada y salida.
- Tipos derivados usados por API y frontend.
- Tabla de transiciones que la UI usa para deshabilitar acciones; el backend siempre revalida.

Reglas:

1. Un campo nuevo se agrega primero al esquema compartido.
2. La API valida con el esquema; el frontend reutiliza el mismo esquema en formularios.
3. Los esquemas de salida excluyen `passwordHash`, `tokenHash` y `storageKey`.
4. Un cambio incompatible se documenta en `docs/04-contratos-api.md` y, si aplica, se versiona.
5. Después de cambiar `shared`, recompile antes de ejecutar la API:

```powershell
corepack pnpm --filter @servigest/shared build
```

---

## 5. Frontend

- Organización por páginas y componentes en `apps/web/src`; los hooks reutilizables viven en `hooks/` o junto a la página.
- El cliente HTTP central está en `lib/api.ts`; no disperse `fetch` con URLs hardcodeadas.
- TanStack Query gestiona caché, invalidación y estados de carga/error.
- Formularios con `react-hook-form` + `zodResolver` y los esquemas de `@servigest/shared`.
- El token de acceso se mantiene en memoria; el refresh viaja en cookie `HttpOnly`.
- Los componentes interactivos deben ser accesibles: foco visible, etiquetas, `aria-*`, cierre con `Escape` y navegación por teclado.
- No se implementan reglas de negocio en el cliente; solo se reflejan para mejorar la UX.

---

## 6. Estrategia de ramas y Git

### 6.1. Ramas

```text
master                  rama estable / entrega
dev/<integrante>        rama personal de trabajo
feat/T-###-<tema>       opcional para tareas grandes
fix/<tema>              correcciones acotadas
```

- `master` debe permanecer desplegable.
- Cada integrante trabaja en su rama y abre PR hacia `master`.
- No se hace push directo a `master`.
- Sincronice con `master` antes de abrir el PR y resuelva conflictos en su rama.

### 6.2. Commits

Formato:

```text
tipo(alcance): descripción [T-###]
```

Tipos permitidos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `perf`, `ci`.

Ejemplos:

```text
feat(solicitudes): validar reapertura con motivo [T-051]
fix(auth): revocar refresh reutilizado [T-018]
docs(api): documentar error CARGA_EXCEDIDA [T-044]
test(e2e): cubrir cierre y reapertura [T-054]
```

Reglas:

- Un commit = un cambio coherente.
- El mensaje explica el qué y, si ayuda, el por qué.
- No incluya archivos generados, `.env`, `node_modules`, `dist` ni capturas temporales.
- Si el cambio afecta un contrato, indique el documento actualizado.

### 6.3. Pull request

Plantilla mínima:

```markdown
## Qué cambia
...

## Requisito / tarea
RF-... / RN-... / T-...

## Cómo se probó
- [ ] typecheck
- [ ] pruebas unitarias
- [ ] integración / E2E (si aplica)
- [ ] build

## Impacto
- Contratos API:
- Base de datos:
- Documentación:
```

Criterios de revisión:

- Un revisor distinto del autor.
- Cambios de esquema o contrato: revisión adicional del dueño de datos y del consumidor.
- Sin secretos, `console.log`, TODOs sin tarea ni código muerto.
- Pruebas y build en verde.
- La documentación afectada se actualiza en el mismo PR.

---

## 7. Pruebas

### 7.1. Pirámide

| Nivel | Herramienta | Alcance | Comando |
| :--- | :--- | :--- | :--- |
| Unitario | Vitest + `node:test` | Dominio, servicios, validaciones, utilidades | `pnpm --filter @servigest/api test` |
| Integración | Vitest + Supertest + PostgreSQL | Endpoints y persistencia real | `pnpm --filter @servigest/api test:integration` |
| Rendimiento | Vitest | Dashboard con 10 000 solicitudes | `pnpm --filter @servigest/api test:performance` |
| E2E | Playwright | Flujos completos, autorización, accesibilidad | `pnpm --filter @servigest/web test:e2e` |
| Tipos | `tsc --noEmit` | API, web y shared | `pnpm -r typecheck` |

### 7.2. Cuándo agregar pruebas

- Toda regla `RN-*` nueva o modificada requiere al menos un caso positivo y uno negativo.
- Todo bug corregido requiere una prueba de regresión.
- Todo endpoint nuevo requiere prueba de autorización (rol permitido y rol denegado).
- Todo cálculo crítico (SLA, vencimiento, carga) requiere casos de borde: viernes, feriado, pausa, cambio de prioridad.
- Los cambios de UI relevante requieren prueba E2E o de componente cuando exista infraestructura.

### 7.3. Datos de prueba

- Use una base desechable para integración, rendimiento y E2E.
- No dependa del estado dejado por otra prueba.
- Los E2E crean solicitudes y consumen tokens; limpien o reinicien la base entre corridas.
- Para la matriz de autorización, eleve `LOGIN_RATE_LIMIT_MAX_ATTEMPTS`.

### 7.4. Cobertura

El objetivo declarado es **≥ 80 % en `domain` y `services`**. La cobertura de UI no es obligatoria, pero los flujos críticos deben tener evidencia E2E.

---

## 8. Puertas de calidad

Antes de abrir un PR o integrar:

```powershell
corepack pnpm -r typecheck
corepack pnpm --filter @servigest/api test
corepack pnpm --filter @servigest/api build
corepack pnpm --filter @servigest/web build
```

Si el cambio toca base de datos o integración:

```powershell
corepack pnpm --filter @servigest/api test:integration
```

Si el cambio toca flujos de usuario:

```powershell
corepack pnpm --filter @servigest/web test:e2e
```

> **Nota sobre lint:** el `package.json` raíz declara `lint: eslint .`, pero el repositorio aún no incluye ESLint como dependencia ni archivo de configuración. Hasta que se agregue, la puerta efectiva es `typecheck` + pruebas + build. Si incorpora ESLint, añada la configuración y la dependencia en el mismo PR y actualice esta sección.

---

## 9. Documentación y trazabilidad

- Cada `RF-*`, `RN-*` y `T-*` debe poder rastrearse a código y prueba en `docs/10-trazabilidad.md`.
- Los cambios de API se reflejan en `docs/04-contratos-api.md` y en el OpenAPI.
- Los cambios de esquema se reflejan en `docs/15-diccionario-datos.md`.
- Las decisiones relevantes se registran como ADR en `docs/adr/`.
- Los incidentes y procedimientos operativos se documentan en `docs/19-runbooks.md`.
- Los pendientes se mantienen en `docs/13-auditoria-pendientes.md` con estado y evidencia.

---

## 10. Checklist antes de un PR

- [ ] La rama está actualizada con `master`.
- [ ] El cambio tiene requisito o tarea asociada.
- [ ] `typecheck` pasa en todos los paquetes.
- [ ] Las pruebas unitarias pasan.
- [ ] Las pruebas de integración/E2E aplicables pasan.
- [ ] El build de API y web pasa.
- [ ] No hay secretos ni archivos generados en el diff.
- [ ] La documentación y los contratos están actualizados.
- [ ] El PR describe cómo se probó y qué impacto tiene.
