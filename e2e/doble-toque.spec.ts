import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { e2eDatabaseUrl } from "./env";
import { boton, elegir, entrar, ir, limpiarBase, mensaje, sembrarPedido } from "./helpers";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async ({ page }) => {
  await limpiarBase(sql);
  await entrar(page);
});

test.afterAll(async () => {
  await sql.end();
});

function contarAcciones(page: Page): () => number {
  let total = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) total++;
  });
  return () => total;
}

// Los dos toques van en la misma tarea: React todavía no pintó el `disabled` del primero.
// Dos click() de Playwright serían tareas distintas y el botón llegaría deshabilitado al segundo.
async function dobleToque(page: Page, nombre: string): Promise<void> {
  const guardar = boton(page, nombre);
  await expect(guardar).toBeEnabled();
  await guardar.evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
}

// El segundo POST se encola detrás del primero y puede salir después de que cambió la URL.
async function dejarAsentar(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await page.waitForLoadState("networkidle");
}

test("dos toques en Guardar pago registran un solo pago, también al reintentar tras un error", async ({ page }) => {
  const id = await sembrarPedido(sql);
  await ir(page, `/pedidos/${id}/cobrar`);
  await elegir(page, "Pagó una parte");
  await elegir(page, "Efectivo");

  await page.getByLabel("¿Cuánto pagó?").fill("9.000");
  await boton(page, "Guardar pago").click();
  await expect(mensaje(page, /El monto supera el saldo pendiente/)).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByLabel("¿Cuánto pagó?").fill("3.000");
  const acciones = contarAcciones(page);
  await dobleToque(page, "Guardar pago");

  await expect(page).toHaveURL(new RegExp(`/pedidos/${id}$`));
  await dejarAsentar(page);

  expect(acciones()).toBe(1);
  const pagos = await sql<{ monto: number }[]>`select monto from pagos where pedido_id = ${id}`;
  expect(pagos).toEqual([{ monto: 3000 }]);
});

test("dos toques en Guardar pedido crean un solo pedido, también al reintentar tras un error", async ({ page }) => {
  await ir(page, "/pedidos/nuevo");
  // Sin teléfono: la búsqueda de cliente también es una server action y ensuciaría la cuenta de POST.
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Pérez");
  await page.getByLabel("Total").fill("abc");
  const primera = page.waitForResponse(
    (r) => r.request().method() === "POST" && !!r.request().headers()["next-action"],
  );
  await boton(page, "Guardar pedido").click();
  await primera;
  await expect(page.locator('form [role="alert"]')).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByLabel("Total").fill("8.000");
  const acciones = contarAcciones(page);
  await dobleToque(page, "Guardar pedido");

  await expect(page).toHaveURL(/\/pedidos\/1\/guardado$/);
  await dejarAsentar(page);

  expect(acciones()).toBe(1);
  const [fila] = await sql<{ pedidos: number }[]>`select count(*)::int as pedidos from pedidos`;
  expect(fila.pedidos).toBe(1);
});
