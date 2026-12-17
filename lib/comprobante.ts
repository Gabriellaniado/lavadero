const formatoPesos = new Intl.NumberFormat("es-AR");

function formatearPesos(monto: number): string {
  return `$${formatoPesos.format(monto)}`;
}

export function linkComprobante(datos: {
  telefono: string | null;
  cliente: string;
  numero: number;
  lavadero: string;
  total: number;
  saldo: number;
}): string | null {
  if (!datos.telefono) {
    return null;
  }

  const partes = [
    `Hola ${datos.cliente}, tu pedido en ${datos.lavadero} es el #${datos.numero}.`,
    `Total: ${formatearPesos(datos.total)}.`,
  ];

  if (datos.saldo <= 0) {
    partes.push("Pagado.");
  } else if (datos.saldo < datos.total) {
    partes.push(
      `Seña: ${formatearPesos(datos.total - datos.saldo)}.`,
      `Resta: ${formatearPesos(datos.saldo)}.`,
    );
  }

  return `https://wa.me/${datos.telefono}?text=${encodeURIComponent(partes.join(" "))}`;
}
