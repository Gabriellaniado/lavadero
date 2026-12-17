export default function PagosPedidoLoading() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-10 w-24 rounded-xl bg-neutral-200" />
          <div className="h-6 w-24 rounded-lg bg-neutral-200" />
        </div>

        <div className="space-y-2">
          <div className="h-8 w-24 rounded-lg bg-neutral-200" />
          <div className="h-4 w-36 rounded bg-neutral-200" />
        </div>

        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-4"
            >
              <div className="space-y-2">
                <div className="h-5 w-24 rounded bg-neutral-200" />
                <div className="h-3.5 w-32 rounded bg-neutral-100" />
              </div>
              <div className="h-9 w-20 rounded-xl bg-neutral-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
