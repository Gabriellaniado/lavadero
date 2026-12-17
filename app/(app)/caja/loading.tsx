export default function CajaLoading() {
  return (
    <section role="status" className="space-y-5">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-5"
      >
        <div className="space-y-2">
          <div className="h-8 w-36 rounded-lg bg-neutral-200" />
          <div className="h-4 w-40 rounded bg-neutral-200" />
        </div>

        <div className="h-12 w-full rounded-xl bg-neutral-200" />

        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="space-y-2 rounded-2xl border border-neutral-200 bg-white p-4"
            >
              <div className="h-4 w-20 rounded bg-neutral-200" />
              <div className="h-8 w-24 rounded bg-neutral-200" />
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="border-b border-neutral-200 px-4 py-3.5">
            <div className="h-5 w-48 rounded bg-neutral-200" />
          </div>
          <div className="divide-y divide-neutral-200">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between px-4 py-3.5"
              >
                <div className="h-4 w-36 rounded bg-neutral-200" />
                <div className="h-4 w-16 rounded bg-neutral-200" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
