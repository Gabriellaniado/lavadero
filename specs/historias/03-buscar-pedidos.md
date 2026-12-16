# H03 Encontrar un pedido

Como empleado quiero encontrar un pedido rápido cuando alguien viene a retirar.

- **Ola:** 1
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dados pedidos de varios estados, cuando listo sin filtro, entonces vienen todos los del lavadero, del más nuevo al más viejo (por `numero` descendente), con cliente, teléfono, total y saldo.
- Dado el filtro `estado: "listo"`, entonces sólo vienen los listos.
- Dado el texto `"142"` o `"#142"` (patrón `#?\d+`), entonces el resultado **incluye** el pedido número 142. Puede incluir además pedidos cuyo teléfono contiene esos dígitos o cuyo nombre contiene el texto. `"999999"`, que no matchea nada, da lista vacía.
- Dado el texto `"ana"`, entonces vienen los de clientes cuyo nombre lo contiene, sin distinguir mayúsculas.
- Dado el texto `"2345-6789"`, entonces vienen los de clientes cuyo teléfono contiene esos dígitos.
- Dados `%` o `_` en el texto, entonces se toman literales.
- El saldo descuenta sólo los pagos no anulados, y un pedido con varios pagos aparece una sola vez.
- Nunca aparecen pedidos de otro lavadero.
- (UI) `/pedidos` muestra la lista con buscador y pestañas por estado; cada fila lleva al detalle.
