# H18 Seña en el pedido nuevo

Como empleado quiero cobrar la seña en el mismo momento en que cargo el pedido, sin entrar después a cobrar.

- **Depende de:** H16, H17

## Criterios de aceptación
- En `/pedidos/nuevo`, debajo de `Total ($)`, hay un campo `Seña ($) (opcional)` (input `name="senia"`).
- Para la seña se elige el medio, con las mismas tres opciones que en `/cobrar`: Efectivo, Transferencia / Mercado Pago, Tarjeta (radios `name="medio"`). Se muestran sólo cuando hay algo escrito en la seña, y ninguno viene preseleccionado.
- Sin seña (campo vacío), se guarda el pedido sin pagos, como hoy.
- Con seña y medio, se crean el pedido y un pago por ese monto **en la misma transacción**: si falla el pago no queda el pedido. `crearPedido(db, lavaderoId, { nombre, telefono, total, senia?: { monto: number; medio: Medio } })`.
- Seña igual al total es válida (queda pagado). Seña mayor al total: error `SUPERA_SALDO` y no se guarda nada.
- Seña que no es un monto válido mayor a 0, o seña sin medio, o con un medio inválido: `DATOS_INVALIDOS` y no se guarda nada.
- Ante un error, el formulario conserva lo escrito.
- La seña aparece en la caja del día por su medio, en los pagos del pedido y en el comprobante de H17, sin código especial (es un Pago).
