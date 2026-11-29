# 13 — Auditoría de pendientes del proyecto

**Fecha de revisión:** 2026-11-21  
**Alcance:** frontend React, integración con API, accesibilidad, flujos por rol y evidencia de pruebas.  
**Estado:** pendientes identificados; actualizar este documento al resolverlos.

## Propósito

Este documento conserva el análisis de faltantes realizado sobre el proyecto. Antes de declarar el proyecto terminado, una nueva revisión debe consultar este archivo y marcar cada pendiente con evidencia verificable.

## Resumen

El frontend y backend están implementados y conectados a una instancia PostgreSQL local. La API responde con `db: UP`, el login funciona con las cuentas seed y el frontend compila y carga correctamente. Todavía existe una brecha entre la interfaz construida y una interfaz completamente validada y accesible.

## Pendientes priorizados

### P-01 — Mostrar y ocultar contraseñas

- **Severidad:** Mayor.
- **Estado:** Implementado y verificado automáticamente; pendiente solo comprobación manual opcional.
- **Afecta:** `LoginPage.tsx`, `ResetPasswordPage.tsx`, `ProfilePage.tsx`, `UsersPage.tsx`.
- **Problema:** Todos los campos usan `type="password"` sin un control para visualizar temporalmente el valor.
- **Solución requerida:** Botón accesible por teclado con estado `Mostrar contraseña` / `Ocultar contraseña`, `aria-label` y `aria-pressed`, independiente para cada campo.
- **Criterio de aceptación:** Se puede alternar la visibilidad sin perder foco ni contenido; por defecto la contraseña permanece oculta.
- **Implementación:** Componente reutilizable `apps/web/src/components/PasswordField.tsx`, aplicado a login, reset, perfil y usuarios. Incluye `aria-label`, `aria-pressed`, iconos de ojo y foco visible.
- **Verificación técnica:** TypeScript y build de producción frontend pasan.

### P-02 — Pruebas E2E de flujos principales

- **Severidad:** Mayor.
- **Estado:** Implementado y verificado, incluyendo evento SSE específico.
- **Problema:** No hay evidencia automatizada de los dos flujos completos definidos en `docs/05-pruebas.md`.
- **Pendiente original:** Registro → aprobación → asignación → atención → SSE; y consulta → seguimiento → cierre → intento inválido → reapertura.
- **Criterio de aceptación:** Ambos flujos pasan contra PostgreSQL y frontend real, sin mocks de la base.
- **Implementación:** Se añadieron `apps/web/e2e/auth-session.spec.ts` y `apps/web/e2e/business-flow.spec.ts`, junto con el script `apps/web:test:e2e`. La suite cubre login, mostrar/ocultar contraseña, registro, aprobación, asignación, atención, consulta, cierre, bloqueo de transición inválida, reapertura e historial.
- **Evidencia:** E2E-01, E2E-02 y E2E-03 ejecutados con Playwright, Chromium, frontend, API y PostgreSQL reales. E2E-03 mantiene un stream autenticado y verifica el evento `CAMBIO_ESTADO` con el `requestId` correcto.

### P-03 — Matriz de autorización por rol

- **Severidad:** Mayor.
- **Estado:** Verificado en endpoints críticos; falta ampliar cobertura al 100 % de endpoints.
- **Roles:** `ADMIN`, `COORDINADOR`, `TECNICO`, `CLIENTE`.
- **Pendiente:** Probar permisos, denegaciones, aislamiento de recursos e IDOR para cada endpoint protegido.
- **Criterio de aceptación:** El frontend oculta acciones no permitidas y el backend las rechaza aunque se manipule la interfaz.
- **Implementación/verificación:** Se agregaron `TC-SEC-01` para aislamiento de clientes e `TC-SEC-02` para aislamiento de técnicos en `apps/api/tests/unit/requests/requests.node.test.ts`, además de `apps/web/e2e/authorization-matrix.spec.ts`. La prueba E2E verifica `401` sin token, permisos por rol en usuarios, clientes, catálogos, dashboard, notificaciones, roles, técnicos y solicitudes, además de denegaciones en mutaciones e aislamiento IDOR.
- **Evidencia:** Matriz E2E ejecutada contra API, frontend y PostgreSQL reales: 1 prueba aprobada. La suite E2E completa queda en 5 pruebas aprobadas.
- **Verificación adicional:** La matriz E2E también comprueba tokens ausentes, malformados, con estructura inválida y expirados; todos reciben `401` al consultar un endpoint protegido.
- **Verificación adicional:** La matriz también cubre las rutas mutables de usuarios, clientes, sedes, equipos, técnicos, catálogos, parámetros y feriados; los roles `CLIENTE` y `TECNICO` reciben `403` sin alterar datos.
- **Pendiente residual:** Ninguno dentro del alcance de autorización definido; conservar la matriz al agregar nuevos endpoints.

### P-04 — Modales accesibles

- **Severidad:** Media.
- **Estado:** Implementado y verificado automáticamente con teclado; pendiente comprobación manual opcional.
- **Ubicación:** `apps/web/src/components/Ui.tsx`.
- **Problema:** Debe verificarse focus trap, devolución del foco al invocador y cierre con `Escape`.
- **Criterio de aceptación:** Al abrir, el foco entra al modal; `Tab` no escapa; `Escape` cierra; el foco vuelve al botón que lo abrió.
- **Implementación:** `Modal` ahora gestiona foco inicial, focus trap, cierre con `Escape`, `aria-labelledby` y devolución del foco al elemento invocador.
- **Verificación técnica:** TypeScript y build de producción frontend pasan.

### P-05 — Dashboard con alternativa accesible

- **Severidad:** Media.
- **Estado:** Implementado y verificado automáticamente; pendiente validación manual con lector de pantalla.
- **Ubicación:** `DashboardPage.tsx`.
- **Problema:** El gráfico usa `role="img"` y `aria-label`, pero no ofrece tabla o resumen textual equivalente.
- **Criterio de aceptación:** Una persona que no percibe el gráfico puede conocer los mismos valores y tendencias mediante texto o tabla.
- **Implementación:** El gráfico visual se oculta para tecnologías asistivas y se añadió una tabla accesible con período, solicitudes creadas y resueltas.
- **Verificación técnica:** TypeScript y build de producción frontend pasan.

### P-06 — Auditoría responsive y accesibilidad manual

- **Severidad:** Media.
- **Estado:** Parcialmente verificado automáticamente; pendiente evidencia manual visual y con tecnologías asistivas.
- **Tamaños:** 360, 768, 1024 y 1440 px.
- **Verificación automática:** `apps/web/e2e/accessibility-responsive.spec.ts` comprueba 360, 768, 1024 y 1440 px, ausencia de desbordamiento, logout móvil, foco/Escape de modal, etiquetas accesibles y `prefers-reduced-motion`.
- **Pendiente manual:** Verificar contraste percibido, lector de pantalla y comportamiento visual en las pantallas restantes.

### P-07 — Recuperación y renovación de sesión

- **Severidad:** Media.
- **Estado:** Verificado mediante pruebas unitarias y HTTP/E2E.
- **Pendiente:** Ninguno dentro del alcance técnico acordado.
- **Evidencia:** La suite `apps/api/tests/unit/auth/auth.node.test.ts` ejecutó 12 casos con 12 aprobados, incluyendo rotación y reutilización de refresh token, logout, recuperación de contraseña, reset de un solo uso y cambio de contraseña.
- **Implementación/verificación:** `apps/web/e2e/auth-session.spec.ts` ahora cubre renovación, rotación e invalidación del refresh token al cerrar sesión, además de recuperación sin revelar la existencia del correo. La suite de autenticación queda con 4 pruebas aprobadas.
- **Implementación adicional:** Se corrigió `apps/web/src/lib/api.ts` para permitir el reintento automático de `/auth/me` cuando el access token expira, manteniendo excluidos login, refresh y logout.
- **Evidencia:** E2E de autenticación con 6 pruebas aprobadas, incluyendo un JWT expirado controlado, recuperación automática en `/dashboard` y rechazo HTTP de un refresh token manipulado.

### P-08 — Estados de interfaz

- **Severidad:** Media.
- **Estado:** Implementado para las pantallas principales.
- **Verificación:** Los estados reutilizables `LoadingBlock`, `ErrorBlock` y `EmptyBlock` cubren carga, error, vacío y reintento en dashboard, solicitudes, detalle, clientes, técnicos, usuarios, catálogos y notificaciones. Se añadió reintento conjunto para los catálogos de nueva solicitud y reintento para técnicos del modal de asignación.
- **Evidencia:** Compilación TypeScript y build de producción frontend aprobados.

### P-09 — `PageHeader` no muestra `eyebrow`

- **Severidad:** Menor.
- **Estado:** Implementado.
- **Ubicación:** `apps/web/src/components/Ui.tsx`.
- **Problema:** El componente declara la prop `eyebrow`, pero no la desestructura ni la renderiza.
- **Criterio de aceptación:** Cuando una página envía `eyebrow`, aparece antes del título.
- **Implementación:** `PageHeader` ahora renderiza la prop como texto contextual sobre el título con estilo consistente.
- **Verificación técnica:** TypeScript y build de producción frontend pasan.

### P-10 — Cierre de sesión poco visible

- **Severidad:** Media.
- **Estado:** Implementado y verificado automáticamente en viewport móvil; pendiente comprobación manual opcional.
- **Problema detectado:** La acción `Cerrar sesión` existía únicamente al final de la barra lateral y en móvil quedaba oculta hasta abrir el menú.
- **Implementación:** Se añadió un botón visible en la barra superior; en pantallas pequeñas conserva el icono y un nombre accesible para lectores de pantalla. El flujo existente revoca la sesión mediante `POST /auth/logout`, limpia el token local y redirige a `/login`.
- **Verificación técnica:** TypeScript y build de producción frontend pasan.

## Elementos ya verificados

- Frontend React compila con Vite.
- API TypeScript compila.
- PostgreSQL local funciona en el entorno de pruebas.
- Esquema y seed se cargan correctamente después de corregir UUID inválidos.
- `GET /api/health` responde `status: UP` y `db: UP`.
- Login ADMIN probado correctamente.
- Rutas protegidas y navegación por rol están implementadas.
- Hay estados de carga, error y vacío en varias vistas.
- Hay `aria-live`, `role="alert"`, `role="status"` y navegación etiquetada.
- Existe soporte CSS para `prefers-reduced-motion`.

## Orden recomendado

1. Implementar mostrar/ocultar contraseña.
2. Corregir accesibilidad de modales.
3. Ejecutar matriz de roles e IDOR.
4. Implementar y ejecutar los dos flujos E2E.
5. Añadir alternativa textual al dashboard.
6. Hacer revisión responsive y de teclado.
7. Actualizar este documento con fecha, resultado y evidencia de cada corrección.

## Actualización 2026-11-29

Tras la refactorización a nombres en español y los cambios posteriores en `dev/jeremy`:

- La refactorización conservó rutas HTTP, campos JSON, esquema Prisma, variables de entorno y clases CSS.
- Se agregó migración inicial de Prisma, README raíz, `Dockerfile` del frontend con proxy nginx y servicio SMTP para recuperación de contraseña.
- Se activaron cabeceras de seguridad con `helmet` (CSP desactivada por Swagger UI).
- Se corrigió el saneado de nombres de adjuntos para que no dependa del sistema operativo; las 100 pruebas unitarias de API pasan.

Se ejecutaron también las suites de integración (4/4), rendimiento (p95 231 ms) y
E2E (14/14) contra PostgreSQL 18. Durante E2E se detectó y corrigió un cambio
accidental del contrato JSON `meta.unreadCount` en el frontend, restaurado a su
nombre original.

Pendientes sin evidencia en el repositorio: despliegue público y revisión manual
con lector de pantalla/contraste percibido.

## Regla para futuras auditorías

Cuando se solicite “revisar lo faltante”, leer primero este documento, comprobar cada pendiente contra el código actual y actualizar los estados. No marcar un requisito como completo solo porque exista código: debe haber una prueba o evidencia reproducible.
