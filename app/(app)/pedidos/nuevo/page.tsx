import { requireLavaderoId } from "@/lib/session";
import { FormularioNuevoPedido } from "./FormularioNuevoPedido";

export const dynamic = "force-dynamic";

export default async function NuevoPedidoPage() {
  await requireLavaderoId();

  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">Nuevo pedido</h1>
      <FormularioNuevoPedido />
    </section>
  );
}
