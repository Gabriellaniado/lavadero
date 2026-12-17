# H22 Cada color significa una sola cosa

Feedback después de H21: todo quedó turquesa, cuesta ver y WhatsApp ya no resalta.

## Sistema
- Verde `#137a3d` (token `whatsapp`): mandarle algo al cliente por WhatsApp.
- Turquesa `accion`: hacer algo en la app.
- Rojo `deuda`: plata que se debe y acciones destructivas.
- Neutros para el resto. Tokens en `app/globals.css`: fondo `#f4f5f5`, tinta `#0b2a30`, secundario `#42585c`, sombras grises y bajas (suave `0 1px 3px rgba(0,0,0,.08)`, tarjeta `0 1px 4px rgba(0,0,0,.09)`, barra `0 -1px 6px rgba(0,0,0,.08)`). `themeColor` y manifest acordes.
- Burbujas, sellos y tipografía no cambian.

## Criterios de aceptación
1. El botón `Avisarle que está lista` es verde lleno, texto e ícono blancos, alto mínimo 58px, texto `text-lg`, ícono de 26px.
2. `BotonComprobante` acepta `variante?: "boton" | "link"` (default `boton`) y expone `data-variante` en el `<a>`. `boton`: mismo estilo verde lleno que el criterio 1. `link`: texto subrayado chico en color `secundario`, sin fondo, borde ni sombra, área táctil de 44px.
3. Un solo botón verde por pantalla: en el detalle el comprobante es `boton` con el pedido en `recibido` y `link` en `listo`. En `guardado` es `boton`.
4. Las tarjetas de la lista no muestran el teléfono del cliente. Buscar por teléfono sigue funcionando.
5. Sin otros cambios de comportamiento ni de textos.
