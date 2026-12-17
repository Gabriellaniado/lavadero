import { type Medio, medioEnum } from "@/db/schema";

const MEDIOS_VALIDOS: ReadonlySet<string> = new Set(medioEnum.enumValues);

export function esMedioValido(valor: unknown): valor is Medio {
  return typeof valor === "string" && MEDIOS_VALIDOS.has(valor);
}
