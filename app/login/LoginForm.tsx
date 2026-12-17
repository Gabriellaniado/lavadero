"use client";

import { useActionState } from "react";
import { iniciarSesion } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(iniciarSesion, null);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="usuario"
          className="block text-sm font-semibold text-tinta"
        >
          Usuario
        </label>
        <input
          id="usuario"
          name="usuario"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          required
          className="min-h-[52px] w-full rounded-full border border-tinta/15 bg-superficie px-5 py-3 text-base text-tinta placeholder:text-secundario focus:border-accion focus:ring-2 focus:ring-accion/20 focus:outline-none"
          placeholder="Tu usuario"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-semibold text-tinta"
        >
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="min-h-[52px] w-full rounded-full border border-tinta/15 bg-superficie px-5 py-3 text-base text-tinta placeholder:text-secundario focus:border-accion focus:ring-2 focus:ring-accion/20 focus:outline-none"
          placeholder="Tu contraseña"
        />
      </div>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-deuda/25 bg-deuda/10 px-4 py-3 text-sm font-medium text-deuda"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-[52px] w-full rounded-full bg-accion px-5 py-3 text-base font-bold text-white shadow-suave transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
