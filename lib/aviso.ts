export function linkAviso(datos: {
  telefono: string | null;
  cliente: string;
  numero: number;
  lavadero: string;
}): string | null {
  if (!datos.telefono) {
    return null;
  }

  const mensaje = `Hola ${datos.cliente}, tu pedido #${datos.numero} ya está listo para retirar. ¡Gracias! ${datos.lavadero}`;
  return `https://wa.me/${datos.telefono}?text=${encodeURIComponent(mensaje)}`;
}
