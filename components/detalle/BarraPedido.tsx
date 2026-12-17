import Link from "next/link";

export function BarraPedido({
  volverHref,
  numero,
}: {
  volverHref: string;
  numero: number;
}) {
  return (
    <header className="flex items-center justify-between gap-3 rounded-full bg-tinta p-2 pr-5 text-fondo shadow-suave">
      <Link
        href={volverHref}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-fondo/15 px-4 text-sm font-bold text-fondo transition-[transform,background-color] duration-150 ease-out hover:bg-fondo/25 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fondo motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <span aria-hidden="true">←</span>
        <span>Volver</span>
      </Link>
      <p className="text-base font-bold tracking-wide tabular-nums text-fondo">
        Pedido {numero}
      </p>
    </header>
  );
}
