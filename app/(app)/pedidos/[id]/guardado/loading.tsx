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
          <div className="mx-auto h-16 w-16 rounded-full bg-neutral-200" />
          <div className="mx-auto h-9 w-52 rounded-lg bg-neutral-200" />
          <div className="space-y-3 rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-8">
            <div className="mx-auto h-5 w-40 rounded bg-neutral-200" />
            <div className="mx-auto h-16 w-28 rounded-xl bg-neutral-200" />
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="h-14 w-full rounded-2xl bg-neutral-200" />
          <div className="h-14 w-full rounded-2xl bg-neutral-200" />
          <div className="h-14 w-full rounded-2xl bg-neutral-200" />
        </div>
      </div>
    </section>
  );
}
