import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <div className="rounded-tarjeta bg-superficie p-6 shadow-tarjeta">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-tinta">
            Ingresar
          </h1>
          <p className="text-sm text-secundario">
            Entrá con tu usuario para ver tus pedidos.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
