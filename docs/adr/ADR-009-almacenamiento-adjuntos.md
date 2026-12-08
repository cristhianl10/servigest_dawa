# ADR-009 — Almacenamiento de adjuntos abstraído

- **Estado:** Aceptada; implementación actual local, S3 pendiente
- **Fecha:** 2026-11-15
- **Decisores:** equipo backend y despliegue

## Contexto

Los adjuntos no deben guardarse en el sistema de archivos del contenedor de producción, porque es efímero. En desarrollo, el disco local es simple y suficiente. Se necesita una interfaz que permita cambiar de disco local a objeto sin reescribir el módulo de adjuntos.

## Decisión

Definir una interfaz de almacenamiento (`IAlmacenamientoAdjuntos`) con operaciones `save`, `read` y `eliminar`.

- Implementación actual: `AlmacenamientoAdjuntosLocal`, con raíz configurable por `STORAGE_LOCAL_PATH`.
- La base de datos guarda solo metadatos y `storage_key`; los bytes viven en el almacenamiento.
- La descarga siempre pasa por autorización; no se exponen rutas físicas.
- Se prevé una implementación S3 para producción, seleccionable por `STORAGE_DRIVER=s3`.

> **Estado real:** el código actual solo implementa almacenamiento local. `STORAGE_DRIVER=s3` está documentado como objetivo, pero no debe asumirse operativo hasta que exista la implementación y sus pruebas.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
| :--- | :--- |
| Guardar binarios en PostgreSQL | Aumenta el tamaño de la base y complica respaldos |
| Guardar en el filesystem del contenedor | Efímero en Render/Vercel; se pierden archivos |
| Integración directa con S3 en el servicio | Acopla el dominio al proveedor y dificulta pruebas |
| Servicio externo de archivos | Dependencia y costo adicionales |

## Consecuencias

**Ventajas**

- El dominio no conoce el proveedor de almacenamiento.
- Se puede probar con almacenamiento local o en memoria.
- La autorización se mantiene centralizada.

**Costos**

- La implementación S3 está pendiente.
- Hay que definir política de retención y limpieza de huérfanos.
- Los respaldos deben incluir el almacenamiento, no solo la base.

**Mitigación**

- No usar adjuntos en producción hasta migrar a S3 o montar un volumen persistente.
- Documentar la limitación en el manual y en el checklist de despliegue.

## Referencias

- [`apps/api/src/modules/attachments/attachments.storage.ts`](../../apps/api/src/modules/attachments/attachments.storage.ts)
- [`docs/03-arquitectura.md § 9`](../03-arquitectura.md)
- [`docs/19-runbooks.md § 9`](../19-runbooks.md)
