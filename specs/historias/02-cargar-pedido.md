# H02 Cargar un pedido

Como empleado quiero cargar un pedido en segundos cuando alguien me deja ropa.

- **Ola:** 1
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dado un lavadero sin pedidos, cuando cargo dos, entonces tienen `numero` 1 y 2, estado `recibido`. Otro lavadero arranca en 1.
- Dadas 10 llamadas simultáneas a `crearPedido`, entonces los números salen 1 a 10 sin repetirse.
- Dado un teléfono que ya existe en el lavadero (escrito en otro formato), entonces se reutiliza ese Cliente. El mismo teléfono en otro lavadero es otro Cliente.
- Dado un pedido sin teléfono (ausente o vacío), entonces se guarda con `telefono` null.
- Dado un teléfono no vacío que no se puede normalizar, o un nombre vacío, o un total que no es entero mayor que 0, entonces lanza `DATOS_INVALIDOS` y no se guarda nada.
- `normalizarTelefono`: `"011 15-2345-6789"`, `"11 2345 6789"`, `"+54 9 11 2345-6789"`, `"54 11 2345 6789"`, `"5491123456789"` dan `"5491123456789"`; `"0351 15 412-3456"` da `"5493514123456"`; `"02944 15 41-2345"` da `"5492944412345"`; `""`, `"123"`, `"abc"` y `"15 2345 6789"` (sin área) dan `null`.
- Algoritmo de `normalizarTelefono`: (1) dejar sólo los dígitos; (2) sacar `549` o `54` inicial, o el `0` inicial; (3) si quedan 12 dígitos, sacar el `15` que está después del área, probando área de 2 dígitos (sólo `11`), de 3 y de 4, en ese orden; (4) el resultado tiene que tener 10 dígitos y empezar con `11`, `2` o `3`, si no es `null`; (5) devolver `"549"` + esos 10 dígitos.
- `buscarClientePorTelefono` devuelve nombre e id para autocompletar el formulario, o `null`. Nunca un cliente de otro lavadero.
- (UI) Al guardar desde `/pedidos/nuevo` se navega al detalle, que muestra el número para escribir en la bolsa.
