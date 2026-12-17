import { expect, test, type Locator } from "@playwright/test";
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
    await expect(link(page, "Ir al inicio")).toHaveAttribute("href", "/pedidos");
    await altoMinimo(link(page, "Ver el pedido"));
    await altoMinimo(link(page, "Ir al inicio"));
  });

});

test.describe("H16 teléfono compartido", () => {
  test.beforeEach(async () => {
    await sembrarPedido(sql);
  });

  test("un pedido de Juan con el teléfono de Ana se guarda a nombre de Juan, sin preguntar", async ({ page }) => {
    await ir(page, "/pedidos/nuevo");
    await llenarAlta(page, { nombre: "Juan Gómez", total: "6.500" });
    await boton(page, "Guardar pedido").click();

    await expect(page).toHaveURL(/\/pedidos\/2\/guardado$/);
    const filas = await sql<{ id: number; nombre: string; telefono: string; total: number }[]>`
      select p.id, c.nombre, c.telefono, p.total
      from pedidos p join clientes c on c.id = p.cliente_id order by p.id`;
    expect(filas).toEqual([
      { id: 1, nombre: "Ana Pérez", telefono: "5491123456789", total: 8000 },
      { id: 2, nombre: "Juan Gómez", telefono: "5491123456789", total: 6500 },
    ]);
  });

  test("escribir el teléfono de un cliente no sugiere ni completa el nombre", async ({ page }) => {
    await ir(page, "/pedidos/nuevo");
    const telefono = page.getByLabel("Teléfono");
    await telefono.fill("011 15-2345-6789");
    await telefono.blur();
    // Da tiempo a que saliera un debounce o una server action, si todavía existieran.
    await page.waitForTimeout(800);
    await page.waitForLoadState("networkidle");

    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("");
    await expect(page.getByText(/Ana Pérez/)).toHaveCount(0);
  });
});

test("un pedido de otro lavadero muestra la pantalla de no encontrado", async ({ page }) => {
  const ajeno = { usuario: "otro-e2e", nombre: "Zulma Ajena", telefono: "5493519876543", total: 73519 };
  const id = await sembrarPedido(sql, ajeno);
  // Sin aseverar el status: con loading.tsx la respuesta se streamea y puede ser 200.
  await ir(page, `/pedidos/${id}`);
  await expect(page.getByText("No encontramos esta página.")).toBeVisible();
  await expect(link(page, "Volver a los pedidos")).toHaveAttribute("href", "/pedidos");
  // Sobre el HTML entero: tampoco puede viajar en el payload de RSC.
  const html = await page.content();
  for (const dato of [ajeno.nombre, ajeno.telefono, String(ajeno.total), "73.519"]) {
    expect(html).not.toContain(dato);
  }
});
