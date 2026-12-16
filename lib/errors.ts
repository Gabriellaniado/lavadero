export type CodigoError =
  | "DATOS_INVALIDOS"
  | "NO_ENCONTRADO"
  | "TRANSICION_INVALIDA"
  | "SALDO_PENDIENTE"
  | "TIENE_PAGOS"
  | "PEDIDO_CANCELADO"
  | "SUPERA_SALDO"
  | "YA_ANULADO";

const MENSAJES: Record<CodigoError, string> = {
  DATOS_INVALIDOS: "Los datos ingresados no son válidos.",
  NO_ENCONTRADO: "No se encontró el registro solicitado.",
  TRANSICION_INVALIDA: "No se puede realizar ese cambio de estado.",
  SALDO_PENDIENTE: "El pedido tiene saldo pendiente de cobro.",
  TIENE_PAGOS: "El pedido tiene pagos vigentes.",
  PEDIDO_CANCELADO: "El pedido está cancelado.",
  SUPERA_SALDO: "El monto supera el saldo pendiente del pedido.",
  YA_ANULADO: "El pago ya fue anulado.",
};

export function mensajeDeError(codigo: CodigoError): string {
  return MENSAJES[codigo];
}

export class ErrorDominio extends Error {
  constructor(
    public codigo: CodigoError,
    mensaje?: string,
  ) {
    super(mensaje ?? mensajeDeError(codigo));
    this.name = "ErrorDominio";
  }
}

export type ResultadoAccion =
  | { ok: true }
  | { ok: false; codigo: CodigoError; mensaje: string };
