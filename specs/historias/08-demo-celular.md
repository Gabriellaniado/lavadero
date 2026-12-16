# H08 Mostrarla en un celular

Como vendedor de la app quiero mostrarla en un celular a un lavadero.

- **Ola:** 3
- **Depende de:** H01 a H07
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Cómo se trabaja

El e2e lo escribe el agente de tests, lo corre Haiku (Docker, migrate, seed, app levantada) y lo que falle vuelve a agy con la salida.

## Criterios de aceptación

- Playwright en viewport de celular (390x844), contra la app real y Postgres: entrar como `demo` → cargar pedido de $8.000 con teléfono `011 15-2345-6789` → seña de $3.000 en efectivo → marcar listo → el botón de WhatsApp apunta a `wa.me/5491123456789` → Entregar está deshabilitado → pagar $5.000 por Mercado Pago → entregar → `/caja` muestra esos dos cobros por medio.
- Anular un pago lo saca de la caja. Un pedido sin pagos se puede cancelar.
- Sin sesión, las rutas privadas redirigen a `/login`; Salir cierra la sesión.
- La app sirve un manifest válido con nombre, íconos de 192 y 512 y `display: standalone`.
