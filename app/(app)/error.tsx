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
      className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-950"
    >
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold tracking-tight">Algo salió mal</h1>
        <p className="text-base text-red-900">
          No se pudo completar la operación. Probá de nuevo.
        </p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3 text-base font-semibold text-white shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        Reintentar
      </button>
    </div>
  );
}
