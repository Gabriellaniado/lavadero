# H16 Lista clara, nombres únicos y alta sin verificación

Feedback de probar la app en el celular.

## Criterios de aceptación

### Nombres de los estados
- Los estados se llaman igual en todos lados: `Recibido`, `Listo`, `Entregado`, `Cancelado`. Ni "Llegó", ni "Lista", ni "Se fue", ni "Se fueron", ni "Llegaron".
- Las etiquetas viven en un solo módulo, `lib/etiquetas.ts` (`ETIQUETA_ESTADO: Record<Estado, string>`), que usan los filtros, el badge de la lista y `PasosPedido`. Cualquier otra pantalla que muestre un estado usa esas mismas palabras.

### Lista
- Filtros, en orden: `Pendientes`, `Recibido`, `Listo`, `Entregado`, `Cancelado`. No existe `Todos`.
- `Pendientes` es la vista por defecto (`/pedidos` sin `estado`) y muestra sólo `recibido` y `listo`. Los entregados y cancelados se ven únicamente en su filtro. (Supuesto: no hay fiado, así que entregado implica pagado.)
- Si hay texto de búsqueda y no hay `estado`, se busca en **todos** los estados, para poder encontrar un pedido viejo.
- Cada filtro muestra cuántos pedidos tiene (`Pendientes` = recibidos + listos). Los conteos son del lavadero de la sesión, sin aplicar la búsqueda: `contarPedidosPorEstado(db, lavaderoId): Promise<Record<Estado, number>>` en `lib/pedidos/buscar.ts`, con 0 para los estados sin pedidos.
- Sin pendientes y sin búsqueda, el vacío dice `No hay pedidos pendientes.`

### Alta sin verificación
- Se elimina la pregunta "Ese teléfono es de X. ¿Es la misma persona?", la búsqueda de cliente por teléfono mientras se escribe y el autocompletado del nombre.
- `crearPedido` reutiliza un cliente sólo si coinciden el teléfono normalizado **y** el nombre (sin distinguir mayúsculas ni espacios en los bordes). Si no, crea otro cliente.
- Dos personas pueden compartir teléfono: se elimina el índice único `clientes_lavadero_telefono_idx` (queda un índice común) con una migración nueva de drizzle.
- Un pedido cargado como "Juan" con el teléfono de Ana figura a nombre de Juan, y los de Ana siguen a nombre de Ana.

### Diseño (más llamativo, mobile)
Sólo Tailwind, sin dependencias nuevas, sin cambiar textos ni roles que no pida esta historia.
- Filtros: pills con un punto del color del estado y el conteo en un círculo; el activo relleno.
- Color por estado, el mismo en filtro y tarjeta: recibido ámbar, listo esmeralda, entregado gris, cancelado rosa.
- La lista pasa de filas pegadas a tarjetas separadas (`space-y-3`), blancas, `rounded-2xl`, sombra suave, borde izquierdo de 4px del color del estado y un avatar circular con la inicial del cliente.
- El número de pedido grande y en negrita; "Falta $X" en un badge ámbar y "Pago" en un badge verde.
- Fondo del área de la app gris muy claro (`bg-slate-50`) para que resalten las tarjetas.
- Header de `ShellApp` en `bg-sky-700` con texto blanco (el botón Salir tiene que seguir leyéndose).
