import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { assertE2e, e2eDatabaseUrl } from "./env";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async () => {
  const [fila] = await sql<{ nombre: string }[]>`select current_database() as nombre`;
  assertE2e(fila?.nombre ?? "");
  await sql`TRUNCATE pagos, pedidos, clientes RESTART IDENTITY`;
});

test.afterAll(async () => {
  await sql.end();
});

const estado = (page: Page) => page.getByRole("region", { name: "Estado", exact: true });
const pagos = (page: Page) => page.getByRole("region", { name: "Pagos", exact: true });
const saldo = (page: Page) =>
  pagos(page)
    .locator("dl > div")
    .filter({ has: page.getByText("Saldo", { exact: true }) })
    .locator("dd");

// Los controles son client components: antes de interactuar hay que esperar la hidratación.
async function ir(page: Page, ruta: string): Promise<void> {
  await page.goto(ruta);
  await page.waitForLoadState("networkidle");
}

async function entrar(page: Page): Promise<void> {
  await ir(page, "/login");
  await page.getByLabel("Usuario").fill("demo");
  await page.getByLabel("Contraseña").fill("demo");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/pedidos$/);
  await page.waitForLoadState("networkidle");
}

async function cargarPedido(page: Page, total = "8.000"): Promise<void> {
  await ir(page, "/pedidos/nuevo");
  await page.getByLabel("Teléfono").fill("011 15-2345-6789");
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Pérez");
  await page.getByLabel("Total ($)").fill(total);
  await page.getByRole("button", { name: "Guardar pedido" }).click();
  await expect(page).toHaveURL(/\/pedidos\/1$/);
  await expect(page.getByText(`Total: $${total}`)).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function pagar(page: Page, monto: string, medio: string, enHistorial: string): Promise<void> {
  await pagos(page).getByLabel("Monto ($)").fill(monto);
  await pagos(page).getByLabel("Medio de pago").selectOption({ label: medio });
  await pagos(page).getByRole("button", { name: "Registrar pago" }).click();
  await expect(pagos(page).getByRole("listitem").filter({ hasText: enHistorial })).toBeVisible();
}

async function anular(page: Page, enHistorial: string): Promise<void> {
  const fila = pagos(page).getByRole("listitem").filter({ hasText: enHistorial });
  await fila.getByRole("button", { name: "Anular", exact: true }).click();
  await fila.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(fila.getByText(/Anulado el/)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test.describe("1. cancelar con pagos vigentes", () => {
  test("Cancelar está deshabilitado con su motivo y se habilita al anular el pago", async ({ page }) => {
    await cargarPedido(page);
    await pagar(page, "3.000", "Efectivo", "$3.000 · Efectivo");

    const cancelar = estado(page).getByRole("button", { name: "Cancelar", exact: true });
    await expect(cancelar).toBeDisabled();
    await expect(estado(page).getByText(/pago/i)).toBeVisible();

    await anular(page, "$3.000 · Efectivo");

    await expect(cancelar).toBeEnabled();
    await expect(estado(page).getByText(/pago/i)).toHaveCount(0);
    await expect(estado(page).getByRole("alert")).toHaveCount(0);
  });

  test("un error anterior de cancelación no queda visible tras anular los pagos", async ({ page }) => {
    await cargarPedido(page);
    await estado(page).getByRole("button", { name: "Cancelar", exact: true }).click();

    const otra = await page.context().newPage();
    await ir(otra, "/pedidos/1");
    await pagar(otra, "3.000", "Efectivo", "$3.000 · Efectivo");
    await otra.close();

    await estado(page).getByRole("button", { name: "Sí, cancelar", exact: true }).click();
    await expect(estado(page).getByRole("alert")).toContainText(/pagos? vigentes?/i);

    // Un pago propio revalida la pantalla sin recargarla: el estado de cliente (el error) sobrevive.
    await pagar(page, "2.000", "Transferencia", "$2.000 · Transferencia");
    const cancelar = estado(page).getByRole("button", { name: "Cancelar", exact: true });
    await expect(cancelar).toBeDisabled();

    await anular(page, "$3.000 · Efectivo");
    await anular(page, "$2.000 · Transferencia");

    await expect(cancelar).toBeEnabled();
    await expect(estado(page).getByRole("alert")).toHaveCount(0);
    await expect(estado(page).getByText(/pago/i)).toHaveCount(0);
  });
});

test.describe("2. pantalla vieja", () => {
  test("Entregar con un pago anulado en otra pestaña muestra el error y el saldo actual", async ({ page }) => {
    await cargarPedido(page);
    await pagar(page, "8.000", "Efectivo", "$8.000 · Efectivo");
    await expect(pagos(page).getByText("Pedido saldado.")).toBeVisible();

    await estado(page).getByRole("button", { name: "Marcar listo", exact: true }).click();
    await expect(estado(page).getByText("Listo", { exact: true })).toBeVisible();
    const entregar = estado(page).getByRole("button", { name: "Entregar", exact: true });
    await expect(entregar).toBeEnabled();

    const otra = await page.context().newPage();
    await ir(otra, "/pedidos/1");
    await anular(otra, "$8.000 · Efectivo");
    await otra.close();

    await page.bringToFront();
    await entregar.click();

    await expect(estado(page).getByRole("alert")).toContainText(/saldo pendiente/i);
    await expect(saldo(page)).toHaveText("$8.000");
    await expect(pagos(page).getByText("Pedido saldado.")).toHaveCount(0);
    await expect(entregar).toBeDisabled();
  });
});

test.describe("3. monto con signo pesos", () => {
  test('el formulario de pago acepta "$5.000" como 5000', async ({ page }) => {
    await cargarPedido(page);
    await pagar(page, "$5.000", "Efectivo", "$5.000 · Efectivo");
    await expect(saldo(page)).toHaveText("$3.000");
  });
});

test.describe("4. motivo de Entregar", () => {
  test("muestra el saldo faltante con punto de miles", async ({ page }) => {
    await cargarPedido(page, "30.000");
    await pagar(page, "5.000", "Efectivo", "$5.000 · Efectivo");

    await estado(page).getByRole("button", { name: "Marcar listo", exact: true }).click();
    await expect(estado(page).getByText("Listo", { exact: true })).toBeVisible();

    await expect(estado(page).getByRole("button", { name: "Entregar", exact: true })).toBeDisabled();
    await expect(estado(page).getByText(/falta cobrar \$?25\.000/)).toBeVisible();
  });
});

test.describe("5. falla de red", () => {
  test("si la request de registrar pago falla, se avisa sin romper la pantalla", async ({ page }) => {
    await cargarPedido(page);

    // Después de cargar el pedido: crearlo también es un POST de server action.
    let abortadas = 0;
    await page.route("**/*", (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      abortadas++;
      return route.abort();
    });

    await pagos(page).getByLabel("Monto ($)").fill("3.000");
    await pagos(page).getByLabel("Medio de pago").selectOption({ label: "Efectivo" });
    await pagos(page).getByRole("button", { name: "Registrar pago" }).click();

    await expect.poll(() => abortadas).toBeGreaterThan(0);
    // Primero la espera positiva: un count 0 antes pasaría antes de que se dibuje el error.
    await expect(
      page.getByText(/No se pudo confirmar; revisá el historial antes de reintentar/),
    ).toBeVisible();
    await expect(page.getByText(/Application error/)).toHaveCount(0);
  });
});
