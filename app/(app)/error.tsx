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
      className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
    >
      <h1 className="text-base font-semibold">Ocurrió un error inesperado</h1>
      <p>No se pudo completar la operación. Intentá nuevamente.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
      >
        Reintentar
      </button>
    </div>
  );
}
