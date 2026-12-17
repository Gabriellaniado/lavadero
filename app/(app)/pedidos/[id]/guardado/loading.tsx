export default function PedidoGuardadoLoading() {
  return (
    <section
      role="status"
      className="flex min-h-[calc(100vh-2rem)] flex-col justify-between py-6"
    >
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="flex flex-1 animate-pulse motion-reduce:animate-none flex-col justify-between"
      >
        <div className="space-y-6 text-center">
          <div className="mx-auto h-14 w-14 rounded-full bg-burbuja-oscuro/60" />
          <div className="mx-auto h-8 w-52 rounded-full bg-burbuja-oscuro/60" />
          <div className="flex flex-col items-center gap-5 rounded-tarjeta bg-superficie px-6 py-8 shadow-tarjeta">
            <div className="h-5 w-40 rounded-full bg-fondo" />
            <div className="h-44 w-44 rounded-full bg-burbuja-claro" />
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="h-14 w-full rounded-full bg-superficie shadow-suave" />
          <div className="h-14 w-full rounded-full bg-burbuja-oscuro/60" />
          <div className="h-14 w-full rounded-full bg-superficie shadow-suave" />
        </div>
      </div>
    </section>
  );
}
