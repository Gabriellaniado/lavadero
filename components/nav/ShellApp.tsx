"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const ITEMS = [
  { href: "/pedidos", etiqueta: "Pedidos" },
  { href: "/pedidos/nuevo", etiqueta: "Nuevo" },
  { href: "/caja", etiqueta: "Caja" },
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
      <div className="mx-auto flex min-h-screen max-w-md flex-col bg-fondo">
        <main className="flex-1 p-4">{children}</main>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-fondo">
      <header className="flex items-center justify-between rounded-b-[26px] bg-tinta px-[18px] py-3.5 text-fondo shadow-suave">
        <span className="text-base font-bold tracking-[3px] uppercase text-fondo">
          Lavadero
        </span>
        {botonSalir}
      </header>

      <main className="flex-1 p-4 pb-24">{children}</main>

      <nav
        aria-label="Menú"
        className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md rounded-t-tarjeta bg-superficie shadow-barra"
      >
        <div className="grid grid-cols-3 gap-1.5 p-[9px]">
          {ITEMS.map((item) => {
            const activo = esItemActivo(pathname, item.href);
            const esNuevo = item.href === "/pedidos/nuevo";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={`flex min-h-[54px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-colors duration-150 ease-out active:scale-[0.97] ${
                  esNuevo
                    ? "bg-accion text-white hover:bg-numero"
                    : activo
                      ? "bg-burbuja-claro text-tinta"
                      : "text-tinta hover:bg-fondo"
                }`}
              >
                {esNuevo ? <span aria-hidden="true">+</span> : null}
                <span>{item.etiqueta}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
