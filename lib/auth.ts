import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { lavaderos } from "@/db/schema";
import { verificarPassword } from "@/lib/password";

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
    return null;
  }

  const valida = await verificarPassword(password, lavadero.passwordHash);
  if (!valida) {
    return null;
  }

  return { lavaderoId: lavadero.id };
}
