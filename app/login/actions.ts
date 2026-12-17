"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { registrarExito, registrarIntento } from "@/lib/intentos-login";
import { ipDelCliente } from "@/lib/ip";
import { crearSesion } from "@/lib/sesiones";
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
  const ip = ipDelCliente(await headers());
  const permitido = await registrarIntento(db, usuario, ip, new Date());
  if (!permitido) {
    return { error: "Demasiados intentos. Probá de nuevo en 15 minutos." };
  }

  const resultado = await autenticar(db, usuario, password);
  if (!resultado) {
    return { error: "Usuario o contraseña incorrectos." };
  }

  await registrarExito(db, usuario, ip);
  const sesionId = await crearSesion(db, resultado.lavaderoId, new Date());

  const session = await getSession();
  session.lavaderoId = resultado.lavaderoId;
  session.sesionId = sesionId;
  await session.save();

  redirect("/pedidos");
}
