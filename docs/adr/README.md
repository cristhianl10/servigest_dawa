# Registro de decisiones de arquitectura (ADR)

Un **ADR** (*Architecture Decision Record*) documenta una decisión técnica relevante, el contexto en que se tomó, las alternativas evaluadas y sus consecuencias. Su objetivo es que una persona nueva entienda **por qué** el sistema es como es, no solo **cómo** está hecho.

## Índice

| ADR | Decisión | Estado |
| :--- | :--- | :--- |
| [ADR-001](ADR-001-express-capas.md) | Express con capas explícitas | Aceptada |
| [ADR-002](ADR-002-postgresql-prisma.md) | PostgreSQL + Prisma Migrate | Aceptada |
| [ADR-003](ADR-003-jwt-refresh-rotativo.md) | JWT corto + refresh rotativo en cookie | Aceptada |
| [ADR-004](ADR-004-sse.md) | SSE para notificaciones en tiempo real | Aceptada |
| [ADR-005](ADR-005-monorepo-contratos.md) | Monorepo pnpm con contratos compartidos | Aceptada |
| [ADR-006](ADR-006-estados-catalogo-maquina.md) | Estados en catálogo + máquina en dominio | Aceptada |
| [ADR-007](ADR-007-historial-append-only.md) | Historial append-only | Aceptada |
| [ADR-008](ADR-008-sla-horas-laborables.md) | SLA en horas laborables con pausas | Aceptada |
| [ADR-009](ADR-009-almacenamiento-adjuntos.md) | Almacenamiento de adjuntos abstraído | Aceptada; implementación local, S3 pendiente |
| [ADR-010](ADR-010-dashboard-sql.md) | Dashboard con SQL agregado | Aceptada |

## Formato de un ADR

Cada documento sigue esta estructura:

```markdown
# ADR-XXX — Título

- **Estado:** Propuesta | Aceptada | Rechazada | Sustituida por ADR-YYY
- **Fecha:** YYYY-MM-DD
- **Decisores:** equipo / rol

## Contexto
¿Qué problema o restricción obligó a decidir?

## Decisión
¿Qué se eligió y cómo se aplica?

## Alternativas consideradas
¿Qué otras opciones se evaluaron y por qué no se eligieron?

## Consecuencias
Ventajas, costos, riesgos y trabajo pendiente.

## Referencias
Documentos, código o pruebas relacionadas.
```

## Reglas

1. Un ADR no se reescribe para cambiar la historia: si la decisión cambia, se crea uno nuevo y se marca el anterior como **Sustituida**.
2. Las decisiones menores van en el documento del módulo; los ADR se reservan para decisiones transversales o difíciles de revertir.
3. Toda decisión debe indicar su impacto en seguridad, operación y pruebas.
4. El ADR se actualiza en el mismo PR que introduce el cambio.

## Referencias

- [03 — Arquitectura](../03-arquitectura.md)
- [17 — Estándares y flujo de trabajo](../17-estandares-flujo-trabajo.md)
