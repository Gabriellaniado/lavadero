CREATE TABLE "intentos_login" (
	"usuario" text PRIMARY KEY NOT NULL,
	"intentos" integer NOT NULL,
	"desde" timestamp with time zone NOT NULL
);
