import Link from "next/link";

export function BarraPedido({
  volverHref,
  numero,
}: {
  volverHref: string;
  numero: number;
}) {
  return (
    <header className="flex items-center justify-between gap-3 rounded-2xl bg-sky-700 px-3 py-3 text-white shadow-sm">
      <Link
        href={volverHref}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/15 px-3.5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-out hover:bg-white/25 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <span aria-hidden="true">←</span>
        <span>Volver</span>
      </Link>
      <p className="pr-1.5 text-lg font-bold tracking-tight tabular-nums">
        Pedido {numero}
      </p>
    </header>
  );
}
