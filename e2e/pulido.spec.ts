import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { e2eDatabaseUrl } from "./env";
import {
  anular,
  boton,
  cancelarPedido,
  cargarPedido,
  elegir,
  entrar,
  esperarPaso,
  falta,
  ir,
  limpiarBase,
  link,
  mensaje,
  pagar,
  texto,
  volver,
} from "./helpers";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async ({ page }) => {
  await limpiarBase(sql);
  await entrar(page);
});

test.afterAll(async () => {
  await sql.end();
});

test.describe("1. cancelar con pagos vigentes", () => {
  test("Cancelar pedido no está con pagos vigentes y vuelve al anular el pago", async ({ page }) => {
    await cargarPedido(page);
    await expect(cancelarPedido(page)).toBeVisible();

    await pagar(page, "3.000", "Efectivo");
    await expect(link(page, "Ver pagos")).toBeVisible();
    await expect(cancelarPedido(page)).toHaveCount(0);
    await expect(page.getByText(/No se puede cancelar/)).toHaveCount(0);

    await anular(page, "$3.000 · Efectivo");
    await volver(page);

    await expect(cancelarPedido(page)).toBeVisible();
    await expect(mensaje(page, /pagos? vigentes?/i)).toHaveCount(0);
  });

  test("un error anterior de cancelación no queda visible tras anular los pagos", async ({ page }) => {
    await cargarPedido(page);
    await cancelarPedido(page).click();
    await expect(boton(page, "Sí, cancelar")).toBeVisible();

    const otra = await page.context().newPage();
    await pagar(otra, "3.000", "Efectivo");
    await otra.close();

    await page.bringToFront();
    await boton(page, "Sí, cancelar").click();
    // El error se ve y la pantalla se refresca con el pago hecho en la otra pestaña.
    await expect(mensaje(page, /pagos? vigentes?/i)).toBeVisible();
    await falta(page, "$5.000");
    await expect(cancelarPedido(page)).toHaveCount(0);
    await esperarPaso(page, "Llegó");

    // Navegación de cliente, sin recargar: el estado de cliente (el error) podría sobrevivir.
    await link(page, "Ver pagos").click();
    await expect(page).toHaveURL(/\/pedidos\/1\/pagos$/);
    await page.waitForLoadState("networkidle");
    const fila = page.getByRole("listitem").filter({ hasText: "$3.000 · Efectivo" });
    await fila.getByRole("button", { name: "Anular", exact: true }).click();
    await fila.getByRole("button", { name: "Confirmar", exact: true }).click();
    await expect(fila.getByRole("button", { name: "Anular", exact: true })).toHaveCount(0);
    await volver(page);

    await expect(cancelarPedido(page)).toBeVisible();
    await expect(mensaje(page, /pagos? vigentes?/i)).toHaveCount(0);
  });
});

test.describe("2. pantalla vieja", () => {
  test("Entregar con un pago anulado en otra pestaña muestra el error y el saldo actual", async ({ page }) => {
    await cargarPedido(page);
    await pagar(page, "8.000", "Efectivo");
    await expect(texto(page, "Está pago")).toBeVisible();

    await boton(page, "Ya está lista").click();
    await esperarPaso(page, "Lista");
    await expect(boton(page, "Entregar")).toBeVisible();

    const otra = await page.context().newPage();
    await anular(otra, "$8.000 · Efectivo");
    await otra.close();

    await page.bringToFront();
    await boton(page, "Entregar").click();

    await expect(mensaje(page, /saldo pendiente/i)).toBeVisible();
    await falta(page, "$8.000");
    await expect(link(page, "Cobrar $8.000")).toBeVisible();
    await expect(texto(page, "Está pago")).toHaveCount(0);
    await expect(boton(page, "Entregar")).toHaveCount(0);
    await esperarPaso(page, "Lista");
  });
});

test.describe("3. monto escrito", () => {
  for (const escrito of ["5.000", "$5.000"]) {
    test(`"¿Cuánto pagó?" acepta "${escrito}" como 5000`, async ({ page }) => {
      await cargarPedido(page);
      await pagar(page, escrito, "Efectivo");
      await falta(page, "$3.000");

      await ir(page, "/pedidos/1/pagos");
      await expect(page.getByRole("listitem").filter({ hasText: "$5.000 · Efectivo" })).toBeVisible();
    });
  }
});

test.describe("4. listo con saldo", () => {
  test("no está Entregar; el botón grande dice cuánto cobrar, con punto de miles", async ({ page }) => {
    await cargarPedido(page, "30.000");
    await pagar(page, "5.000", "Efectivo");

    await boton(page, "Ya está lista").click();
    await esperarPaso(page, "Lista");

    await expect(link(page, "Cobrar $25.000")).toBeVisible();
    await expect(boton(page, "Entregar")).toHaveCount(0);
  });
});

test.describe("5. falla de red", () => {
  test("si la request de guardar el pago falla, se avisa sin romper la pantalla", async ({ page }) => {
    await cargarPedido(page);
    await ir(page, "/pedidos/1/cobrar");
    await elegir(page, "Pagó una parte");
    await page.getByLabel("¿Cuánto pagó?").fill("3.000");

    // Después de cargar el pedido: crearlo también es un POST de server action.
    let abortadas = 0;
    await page.route("**/*", (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      abortadas++;
      return route.abort();
    });

    await boton(page, "Guardar pago").click();

    await expect.poll(() => abortadas).toBeGreaterThan(0);
    // Primero la espera positiva: un count 0 antes pasaría antes de que se dibuje el error.
    await expect(
      page.getByText(/No se pudo confirmar; revisá el historial antes de reintentar/),
    ).toBeVisible();
    await expect(page.getByText(/Application error/)).toHaveCount(0);
  });
});
