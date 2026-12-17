# H13 Antes de publicar en internet (deuda técnica)

Hallazgos del revisor de seguridad de TYCON y de la validación de H09/H10. No bloquean la demo local.

- **Estado:** implementada en la rama `h13`. Obligatoria antes del primer deploy público.

## Hecho
- `db:seed` exige `SEED_USUARIO` y `SEED_PASSWORD` (mínimo 8 caracteres). `demo`/`demo` sólo se crea en una base cuyo nombre termina en `_e2e`, aunque la base esté en localhost.
- `registrarPagoAction` y `anularPagoAction` validan ids y forma de `datos`; anular exige que el `pagoId` sea del `pedidoId`.
- Tope de 120 caracteres para el nombre del cliente (en el servidor).
- Postgres se publica sólo en `127.0.0.1`.
- Login: 5 intentos por usuario cada 15 minutos (tabla `intentos_login`, migración `0002`), mismo trabajo de `scrypt` si el usuario no existe, tope de 100 caracteres de usuario y 1024 de contraseña.
- `.env.example` sin secreto de ejemplo, con `openssl rand -hex 32`.

## Obsoleto
- El control de "teléfono de otra persona" ya no existe: H16 lo eliminó (`13e19ed`).

## Para después (toca componentes)
- `maxLength={120}` en el input de nombre.
- Borrar `SeccionEstado.tsx` y `SeccionAviso.tsx`: ninguna pantalla los usa, sólo sus tests unitarios.

## A decidir
- **Revocar sesiones.** Cerrar sesión no invalida una cookie ya copiada. Opción simple: una columna `sesionVersion` en `lavaderos`, guardada en la cookie y comparada en cada request (una consulta más), que se incrementa para cerrar todas las sesiones.
- **Bloqueo por un tercero.** El límite es por usuario, así que quien conozca el usuario de un lavadero puede dejarlo sin poder entrar de a 15 minutos. Se mitiga con un límite por IP o un captcha, según dónde se despliegue.

## Al desplegar
- Correr `npm run db:migrate` (migración `0002`) antes de levantar la versión nueva: sin la tabla, el login falla.
- Una base ya sembrada con `demo`/`demo` conserva ese usuario: el seed no lo pisa. Hay que borrarlo o cambiarle la contraseña.
- `intentos_login` no purga las filas de usuarios inventados.

## Desarrollo local
- Para `npm run db:seed` contra la base local hay que definir `SEED_USUARIO` y `SEED_PASSWORD` en `.env`.
