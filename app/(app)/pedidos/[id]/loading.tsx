export default function DetallePedidoLoading() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-5"
      >
        <div className="flex items-center justify-between gap-3 rounded-full bg-tinta/15 p-2 pr-5">
          <div className="h-11 w-24 rounded-full bg-burbuja-oscuro/60" />
          <div className="h-5 w-24 rounded-full bg-burbuja-oscuro/60" />
        </div>

        <div className="space-y-4">
          <div className="h-8 w-44 rounded-full bg-burbuja-oscuro/60" />

          <div className="grid grid-cols-3 gap-2 rounded-tarjeta bg-superficie p-4 shadow-suave">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded-full bg-burbuja-claro" />
            ))}
          </div>

          <div className="flex flex-col items-center gap-2 rounded-tarjeta bg-superficie px-5 py-6 shadow-tarjeta">
            <div className="h-4 w-24 rounded-full bg-fondo" />
            <div className="h-10 w-36 rounded-full bg-burbuja-claro" />
            <div className="h-3.5 w-24 rounded-full bg-fondo" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-14 w-full rounded-full bg-burbuja-oscuro/60" />
          <div className="h-14 w-full rounded-full bg-superficie shadow-suave" />
        </div>
      </div>
    </div>
  );
}
