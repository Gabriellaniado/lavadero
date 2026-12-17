export default function CajaLoading() {
  return (
    <section role="status" className="space-y-5">
      <span className="sr-only">Cargando...</span>
      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none space-y-5"
      >
        <div className="space-y-2">
          <div className="h-8 w-36 rounded-full bg-burbuja-oscuro/60" />
          <div className="h-4 w-40 rounded-full bg-burbuja-claro" />
        </div>

        <div className="h-20 w-full rounded-tarjeta bg-superficie shadow-suave" />

        <div className="space-y-4">
          <div className="space-y-2 rounded-tarjeta bg-superficie p-5 shadow-tarjeta">
            <div className="h-4 w-20 rounded-full bg-burbuja-claro" />
            <div className="h-9 w-28 rounded-full bg-burbuja-oscuro/60" />
          </div>

          <div className="overflow-hidden rounded-tarjeta bg-superficie shadow-tarjeta">
            <div className="border-b border-tinta/10 px-5 py-3.5">
              <div className="h-5 w-48 rounded-full bg-burbuja-claro" />
            </div>
            <div className="divide-y divide-tinta/10">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-5 py-3.5"
                >
                  <div className="h-4 w-36 rounded-full bg-fondo" />
                  <div className="h-4 w-16 rounded-full bg-burbuja-claro" />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-tarjeta bg-superficie p-5 shadow-tarjeta">
            <div className="h-4 w-32 rounded-full bg-burbuja-claro" />
            <div className="h-8 w-24 rounded-full bg-burbuja-oscuro/60" />
          </div>
        </div>
      </div>
    </section>
  );
}
