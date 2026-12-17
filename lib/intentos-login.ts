import { eq, lte, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { intentosLogin } from "@/db/schema";

export const MAX_INTENTOS = 5;
export const MAX_FALLOS_IP = 20;
export const VENTANA_MS = 15 * 60 * 1000;

function normalizarUsuario(usuario: string): string {
  return usuario.trim().toLowerCase();
}

function claveUsuarioIp(usuario: string, ip: string): string {
  return `u:${normalizarUsuario(usuario)}|${ip}`;
}

function claveDeIp(ip: string): string {
  return `ip:${ip}`;
}

/**
 * Cuenta un intento de login en las claves usuario+IP e IP de forma atómica,
 * tras borrar las filas con ventana vencida.
 * Devuelve true sólo si ninguna clave superó su tope (MAX_INTENTOS / MAX_FALLOS_IP).
 * La ventana arranca con el primer intento, no se extiende con los siguientes y, vencida
 * (ahora - desde >= VENTANA_MS), el contador vuelve a 1.
 */
export async function registrarIntento(
  db: Db,
  usuario: string,
  ip: string,
  ahora: Date,
): Promise<boolean> {
  const claveUsuario = claveUsuarioIp(usuario, ip);
  const claveIp = claveDeIp(ip);
  const limite = new Date(ahora.getTime() - VENTANA_MS);
  const ventanaVencida = lte(intentosLogin.desde, limite);

  await db.delete(intentosLogin).where(ventanaVencida);

  const filas = await db
    .insert(intentosLogin)
    .values([
      { usuario: claveIp, intentos: 1, desde: ahora },
      { usuario: claveUsuario, intentos: 1, desde: ahora },
    ])
    .onConflictDoUpdate({
      target: intentosLogin.usuario,
      set: {
        intentos: sql`case when ${ventanaVencida} then 1 else ${intentosLogin.intentos} + 1 end`,
        desde: sql`case when ${ventanaVencida} then excluded.desde else ${intentosLogin.desde} end`,
      },
    })
    .returning({
      usuario: intentosLogin.usuario,
      intentos: intentosLogin.intentos,
    });

  return (
    filas.length === 2 &&
    filas.every((f) =>
      f.usuario === claveUsuario
        ? f.intentos <= MAX_INTENTOS
        : f.intentos <= MAX_FALLOS_IP,
    )
  );
}

/** Borra el contador de usuario+IP y descuenta 1 de la clave IP (nunca bajo 0). */
export async function registrarExito(
  db: Db,
  usuario: string,
  ip: string,
): Promise<void> {
  await db
    .delete(intentosLogin)
    .where(eq(intentosLogin.usuario, claveUsuarioIp(usuario, ip)));

  await db
    .update(intentosLogin)
    .set({
      intentos: sql`greatest(0, ${intentosLogin.intentos} - 1)`,
    })
    .where(eq(intentosLogin.usuario, claveDeIp(ip)));
}
