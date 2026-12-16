# H13 Antes de publicar en internet (deuda técnica)

Hallazgos del revisor de seguridad de TYCON y de la validación de H09/H10. No bloquean la demo local.

- **Estado:** pendiente. Obligatoria antes del primer deploy público.

## Pendientes
- Cambiar el usuario `demo`/`demo` del seed.
- Validar en runtime los argumentos de `registrarPagoAction` y `anularPagoAction` (ids enteros positivos en rango, forma de `datos`), y que el `pagoId` pertenezca al `pedidoId`. Hoy un dato inválido da 500.
- Tope de largo (unos 120 caracteres) para el nombre del cliente.
- Publicar Postgres sólo en `127.0.0.1` en `docker-compose.yml`.
- Limitar intentos de login, y que responda igual de rápido si el usuario no existe (`lib/auth.ts`).
- Cerrar sesión no revoca una cookie ya copiada: decidir si hace falta sesión con estado en el servidor.
- Sacar el valor de ejemplo de `SESSION_SECRET` de `.env.example` y documentar `openssl rand -hex 32` (la app ya lo rechaza en producción).
- El control de "teléfono de otra persona" corre fuera de la transacción de `crearPedido`.
- Borrar `SeccionEstado.tsx` y `SeccionAviso.tsx` si se confirma que quedaron sin uso.
