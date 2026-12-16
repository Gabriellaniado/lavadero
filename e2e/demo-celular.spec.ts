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

async function cargarPedido(page: Page): Promise<void> {
  await ir(page, "/pedidos/nuevo");
  await page.getByLabel("Teléfono").fill("011 15-2345-6789");
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Pérez");
  await page.getByLabel("Total ($)").fill("8.000");
  await page.getByRole("button", { name: "Guardar pedido" }).click();
  await expect(page).toHaveURL(/\/pedidos\/1$/);
  await expect(page.getByRole("heading", { name: "Pedido #1" })).toBeVisible();
  await expect(page.getByText("Total: $8.000")).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function pagar(page: Page, monto: string, medio: string, enHistorial: string): Promise<void> {
  await pagos(page).getByLabel("Monto ($)").fill(monto);
  await pagos(page).getByLabel("Medio de pago").selectOption({ label: medio });
  await pagos(page).getByRole("button", { name: "Registrar pago" }).click();
  await expect(pagos(page).getByRole("listitem").filter({ hasText: enHistorial })).toBeVisible();
}

async function verCaja(
  page: Page,
  esperado: { efectivo: string; transferencia: string; mercadoPago: string; tarjeta: string; cobrado: string },
): Promise<void> {
  await ir(page, "/caja");
  const medios: [string, string][] = [
    ["Efectivo", esperado.efectivo],
    ["Transferencia", esperado.transferencia],
    ["Mercado Pago", esperado.mercadoPago],
    ["Tarjeta", esperado.tarjeta],
  ];
  for (const [etiqueta, monto] of medios) {
    const fila = page
      .locator("dl > div")
      .filter({ has: page.getByText(etiqueta, { exact: true }) });
    await expect(fila.locator("dd")).toHaveText(monto);
  }
  await expect(
    page.getByText("Cobrado", { exact: true }).locator("..").getByText(esperado.cobrado, { exact: true }),
  ).toBeVisible();
}

test.describe("pedidos y cobros", () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page);
    await cargarPedido(page);
  });

  test("pedido, seña, aviso por WhatsApp, saldo, entrega y caja por medio", async ({ page }) => {
    await expect(estado(page).getByText("Recibido", { exact: true })).toBeVisible();

    await pagar(page, "3.000", "Efectivo", "$3.000 · Efectivo");
    await expect(pagos(page).getByText("$5.000", { exact: true })).toBeVisible();

    await estado(page).getByRole("button", { name: "Marcar listo", exact: true }).click();
    await expect(estado(page).getByText("Listo", { exact: true })).toBeVisible();

    // Antes de entregar: el aviso sólo se muestra con el pedido listo.
    await expect(page.getByRole("link", { name: "Avisar por WhatsApp" })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/5491123456789(\?|$)/,
    );
    const entregar = estado(page).getByRole("button", { name: "Entregar", exact: true });
    await expect(entregar).toBeDisabled();
    await expect(estado(page).getByText(/No se puede entregar porque falta cobrar/)).toBeVisible();

    await pagar(page, "5.000", "Mercado Pago", "$5.000 · Mercado Pago");
    await expect(pagos(page).getByText("Pedido saldado.")).toBeVisible();

    await expect(entregar).toBeEnabled();
    await entregar.click();
    await expect(estado(page).getByText("Entregado", { exact: true })).toBeVisible();

    await verCaja(page, {
      efectivo: "$3.000",
      transferencia: "$0",
      mercadoPago: "$5.000",
      tarjeta: "$0",
      cobrado: "$8.000",
    });
  });

  test("anular un pago lo saca de la caja", async ({ page }) => {
    await pagar(page, "3.000", "Efectivo", "$3.000 · Efectivo");
    await pagar(page, "2.000", "Transferencia", "$2.000 · Transferencia");
    await verCaja(page, {
      efectivo: "$3.000",
      transferencia: "$2.000",
      mercadoPago: "$0",
      tarjeta: "$0",
      cobrado: "$5.000",
    });

    await ir(page, "/pedidos/1");
    const fila = pagos(page).getByRole("listitem").filter({ hasText: "$3.000 · Efectivo" });

    // "Cancelar" cierra la confirmación sin anular.
    await fila.getByRole("button", { name: "Anular", exact: true }).click();
    await fila.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(fila.getByRole("button", { name: "Anular", exact: true })).toBeVisible();
    await expect(fila.getByText(/Anulado el/)).toHaveCount(0);

    await fila.getByRole("button", { name: "Anular", exact: true }).click();
    await fila.getByRole("button", { name: "Confirmar", exact: true }).click();
    await expect(fila.getByText(/Anulado el/)).toBeVisible();
    await expect(fila.getByRole("button", { name: "Anular", exact: true })).toHaveCount(0);

    await verCaja(page, {
      efectivo: "$0",
      transferencia: "$2.000",
      mercadoPago: "$0",
      tarjeta: "$0",
      cobrado: "$2.000",
    });
  });

  test("un pedido sin pagos se puede cancelar", async ({ page }) => {
    await expect(pagos(page).getByText("Todavía no hay pagos registrados.")).toBeVisible();

    // "No, volver" no cancela nada.
    await estado(page).getByRole("button", { name: "Cancelar", exact: true }).click();
    await estado(page).getByRole("button", { name: "No, volver", exact: true }).click();
    await expect(estado(page).getByText("Recibido", { exact: true })).toBeVisible();

    await estado(page).getByRole("button", { name: "Cancelar", exact: true }).click();
    await estado(page).getByRole("button", { name: "Sí, cancelar", exact: true }).click();
    await expect(estado(page).getByText("Cancelado", { exact: true })).toBeVisible();
    await expect(
      pagos(page).getByText("El pedido está cancelado; no se pueden registrar pagos."),
    ).toBeVisible();
  });
});

test.describe("sesión", () => {
  for (const ruta of ["/", "/pedidos", "/pedidos/nuevo", "/pedidos/1", "/caja"]) {
    test(`sin sesión, ${ruta} redirige a /login`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("button", { name: "Ingresar" })).toBeVisible();
    });
  }

  test("Salir cierra la sesión", async ({ page }) => {
    await entrar(page);
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page).toHaveURL(/\/login$/);

    for (const ruta of ["/pedidos", "/caja"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});

test.describe("manifest", () => {
  type Manifest = {
    name?: string;
    display?: string;
    icons?: { src: string; sizes?: string }[];
  };

  test("se sirve sin sesión, con nombre, íconos de 192 y 512 y display standalone", async ({ request }) => {
    const respuesta = await request.get("/manifest.webmanifest", { maxRedirects: 0 });
    expect(respuesta.status()).toBe(200);

    const manifest = (await respuesta.json()) as Manifest;
    expect(manifest.name?.trim()).toBeTruthy();
    expect(manifest.display).toBe("standalone");

    for (const lado of ["192x192", "512x512"]) {
      const icono = manifest.icons?.find((i) => i.sizes?.split(/\s+/).includes(lado));
      expect(icono, `falta un ícono de ${lado}`).toBeDefined();
      if (!icono) continue;
      const url = new URL(icono.src, respuesta.url()).toString();
      const imagen = await request.get(url, { maxRedirects: 0 });
      expect(imagen.status(), `ícono ${icono.src}`).toBe(200);
      expect(imagen.headers()["content-type"], `ícono ${icono.src}`).toMatch(/^image\//);
    }
  });

  test("la página enlaza el manifest", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest\.webmanifest/);
  });
});
