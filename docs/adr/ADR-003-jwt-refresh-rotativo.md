# ADR-003 — JWT corto + refresh rotativo en cookie

- **Estado:** Aceptada
- **Fecha:** 2026-11-15
- **Decisores:** equipo de seguridad y backend

## Contexto

La aplicación es una SPA con API REST. Se necesita autenticación sin sesiones en memoria del servidor, protección ante XSS y capacidad de revocar sesiones. Guardar un token de larga duración en `localStorage` es riesgoso.

## Decisión

Implementar dos tokens:

1. **Access token JWT** de 15 minutos, firmado con `JWT_SECRET`, mantenido **en memoria** del frontend.
2. **Refresh token opaco** de 7 días, guardado **hasheado** en `refresh_tokens` y enviado en cookie `HttpOnly`, `Secure` en producción, `SameSite=Strict`, `Path=/api/auth`.

Flujo:

- `POST /api/auth/login` emite ambos.
- `POST /api/auth/refresh` rota el refresh: revoca el anterior y emite uno nuevo.
- `POST /api/auth/logout` revoca el refresh y limpia la cookie.
- La reutilización de un refresh revocado revoca todas las sesiones del usuario y registra el evento.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Solo access token de larga duración | No se puede revocar; riesgo alto si se filtra |
| Token en `localStorage` | Vulnerable a XSS |
| Sesiones en memoria del servidor | No escala y se pierde al reiniciar |
| Cookies de sesión clásicas | Válido, pero el enunciado y el frontend favorecen JWT |

## Consecuencias

**Ventajas**

- El access token no queda persistido en el navegador.
- El refresh se puede revocar y rotar.
- La cookie `HttpOnly` no es accesible desde JavaScript.

**Costos**

- El frontend debe manejar expiración y refresh transparente.
- Requiere HTTPS y configuración correcta de cookies/CORS.
- La rotación debe ser transaccional para evitar carreras.

**Riesgos**

- Si `JWT_SECRET` se filtra, hay que rotarlo y todas las sesiones se invalidan.
- El refresh token debe viajar solo por HTTPS en producción.

## Referencias

- [`apps/api/src/modules/auth`](../../apps/api/src/modules/auth)
- [`docs/03-arquitectura.md § 4`](../03-arquitectura.md)
- [`docs/04-contratos-api.md § 2`](../04-contratos-api.md)
