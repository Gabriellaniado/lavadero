# Lavadero

Registro de ventas y seguimiento de la ropa en lavaderos de ropa, con aviso al **Cliente** cuando está lista.

## Language

### Personas

**Lavadero**:
Un negocio que lava la ropa que le dejan sus **Clientes**.

**Cliente**:
La persona que deja ropa en un **Lavadero** para que se la laven.
_Avoid_: Usuario

**Dueño**:
La persona a cargo de un **Lavadero**, que decide precios, si se permite **Fiado** y quién usa la app.

**Empleado**:
La persona que atiende en un **Lavadero**: carga **Pedidos**, cobra y entrega.

### Pedidos

**Pedido**:
El encargo de lavar la ropa que un **Cliente** deja en una visita, con un total a cobrar. Existe se haya cobrado o no.
_Avoid_: Venta, orden, ticket

**Número de pedido**:
El número corto y correlativo dentro de un **Lavadero** con el que se identifica la bolsa de un **Pedido**.

**Recibido**:
Estado de un **Pedido** cuya ropa está en el **Lavadero** y todavía no está lista.

**Listo**:
Estado de un **Pedido** cuya ropa se puede retirar.

**Entregado**:
Estado de un **Pedido** cuya ropa ya se llevó el **Cliente**.

**Cancelado**:
Estado de un **Pedido** que no se va a hacer. Sólo puede cancelarse un **Pedido** sin **Pagos** vigentes.

### Plata

**Pago**:
Dinero que un **Cliente** entrega a cuenta de un **Pedido**, por un medio determinado. Un **Pedido** puede tener varios.
_Avoid_: Venta

**Seña**:
Un **Pago** parcial hecho antes de retirar un **Pedido**.

**Anulación**:
Dejar sin efecto un **Pago** mal cargado, conservando el registro de que existió.
_Avoid_: Borrado, devolución

**Saldo**:
Lo que falta cobrar de un **Pedido**: su total menos sus **Pagos** no anulados.
_Avoid_: Deuda

**Fiado**:
Entregar un **Pedido** con **Saldo** pendiente. Cada **Lavadero** decide si lo permite.

**Caja del día**:
Lo cobrado por un **Lavadero** en un día, separado por medio de **Pago**.

### Precios

**Servicio**:
Algo que un **Lavadero** ofrece a un precio conocido.

**Lista de precios**:
Los **Servicios** de un **Lavadero** con sus precios. Un **Pedido** se arma con la lista o con un total escrito a mano, no con ambos.
