import {
  getIronSession,
  type IronSession,
  type SessionOptions,
} from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type SessionData = { lavaderoId?: number };

const EXAMPLE_SESSION_SECRET =
  "cambia-este-secreto-por-uno-de-al-menos-32-caracteres";

export const sessionOptions: SessionOptions = {
  cookieName: "lavadero_session",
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

export async function requireLavaderoId(): Promise<number> {
  const session = await getSession();
  if (!session.lavaderoId) {
    redirect("/login");
  }
  return session.lavaderoId;
}
