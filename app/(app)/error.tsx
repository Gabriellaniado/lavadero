"use client";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="space-y-4 rounded-tarjeta border border-deuda/25 bg-superficie p-6 text-tinta shadow-tarjeta"
    >
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold tracking-tight text-deuda">
          Algo salió mal
        </h1>
        <p className="text-base text-secundario">
          No se pudo completar la operación. Probá de nuevo.
        </p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-accion px-5 py-3 text-base font-bold text-white shadow-suave transition-[transform,background-color] duration-150 ease-out hover:bg-numero active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accion motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        Reintentar
      </button>
    </div>
  );
}
