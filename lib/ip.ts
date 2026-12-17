function primerValor(header: string | null): string | null {
  if (!header) return null;
  const primero = header.split(",")[0].trim();
  return primero ? primero : null;
}

export function ipDelCliente(headers: Headers): string {
  return (
    primerValor(headers.get("x-real-ip")) ??
    primerValor(headers.get("x-forwarded-for")) ??
    "local"
  );
}
