import "dotenv/config";

// De DATABASE_URL sólo se toman servidor y credenciales: la base es siempre lavadero_e2e.
// Sin .env se usan los valores de docker-compose.yml.
export const baseDatabaseUrl =
  process.env.DATABASE_URL || "postgres://lavadero:lavadero@localhost:5432/lavadero";

export const E2E_DB = "lavadero_e2e";

const url = new URL(baseDatabaseUrl);
url.pathname = `/${E2E_DB}`;
export const e2eDatabaseUrl = url.toString();

export function assertE2e(nombreDeBase: string): void {
  if (!nombreDeBase.endsWith("_e2e")) {
    throw new Error(`Me niego a correr contra "${nombreDeBase}": el nombre no termina en _e2e`);
  }
}

export const PUERTO = 3100;
export const BASE_URL = `http://localhost:${PUERTO}`;
