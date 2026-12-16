# H04 Caja del día

Como lavadero quiero ver cuánto cobré hoy y por qué medio.

- **Ola:** 1
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dados pagos del día en efectivo 3000 y 2000 y en mercado_pago 5000, entonces `porMedio` da efectivo 5000, mercado_pago 5000, transferencia 0, tarjeta 0 y `cobrado` 10000.
- Dado un pago anulado, entonces no suma.
- Dada la fecha `2026-12-16`, un pago de `2026-12-17T02:30:00Z` (23:30 del 16 en Argentina) suma, y uno de `2026-12-16T02:30:00Z` (23:30 del 15) no.
- `porCobrar` es la suma de los saldos actuales de todos los pedidos no cancelados del lavadero, sin importar la fecha.
- Pagos y pedidos de otro lavadero no cuentan.
- El día es el intervalo `[fechaT00:00-03:00, fecha+1T00:00-03:00)`, calculado en JS con offset fijo (Argentina no tiene horario de verano), sin `AT TIME ZONE`.
- Dada una fecha mal formada o inexistente (`"hoy"`, `"2026-02-30"`), lanza `DATOS_INVALIDOS`.
- (UI) `/caja` muestra por defecto el día de hoy en hora argentina y permite elegir otro día.
