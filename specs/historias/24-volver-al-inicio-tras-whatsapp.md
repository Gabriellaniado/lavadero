# H24 Volver al inicio después de mandar por WhatsApp

## Criterios de aceptación
1. Dado un pedido listo con teléfono, cuando toco `Avisarle que está lista`, se abre wa.me en otra pestaña (el `<a>` conserva `href` y `target="_blank"`, sin `preventDefault`) y la app navega a `/pedidos` con `router.push`.
2. Lo mismo con `Mandarle el comprobante`, en sus dos variantes (`boton` y `link`), tanto en el detalle como en la pantalla `guardado`.
3. Sin teléfono no hay link y no hay navegación.
4. Ningún otro cambio de textos, estilos ni comportamiento.
