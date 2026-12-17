# H19 Carga visible, listas cortas y consultas en paralelo

## Criterios de aceptación

### Carga
- Al navegar a la lista, a la caja o a cualquier pantalla de un pedido se ve al instante una silueta de carga (`loading.tsx` de App Router) mientras responde el servidor, con `role="status"` y el texto accesible `Cargando...`. Sin dependencias nuevas; respeta `prefers-reduced-motion`.

### Listas cortas
- Sólo el filtro `Entregado` (con o sin búsqueda) muestra los últimos **10** pedidos (mayor número primero) y, si hay más, un link `Ver más` que suma otros 10 (`?ver=20`, `?ver=30`, ...), conservando `estado` y `q`, sin saltar al principio de la página.
- Todo lo demás (`Pendientes`, `Recibido`, `Listo`, `Cancelado` y la búsqueda sin filtro) muestra todos, sin límite.
- Si no hay más pedidos, no hay `Ver más` (con exactamente 10, tampoco).
- Cambiar de filtro o de búsqueda vuelve a 10.
- Un `ver` inválido (texto, negativo, 0, enorme) se trata como 10 o se acota; nunca rompe la página.
- El límite se aplica en la query, no después de traer todo. Los conteos de los filtros siguen siendo del total.

### Consultas en paralelo
- En `/pedidos/[id]`, `/pedidos/[id]/guardado`, `/pedidos/[id]/cobrar` y `/pedidos/[id]/pagos`, el pedido y lo que sólo depende de su id (saldo, pagos, si tiene pagos vigentes) se piden a la vez.
- Un id inexistente o de otro lavadero muestra la pantalla de no encontrado (con loading.tsx el status HTTP puede ser 200) en las cuatro, no un error 500 (`saldoDePedido` tira `NO_ENCONTRADO`). Un error que no sea ese se propaga.
- Ningún cambio de comportamiento visible.
