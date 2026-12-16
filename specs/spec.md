# Spec: demo de Lavadero

Vocabulario en [GLOSSARY.md](../GLOSSARY.md). Este documento fija lo que comparten todas las historias: stack, modelo, firmas y reglas. Cada historia vive en `historias/`.

## Stack

- Next.js (App Router, última estable), TypeScript `strict`, npm, Node 24.
- PostgreSQL 17 (Docker en local), Drizzle ORM con driver `postgres` (postgres.js).
- Tailwind CSS. UI en español rioplatense, mobile first (390px de ancho).
- iron-session para la sesión; contraseñas con `scrypt` de `node:crypto`.
- Vitest (entorno `node`) con PGlite para tests de dominio. Playwright para e2e.
- Alias de imports: `@/` es la raíz del repo (sin carpeta `src/`).

## Scripts de npm

`dev`, `build`, `start`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `e2e` (`playwright test`), `db:generate`, `db:migrate`, `db:seed`.

## Modelo (`db/schema.ts`)

Ids `serial`. Montos en **pesos enteros** (`integer`). Fechas `timestamptz`.

| Tabla | Columnas |
|---|---|
| `lavaderos` | `id`, `nombre` text, `usuario` text unique, `passwordHash` text |
| `clientes` | `id`, `lavaderoId` FK, `nombre` text, `telefono` text null (normalizado) |
| `pedidos` | `id`, `lavaderoId` FK, `clienteId` FK, `numero` integer, `total` integer, `estado` enum, `createdAt`; unique (`lavaderoId`, `numero`) |
| `pagos` | `id`, `lavaderoId` FK, `pedidoId` FK, `monto` integer, `medio` enum, `createdAt`, `anuladoAt` null |

- `estado`: `recibido` | `listo` | `entregado` | `cancelado`
- `medio`: `efectivo` | `transferencia` | `mercado_pago` | `tarjeta`
- `clientes`: unique (`lavaderoId`, `telefono`) cuando `telefono` no es null.

## Tipos compartidos

```ts
// db/client.ts
export type Db = PgDatabase<any, typeof schema>; // sirve para postgres.js y para PGlite
export function getDb(): Db;

// lib/errors.ts
export type CodigoError =
  | "DATOS_INVALIDOS" | "NO_ENCONTRADO" | "TRANSICION_INVALIDA"
  | "SALDO_PENDIENTE" | "TIENE_PAGOS" | "PEDIDO_CANCELADO"
  | "SUPERA_SALDO" | "YA_ANULADO";
export class ErrorDominio extends Error {
  constructor(public codigo: CodigoError, mensaje?: string);
}
export function mensajeDeError(codigo: CodigoError): string; // en español, para la UI
export type ResultadoAccion = { ok: true } | { ok: false; codigo: CodigoError; mensaje: string };

// lib/saldo.ts  (implementado en H00)
export async function saldoDePedido(db: Db, lavaderoId: number, pedidoId: number): Promise<number>;
// total - suma de pagos con anuladoAt null. NO_ENCONTRADO si el pedido no es de ese lavadero.

// lib/session.ts  (implementado en H00)
export type SessionData = { lavaderoId?: number };
export const sessionOptions: SessionOptions; // lo usa también proxy.ts; el secreto se lee al usarse
export async function getSession(): Promise<IronSession<SessionData>>;
export async function requireLavaderoId(): Promise<number>; // redirige a /login si no hay sesión
```

## Firmas por historia

H00 crea estos archivos con la firma exacta y el cuerpo `throw new Error("no implementado")`. Cada historia implementa los suyos **sin cambiar las firmas**.

```ts
// H01  lib/auth.ts
autenticar(db: Db, usuario: string, password: string): Promise<{ lavaderoId: number } | null>
// lib/password.ts lo implementa H00 (lo usa el seed):
hashPassword(password: string): Promise<string>
verificarPassword(password: string, hash: string): Promise<boolean>

// H02  lib/telefono.ts
normalizarTelefono(entrada: string): string | null   // "549" + 10 dígitos, o null si no se puede
// H02  lib/pedidos/crear.ts
crearPedido(db: Db, lavaderoId: number, datos: { nombre: string; telefono?: string; total: number }):
  Promise<{ id: number; numero: number }>
buscarClientePorTelefono(db: Db, lavaderoId: number, telefono: string):
  Promise<{ id: number; nombre: string } | null>

// H03  lib/pedidos/buscar.ts
type PedidoResumen = { id: number; numero: number; cliente: string; telefono: string | null;
  estado: Estado; total: number; saldo: number; createdAt: Date }
listarPedidos(db: Db, lavaderoId: number, filtro?: { estado?: Estado; texto?: string }): Promise<PedidoResumen[]>

// H04  lib/caja.ts
type Caja = { porMedio: Record<Medio, number>; cobrado: number; porCobrar: number }
cajaDelDia(db: Db, lavaderoId: number, fecha: string /* YYYY-MM-DD en hora argentina */): Promise<Caja>

// H05  lib/pagos.ts
registrarPago(db: Db, lavaderoId: number, pedidoId: number, datos: { monto: number; medio: Medio }): Promise<{ id: number }>
anularPago(db: Db, lavaderoId: number, pagoId: number): Promise<void>

// H06  lib/pedidos/estado.ts
marcarListo(db: Db, lavaderoId: number, pedidoId: number): Promise<void>
entregar(db: Db, lavaderoId: number, pedidoId: number): Promise<void>
cancelar(db: Db, lavaderoId: number, pedidoId: number): Promise<void>

// H07  lib/aviso.ts
linkAviso(datos: { telefono: string | null; cliente: string; numero: number; lavadero: string }): string | null
```

`Estado` y `Medio` se exportan desde `db/schema.ts`. `PedidoResumen` se exporta desde `lib/pedidos/buscar.ts` y `Caja` desde `lib/caja.ts`.

`usuario` se guarda recortado y en minúsculas.

## Reglas transversales

1. **Aislamiento.** Toda consulta filtra por `lavaderoId`. Un id de otro lavadero se comporta igual que uno inexistente: `NO_ENCONTRADO`. El `lavaderoId` sale siempre de la sesión en el servidor, nunca del cliente.
2. **Server actions finas.** Llaman a `requireLavaderoId()`, llaman a la función de `lib/` y revalidan. Las reglas de negocio viven en `lib/`. Las actions que pueden fallar por negocio atrapan `ErrorDominio` y **devuelven** `ResultadoAccion` (en producción Next oculta el mensaje de un error lanzado). `redirect()` va fuera del `try`.
3. **Concurrencia.** Pagar, anular, entregar y cancelar corren en una transacción que bloquea la fila del pedido (`SELECT ... FOR UPDATE`). `crearPedido` corre en una transacción que primero bloquea la fila de `lavaderos` (`FOR UPDATE`), después busca o crea el cliente y calcula `max(numero)+1` (no se puede usar `FOR UPDATE` con `max`). **Dentro de una transacción todo usa `tx`, incluido `saldoDePedido(tx, ...)`**: usar `db` ahí cuelga PGlite. PGlite serializa las transacciones, así que los tests de "simultáneas" prueban el resultado y no el bloqueo.
4. **Precedencia de errores**, cuando aplica más de uno: `NO_ENCONTRADO` → `DATOS_INVALIDOS` → estado (`TRANSICION_INVALIDA`, `PEDIDO_CANCELADO`, `YA_ANULADO`) → plata (`SALDO_PENDIENTE`, `TIENE_PAGOS`, `SUPERA_SALDO`).
5. **Imports sin efectos.** Los módulos de dominio usan `import type { Db }` y nunca importan `server-only`, `next/*` ni `getDb`. `getDb()` y `getSession()` leen el entorno al ser llamadas, no al importarse: `npm run build` funciona sin `.env`. Las páginas que leen la base son dinámicas.
6. **Proxy.** `proxy.ts` (Next 16) exporta `function proxy` y `config.matcher`, y lee la sesión con `getIronSession` y `sessionOptions`.

## Tests

- Van en `tests/hNN/*.test.ts` y cubren **sólo `lib/`** (y `db/` en H00). Los criterios marcados "(UI)" se verifican en el e2e de H08; no se escriben tests de componentes.
- **Los tests y el código de una historia sólo usan funciones de H00 o de olas anteriores.** Para preparar datos se usan los helpers de H00, que insertan directo en la base:

```ts
// tests/helpers/db.ts
crearDbDeTest(): Promise<Db>   // PGlite nuevo, migrado
crearLavadero(db, opts?: { usuario?: string; password?: string; nombre?: string }): Promise<{ id: number }>
crearPedidoDeTest(db, lavaderoId, opts: { total: number; estado?: Estado; numero?: number; nombre?: string; telefono?: string | null }): Promise<{ id: number; numero: number; clienteId: number }>
crearPagoDeTest(db, lavaderoId, pedidoId, opts: { monto: number; medio?: Medio; createdAt?: Date; anuladoAt?: Date | null }): Promise<{ id: number }>
```

- `vitest.config.ts`: `include: ["tests/**/*.test.ts"]`, alias `@/` → raíz, alias de `server-only` a un módulo vacío, `testTimeout: 30000`, `maxWorkers: '50%'`.

## Archivos de cada historia

Una historia sólo toca sus archivos. Si necesita otro, frena y lo informa.

| Historia | Puede tocar |
|---|---|
| H00 | todo |
| H01 | `lib/auth.ts`, `app/login/**`, `proxy.ts`, `components/salir/**` |
| H02 | `lib/telefono.ts`, `lib/pedidos/crear.ts`, `app/(app)/pedidos/nuevo/**` |
| H03 | `lib/pedidos/buscar.ts`, `app/(app)/pedidos/page.tsx`, `components/lista/**` |
| H04 | `lib/caja.ts`, `app/(app)/caja/**` |
| H05 | `lib/pagos.ts`, `components/detalle/pagos/**` |
| H06 | `lib/pedidos/estado.ts`, `components/detalle/estado/**` |
| H07 | `lib/aviso.ts`, `components/detalle/aviso/**` |
| H08 | `app/manifest.ts`, `public/**`, `e2e/**`, y arreglos de integración que muestre el e2e |

## Rutas

`/login`, `/pedidos` (inicio; `/` redirige acá), `/pedidos/nuevo`, `/pedidos/[id]`, `/caja`.

El detalle `/pedidos/[id]` lo arma H00: carga pedido y cliente y renderiza `<SeccionEstado>`, `<SeccionPagos>` y `<SeccionAviso>`, cada uno en su carpeta de `components/detalle/`, todos con la prop `{ pedidoId: number }` y como server components que llaman a `requireLavaderoId()` y buscan sus propios datos. Archivos, con export con nombre: `components/detalle/pagos/SeccionPagos.tsx`, `components/detalle/estado/SeccionEstado.tsx`, `components/detalle/aviso/SeccionAviso.tsx`. H00 también crea `components/salir/BotonSalir.tsx` (stub, export con nombre) ya renderizado en `app/(app)/layout.tsx`; lo implementa H01.

## Fuera de la demo

Lista de precios, roles Dueño/Empleado, interruptor de fiado, registro público, envío automático de mensajes, mail, offline, impresión.
