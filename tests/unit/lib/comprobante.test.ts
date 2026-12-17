import { describe, expect, it } from "vitest";
import { linkComprobante } from "@/lib/comprobante";

const base = {
  telefono: "5491123456789",
  cliente: "Ana",
  numero: 42,
  lavadero: "Burbujas",
  total: 8000,
  saldo: 8000,
};

const texto = (p: Partial<typeof base> = {}) =>
  new URL(linkComprobante({ ...base, ...p })!).searchParams.get("text")!;

describe("linkComprobante", () => {
  it.each(["Burbujas", "Ana", "#42", "$8.000"])("el mensaje incluye %s", (dato) => {
    expect(texto()).toContain(dato);
  });

  it("con pagos vigentes parciales dice la seña y lo que resta", () => {
    const t = texto({ saldo: 5000 });
    expect(t).toContain("$8.000");
    expect(t).toContain("Seña: $3.000");
    expect(t).toContain("Resta: $5.000");
    expect(t).not.toContain("Pagado");
  });

  it.each([0, -500])("todo pago (saldo %i) dice Pagado, sin seña ni resta", (saldo) => {
    const t = texto({ saldo });
    expect(t).toContain("Pagado");
    expect(t).not.toMatch(/seña|resta/i);
  });

  it("sin pagos no menciona la seña, ni resta, ni Pagado", () => {
    expect(texto()).not.toMatch(/seña|resta|pagado/i);
  });

  it.each([8000, 5000, 0])("no dice «dejaste» (saldo %i)", (saldo) => {
    expect(texto({ saldo })).not.toMatch(/dejaste/i);
  });

  it.each(["Ana & Juan", "Ana #2", "Ana 🫧"])("codifica el nombre %s sin cortar la URL", (cliente) => {
    const url = new URL(linkComprobante({ ...base, cliente })!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/5491123456789");
    expect(url.hash).toBe("");
    expect([...url.searchParams.keys()]).toEqual(["text"]);
    expect(url.searchParams.get("text")).toContain(cliente);
  });

  it("sin teléfono devuelve null", () => {
    expect(linkComprobante({ ...base, telefono: null })).toBeNull();
  });
});
