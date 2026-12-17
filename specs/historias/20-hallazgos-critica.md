# H20 Arreglos de la crítica de diseño

Salen de `/impeccable critique` (2026-12-17). El "+ Nuevo" de arriba de la lista **se queda**: se pidió en H14. No es parte de esta historia cambiar el look general (eso es H21).

## Criterios de aceptación

### Búsqueda y lista
1. Buscar `9` o `#9` muestra primero el pedido #9. Un texto numérico de menos de 4 dígitos no matchea contra teléfonos; desde 4 dígitos sí, como hoy. La búsqueda por nombre no cambia.
2. Con texto de búsqueda y sin filtro de estado, ninguna pestaña aparece activa y se muestra `Resultados en todos los pedidos`.
3. La pestaña activa se desplaza a la vista (`scrollIntoView` horizontal) al cargar, para que Entregado y Cancelado no queden fuera de pantalla.
4. La tarjeta de la lista y el detalle muestran hace cuánto entró el pedido: `hoy`, `ayer`, `hace N días`, por día calendario en `America/Argentina/Buenos_Aires`. Función pura en `lib/fechas.ts`: `haceCuanto(fecha: Date, ahora: Date): string`.

### Pedido y cobros
5. `Entregar` pregunta antes: `¿Le entregaste la ropa a {cliente}?` con botones `Sí, entregar` y `No`. Sólo `Sí, entregar` llama a la action. `Ya está lista` sigue siendo de un toque.
6. En `/cobrar` ningún medio viene preseleccionado; no se puede guardar el pago sin elegir uno y se avisa `Elegí cómo te pagó.`
7. Después de guardar un pago, el detalle muestra un aviso con `role="status"`: `Cobraste $3.000 en Efectivo` (monto y etiqueta del medio). No reaparece al volver a entrar al pedido más tarde sin haber cobrado.
8. Si el pedido no se puede cancelar porque tiene pagos vigentes (y está en un estado cancelable), en lugar del botón se lee `Para cancelar, anulá antes los pagos.`

### Pedido nuevo
9. Seña mayor al total avisa mientras se escribe, junto al campo: `La seña no puede ser mayor que el total.`
10. Los errores de validación dicen qué campo corregir, junto a ese campo: nombre vacío `Escribí el nombre del cliente.`; total inválido `Escribí el total sólo con números, por ejemplo 5.000.`; teléfono inválido `Revisá el teléfono, por ejemplo 11 2345-6789.`; seña inválida `Escribí la seña sólo con números, por ejemplo 3.000.`; seña sin medio `Elegí cómo te pagó.`
11. Los campos nombre y teléfono tienen `autoComplete="off"` (el celular del empleado no debe completar sus propios datos).

### Caja y navegación
12. En `/caja`, la deuda se muestra aparte de lo del día, con el título `Te deben en total`.
13. La fecha de la caja se muestra en castellano: `Hoy, jueves 17 de diciembre`; otro día, `martes 15 de diciembre`. Nunca en formato ISO.
14. Hay un `not-found.tsx` en castellano: `No encontramos esta página.` y un link `Volver a los pedidos` a `/pedidos`.
15. `Salir` mide al menos 44px de alto y pide confirmación: `¿Querés cerrar la sesión?` con `Sí, salir` y `No`.
16. El login usa el mismo azul (`bg-sky-700`) y los mismos radios que el resto de la app.
