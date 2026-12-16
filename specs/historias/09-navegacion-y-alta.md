# H09 Moverse por la app y cargar un pedido sin pensar

Como empleado quiero entender dónde estoy y qué tengo que hacer sin que nadie me lo explique.

- **Ola:** 4, en paralelo con H10
- **Depende de:** H00 a H08
- **Puede tocar:** `app/(app)/layout.tsx`, `components/nav/**`, `app/(app)/pedidos/page.tsx`, `components/lista/**`, `app/(app)/pedidos/nuevo/**`, `app/(app)/pedidos/[id]/guardado/**`, `app/(app)/caja/**`, `components/salir/**`
- **No cambia:** `lib/`, `db/`, ni ninguna regla de negocio.

## Criterio general
Se tiene que poder usar "como si fuera para chicos": letra grande, pocas palabras, palabras de persona, botones de 48px de alto o más, una sola acción principal por pantalla. Mobile first, 390px.

## Criterios de aceptación (se verifican con e2e)
1. **Menú abajo**, fijo, en un `<nav aria-label="Menú">` con tres links con ícono (emoji con `aria-hidden`) y texto: `Pedidos`, `Nuevo`, `Caja`. El de la pantalla actual tiene `aria-current="page"`. `Salir` queda arriba, chico.
2. El menú **no se muestra** dentro de un pedido: `/pedidos/<id>` y todas sus subrutas (`/guardado`, `/cobrar`, `/pagos`). Tampoco el encabezado con `Salir`.
3. La lista muestra los estados con palabras de persona: pestañas `Todos`, `Llegaron`, `Listos`, `Se fueron`, `Cancelados`; etiqueta de cada pedido `Llegó`, `Lista`, `Se fue`, `Cancelado`; `Falta $5.000` en vez de `Saldo $5.000` y `Pago` si no debe nada. El botón `+ Nuevo` duplicado de arriba desaparece.
4. **Al guardar un pedido** se va a `/pedidos/<id>/guardado`, que muestra: `¡Pedido guardado!`, `Escribí en la bolsa:`, el número de pedido gigante (elemento con `data-testid="numero-bolsa"`, texto: sólo el número), un botón principal `Ver el pedido` (link a `/pedidos/<id>`) y uno secundario `Cargar otro` (link a `/pedidos/nuevo`). Un id de otro lavadero o inexistente da 404.
5. **Teléfono de otra persona.** Si el teléfono escrito ya es de un cliente del lavadero y el nombre escrito es distinto (comparando sin mayúsculas ni espacios de los bordes), al tocar `Guardar pedido` NO se guarda: aparece `Ese teléfono es de Ana Pérez. ¿Es la misma persona?` con dos botones: `Sí, es Ana Pérez` (guarda el pedido para ese cliente) y `No, cambiar el teléfono` (vuelve al formulario con lo escrito intacto y el foco en el teléfono). Se controla en la server action, no sólo en el cliente. Si el nombre coincide, guarda directo.
6. El formulario conserva sus labels actuales (`Teléfono`, `Nombre`, `Total`) y el botón `Guardar pedido`, con campos y letra más grandes.
7. La caja dice `Falta cobrar` en vez de `Por cobrar`.
