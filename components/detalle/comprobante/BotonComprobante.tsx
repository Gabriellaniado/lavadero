"use client";

import { useRouter } from "next/navigation";

type Props = {
  href: string | null;
  numero: number;
  variante?: "boton" | "link";
};

const CLASE_BOTON =
  "flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full bg-whatsapp px-5 py-3.5 text-lg font-bold text-white shadow-suave transition-[transform,background-color] duration-150 ease-out hover:bg-whatsapp/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp motion-reduce:transition-none motion-reduce:active:scale-100";

const CLASE_LINK =
  "mx-auto flex min-h-[44px] w-fit items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-secundario underline decoration-secundario/40 underline-offset-4 transition-colors duration-150 hover:text-tinta hover:decoration-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accion motion-reduce:transition-none";

export function BotonComprobante({ href, numero, variante = "boton" }: Props) {
  const router = useRouter();

  if (!href) {
    return (
      <p className="rounded-tarjeta bg-superficie px-4 py-3 text-center text-sm text-secundario shadow-suave">
        Sin teléfono: anotale el #{numero} en un papelito para que retire.
      </p>
    );
  }

  const esBoton = variante === "boton";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-variante={variante}
      onClick={() => router.push("/pedidos")}
      className={esBoton ? CLASE_BOTON : CLASE_LINK}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        className={
          esBoton
            ? "h-[26px] w-[26px] shrink-0 text-white"
            : "h-4 w-4 shrink-0"
        }
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.26.86 5.82 2.42a8.22 8.22 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c.01-4.54 3.7-8.24 8.26-8.24Zm-3.37 4.02c-.18 0-.47.07-.72.34-.25.27-.95.93-.95 2.27s.97 2.63 1.11 2.81c.14.18 1.91 2.92 4.63 4.09.65.28 1.15.45 1.54.57.65.21 1.24.18 1.71.11.52-.08 1.61-.66 1.84-1.29.23-.64.23-1.18.16-1.29-.07-.11-.25-.18-.52-.32-.27-.14-1.61-.79-1.86-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.15-.42-2.19-1.35-.81-.72-1.36-1.62-1.52-1.89-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.02-.22-.53-.45-.46-.61-.47h-.52Z" />
      </svg>
      <span>Mandarle el comprobante</span>
    </a>
  );
}
