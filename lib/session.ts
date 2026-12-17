import {
  getIronSession,
  type IronSession,
  type SessionOptions,
} from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db/client";
import { DURACION_SESION_S, sesionVigente } from "@/lib/sesiones";

export type SessionData = { lavaderoId?: number; sesionId?: string };

const EXAMPLE_SESSION_SECRET =
  "cambia-este-secreto-por-uno-de-al-menos-32-caracteres";

export const sessionOptions: SessionOptions = {
  cookieName: "lavadero_session",
  ttl: DURACION_SESION_S,
  get password(): string {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error(
        "SESSION_SECRET debe estar configurada y tener al menos 32 caracteres",
      );
    }
    if (
      process.env.NODE_ENV === "production" &&
      secret === EXAMPLE_SESSION_SECRET
    ) {
      throw new Error(
        "SESSION_SECRET no puede usar el valor de ejemplo en producción; generá una propia con 'openssl rand -hex 32'",
      );
    }
    return secret;
  },
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.COOKIE_SECURE === "false"
        ? false
        : process.env.NODE_ENV === "production",
    path: "/",
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

const verificarSesion = cache(
  async (sesionId: string, lavaderoId: number): Promise<boolean> =>
    sesionVigente(getDb(), sesionId, lavaderoId, new Date()),
);

export async function requireLavaderoId(): Promise<number> {
  const session = await getSession();
  if (!session.lavaderoId) {
    redirect("/login");
  }
  if (
    !session.sesionId ||
    !(await verificarSesion(session.sesionId, session.lavaderoId))
  ) {
    redirect("/sesion-vencida");
  }
  return session.lavaderoId;
}
