import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-4">
      <div className="w-full space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          No encontramos esta página.
        </h1>
        <p className="text-base text-neutral-600">
          Puede que el enlace esté mal o que el pedido ya no exista.
        </p>
        <Link
          href="/pedidos"
          className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98]"
        >
          Volver a los pedidos
        </Link>
      </div>
    </main>
  );
}
