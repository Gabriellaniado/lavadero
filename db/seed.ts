import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPassword } from "../lib/password";
import { credencialesSeed } from "../lib/seed-config";
import * as schema from "./schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL no está configurada");
  }

  const { usuario, password } = credencialesSeed({
    DATABASE_URL: process.env.DATABASE_URL,
    SEED_USUARIO: process.env.SEED_USUARIO,
    SEED_PASSWORD: process.env.SEED_PASSWORD,
  });

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  const passwordHash = await hashPassword(password);

  await db
    .insert(schema.lavaderos)
    .values({
      nombre: "Lavadero Demo",
      usuario,
      passwordHash,
    })
    .onConflictDoNothing({ target: schema.lavaderos.usuario });

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
