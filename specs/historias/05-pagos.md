# H05 Registrar y anular pagos

Como empleado quiero anotar una seña o un pago, y anularlo si me equivoqué.

- **Ola:** 2
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dado un pedido de 8000, cuando registro 3000 en efectivo, entonces el saldo es 5000; cuando registro 5000, el saldo es 0.
- Dado un saldo de 5000, cuando registro 5001, entonces lanza `SUPERA_SALDO` y no se guarda.
- Dados dos pagos simultáneos de 5000 sobre un saldo de 5000, entonces entra uno solo.
- Dado un monto que no es entero mayor que 0, lanza `DATOS_INVALIDOS`.
- Dado un pedido cancelado, registrar un pago lanza `PEDIDO_CANCELADO`.
- Dado un pago vigente, cuando lo anulo, entonces conserva la fila con `anuladoAt` cargado y el saldo vuelve a subir. Anularlo otra vez lanza `YA_ANULADO`.
- Un pago de un pedido entregado se puede anular (el pedido sigue entregado y queda con saldo).
- Pedido o pago de otro lavadero: `NO_ENCONTRADO`.
- (UI) `<SeccionPagos>` muestra total, saldo, formulario con medio y la lista de pagos, con los anulados tachados y su fecha de anulación. Anular pide confirmación.
