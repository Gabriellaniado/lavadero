export type EnvSeed = {
  DATABASE_URL?: string;
  SEED_USUARIO?: string;
  SEED_PASSWORD?: string;
};

/**
 * Credenciales del lavadero que crea `db:seed`.
 * - Si el nombre de la base termina en `_e2e`: siempre { usuario: "demo", password: "demo" }.
 * - En cualquier otra base (incluida una en localhost) exige SEED_USUARIO (se devuelve recortado
 *   y en minúsculas, no vacío) y SEED_PASSWORD (tal cual, mínimo 8 caracteres). Si faltan o no
 *   cumplen, lanza un Error cuyo mensaje nombra la variable y nunca incluye la contraseña.
 */
export function credencialesSeed(_env: EnvSeed): { usuario: string; password: string } {
  throw new Error("no implementado");
}
