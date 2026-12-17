import type { Db } from "@/db/client";

export const MAX_INTENTOS = 5;
export const VENTANA_MS = 15 * 60 * 1000;

/**
 * Cuenta un intento de login para `usuario` (recortado y en minúsculas) de forma atómica.
 * Devuelve true si se puede verificar la contraseña: los primeros MAX_INTENTOS de la ventana.
 * La ventana arranca con el primer intento, no se extiende con los siguientes y, vencida
 * (ahora - desde >= VENTANA_MS), el contador vuelve a 1.
 */
export async function registrarIntento(
  _db: Db,
  _usuario: string,
  _ahora: Date,
): Promise<boolean> {
  throw new Error("no implementado");
}

/** Borra el contador del usuario (se llama tras un login bueno). */
export async function limpiarIntentos(_db: Db, _usuario: string): Promise<void> {
  throw new Error("no implementado");
}
