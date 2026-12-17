import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-4">
      <div className="w-full space-y-5 rounded-tarjeta bg-superficie p-6 text-center shadow-tarjeta">
        <h1 className="text-2xl font-bold tracking-tight text-tinta">
          No encontramos esta página.
        </h1>
        <p className="text-base text-secundario">
          Puede que el enlace esté mal o que el pedido ya no exista.
        </p>
        <Link
          href="/pedidos"
          className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-accion px-5 py-3.5 text-lg font-bold text-white shadow-suave transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98]"
        >
          Volver a los pedidos
        </Link>
      </div>
    </main>
  );
}
