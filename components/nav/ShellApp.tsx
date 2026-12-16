"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const ITEMS = [
  { href: "/pedidos", etiqueta: "Pedidos", emoji: "🧺" },
  { href: "/pedidos/nuevo", etiqueta: "Nuevo", emoji: "➕" },
  { href: "/caja", etiqueta: "Caja", emoji: "💵" },
] as const;

function esRutaDePedido(pathname: string): boolean {
  return /^\/pedidos\/(?!nuevo(?:\/|$))[^/]+/.test(pathname);
}

function esItemActivo(pathname: string, href: string): boolean {
  if (href === "/pedidos") {
    return pathname === "/pedidos";
  }
  if (href === "/pedidos/nuevo") {
    return pathname === "/pedidos/nuevo";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

type Props = {
  botonSalir: ReactNode;
  children: ReactNode;
};

export function ShellApp({ botonSalir, children }: Props) {
  const pathname = usePathname();
  const ocultarChrome = esRutaDePedido(pathname);

  if (ocultarChrome) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white shadow-sm">
        <main className="flex-1 p-4">{children}</main>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-2.5">
        <span className="text-base font-bold tracking-tight text-neutral-900">
          Lavadero
        </span>
        {botonSalir}
      </header>

      <main className="flex-1 p-4 pb-24">{children}</main>

      <nav
        aria-label="Menú"
        className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md border-t border-neutral-200 bg-white/95 backdrop-blur-sm"
      >
        <div className="grid grid-cols-3 gap-1 px-2 py-1.5">
          {ITEMS.map((item) => {
            const activo = esItemActivo(pathname, item.href);
            const esNuevo = item.href === "/pedidos/nuevo";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-sm font-semibold transition-colors duration-150 ease-out active:scale-[0.97] ${
                  esNuevo
                    ? "bg-sky-700 text-white hover:bg-sky-800"
                    : activo
                      ? "bg-sky-50 text-sky-700"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }`}
              >
                <span aria-hidden="true" className="text-xl leading-none">
                  {item.emoji}
                </span>
                <span>{item.etiqueta}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
