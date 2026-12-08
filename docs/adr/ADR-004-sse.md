# ADR-004 — SSE para notificaciones en tiempo real

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y frontend

## Contexto

Se requiere que las notificaciones lleguen al usuario sin recargar la página. El flujo es unidireccional: el servidor notifica cambios de estado, asignaciones y cierres; el cliente no necesita enviar mensajes por el mismo canal.

## Decisión

Usar **Server-Sent Events (SSE)** en `GET /api/notificaciones/stream`.

- El cliente abre una conexión autenticada con `Bearer` JWT.
- El servidor mantiene un `Map<userId, Set<Response>>` en memoria.
- Cada evento incluye `id` para reanudar con `Last-Event-ID`.
- Heartbeat cada 25 s (`: ping`) para evitar timeouts de proxies.
- Al cerrar sesión se elimina el cliente del hub.
- La UI invalida queries de TanStack Query y actualiza el badge.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| WebSocket | Bidireccional, más complejo; el caso de uso no lo requiere |
| Polling cada N segundos | Simple, pero genera carga y latencia; no cumple “sin recarga” con buena UX |
| Long polling | Complejo de operar y similar a SSE con más código |
| Servicio externo (Pusher, Ably) | Dependencia y costo innecesarios para el alcance |

## Consecuencias

**Ventajas**

- Protocolo simple sobre HTTP, compatible con proxies y reconexión nativa del navegador.
- Menos código que WebSocket.
- Fácil de probar con `curl -N`.

**Costos y límites**

- El hub en memoria solo funciona con **una instancia** de API.
- Si se escala horizontalmente, se necesita Redis Pub/Sub u otro bus; el contrato del evento se mantiene.
- Los proxies deben desactivar buffering y permitir timeouts largos.
- No sirve para chat bidireccional (fuera de alcance).

## Referencias

- [`apps/api/src/infrastructure/sse`](../../apps/api/src/infrastructure/sse)
- [`apps/api/src/modules/notifications`](../../apps/api/src/modules/notifications)
- [`apps/web/nginx.conf`](../../apps/web/nginx.conf)
- [`docs/03-arquitectura.md § 7`](../03-arquitectura.md)
