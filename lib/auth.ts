import type { Db } from "@/db/client";

export async function autenticar(
  _db: Db,
  _usuario: string,
  _password: string,
): Promise<{ lavaderoId: number } | null> {
  throw new Error("no implementado");
}
