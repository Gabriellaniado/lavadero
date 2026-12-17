import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { lavaderos } from "@/db/schema";
import { verificarPassword } from "@/lib/password";

const HASH_FICTICIO =
  "0123456789abcdef0123456789abcdef:" +
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" +
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

export async function autenticar(
  db: Db,
  usuario: string,
  password: string,
): Promise<{ lavaderoId: number } | null> {
  const usuarioNormalizado = usuario.trim().toLowerCase();
  if (!usuarioNormalizado || !password) {
    return null;
  }

  const [lavadero] = await db
    .select({
      id: lavaderos.id,
      passwordHash: lavaderos.passwordHash,
    })
    .from(lavaderos)
    .where(eq(lavaderos.usuario, usuarioNormalizado))
    .limit(1);

  if (!lavadero) {
    await verificarPassword(password, HASH_FICTICIO);
    return null;
  }

  const valida = await verificarPassword(password, lavadero.passwordHash);
  if (!valida) {
    return null;
  }

  return { lavaderoId: lavadero.id };
}
