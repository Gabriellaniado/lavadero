import { describe, expect, it } from "vitest";
import { haceCuanto } from "@/lib/fechas";

describe("haceCuanto (día calendario en America/Argentina/Buenos_Aires)", () => {
  it.each([
    ["mismo instante", "2026-12-17T15:00:00Z", "2026-12-17T15:00:00Z", "hoy"],
    ["primer y último minuto del día argentino", "2026-12-17T03:00:00Z", "2026-12-18T02:59:00Z", "hoy"],
    ["dos minutos, cruzando la medianoche argentina", "2026-12-17T02:59:00Z", "2026-12-17T03:01:00Z", "ayer"],
    ["cruzar la medianoche UTC no cambia el día", "2026-12-16T23:30:00Z", "2026-12-17T00:30:00Z", "hoy"],
    ["casi 48 horas", "2026-12-16T03:00:00Z", "2026-12-18T02:59:00Z", "ayer"],
    ["dos días", "2026-12-15T15:00:00Z", "2026-12-17T15:00:00Z", "hace 2 días"],
    ["dos días calendario en poco más de 24 h", "2026-12-16T02:59:00Z", "2026-12-17T03:01:00Z", "hace 2 días"],
    ["cambio de mes", "2026-11-28T15:00:00Z", "2026-12-03T15:00:00Z", "hace 5 días"],
    ["cambio de año", "2026-12-31T15:00:00Z", "2027-01-01T15:00:00Z", "ayer"],
  ])("%s", (_caso, fecha, ahora, esperado) => {
    expect(haceCuanto(new Date(fecha), new Date(ahora))).toBe(esperado);
  });
});
