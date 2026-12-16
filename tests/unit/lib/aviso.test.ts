import { describe, expect, it } from "vitest";
import { linkAviso } from "@/lib/aviso";
import { normalizarTelefono } from "@/lib/telefono";

const base = {
  telefono: "5491123456789",
  cliente: "Ana",
  numero: 142,
  lavadero: "Burbujas",
};

const mensaje = (cliente: string) =>
  `Hola ${cliente}, tu pedido #142 ya está listo para retirar. ¡Gracias! Burbujas`;

describe("linkAviso", () => {
  it("arma el link de WhatsApp con el mensaje codificado", () => {
    expect(linkAviso(base)).toBe(
      "https://wa.me/5491123456789?text=" +
        encodeURIComponent(
          "Hola Ana, tu pedido #142 ya está listo para retirar. ¡Gracias! Burbujas",
        ),
    );
  });

  it.each(["Ana & Juan", "Ana #2", "Ana 🫧", "Ana & Juan #2 😀"])(
    "codifica el nombre %s sin cortar la URL",
    (cliente) => {
      const link = linkAviso({ ...base, cliente });
      expect(link).toBe(
        "https://wa.me/5491123456789?text=" + encodeURIComponent(mensaje(cliente)),
      );
      const url = new URL(link!);
      expect(url.pathname).toBe("/5491123456789");
      expect(url.hash).toBe("");
      expect([...url.searchParams.keys()]).toEqual(["text"]);
      expect(url.searchParams.get("text")).toBe(mensaje(cliente));
    },
  );

  it("devuelve null si el teléfono es null", () => {
    expect(linkAviso({ ...base, telefono: null })).toBeNull();
  });

  it("un teléfono ingresado como 011 15-2345-6789 y normalizado produce un link a 5491123456789", () => {
    const link = linkAviso({
      ...base,
      telefono: normalizarTelefono("011 15-2345-6789"),
    });
    expect(link).toMatch(/^https:\/\/wa\.me\/5491123456789\?text=/);
  });
});
