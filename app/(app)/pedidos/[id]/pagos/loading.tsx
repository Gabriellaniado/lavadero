export default function PagosPedidoLoading() {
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

        <div className="space-y-2">
          <div className="h-8 w-24 rounded-full bg-burbuja-oscuro/60" />
          <div className="h-4 w-36 rounded-full bg-burbuja-claro" />
        </div>

        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-tarjeta bg-superficie p-4 shadow-tarjeta"
            >
              <div className="space-y-2">
                <div className="h-5 w-24 rounded-full bg-burbuja-claro" />
                <div className="h-3.5 w-32 rounded-full bg-fondo" />
              </div>
              <div className="h-11 w-20 rounded-full bg-fondo" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
