# H25 "Está pago" no tiene que parecer un botón

En el detalle del pedido, el indicador `Está pago` parece apretable y no hace nada.

## Criterios de aceptación
1. Se muestra como texto de estado: tilde verde + `Está pago` centrados, sin borde, fondo, sombra ni esquinas de tarjeta.
2. Conserva `aria-label="Saldo del pedido"` y el texto. Ningún otro cambio.
3. Sólo estilo: sin tests nuevos.
