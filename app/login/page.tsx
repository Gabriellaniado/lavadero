import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
            Ingresar
          </h1>
          <p className="text-sm text-neutral-600">
            Entrá con tu usuario para ver tus pedidos.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
