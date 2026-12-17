import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const estadoEnum = pgEnum("estado", [
  "recibido",
  "listo",
  "entregado",
  "cancelado",
]);

export const medioEnum = pgEnum("medio", [
  "efectivo",
  "transferencia",
  "mercado_pago",
  "tarjeta",
]);

export type Estado = (typeof estadoEnum.enumValues)[number];
export type Medio = (typeof medioEnum.enumValues)[number];

export const lavaderos = pgTable("lavaderos", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  usuario: text("usuario").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

export const clientes = pgTable(
  "clientes",
  {
    id: serial("id").primaryKey(),
    lavaderoId: integer("lavadero_id")
      .notNull()
      .references(() => lavaderos.id),
    nombre: text("nombre").notNull(),
    telefono: text("telefono"),
  },
  (table) => [
    index("clientes_lavadero_telefono_idx")
      .on(table.lavaderoId, table.telefono)
      .where(sql`${table.telefono} is not null`),
  ],
);

export const pedidos = pgTable(
  "pedidos",
  {
    id: serial("id").primaryKey(),
    lavaderoId: integer("lavadero_id")
      .notNull()
      .references(() => lavaderos.id),
    clienteId: integer("cliente_id")
      .notNull()
      .references(() => clientes.id),
    numero: integer("numero").notNull(),
    total: integer("total").notNull(),
    estado: estadoEnum("estado").notNull().default("recibido"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("pedidos_lavadero_numero_unique").on(table.lavaderoId, table.numero),
  ],
);

export const pagos = pgTable("pagos", {
  id: serial("id").primaryKey(),
  lavaderoId: integer("lavadero_id")
    .notNull()
    .references(() => lavaderos.id),
  pedidoId: integer("pedido_id")
    .notNull()
    .references(() => pedidos.id),
  monto: integer("monto").notNull(),
  medio: medioEnum("medio").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  anuladoAt: timestamp("anulado_at", { withTimezone: true }),
});

// Intentos de login por clave usuario+IP o IP, exista o no (sin FK).
export const intentosLogin = pgTable("intentos_login", {
  usuario: text("usuario").primaryKey(),
  intentos: integer("intentos").notNull(),
  desde: timestamp("desde", { withTimezone: true }).notNull(),
});

export const sesiones = pgTable("sesiones", {
  id: text("id").primaryKey(),
  lavaderoId: integer("lavadero_id")
    .notNull()
    .references(() => lavaderos.id),
  expiraAt: timestamp("expira_at", { withTimezone: true }).notNull(),
});
