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

  it.each([
    ["+54 11 15 2345-6789", "5491123456789"],
    ["+54 2345 6789", null],
  ])("con +54 sigue siendo argentino: %j da %s", (entrada, esperado) => {
    expect(normalizarTelefono(entrada)).toBe(esperado);
  });

  it.each([
    ["+598 99 123 456", "59899123456"],
    [" +55 (11) 91234-5678", "5511912345678"],
    ["+598.123.45", "59812345"],
    ["+598 123 456 789 012", "598123456789012"],
  ])("de otro país: %j da %s", (entrada, esperado) => {
    expect(normalizarTelefono(entrada)).toBe(esperado);
  });

  it.each([
    "+598 1234",
    "+598 123 456 789 0123",
    "+0598 99 123 456",
    "+598 99 hola 123456",
    "++598 99 123 456",
  ])("de otro país inválido: %j da null", (entrada) => {
    expect(normalizarTelefono(entrada)).toBeNull();
  });
});
