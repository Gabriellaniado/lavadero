import { describe, expect, it } from "vitest";
import { type CodigoError, ErrorDominio, mensajeDeError } from "@/lib/errors";

// Record obliga a listar todos los códigos: si se agrega uno, el typecheck avisa.
const todos: Record<CodigoError, true> = {
  DATOS_INVALIDOS: true,
  NO_ENCONTRADO: true,
  TRANSICION_INVALIDA: true,
  SALDO_PENDIENTE: true,
  TIENE_PAGOS: true,
  PEDIDO_CANCELADO: true,
  SUPERA_SALDO: true,
  YA_ANULADO: true,
};
const codigos = Object.keys(todos) as CodigoError[];

describe("ErrorDominio", () => {
  it.each(codigos)("es un Error y expone el código %s", (codigo) => {
    const error = new ErrorDominio(codigo);

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ErrorDominio);
    expect(error.codigo).toBe(codigo);
  });

  it("usa el mensaje cuando se le pasa uno", () => {
    const error = new ErrorDominio("YA_ANULADO", "el pago ya estaba anulado");

    expect(error.message).toBe("el pago ya estaba anulado");
  });

  it("se puede lanzar y atrapar conservando el código", () => {
    let atrapado: unknown;
    try {
      throw new ErrorDominio("SUPERA_SALDO");
    } catch (e) {
      atrapado = e;
    }

    expect(atrapado).toBeInstanceOf(ErrorDominio);
    expect((atrapado as ErrorDominio).codigo).toBe("SUPERA_SALDO");
  });
});

describe("mensajeDeError", () => {
  it.each(codigos)("devuelve un mensaje para la UI para %s", (codigo) => {
    const mensaje = mensajeDeError(codigo);

    expect(typeof mensaje).toBe("string");
    expect(mensaje.trim()).not.toBe("");
    expect(mensaje).not.toBe(codigo);
  });
});
