export default function CobrarPedidoLoading() {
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

        <div className="space-y-3">
          <div className="h-8 w-44 rounded-full bg-burbuja-oscuro/60" />
          <div className="flex items-center justify-between rounded-tarjeta bg-superficie px-5 py-4 shadow-tarjeta">
            <div className="h-4 w-24 rounded-full bg-fondo" />
            <div className="h-7 w-24 rounded-full bg-burbuja-claro" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-14 w-full rounded-full bg-superficie shadow-suave" />
          <div className="h-14 w-full rounded-full bg-superficie shadow-suave" />
          <div className="h-14 w-full rounded-full bg-burbuja-oscuro/60" />
        </div>
      </div>
    </div>
  );
}
