import { cerrarSesion } from "./actions";

export function BotonSalir() {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className="rounded-xl border border-neutral-200 px-3 py-1.5 text-sm font-medium text-neutral-600 transition-colors duration-150 ease-out hover:bg-neutral-100 hover:text-neutral-900 active:scale-[0.97]"
      >
        Salir
      </button>
    </form>
  );
}
