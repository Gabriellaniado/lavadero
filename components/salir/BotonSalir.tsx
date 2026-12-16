import { cerrarSesion } from "./actions";

export function BotonSalir() {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 active:bg-neutral-200"
      >
        Salir
      </button>
    </form>
  );
}
