import { describe, expect, it } from "vitest";
import { normalizarTelefono } from "@/lib/telefono";

describe("normalizarTelefono", () => {
  it.each([
    ["011 15-2345-6789", "5491123456789"],
    ["11 2345 6789", "5491123456789"],
    ["+54 9 11 2345-6789", "5491123456789"],
    ["54 11 2345 6789", "5491123456789"],
    ["5491123456789", "5491123456789"],
    ["0351 15 412-3456", "5493514123456"],
    ["02944 15 41-2345", "5492944412345"],
  ])("%j da %s", (entrada, esperado) => {
    expect(normalizarTelefono(entrada)).toBe(esperado);
  });

  it.each(["", "123", "abc", "15 2345 6789"])("%j da null", (entrada) => {
    expect(normalizarTelefono(entrada)).toBeNull();
  });
});
