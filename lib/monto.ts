const MAX_MONTO = 2147483647;

export function parsearMonto(entrada: string): number | null {
  const limpio = entrada.trim().replace(/^\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(limpio)) {
    return null;
  }

  const valor = Number(limpio.replaceAll(".", ""));
  if (!Number.isSafeInteger(valor) || valor <= 0 || valor > MAX_MONTO) {
    return null;
  }

  return valor;
}
