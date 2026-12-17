import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import type { Db } from "@/db/client";

type Llamada = { op: string; metodos: Record<string, unknown[]> };

const METODOS = [
  "from", "where", "innerJoin", "leftJoin", "groupBy", "orderBy",
  "limit", "for", "values", "returning", "set",
];

/**
 * Doble de Drizzle: cada select/insert/update toma, en orden de creación,
 * el siguiente resultado de la cola y registra los métodos encadenados.
 */
export function fakeDb(resultados: unknown[][]) {
  const cola = [...resultados];
  const llamadas: Llamada[] = [];

  function iniciar(op: string, args: unknown[] = []) {
    if (cola.length === 0) throw new Error(`consulta inesperada: ${op}`);
    const resultado = cola.shift();
    const llamada: Llamada = { op, metodos: op === "select" ? { select: args } : {} };
    llamadas.push(llamada);
    const cadena: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, err: (e: unknown) => unknown) =>
        Promise.resolve(resultado).then(ok, err),
    };
    for (const m of METODOS) {
      cadena[m] = (...args: unknown[]) => {
        llamada.metodos[m] = args;
        return cadena;
      };
    }
    return cadena;
  }

  const fake = {
    select: (...args: unknown[]) => iniciar("select", args),
    insert: () => iniciar("insert"),
    update: () => iniciar("update"),
    transaction: (cb: (tx: unknown) => unknown) => cb(fake),
  };

  return {
    db: fake as unknown as Db,
    llamadas,
    pendientes: () => cola.length,
    /** SQL y parámetros del where de la consulta i-ésima. */
    where(i: number) {
      return new PgDialect().sqlToQuery(llamadas[i].metodos.where[0] as SQL);
    },
  };
}
