"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { limpiarIntentos, registrarIntento } from "@/lib/intentos-login";
import { getSession } from "@/lib/session";

export type EstadoLogin = {
  error: string;
} | null;

export async function iniciarSesion(
  _prevState: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const usuario = String(formData.get("usuario") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!usuario.trim() || !password) {
    return { error: "Ingresá tu usuario y contraseña." };
  }

  if (usuario.length > 100 || password.length > 1024) {
    return { error: "Usuario o contraseña incorrectos." };
  }

  const db = getDb();
  const permitido = await registrarIntento(db, usuario, new Date());
  if (!permitido) {
    return { error: "Demasiados intentos. Probá de nuevo en 15 minutos." };
  }

  const resultado = await autenticar(db, usuario, password);
  if (!resultado) {
    return { error: "Usuario o contraseña incorrectos." };
  }

  await limpiarIntentos(db, usuario);

  const session = await getSession();
  session.lavaderoId = resultado.lavaderoId;
  await session.save();

  redirect("/pedidos");
}
