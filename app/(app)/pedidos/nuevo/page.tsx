import { requireLavaderoId } from "@/lib/session";
import { FormularioNuevoPedido } from "./FormularioNuevoPedido";

export const dynamic = "force-dynamic";

export default async function NuevoPedidoPage() {
  await requireLavaderoId();

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
        Nuevo pedido
      </h1>
      <FormularioNuevoPedido />
    </section>
  );
}
