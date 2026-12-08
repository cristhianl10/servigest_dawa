# ADR-006 — Estados en catálogo + máquina en dominio

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y datos

## Contexto

La rúbrica exige una entidad de estados y transiciones auditadas. A la vez, la autoridad de una transición no debe depender de datos que un administrador pueda editar accidentalmente. Se necesita que la UI pueda listar estados con orden y etiquetas, pero que el backend imponga las reglas.

## Decisión

Separar dos responsabilidades:

1. **Catálogo `request_statuses`:** metadatos de presentación (`code`, `name`, `is_terminal`, `sort_order`).
2. **Máquina de estados en dominio:** `apps/api/src/domain/state-machine/transitions.ts` define desde/hacia, roles, campos obligatorios y longitudes mínimas.

La UI usa la tabla de transiciones compartida solo para deshabilitar acciones; el backend revalida cada transición y registra historial.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Solo tabla de estados | Un `UPDATE` malicioso podría habilitar transiciones inválidas |
| Solo código, sin catálogo | La UI no podría ordenar ni etiquetar estados sin hardcodear |
| Motor de workflows externo | Complejidad y dependencia innecesarias |
| Guardar transiciones en BD | Flexible, pero difícil de versionar y probar |

## Consecuencias

**Ventajas**

- La autoridad de negocio queda en código versionado y testeado.
- El catálogo permite mostrar estados sin duplicar etiquetas.
- Las pruebas de transición son deterministas.

**Costos**

- Agregar un estado requiere cambio de código, migración de catálogo y actualización de pruebas.
- Hay que mantener sincronizados el catálogo y la máquina.

**Mitigación**

- Pruebas por transición y por rol.
- Revisión obligatoria del dueño de datos en cambios de esquema.

## Referencias

- [`apps/api/src/domain/state-machine/transitions.ts`](../../apps/api/src/domain/state-machine/transitions.ts)
- [`docs/02-modelo-dominio.md § 4`](../02-modelo-dominio.md)
- [`docs/01-especificacion.md § 6`](../01-especificacion.md)
