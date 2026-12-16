import type { Db } from "@/db/client";
import type { Medio } from "@/db/schema";

export type Caja = {
  porMedio: Record<Medio, number>;
  cobrado: number;
  porCobrar: number;
};

export async function cajaDelDia(
  _db: Db,
  _lavaderoId: number,
  _fecha: string,
): Promise<Caja> {
  throw new Error("no implementado");
}
