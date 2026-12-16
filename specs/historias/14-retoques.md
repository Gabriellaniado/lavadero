# H14 Retoques después de probarla en el celular

Pedidos del usuario tras usar la interfaz de H09/H10. Reemplazan lo que digan H09 y H10 donde se contradigan.

- **Depende de:** H12
- **No cambia:** el esquema de la base. `mercado_pago` sigue existiendo en la base por los pagos ya cargados.

## Criterios de aceptación
1. `/pedidos` vuelve a tener arriba, al lado del título, un botón `+ Nuevo` (link a `/pedidos/nuevo`), además del del menú.
2. En el menú de abajo, `Nuevo` es siempre azul (fondo `sky-700`, texto blanco) para que resalte, esté o no en esa pantalla.
3. En `/pedidos/nuevo` el orden de los campos es `Nombre`, `Teléfono`, `Total`. Si la persona ya escribió un nombre, el autocompletado por teléfono no se lo pisa.
4. Todos los botones se sienten botones con el mouse: `cursor: pointer` (Tailwind v4 no lo pone) y un cambio visible en hover. Los deshabilitados, no.
5. En `/pedidos/<id>/guardado` el botón secundario deja de ser `Cargar otro`: es `Ir al inicio`, link a `/pedidos`.
6. `Avisarle que está lista` lleva el logo de WhatsApp (SVG inline, `aria-hidden`). Cuando también está `Cobrar $X`, el aviso va **arriba** de `Cobrar`.
7. Transferencia y Mercado Pago son lo mismo: en `/cobrar` hay tres medios, `Efectivo`, `Transferencia / Mercado Pago` (se guarda como `transferencia`) y `Tarjeta`. La caja muestra una sola fila `Transferencia / Mercado Pago` que suma ambos. Los pagos viejos `mercado_pago` se muestran con esa misma etiqueta.
8. En un pedido **entregado** se muestra `Volver al inicio` (link a `/pedidos`) y debajo, chiquito, el link `Ver pagos` (se conserva porque es por donde se anula un cobro mal cargado).

## Tests
Unitarios para cada criterio. Ningún e2e nuevo: sólo ajustar los 15 que quedan de H12 donde cambien textos.
