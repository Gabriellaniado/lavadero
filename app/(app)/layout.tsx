import Link from "next/link";
import type { ReactNode } from "react";
import { BotonSalir } from "@/components/salir/BotonSalir";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
        <nav aria-label="Principal" className="flex items-center gap-4 text-sm font-medium">
          <Link href="/pedidos" className="hover:underline">
            Pedidos
          </Link>
          <Link href="/pedidos/nuevo" className="hover:underline">
            Nuevo
          </Link>
          <Link href="/caja" className="hover:underline">
            Caja
          </Link>
        </nav>
        <BotonSalir />
      </header>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
