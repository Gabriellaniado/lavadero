export type EnvSeed = {
  DATABASE_URL?: string;
  SEED_USUARIO?: string;
  SEED_PASSWORD?: string;
};

const MIN_PASSWORD_LENGTH = 8;

function esBaseE2e(databaseUrl: string | undefined): boolean {
  if (!databaseUrl) {
    return false;
  }
  try {
    const { pathname } = new URL(databaseUrl);
    return pathname.replace(/^\/+/, "").endsWith("_e2e");
  } catch {
    return false;
  }
}

/**
 * Credenciales del lavadero que crea `db:seed`.
 * - Si el nombre de la base termina en `_e2e`: siempre { usuario: "demo", password: "demo" }.
 * - En cualquier otra base (incluida una en localhost) exige SEED_USUARIO (se devuelve recortado
 *   y en minúsculas, no vacío) y SEED_PASSWORD (tal cual, mínimo 8 caracteres). Si faltan o no
 *   cumplen, lanza un Error cuyo mensaje nombra la variable y nunca incluye la contraseña.
 */
export function credencialesSeed(env: EnvSeed): { usuario: string; password: string } {
  if (esBaseE2e(env.DATABASE_URL)) {
    return { usuario: "demo", password: "demo" };
  }

  const usuario = env.SEED_USUARIO?.trim().toLowerCase() ?? "";
  if (!usuario) {
    throw new Error(
      "SEED_USUARIO debe estar configurada y no puede estar vacía",
    );
  }

  const password = env.SEED_PASSWORD ?? "";
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `SEED_PASSWORD debe estar configurada y tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
    );
  }

  return { usuario, password };
}
