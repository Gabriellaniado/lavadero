export default function PedidosLoading() {
  return (
    <section role="status" className="space-y-4">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-8 w-28 rounded-lg bg-slate-200" />
          <div className="h-11 w-24 rounded-xl bg-slate-200" />
        </div>

        <div className="h-12 w-full rounded-xl bg-slate-200" />

        <div className="flex gap-2 overflow-hidden pb-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-11 w-28 shrink-0 rounded-full bg-slate-200"
            />
          ))}
        </div>

        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="h-11 w-11 shrink-0 rounded-full bg-slate-200" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-12 rounded bg-slate-200" />
                    <div className="h-5 w-16 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-4 w-36 rounded bg-slate-200" />
                  <div className="h-3.5 w-28 rounded bg-slate-100" />
                </div>
                <div className="flex shrink-0 flex-col items-end space-y-2">
                  <div className="h-5 w-16 rounded bg-slate-200" />
                  <div className="h-5 w-20 rounded-full bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
