# H06 Listo, entregar, cancelar

Como empleado quiero mover el pedido por sus estados sin poder equivocarme.

- **Ola:** 2
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dado `recibido`, `marcarListo` lo pasa a `listo`. Desde cualquier otro estado lanza `TRANSICION_INVALIDA`.
- Dado `listo` con saldo 0, `entregar` lo pasa a `entregado`. Desde cualquier otro estado lanza `TRANSICION_INVALIDA`.
- Dado `listo` con saldo mayor que 0, `entregar` lanza `SALDO_PENDIENTE` y sigue `listo`.
- Dado `recibido` o `listo` sin pagos vigentes (ninguno, o todos anulados), `cancelar` lo pasa a `cancelado`.
- Dado un pedido con algún pago vigente, `cancelar` lanza `TIENE_PAGOS`.
- Dado `entregado` o `cancelado`, `cancelar` lanza `TRANSICION_INVALIDA`.
- Pedido de otro lavadero: `NO_ENCONTRADO`.
- (UI) `<SeccionEstado>` muestra el estado y sólo los botones que aplican. Con saldo pendiente, Entregar aparece deshabilitado con el motivo. Cancelar pide confirmación.
