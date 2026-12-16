# H10 Adentro de un pedido

Como empleado quiero entrar a un pedido y ver de un vistazo en qué está y cuál es el próximo paso.

- **Ola:** 4, en paralelo con H09
- **Depende de:** H00 a H08
- **Puede tocar:** `app/(app)/pedidos/[id]/**` (menos `guardado/`, que es de H09), `components/detalle/**`, `app/(app)/error.tsx`
- **No cambia:** `lib/`, `db/`, ni ninguna regla de negocio. Se reutilizan las server actions que ya existen.

## Criterio general
Se tiene que poder usar "como si fuera para chicos": letra grande, pocas palabras, botones de 48px de alto o más, **un solo botón grande: el que toca ahora**. No se muestran botones deshabilitados con explicaciones: lo que no se puede hacer, no aparece.

## Criterios de aceptación (se verifican con e2e)
1. `/pedidos/<id>` tiene una barra superior de color con el link `← Volver` (a `/pedidos`) y `Pedido 2` (con el número). Debajo, el nombre del cliente grande.
2. Tres pasos dibujados en una lista `aria-label="Pasos"`: `Llegó`, `Lista`, `Se fue`; el actual tiene `aria-current="step"`. Cancelado: en vez de los pasos, `Este pedido se canceló`.
3. Si hay saldo: `Falta cobrar` y el monto grande (`$5.000`). Si no hay saldo: `Está pago`.
4. Botón principal y secundarios según el caso:

| Estado | Saldo | Botón grande | Además |
|---|---|---|---|
| recibido | > 0 | `Ya está lista` | link `Cobrar` |
| recibido | 0 | `Ya está lista` | |
| listo | > 0 | link `Cobrar $5.000` (con el saldo real) | link `Avisarle que está lista` si tiene teléfono |
| listo | 0 | `Entregar` | link `Avisarle que está lista` si tiene teléfono |
| entregado | > 0 | link `Cobrar $5.000` | |
| entregado | 0 | ninguno | |
| cancelado | | ninguno | |

   `Avisarle que está lista` es el link wa.me de siempre (pestaña nueva). Listo y sin teléfono: se muestra `No se le puede avisar: el cliente no dejó teléfono`.
5. Abajo, links chicos: `Ver pagos` (a `/pedidos/<id>/pagos`, siempre) y `Cancelar pedido` (sólo si está recibido o listo y no tiene pagos vigentes). `Cancelar pedido` pide confirmación en la misma pantalla: `Sí, cancelar` / `No, volver`.
6. **Cobrar** es su propia pantalla, `/pedidos/<id>/cobrar`, con `← Volver` al pedido. Muestra cuánto falta. Dos opciones grandes (radios): `Pagó todo` (marcada por defecto; cobra el saldo entero) y `Pagó una parte` (al elegirla aparece el campo de texto con label `¿Cuánto pagó?`, `inputMode="numeric"`, acepta `5.000` y `$5.000`). El medio de pago son cuatro radios grandes con emoji: `Efectivo` (por defecto), `Transferencia`, `Mercado Pago`, `Tarjeta`. Botón `Guardar pago`. Al guardar vuelve a `/pedidos/<id>`.
7. **Pagos** es su propia pantalla, `/pedidos/<id>/pagos`, con `← Volver` al pedido: la lista de pagos, cada uno como hoy (`$3.000 · Efectivo`, fecha), con `Anular` y confirmación en el lugar `Confirmar` / `Cancelar`. Los anulados, tachados. Sin pagos: `Todavía no pagó nada.`
8. Si una action devuelve error de negocio, se muestra el mensaje y la pantalla se refresca con los datos actuales. Si falla la red: `No se pudo confirmar; revisá el historial antes de reintentar`.
9. `/cobrar` y `/pagos` de un pedido de otro lavadero o inexistente dan 404. `/cobrar` de un pedido cancelado o sin saldo redirige a `/pedidos/<id>`.
