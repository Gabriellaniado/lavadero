CREATE TABLE "sesiones" (
	"id" text PRIMARY KEY NOT NULL,
	"lavadero_id" integer NOT NULL,
	"expira_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_lavadero_id_lavaderos_id_fk" FOREIGN KEY ("lavadero_id") REFERENCES "public"."lavaderos"("id") ON DELETE no action ON UPDATE no action;