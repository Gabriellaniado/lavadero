import { cerrarSesion } from "./actions";

export function BotonSalir() {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className="rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-white/20 active:scale-[0.97]"
      >
        Salir
      </button>
    </form>
  );
}
