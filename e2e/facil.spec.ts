import { expect, test, type Locator, type Page } from "@playwright/test";
import postgres from "postgres";
import { e2eDatabaseUrl } from "./env";
import { boton, entrar, ir, limpiarBase, link, llenarAlta, sembrarPedido, texto } from "./helpers";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async ({ page }) => {
  await limpiarBase(sql);
  await entrar(page);
});

test.afterAll(async () => {
  await sql.end();
});

async function altoMinimo(control: Locator): Promise<void> {
  await expect(control).toBeVisible();
  expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
}

test.describe("H09 pedido guardado", () => {
  test("muestra el número para la bolsa (no el id) y las dos salidas", async ({ page }) => {
    // Un pedido de otro lavadero ocupa el id 1: así id y número no coinciden.
    await sembrarPedido(sql, { usuario: "otro-e2e" });
    await ir(page, "/pedidos/nuevo");
    await llenarAlta(page);
    await altoMinimo(boton(page, "Guardar pedido"));
    await boton(page, "Guardar pedido").click();

    await expect(page).toHaveURL(/\/pedidos\/2\/guardado$/);
    await expect(page.getByRole("heading", { name: "¡Pedido guardado!" })).toBeVisible();
    await expect(texto(page, "Escribí en la bolsa:")).toBeVisible();
    await expect(page.getByTestId("numero-bolsa")).toHaveText(/^\s*1\s*$/);
    await expect(link(page, "Ver el pedido")).toHaveAttribute("href", "/pedidos/2");
    await expect(link(page, "Cargar otro")).toHaveAttribute("href", "/pedidos/nuevo");
    await altoMinimo(link(page, "Ver el pedido"));
    await altoMinimo(link(page, "Cargar otro"));
  });

});

test.describe("H09 teléfono de otra persona", () => {
  const pregunta = "Ese teléfono es de Ana Pérez. ¿Es la misma persona?";

  async function contar(): Promise<{ pedidos: number; clientes: number }> {
    const [fila] = await sql<{ pedidos: number; clientes: number }[]>`
      select (select count(*)::int from pedidos) as pedidos, (select count(*)::int from clientes) as clientes`;
    return { pedidos: fila.pedidos, clientes: fila.clientes };
  }

  async function intentarComoJuan(page: Page): Promise<void> {
    await ir(page, "/pedidos/nuevo");
    await llenarAlta(page, { nombre: "Juan Gómez", total: "6.500" });
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Juan Gómez");
    await boton(page, "Guardar pedido").click();
    await expect(page.getByText(pregunta)).toBeVisible();
  }

  test.beforeEach(async () => {
    await sembrarPedido(sql);
  });

  test("Sí guarda el pedido para ese cliente", async ({ page }) => {
    await intentarComoJuan(page);
    await boton(page, "Sí, es Ana Pérez").click();
    await expect(page).toHaveURL(/\/pedidos\/2\/guardado$/);
    expect(await contar()).toEqual({ pedidos: 2, clientes: 1 });
    const filas = await sql<{ nombre: string; total: number }[]>`
      select c.nombre, p.total from pedidos p join clientes c on c.id = p.cliente_id where p.id = 2`;
    expect(filas).toEqual([{ nombre: "Ana Pérez", total: 6500 }]);
  });

  test("No vuelve al formulario intacto, con foco en el teléfono y sin guardar nada", async ({ page }) => {
    await intentarComoJuan(page);
    await boton(page, "No, cambiar el teléfono").click();

    await expect(page.getByText(pregunta)).toHaveCount(0);
    await expect(page).toHaveURL(/\/pedidos\/nuevo$/);
    await expect(page.getByLabel("Teléfono")).toHaveValue("011 15-2345-6789");
    await expect(page.getByLabel("Teléfono")).toBeFocused();
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Juan Gómez");
    await expect(page.getByLabel("Total")).toHaveValue("6.500");
    expect(await contar()).toEqual({ pedidos: 1, clientes: 1 });
    const [cliente] = await sql<{ nombre: string }[]>`select nombre from clientes`;
    expect(cliente.nombre).toBe("Ana Pérez");
  });

});

test("un pedido de otro lavadero da 404", async ({ page }) => {
  const id = await sembrarPedido(sql, { usuario: "otro-e2e" });
  const respuesta = await page.goto(`/pedidos/${id}`);
  expect(respuesta?.status()).toBe(404);
});
