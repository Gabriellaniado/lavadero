import { randomBytes } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { sesiones } from "@/db/schema";

export const DURACION_SESION_S = 30 * 24 * 60 * 60;

export async function crearSesion(
  db: Db,
  lavaderoId: number,
  ahora: Date,
): Promise<string> {
  await db.delete(sesiones).where(lte(sesiones.expiraAt, ahora));

  const id = randomBytes(32).toString("hex");
  const expiraAt = new Date(ahora.getTime() + DURACION_SESION_S * 1000);

  await db.insert(sesiones).values({
    id,
    lavaderoId,
    expiraAt,
  });

  return id;
}

export async function sesionVigente(
  db: Db,
  sesionId: string,
  lavaderoId: number,
  ahora: Date,
): Promise<boolean> {
  const filas = await db
    .select({ id: sesiones.id })
    .from(sesiones)
    .where(
      and(
        eq(sesiones.id, sesionId),
        eq(sesiones.lavaderoId, lavaderoId),
        gt(sesiones.expiraAt, ahora),
      ),
    )
    .limit(1);

  return filas.length > 0;
}

export async function revocarSesion(db: Db, sesionId: string): Promise<void> {
  await db.delete(sesiones).where(eq(sesiones.id, sesionId));
}
