import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPassword } from "../lib/password";
import * as schema from "./schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL no está configurada");
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });

  const passwordHash = await hashPassword("demo");

  await db
    .insert(schema.lavaderos)
    .values({
      nombre: "Lavadero Demo",
      usuario: "demo",
      passwordHash,
    })
    .onConflictDoNothing({ target: schema.lavaderos.usuario });

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
