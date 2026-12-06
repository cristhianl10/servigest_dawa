# Diagramas de ServiGest Ecuador

Diagramas editables en formato **draw.io / diagrams.net** (`.drawio`). Se abren con
[diagrams.net](https://app.diagrams.net/), la aplicación de escritorio draw.io o la
extensión *Draw.io Integration* de VS Code.

| Archivo | Diagrama | Contenido |
| :--- | :--- | :--- |
| `01-despliegue.drawio` | Despliegue | Navegador, Vercel (SPA), Render (Docker + API), PostgreSQL administrado, almacenamiento de adjuntos, SMTP y flujo de auto-deploy desde GitHub. |
| `02-secuencia.drawio` | Secuencia | Login con JWT, registro de solicitud, cálculo de SLA, aprobación, asignación, notificación SSE, resolución y cierre. |
| `03-actividad.drawio` | Actividad | Ciclo de vida completo con swimlanes por rol, decisiones, cancelación, pausa por información pendiente y reapertura. |
| `04-casos-de-uso-cliente.drawio` | Casos de uso · Cliente | Registro, consulta, edición, adjuntos, cancelación e historial de sus solicitudes. |
| `04-casos-de-uso-tecnico.drawio` | Casos de uso · Técnico | Consulta de asignaciones, inicio de trabajo, cambios de estado, comentarios y adjuntos. |
| `04-casos-de-uso-coordinador.drawio` | Casos de uso · Coordinador | Aprobación, asignación, reasignación, cierre, reapertura y supervisión operativa. |
| `04-casos-de-uso-administrador.drawio` | Casos de uso · Administrador | Usuarios, roles, clientes, sedes, equipos, catálogos, parámetros y auditoría. |
| `05-entidad-relacion.drawio` | Entidad-Relación | Las 20 tablas de Prisma con claves, campos principales y cardinalidades en notación pata de gallo. Las rutas se calculan evitando los cuadros. |
| `06-clases.drawio` | Clases | Entidades de dominio, enums, servicios, controlador, repositorio (interfaz + implementación Prisma) y máquina de estados. Las rutas se calculan evitando los cuadros. |

## Regenerar

Los archivos se generan desde datos declarativos en `scripts/diagramas/`:

```bash
node scripts/generar-diagramas.mjs
```

Validación rápida de XML, IDs duplicados, referencias y solapes:

```bash
node scripts/verificar-diagramas.mjs
```

Comprobar que ninguna ruta de ER o clases cruza un cuadro:

```bash
node scripts/verificar-rutas.mjs
```

## Criterios usados

- Los nombres de estados, acciones y tablas coinciden con `schema.prisma` y
  `apps/api/src/domain/state-machine/transitions.ts`.
- El despliegue refleja `render.yaml` y `vercel.json`: API en Render con PostgreSQL
  administrado y frontend estático en Vercel.
- Las notificaciones se representan por SSE, tal como las consume el frontend.
- Los diagramas son borradores de revisión: si cambia el alcance funcional, se
  actualizan los datos de `scripts/diagramas/` y se vuelven a generar.
