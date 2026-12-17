import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import type { Estado, Medio } from "@/db/schema";
import { hashPassword } from "@/lib/password";

let lavaderoSeq = 0;

export async function crearDbDeTest(): Promise<Db> {
  const client = new PGlite();
  const db = drizzle(client, { schema });

  await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "db/migrations") });

  return db;
}

export async function crearLavadero(
  db: Db,
  opts?: { usuario?: string; password?: string; nombre?: string },
): Promise<{ id: number }> {
  const seq = ++lavaderoSeq;
  const usuario = (opts?.usuario ?? `lavadero-${seq}`).trim().toLowerCase();
  const nombre = opts?.nombre ?? `Lavadero ${seq}`;
  const passwordHash = await hashPassword(opts?.password ?? "demo");

  const [creado] = await db
    .insert(schema.lavaderos)
    .values({ nombre, usuario, passwordHash })
    .returning({ id: schema.lavaderos.id });

  return { id: creado.id };
}

export async function crearPedidoDeTest(
  db: Db,
  lavaderoId: number,
  opts: {
    total: number;
    estado?: Estado;
    numero?: number;
    nombre?: string;
    telefono?: string | null;
  },
): Promise<{ id: number; numero: number; clienteId: number }> {
  const [cliente] = await db
    .insert(schema.clientes)
    .values({
      lavaderoId,
      nombre: opts.nombre ?? "Cliente Test",
      telefono: opts.telefono ?? null,
    })
    .returning({ id: schema.clientes.id });

  let numero = opts.numero;
  if (numero === undefined) {
    const [maxRow] = await db
      .select({
        max: sql<number>`coalesce(max(${schema.pedidos.numero}), 0)::int`,
      })
      .from(schema.pedidos)
      .where(eq(schema.pedidos.lavaderoId, lavaderoId));
    numero = Number(maxRow?.max ?? 0) + 1;
  }

  const [pedido] = await db
    .insert(schema.pedidos)
    .values({
      lavaderoId,
      clienteId: cliente.id,
      numero,
      total: opts.total,
      estado: opts.estado ?? "recibido",
    })
    .returning({ id: schema.pedidos.id, numero: schema.pedidos.numero });

  return {
    id: pedido.id,
    numero: pedido.numero,
    clienteId: cliente.id,
  };
}

export async function crearPagoDeTest(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
  opts: {
    monto: number;
    medio?: Medio;
    createdAt?: Date;
    anuladoAt?: Date | null;
  },
): Promise<{ id: number }> {
  const [pago] = await db
    .insert(schema.pagos)
    .values({
      lavaderoId,
      pedidoId,
      monto: opts.monto,
      medio: opts.medio ?? "efectivo",
      createdAt: opts.createdAt ?? new Date(),
      anuladoAt: opts.anuladoAt ?? null,
    })
    .returning({ id: schema.pagos.id });

  return { id: pago.id };
}
