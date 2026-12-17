export default function CobrarPedidoLoading() {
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

        <div className="space-y-3">
          <div className="h-8 w-44 rounded-lg bg-neutral-200" />
          <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4">
            <div className="h-4 w-24 rounded bg-neutral-200" />
            <div className="h-7 w-24 rounded bg-neutral-200" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="h-14 w-full rounded-2xl bg-neutral-200" />
          <div className="grid grid-cols-2 gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-neutral-200" />
            ))}
          </div>
          <div className="h-14 w-full rounded-2xl bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
