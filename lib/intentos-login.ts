import { eq, lte, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { intentosLogin } from "@/db/schema";

export const MAX_INTENTOS = 5;
export const VENTANA_MS = 15 * 60 * 1000;

function normalizarUsuario(usuario: string): string {
  return usuario.trim().toLowerCase();
}

/**
 * Cuenta un intento de login para `usuario` (recortado y en minúsculas) de forma atómica.
 * Devuelve true si se puede verificar la contraseña: los primeros MAX_INTENTOS de la ventana.
 * La ventana arranca con el primer intento, no se extiende con los siguientes y, vencida
 * (ahora - desde >= VENTANA_MS), el contador vuelve a 1.
 */
export async function registrarIntento(
  db: Db,
  usuario: string,
  ahora: Date,
): Promise<boolean> {
  const usuarioNormalizado = normalizarUsuario(usuario);
  const limite = new Date(ahora.getTime() - VENTANA_MS);
  const ventanaVencida = lte(intentosLogin.desde, limite);

  const [fila] = await db
    .insert(intentosLogin)
    .values({
      usuario: usuarioNormalizado,
      intentos: 1,
      desde: ahora,
    })
    .onConflictDoUpdate({
      target: intentosLogin.usuario,
      set: {
        intentos: sql`case when ${ventanaVencida} then 1 else ${intentosLogin.intentos} + 1 end`,
        desde: sql`case when ${ventanaVencida} then excluded.desde else ${intentosLogin.desde} end`,
      },
    })
    .returning({ intentos: intentosLogin.intentos });

  return fila.intentos <= MAX_INTENTOS;
}

/** Borra el contador del usuario (se llama tras un login bueno). */
export async function limpiarIntentos(db: Db, usuario: string): Promise<void> {
  await db
    .delete(intentosLogin)
    .where(eq(intentosLogin.usuario, normalizarUsuario(usuario)));
}
