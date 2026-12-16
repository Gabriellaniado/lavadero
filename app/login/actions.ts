"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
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

  const resultado = await autenticar(getDb(), usuario, password);
  if (!resultado) {
    return { error: "Usuario o contraseña incorrectos." };
  }

  const session = await getSession();
  session.lavaderoId = resultado.lavaderoId;
  await session.save();

  redirect("/pedidos");
}
