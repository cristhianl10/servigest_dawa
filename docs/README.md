# ServiGest Ecuador — Documentación SDD

Documentación de especificación, diseño e implementación del **Proyecto Integrador DAWA P1**.

Este repositorio de documentación aplica **Spec-Driven Development (SDD)**: primero se define *qué* se construye y *por qué*, luego *cómo* se construye, después *qué tareas* lo materializan y, finalmente, *cómo se verifica*. El código debe poder trazarse hasta un requisito, una regla de negocio y una prueba.

## Orden de lectura

| # | Documento | Propósito | Audiencia |
| :-: | :--- | :--- | :--- |
| 00 | [Constitución](00-constitucion.md) | Principios, stack, convenciones y Definition of Done | Todo el equipo |
| 01 | [Especificación funcional](01-especificacion.md) | Alcance, actores, historias de usuario, RF, RN y NFR | Equipo + docente |
| 02 | [Modelo de dominio](02-modelo-dominio.md) | Entidades, relaciones, estados, SLA e invariantes | Backend + DB |
| 03 | [Arquitectura](03-arquitectura.md) | Capas, estructura del monorepo, flujos y ADR | Todo el equipo |
| 04 | [Contratos API](04-contratos-api.md) | Endpoints, payloads, errores, paginación y OpenAPI | Backend + Frontend |
| 05 | [Plan de pruebas](05-pruebas.md) | Estrategia, casos, matriz de autorización y evidencias | QA + Todo el equipo |
| 06 | [Backlog de tareas](06-tareas.md) | Épicas, tareas, responsables, cronograma y dependencias | Todo el equipo |
| 07 | [Guías de implementación](07-implementacion.md) | Algoritmos y lineamientos por módulo | Backend + Frontend |
| 08 | [Despliegue y operación](08-despliegue.md) | Ambientes, variables, Docker, verificación local, despliegue y runbook | Despliegue |
| 09 | [Manual de usuario](09-manual-usuario.md) | Uso por rol y resolución de dudas | Usuarios finales |
| 10 | [Matriz de trazabilidad](10-trazabilidad.md) | Requisito ↔ API ↔ prueba ↔ tarea | Docente + equipo |
| 11 | [Plan de equipo y ownership](11-plan-equipo.md) | División por integrante, dueños de datos, contratos y handoffs | Todo el equipo |
| 12 | [Documentos por integrante](equipo/README.md) | Alcance, tareas, pruebas, handoffs y entregables de cada integrante | Todo el equipo |
| 13 | [Auditoría de pendientes](13-auditoria-pendientes.md) | Hallazgos, severidades, criterios de aceptación y pendientes de validación | Todo el equipo + IA |
| 14 | [Resumen de la rama dev/jeremy](14-resumen-dev-jeremy.md) | Bitácora de cambios y verificación del backend | Backend |
| 15 | [Diccionario de datos](15-diccionario-datos.md) | Tablas, campos, relaciones y reglas de negocio | Backend + DB + QA |
| 16 | [Guía de configuración e instalación](16-guia-instalacion.md) | Requisitos, `.env`, base de datos y arranque paso a paso | Todo el equipo |
| 17 | [Estándares y flujo de trabajo](17-estandares-flujo-trabajo.md) | Convenciones, capas, ramas, commits, pruebas y PR | Todo el equipo |
| 18 | [Guía de despliegue y CI/CD](18-ci-cd.md) | Pipeline, ambientes, Render/Vercel, migraciones y rollback | Despliegue + backend |
| 19 | [Runbooks](19-runbooks.md) | Diagnóstico y resolución de fallos operativos | Soporte + guardia |
| ADR | [Decisiones de arquitectura](adr/README.md) | Contexto, decisión, alternativas y consecuencias | Todo el equipo |

## Rutas rápidas según el objetivo

| Si necesitas… | Lee |
| :--- | :--- |
| Entender qué hace el sistema y levantarlo en minutos | [README raíz](../README.md) y [16 — Instalación](16-guia-instalacion.md) |
| Consumir o extender la API | [04 — Contratos API](04-contratos-api.md) y Swagger en `/api/docs` |
| Entender una tabla o una regla de negocio | [15 — Diccionario de datos](15-diccionario-datos.md) y [02 — Modelo de dominio](02-modelo-dominio.md) |
| Contribuir con código | [17 — Estándares](17-estandares-flujo-trabajo.md) y [00 — Constitución](00-constitucion.md) |
| Desplegar o revertir | [18 — CI/CD](18-ci-cd.md) y [19 — Runbooks](19-runbooks.md) |
| Entender por qué se eligió una tecnología | [ADR](adr/README.md) |
| Usar la aplicación | [09 — Manual de usuario](09-manual-usuario.md) |

## Flujo SDD del equipo

```
Especificar (01) → Planificar (02–04) → Descomponer (06) → Implementar (07)
        ↑                                                        ↓
        └──────────── Verificar (05) y trazar (10) ←──────────────┘
```

1. **Specify:** toda funcionalidad nace como requisito `RF-*` con criterios de aceptación verificables.
2. **Plan:** se documenta el impacto en modelo de datos, arquitectura y contratos API antes de escribir código.
3. **Tasks:** cada requisito se descompone en tareas `T-*` con responsable y Definition of Done.
4. **Implement:** se sigue la guía del módulo y se respetan las convenciones de la constitución.
5. **Verify:** cada regla de negocio tiene al menos una prueba automatizada; la matriz de trazabilidad no debe tener huecos.
6. **Cambios:** si cambia un requisito, se actualizan en el mismo commit la especificación, el contrato API, la tarea y la prueba.

## Convenciones de identificadores

| Prefijo | Significado | Ejemplo |
| :--- | :--- | :--- |
| `RF-*` | Requisito funcional | `RF-SOL-03` |
| `RN-*` | Regla de negocio | `RN-04` |
| `NFR-*` | Requisito no funcional | `NFR-SEG-02` |
| `US-*` | Historia de usuario | `US-05` |
| `T-*` | Tarea de implementación | `T-024` |
| `TC-*` | Caso de prueba | `TC-RN-04-01` |
| `ADR-*` | Decisión de arquitectura | `ADR-003` |

## Estado del proyecto

| Fase SDD | Estado |
| :--- | :--- |
| Especificación | Completada (v1.0) |
| Plan técnico | Completado (v1.0) |
| Tareas | Completadas (v1.0) |
| Implementación | Frontend y backend implementados; integración local disponible |
| Pruebas | 100 unitarias, 4 de integración, 1 de rendimiento y 14 E2E en verde |
| Despliegue | Docker compose completo; despliegue público pendiente |

## Decisiones abiertas

Las siguientes decisiones están **propuestas** y deben ratificarse en la primera reunión técnica (ver `01-especificacion.md § 9`):

- Stack concreto: React + Vite + TypeScript; Node.js + Express + TypeScript; PostgreSQL + Prisma.
- Canal en tiempo real: SSE en lugar de WebSocket.
- Monorepo con `pnpm workspaces` y paquete `shared` para contratos Zod.
- Calendario laboral: lunes a viernes, 08:00–17:00, zona `America/Guayaquil`.

## Glosario mínimo

- **Solicitud:** unidad de trabajo que representa una necesidad de servicio técnico de un cliente.
- **Sede:** ubicación física de un cliente donde se ejecuta el servicio.
- **Asignación:** vínculo vigente entre una solicitud y un técnico responsable.
- **SLA:** plazo comprometido de atención medido en horas laborables según prioridad.
- **Transición:** cambio de estado validado por la máquina de estados y registrado en auditoría.
- **Reapertura:** acción autorizada que devuelve una solicitud cerrada a un estado operable.
- **Carga de trabajo:** cantidad de solicitudes activas asignadas a un técnico.
