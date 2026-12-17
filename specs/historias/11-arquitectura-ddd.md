# H11 Arquitectura escalable: DDD, GRASP y GoF (deuda técnica)

Como desarrollador quiero reorganizar el código con bajo acoplamiento y alta cohesión, para que la app pueda crecer sin que cada regla nueva obligue a tocar muchos lugares.

- **Estado:** pendiente. Deuda técnica, para **después de tener el prototipo** (validado con un lavadero). No empezada.
- **Depende de:** prototipo terminado. Conviene hacerla antes de H15 (API REST), así la API se apoya en la estructura nueva.

## Contexto
Hoy `lib/` es transaction script: funciones que reciben la base y un id, con Drizzle adentro. Alcanza para el prototipo, pero el dominio está acoplado a la persistencia y las reglas de un pedido están repartidas en varios archivos.

## Alcance
- Capas: `domain/` (reglas, sin imports de Next ni Drizzle), `application/` (casos de uso), `infrastructure/` (Drizzle, sesión, WhatsApp). `app/` queda sólo como presentación.
- Patrones donde resuelvan un problema concreto, no por cumplir. Candidatos:
  - **GRASP:** Information Expert (`Pedido` calcula su saldo y decide si se puede entregar), Controller (server actions finas), Indirection y Protected Variations (el dominio no conoce Postgres).
  - **GoF:** State (recibido, listo, entregado, cancelado), Adapter (aviso por WhatsApp, medios de pago externos), Strategy (precios o promociones, cuando existan), Factory Method (creación de pedidos, si se justifica).
  - **DDD:** `Pedido` como aggregate con sus pagos, value objects `Monto` y `Telefono`, repositorios como interfaces.

## Criterios de aceptación
- `domain/` no importa nada de `next`, `drizzle-orm`, `db/` ni `app/`, y hay un test o regla de lint que lo controla.
- Las reglas de estado y saldo viven en un solo lugar.
- Las reglas de dominio se testean sin base de datos.
- Sigue valiendo el filtro por `lavaderoId` y la atomicidad actual (transacciones, `FOR UPDATE`).
- Es un refactor: ningún cambio de comportamiento. Los e2e pasan sin modificarse.
- Se hace por partes (primero pagos y estados de pedido), con la suite en verde entre cada una. Cobertura unitaria >= 80%.

## A definir al tomarla
- Qué patrones se justifican con lo que haya pedido el lavadero piloto.
- ADR con la decisión.
