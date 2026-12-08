# Diccionario de datos — ServiGest

**Motor:** PostgreSQL · **Fuente de estructura:** `apps/api/prisma/schema.prisma` y migraciones de `apps/api/prisma/migrations/`.
Los nombres físicos están en `snake_case`; el esquema Prisma y la API usan `camelCase`. `?` indica que el campo admite `NULL`. Los valores predeterminados y tipos siguientes reflejan el esquema actual; reglas adicionales de negocio se indican aparte.

## Convenciones

- `UUID`: identificador universal; la mayoría de entidades lo generan automáticamente.
- `TIMESTAMPTZ`: fecha y hora con zona horaria. Las reglas de SLA usan `America/Guayaquil`.
- `CITEXT`: texto con comparación sin distinción entre mayúsculas y minúsculas.
- `JSONB`: contenido JSON consultable en PostgreSQL.
- `PK`, `FK`, `UQ`: clave primaria, foránea y restricción única.
- Los campos `created_at` y `updated_at` se mantienen automáticamente donde el esquema define `@updatedAt`.

## Entidades y campos

### `roles` — roles de autorización

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | SMALLINT | PK; identificador del rol |
| `code` | VARCHAR(20) | UQ, requerido; código (p. ej. ADMIN, COORDINADOR, TECNICO, CLIENTE) |
| `name` | VARCHAR(60) | Requerido; nombre visible |

### `clients` — organizaciones clientes

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `ruc` | VARCHAR(13) | UQ, requerido; RUC del cliente |
| `business_name` | VARCHAR(160) | Requerido; razón social |
| `trade_name` | VARCHAR(160) | Opcional; nombre comercial |
| `email` | CITEXT | Requerido; correo de contacto |
| `phone` | VARCHAR(20) | Opcional; teléfono |
| `address` | TEXT | Opcional; dirección principal |
| `status` | VARCHAR(15) | Requerido, default `ACTIVO`; estado del cliente |
| `created_at` | TIMESTAMPTZ | Requerido, default actual; creación |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

### `users` — cuentas de acceso

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `email` | CITEXT | UQ, requerido; correo de inicio de sesión |
| `password_hash` | TEXT | Requerido; hash de contraseña, nunca exponer en API |
| `full_name` | VARCHAR(120) | Requerido; nombre completo |
| `phone` | VARCHAR(20) | Opcional; teléfono |
| `role_id` | SMALLINT | FK → `roles.id`, requerido |
| `client_id` | UUID | FK → `clients.id`, opcional; cliente al que pertenece una cuenta de cliente |
| `status` | VARCHAR(15) | Requerido, default `ACTIVO` |
| `must_change_password` | BOOLEAN | Requerido, default `false` |
| `failed_attempts` | SMALLINT | Requerido, default `0`; intentos fallidos de acceso |
| `locked_until` | TIMESTAMPTZ | Opcional; fin del bloqueo de cuenta |
| `last_login_at` | TIMESTAMPTZ | Opcional; último inicio de sesión |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

Índices: `role_id`, `client_id`, `status`. Regla de dominio: las cuentas con rol CLIENTE deben asociarse a un `client_id`.

### `client_sites` — sedes de clientes

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `client_id` | UUID | FK → `clients.id`, requerido; borrado restringido |
| `name` | VARCHAR(120) | Requerido; nombre de sede |
| `address` | TEXT | Requerido; dirección |
| `city` | VARCHAR(80) | Requerido, default `Guayaquil` |
| `contact_name` | VARCHAR(120) | Opcional; contacto local |
| `contact_phone` | VARCHAR(20) | Opcional; teléfono local |
| `status` | VARCHAR(15) | Requerido, default `ACTIVA` |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

UQ compuesta: (`client_id`, `name`).

### `assets` — equipos registrados en una sede

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `site_id` | UUID | FK → `client_sites.id`, requerido; borrado restringido |
| `code` | VARCHAR(40) | Requerido; código interno único dentro de la sede |
| `name` | VARCHAR(120) | Requerido; nombre del equipo |
| `asset_type` | VARCHAR(60) | Opcional; tipo de equipo |
| `serial_number` | VARCHAR(80) | Opcional; número de serie |
| `status` | VARCHAR(20) | Requerido, default `OPERATIVO` |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

UQ compuesta: (`site_id`, `code`).

### `technicians` — perfil operativo de técnico

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `user_id` | UUID | FK → `users.id`, UQ, requerido; cuenta asociada, borrado en cascada |
| `employee_code` | VARCHAR(20) | UQ, requerido; código de empleado |
| `availability` | VARCHAR(20) | Requerido, default `DISPONIBLE` |
| `max_concurrent_load` | SMALLINT | Requerido, default `5`; máximo de solicitudes simultáneas |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

### `specialties` — especialidades técnicas

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | SMALLINT | PK, autoincremental |
| `code` | VARCHAR(30) | UQ, requerido; código |
| `name` | VARCHAR(100) | UQ, requerido; nombre |
| `description` | TEXT | Opcional; descripción |
| `status` | VARCHAR(15) | Requerido, default `ACTIVA` |

### `technician_specialties` — especialidades de cada técnico

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `technician_id` | UUID | PK compuesta y FK → `technicians.id`; borrado en cascada |
| `specialty_id` | SMALLINT | PK compuesta y FK → `specialties.id`; borrado restringido |
| `level` | VARCHAR(15) | Requerido, default `INTERMEDIO`; nivel de competencia |

### `service_categories` — catálogo de tipos de servicio

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | SMALLINT | PK, autoincremental |
| `code` | VARCHAR(30) | UQ, requerido |
| `name` | VARCHAR(120) | Requerido |
| `specialty_id` | SMALLINT | FK → `specialties.id`, requerido; borrado restringido |
| `default_priority` | VARCHAR(10) | Requerido, default `MEDIA`; prioridad sugerida |
| `status` | VARCHAR(15) | Requerido, default `ACTIVA` |

### `request_statuses` — catálogo de estados de solicitud

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | SMALLINT | PK |
| `code` | VARCHAR(20) | UQ, requerido; código del estado |
| `name` | VARCHAR(60) | Requerido; etiqueta visible |
| `is_terminal` | BOOLEAN | Requerido, default `false`; indica estado final |
| `sort_order` | SMALLINT | Requerido; orden de presentación |

### `request_code_sequences` — secuencia de códigos por período

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `period` | VARCHAR(6) | PK; período de generación del código |
| `last_value` | INTEGER | Requerido, default `0`; último consecutivo asignado |

### `service_requests` — solicitudes de servicio

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `code` | VARCHAR(20) | UQ, requerido e inmutable; código legible de solicitud |
| `client_id` | UUID | FK → `clients.id`, requerido; borrado restringido |
| `site_id` | UUID | FK → `client_sites.id`, requerido; sede de atención |
| `asset_id` | UUID | FK → `assets.id`, opcional; al borrar equipo queda NULL |
| `category_id` | SMALLINT | FK → `service_categories.id`, requerido |
| `priority` | VARCHAR(10) | Requerido; prioridad de atención |
| `status_id` | SMALLINT | FK → `request_statuses.id`, requerido |
| `description` | TEXT | Requerido; detalle del problema o servicio |
| `resolution` | TEXT | Opcional; trabajo realizado y resolución |
| `cancellation_reason` | TEXT | Opcional; motivo de cancelación |
| `created_by` | UUID | FK → `users.id`, requerido; creador, borrado restringido |
| `assigned_technician_id` | UUID | FK → `technicians.id`, opcional; técnico asignado actualmente |
| `due_at` | TIMESTAMPTZ | Requerido; fecha límite de SLA calculada por el servidor |
| `sla_paused_minutes` | INTEGER | Requerido, default `0`; minutos acumulados de pausa |
| `paused_at` | TIMESTAMPTZ | Opcional; inicio de la pausa vigente |
| `approved_at` | TIMESTAMPTZ | Opcional; fecha de aprobación |
| `assigned_at` | TIMESTAMPTZ | Opcional; fecha de asignación actual |
| `started_at` | TIMESTAMPTZ | Opcional; inicio de trabajo |
| `resolved_at` | TIMESTAMPTZ | Opcional; resolución |
| `closed_at` | TIMESTAMPTZ | Opcional; cierre |
| `version` | INTEGER | Requerido, default `1`; control de concurrencia optimista |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

Índices: `status_id`, `priority`, (`client_id`, `created_at DESC`), (`assigned_technician_id`, `status_id`), `due_at`, `created_at`. El SLA usa horario laboral, feriados y prioridad; al entrar en PENDIENTE_INFO se pausa.

### `request_assignments` — historial de asignaciones

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `request_id` | UUID | FK → `service_requests.id`, requerido; borrado restringido |
| `technician_id` | UUID | FK → `technicians.id`, requerido; técnico asignado |
| `assigned_by` | UUID | FK → `users.id`, requerido; usuario que asignó |
| `reason` | TEXT | Opcional; motivo de asignación o reasignación |
| `status` | VARCHAR(15) | Requerido, default `VIGENTE` |
| `assigned_at` | TIMESTAMPTZ | Requerido, default actual |
| `ended_at` | TIMESTAMPTZ | Opcional; fin de esta asignación |

Regla de dominio: solo puede existir una asignación `VIGENTE` por solicitud (índice único parcial en la migración).

### `request_history` — bitácora de eventos

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | BIGINT | PK, autoincremental |
| `request_id` | UUID | FK → `service_requests.id`, requerido; borrado restringido |
| `actor_id` | UUID | FK → `users.id`, opcional; NULL para eventos del sistema |
| `action` | VARCHAR(30) | Requerido; acción auditada |
| `from_status` | VARCHAR(20) | Opcional; estado de origen |
| `to_status` | VARCHAR(20) | Opcional; estado de destino |
| `comment` | TEXT | Opcional; observación |
| `metadata` | JSONB | Opcional; datos adicionales del evento |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |

Índice: (`request_id`, `created_at`). Se usa como bitácora append-only desde la aplicación.

### `request_attachments` — metadatos de archivos adjuntos

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `request_id` | UUID | FK → `service_requests.id`, requerido; borrado en cascada |
| `uploaded_by` | UUID | FK → `users.id`, requerido; usuario que cargó el archivo |
| `file_name` | VARCHAR(255) | Requerido; nombre original |
| `mime_type` | VARCHAR(100) | Requerido; tipo MIME |
| `size_bytes` | INTEGER | Requerido; tamaño en bytes |
| `storage_key` | TEXT | UQ, requerido; clave interna de almacenamiento |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |

Los bytes se guardan en almacenamiento; esta tabla conserva sus metadatos y referencia. Tipos admitidos y límites se validan en la aplicación.

### `notifications` — notificaciones para usuarios

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `user_id` | UUID | FK → `users.id`, requerido; borrado en cascada |
| `request_id` | UUID | FK → `service_requests.id`, opcional; al borrar solicitud queda NULL |
| `type` | VARCHAR(40) | Requerido; clase de notificación |
| `title` | VARCHAR(160) | Requerido; título |
| `body` | TEXT | Requerido; mensaje |
| `read_at` | TIMESTAMPTZ | Opcional; fecha de lectura |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |

Índice: (`user_id`, `read_at`, `created_at DESC`).

### `refresh_tokens` — sesiones renovables

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `user_id` | UUID | FK → `users.id`, requerido; borrado en cascada |
| `token_hash` | TEXT | UQ, requerido; hash del token, no almacenar token en claro |
| `expires_at` | TIMESTAMPTZ | Requerido; vencimiento |
| `revoked_at` | TIMESTAMPTZ | Opcional; revocación |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |

### `password_reset_tokens` — tokens de recuperación

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `id` | UUID | PK, generado automáticamente |
| `user_id` | UUID | FK → `users.id`, requerido; borrado en cascada |
| `token_hash` | TEXT | UQ, requerido; hash del token |
| `expires_at` | TIMESTAMPTZ | Requerido; vencimiento |
| `used_at` | TIMESTAMPTZ | Opcional; fecha de uso |
| `created_at` | TIMESTAMPTZ | Requerido, default actual |

### `system_parameters` — parámetros operativos

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `key` | VARCHAR(60) | PK; clave de configuración |
| `value` | JSONB | Requerido; valor tipado como JSON |
| `description` | TEXT | Opcional; propósito del parámetro |
| `updated_by` | UUID | FK → `users.id`, opcional; último editor |
| `updated_at` | TIMESTAMPTZ | Requerido, actualización automática |

Claves configurables incluyen horas de SLA por prioridad, horario laboral y carga máxima predeterminada de técnicos; consultar `database/02-seed-data.sql` para los valores sembrados.

### `holidays` — feriados del calendario laboral

| Campo | Tipo | Restricciones / significado |
|---|---|---|
| `date` | DATE | PK; fecha no laborable |
| `name` | VARCHAR(120) | Requerido; nombre del feriado |

## Relaciones principales

- Un rol agrupa usuarios; un cliente agrupa usuarios y sedes.
- Una sede pertenece a un cliente y contiene equipos y solicitudes.
- Un técnico es un perfil asociado uno a uno a un usuario; técnicos y especialidades se relacionan mediante `technician_specialties`.
- Cada categoría requiere una especialidad. Una solicitud pertenece a cliente, sede, categoría, estado y creador; puede referir a un equipo y técnico asignado.
- Una solicitud tiene asignaciones, eventos de historial, adjuntos y notificaciones.
- Los usuarios reciben notificaciones y poseen tokens de sesión y recuperación.

## Estados y dominios

Los campos `status`, `availability`, `priority`, `level`, `action` y `type` son `VARCHAR`, por lo que la base no impone una enumeración SQL. Sus valores válidos los controla la aplicación y los catálogos/seed. Los estados de solicitud canónicos son `REGISTRADA`, `APROBADA`, `ASIGNADA`, `EN_PROCESO`, `PENDIENTE_INFO`, `RESUELTA`, `CERRADA` y `CANCELADA`; las transiciones permitidas están descritas en [02-modelo-dominio.md](02-modelo-dominio.md).

## Reglas de negocio y validaciones

Las reglas canónicas se definen en [01 — Especificación § 6](01-especificacion.md) y se materializan en servicios, dominio y pruebas. Este resumen indica dónde impactan en los datos.

| ID | Regla | Validación / efecto en datos |
| :--- | :--- | :--- |
| RN-01 | No se cierra una solicitud sin resolución documentada | `resolution` obligatoria (≥ 30 caracteres) antes de `RESUELTA`/`CERRADA` |
| RN-02 | Un técnico solo modifica solicitudes asignadas a su cargo | Verificación de asignación `VIGENTE` en cada operación protegida |
| RN-03 | Un cliente solo consulta sus propios registros | Filtro por `client_id` derivado del token, nunca del request |
| RN-04 | Una solicitud cerrada no retrocede sin reapertura autorizada | `CERRADA` solo permite `REAPERTURA` con motivo ≥ 20 y auditoría |
| RN-05 | La asignación valida especialidad, disponibilidad y carga | Errores `409 ESPECIALIDAD_INCOMPATIBLE`, `TECNICO_NO_DISPONIBLE`, `CARGA_EXCEDIDA` |
| RN-06 | Plazos y cumplimiento se calculan en el backend | `due_at`, `sla_paused_minutes` y `paused_at` calculados por el servidor |
| RN-07 | Toda transición genera auditoría | Inserción en `request_history` en la misma transacción |
| RN-08 | Las actualizaciones validan existencia, estado y coherencia | Transacción + bloqueo optimista con `version`; `409 CONFLICTO_VERSION` |
| RN-09 | El código de solicitud es único e inmutable | Secuencia por período + `UNIQUE`; formato `SOL-YYYYMM-#####` |
| RN-10 | No se eliminan entidades con relaciones activas | `ON DELETE RESTRICT` o baja lógica; `409 ENTIDAD_EN_USO` |
| RN-11 | Un técnico no puede tener dos asignaciones vigentes para la misma solicitud | Índice parcial único sobre asignaciones `VIGENTE` |
| RN-12 | Una solicitud solo puede tener una asignación vigente | Cierre de la anterior en la misma transacción |
| RN-13 | No se asigna un técnico inactivo o no disponible | Validación de `availability` y estado del usuario |
| RN-14 | El adjunto no supera 10 MB ni usa tipos no permitidos | Validación de MIME y tamaño en servidor |
| RN-15 | Las contraseñas cumplen política y nunca se devuelven | Hash `bcrypt` (bcryptjs), `select` explícito sin `password_hash` |

### Validaciones de entrada relevantes

| Campo / operación | Regla |
| :--- | :--- |
| `description` de solicitud | Mínimo 20 caracteres |
| `resolution` | Mínimo 30 caracteres |
| `reason` de cancelación/reasignación | Mínimo 10 caracteres |
| `reason` de reapertura | Mínimo 20 caracteres |
| `pageSize` | Entre 1 y 100 |
| Rango del dashboard | `from ≤ to`, máximo 366 días |
| Adjuntos | Máximo 10 MB; tipos permitidos por la aplicación |
| Correo | Único sin distinguir mayúsculas (`CITEXT`) |
| RUC | Único, 13 caracteres |
| Contraseña | Política de longitud, mayúscula, minúscula, número y símbolo |

### Transiciones de estado

La matriz completa está en [02 — Modelo de dominio § 4](02-modelo-dominio.md). Resumen:

```text
REGISTRADA → APROBADA → ASIGNADA → EN_PROCESO → RESUELTA → CERRADA
     │            │          │           │
     └────────────┴──────────┴───────────┴──► CANCELADA
                              │
                              └──► PENDIENTE_INFO ──► EN_PROCESO
CERRADA ──► APROBADA (solo reapertura autorizada)
```

- Cualquier transición no listada devuelve `409 TRANSICION_INVALIDA`.
- `CERRADA` solo sale por reapertura; otro intento devuelve `409 SOLICITUD_CERRADA`.
- Cada transición actualiza el timestamp correspondiente y `version`.

### Cálculo del SLA

- Horario laboral: lunes a viernes, 08:00–17:00, `America/Guayaquil`.
- Horas por prioridad: crítica 4, alta 8, media 24, baja 72 (configurables en `system_parameters`).
- Los feriados de `holidays` no cuentan.
- `PENDIENTE_INFO` pausa el reloj; al reanudar se acumulan minutos en `sla_paused_minutes` y se recalcula `due_at`.
- `isOverdue` se calcula en servidor; el cliente no lo envía.

### Autorización y propiedad

- El `clientId` y el `technicianId` se derivan del token, no de parámetros manipulables.
- Un cliente solo ve sus solicitudes; un técnico solo las asignadas.
- El administrador y el coordinador tienen visión global según la matriz RBAC/ABAC de [03 — Arquitectura § 4.2](03-arquitectura.md).
- La UI puede ocultar acciones, pero el backend siempre revalida.

## Notas de consistencia

Este documento refleja la estructura declarada en Prisma y distingue las reglas que se validan en la aplicación de las restricciones físicas de la base. Ante diferencias entre documentación previa y migraciones, verificar `schema.prisma` y la migración aplicada antes de modificar datos.
