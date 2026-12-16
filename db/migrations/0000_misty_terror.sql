CREATE TYPE "public"."estado" AS ENUM('recibido', 'listo', 'entregado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."medio" AS ENUM('efectivo', 'transferencia', 'mercado_pago', 'tarjeta');--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" serial PRIMARY KEY NOT NULL,
	"lavadero_id" integer NOT NULL,
	"nombre" text NOT NULL,
	"telefono" text
);
--> statement-breakpoint
CREATE TABLE "lavaderos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"usuario" text NOT NULL,
	"password_hash" text NOT NULL,
	CONSTRAINT "lavaderos_usuario_unique" UNIQUE("usuario")
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" serial PRIMARY KEY NOT NULL,
	"lavadero_id" integer NOT NULL,
	"pedido_id" integer NOT NULL,
	"monto" integer NOT NULL,
	"medio" "medio" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"anulado_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pedidos" (
	"id" serial PRIMARY KEY NOT NULL,
	"lavadero_id" integer NOT NULL,
	"cliente_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"total" integer NOT NULL,
	"estado" "estado" DEFAULT 'recibido' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pedidos_lavadero_numero_unique" UNIQUE("lavadero_id","numero")
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_lavadero_id_lavaderos_id_fk" FOREIGN KEY ("lavadero_id") REFERENCES "public"."lavaderos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_lavadero_id_lavaderos_id_fk" FOREIGN KEY ("lavadero_id") REFERENCES "public"."lavaderos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_lavadero_id_lavaderos_id_fk" FOREIGN KEY ("lavadero_id") REFERENCES "public"."lavaderos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clientes_lavadero_telefono_idx" ON "clientes" USING btree ("lavadero_id","telefono") WHERE "clientes"."telefono" is not null;