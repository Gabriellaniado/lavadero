# H15 API REST (deuda técnica)

Como desarrollador quiero exponer la app como API REST, con los códigos HTTP correctos, para poder conectar otros clientes (app nativa, otros sistemas).

- **Estado:** pendiente. Deuda técnica, para después del rediseño (H09 y H10). No empezada.
- **Depende de:** H09, H10, H11 (se hace sobre la arquitectura nueva)

## Contexto
Hoy la app usa server actions de Next: los POST responden 200 y el resultado de negocio viaja en `{ ok, codigo }`. Al front propio le alcanza, por eso no bloquea la demo.

## Alcance
Route handlers en `app/api/**`, como capa fina sobre las funciones que ya existen en `lib/`. Sin duplicar reglas de negocio.

## Criterios de aceptación
- Crear un pedido o un pago responde `201 Created` con `Location`.
- Lecturas responden `200`.
- Sin sesión, `401` (JSON, sin redirigir a `/login`: hay que contemplarlo en `proxy.ts`).
- `DATOS_INVALIDOS` responde `422`; un body que no es JSON, `400`.
- `NO_ENCONTRADO`, incluido un id de otro lavadero, responde `404`.
- `TRANSICION_INVALIDA`, `SALDO_PENDIENTE`, `TIENE_PAGOS`, `PEDIDO_CANCELADO`, `SUPERA_SALDO` y `YA_ANULADO` responden `409`.
- Los errores tienen la forma `{ codigo, mensaje }`.
- Tests antes del código, uno por cada código de respuesta.

## A definir al tomarla
- Autenticación para clientes que no son el navegador (cookie de sesión o token).
- Idempotencia de `POST` de pagos, para que un reintento por corte de red no cobre dos veces.
