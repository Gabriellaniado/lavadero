export default function PedidosLoading() {
  return (
    <section role="status" className="space-y-4">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-8 w-28 rounded-full bg-burbuja-oscuro/60" />
          <div className="h-11 w-24 rounded-full bg-burbuja-oscuro/60" />
        </div>

        <div className="h-12 w-full rounded-full bg-superficie shadow-suave" />

        <div className="flex gap-2 overflow-hidden pb-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-11 w-28 shrink-0 rounded-full bg-superficie shadow-suave"
            />
          ))}
        </div>

        <div className="space-y-3.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex min-h-[116px] items-center gap-3.5 rounded-tarjeta bg-superficie p-3.5 shadow-tarjeta"
            >
              <div className="h-[88px] w-[88px] shrink-0 rounded-full bg-burbuja-claro" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="h-4 w-36 rounded-full bg-burbuja-claro" />
                <div className="h-3 w-28 rounded-full bg-fondo" />
                <div className="flex items-end justify-between pt-1">
                  <div className="h-5 w-20 rounded-full bg-burbuja-claro" />
                  <div className="h-6 w-24 rounded-full bg-fondo" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
