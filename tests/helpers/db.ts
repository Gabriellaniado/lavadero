import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import type { Estado, Medio } from "@/db/schema";
import { hashPassword } from "@/lib/password";

const FALLBACK_SCHEMA_SQL = `
CREATE TYPE "public"."estado" AS ENUM('recibido', 'listo', 'entregado', 'cancelado');
CREATE TYPE "public"."medio" AS ENUM('efectivo', 'transferencia', 'mercado_pago', 'tarjeta');

CREATE TABLE "lavaderos" (
  "id" serial PRIMARY KEY NOT NULL,
  "nombre" text NOT NULL,
  "usuario" text NOT NULL,
  "password_hash" text NOT NULL,
  CONSTRAINT "lavaderos_usuario_unique" UNIQUE("usuario")
);

CREATE TABLE "clientes" (
  "id" serial PRIMARY KEY NOT NULL,
  "lavadero_id" integer NOT NULL REFERENCES "public"."lavaderos"("id"),
  "nombre" text NOT NULL,
  "telefono" text
);

CREATE UNIQUE INDEX "clientes_lavadero_telefono_idx"
  ON "clientes" ("lavadero_id", "telefono")
  WHERE "telefono" is not null;

CREATE TABLE "pedidos" (
  "id" serial PRIMARY KEY NOT NULL,
  "lavadero_id" integer NOT NULL REFERENCES "public"."lavaderos"("id"),
  "cliente_id" integer NOT NULL REFERENCES "public"."clientes"("id"),
  "numero" integer NOT NULL,
  "total" integer NOT NULL,
  "estado" "estado" DEFAULT 'recibido' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "pedidos_lavadero_numero_unique" UNIQUE("lavadero_id", "numero")
);

CREATE TABLE "pagos" (
  "id" serial PRIMARY KEY NOT NULL,
  "lavadero_id" integer NOT NULL REFERENCES "public"."lavaderos"("id"),
  "pedido_id" integer NOT NULL REFERENCES "public"."pedidos"("id"),
  "monto" integer NOT NULL,
  "medio" "medio" NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "anulado_at" timestamp with time zone
);
`;

let lavaderoSeq = 0;

export async function crearDbDeTest(): Promise<Db> {
  const client = new PGlite();
  const db = drizzle(client, { schema });

  const migrationsFolder = path.resolve(process.cwd(), "db/migrations");
  const journalPath = path.join(migrationsFolder, "meta", "_journal.json");

  if (fs.existsSync(journalPath)) {
    await migrate(db, { migrationsFolder });
  } else {
    await client.exec(FALLBACK_SCHEMA_SQL);
  }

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
