"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { revocarSesion } from "@/lib/sesiones";
import { getSession } from "@/lib/session";

export async function cerrarSesion() {
  const session = await getSession();
  if (session.sesionId) {
    await revocarSesion(getDb(), session.sesionId);
  }
  session.destroy();
  redirect("/login");
}
