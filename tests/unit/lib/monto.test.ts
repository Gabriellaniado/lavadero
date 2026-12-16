import { describe, expect, it } from "vitest";
import { parsearMonto } from "@/lib/monto";

describe("parsearMonto", () => {
  it.each([
    ["8000", 8000],
    ["8.000", 8000],
    ["1.250.000", 1250000],
    [" 8.000 ", 8000],
    ["$8.000", 8000],
    ["2147483647", 2147483647],
    ["2.147.483.647", 2147483647],
  ])("acepta %j como %i", (entrada, esperado) => {
    expect(parsearMonto(entrada)).toBe(esperado);
  });

  it.each([
    "", "abc", "0", "-5", "8,50", "8.5", "8.00", "1.2.3",
    "2147483648", "2.147.483.648",
  ])("rechaza %j", (entrada) => {
    expect(parsearMonto(entrada)).toBeNull();
  });
});
