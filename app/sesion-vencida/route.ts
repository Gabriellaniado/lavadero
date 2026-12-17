import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { sesionVigente } from "@/lib/sesiones";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSession();
  if (
    session.lavaderoId &&
    session.sesionId &&
    (await sesionVigente(
      getDb(),
      session.sesionId,
      session.lavaderoId,
      new Date(),
    ))
  ) {
    return NextResponse.redirect(new URL("/pedidos", request.url));
  }

  session.destroy();
  return NextResponse.redirect(new URL("/login", request.url));
}
