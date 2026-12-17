import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { e2eDatabaseUrl } from "./env";
import {
  boton,
  cancelarPedido,
  cargarPedido,
  elegir,
  entrar,
  esperarPaso,
  esperarTachado,
  filaDePago,
  ir,
  limpiarBase,
  link,
  pagar,
  texto,
  volver,
} from "./helpers";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async () => {
  await limpiarBase(sql);
});

test.afterAll(async () => {
  await sql.end();
});

async function verCaja(
  page: Page,
  esperado: { efectivo: string; transferencia: string; tarjeta: string; cobrado: string },
): Promise<void> {
  await ir(page, "/caja");
  await expect(texto(page, "Te deben en total")).toBeVisible();
  await expect(page.getByText("Por cobrar")).toHaveCount(0);
  const medios: [string, string][] = [
    ["Efectivo", esperado.efectivo],
    ["Transferencia / Mercado Pago", esperado.transferencia],
    ["Tarjeta", esperado.tarjeta],
  ];
  for (const [etiqueta, monto] of medios) {
    const fila = page.locator("dl > div").filter({ has: page.getByText(etiqueta, { exact: true }) });
    await expect(fila.locator("dd")).toHaveText(monto);
  }
  await expect(
    texto(page, "Cobrado").locator("..").getByText(esperado.cobrado, { exact: true }),
  ).toBeVisible();
}

test.describe("pedidos y cobros", () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page);
  });

  test("pedido, seña, aviso por WhatsApp, saldo, entrega y caja por medio", async ({ page }) => {
    await cargarPedido(page, "8.000", { monto: "3.000", medio: "Efectivo", falta: "$5.000" });
    await esperarPaso(page, "Recibido");
    const aviso = link(page, "Avisarle que está lista");
    await expect(aviso).toHaveCount(0);

    await expect(link(page, "Mandarle el comprobante")).toHaveAttribute(
      "href",
      new RegExp(encodeURIComponent("Seña: $3.000").replaceAll("$", "\\$")),
    );

    await boton(page, "Ya está lista").click();
    await esperarPaso(page, "Listo");

    // Antes de entregar: el aviso sólo se muestra con el pedido listo.
    await expect(aviso).toHaveAttribute("href", /^https:\/\/wa\.me\/5491123456789(\?|$)/);
    await expect(aviso).toHaveAttribute("target", "_blank");
    await expect(boton(page, "Entregar")).toHaveCount(0);

    await link(page, "Cobrar $5.000").click();
    await expect(page).toHaveURL(/\/pedidos\/1\/cobrar$/);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("radio", { name: /Pagó todo/ })).toBeChecked();
    for (const medio of ["Efectivo", "Transferencia / Mercado Pago", "Tarjeta"]) {
      await expect(page.getByRole("radio", { name: medio })).not.toBeChecked();
    }
    await elegir(page, "Transferencia / Mercado Pago");
    await boton(page, "Guardar pago").click();
    await expect(page).toHaveURL(/\/pedidos\/1(\?.*)?$/);
    await expect(texto(page, "Está pago")).toBeVisible();
    await expect(page.getByText("Cobraste $5.000 en Transferencia / Mercado Pago")).toBeVisible();

    await boton(page, "Entregar").click();
    await expect(texto(page, "¿Le entregaste la ropa a Ana Pérez?")).toBeVisible();
    await boton(page, "Sí, entregar").click();
    await esperarPaso(page, "Entregado");
    await expect(aviso).toHaveCount(0);

    // El entregado sale de la lista principal y se ve sólo en su filtro.
    await ir(page, "/pedidos");
    const filtros = page.getByRole("navigation", { name: "Filtrar por estado" });
    const pedidoEnLista = page.locator('a[href="/pedidos/1"]');
    await expect(texto(page, "No hay pedidos pendientes.")).toBeVisible();
    await expect(pedidoEnLista).toHaveCount(0);
    await expect(filtros.getByRole("link", { name: /^Pendientes\D*0\D*$/ })).toBeVisible();
    await filtros.getByRole("link", { name: /^Entregado\D*1\D*$/ }).click();
    await expect(page).toHaveURL(/\/pedidos\?estado=entregado$/);
    await expect(pedidoEnLista).toBeVisible();

    await verCaja(page, {
      efectivo: "$3.000",
      transferencia: "$5.000",
      tarjeta: "$0",
      cobrado: "$8.000",
    });
  });

  test("anular un pago lo saca de la caja", async ({ page }) => {
    await cargarPedido(page);
    await pagar(page, "3.000", "Efectivo");
    await pagar(page, "2.000", "Transferencia / Mercado Pago");
    await verCaja(page, {
      efectivo: "$3.000",
      transferencia: "$2.000",
      tarjeta: "$0",
      cobrado: "$5.000",
    });

    await ir(page, "/pedidos/1");
    await link(page, "Ver pagos").click();
    await expect(page).toHaveURL(/\/pedidos\/1\/pagos$/);
    await page.waitForLoadState("networkidle");
    const fila = filaDePago(page, "$3.000 · Efectivo");

    // "Cancelar" cierra la confirmación sin anular.
    await fila.getByRole("button", { name: "Anular", exact: true }).click();
    await fila.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(fila.getByRole("button", { name: "Anular", exact: true })).toBeVisible();

    await fila.getByRole("button", { name: "Anular", exact: true }).click();
    await fila.getByRole("button", { name: "Confirmar", exact: true }).click();
    await esperarTachado(fila, "$3.000 · Efectivo");

    await verCaja(page, {
      efectivo: "$0",
      transferencia: "$2.000",
      tarjeta: "$0",
      cobrado: "$2.000",
    });
  });

  test("un pedido sin pagos se puede cancelar", async ({ page }) => {
    await cargarPedido(page);
    await link(page, "Ver pagos").click();
    await expect(page).toHaveURL(/\/pedidos\/1\/pagos$/);
    await expect(texto(page, "Todavía no pagó nada.")).toBeVisible();
    await volver(page);

    // "No, volver" no cancela nada.
    await cancelarPedido(page).click();
    await boton(page, "No, volver").click();
    await expect(boton(page, "Sí, cancelar")).toHaveCount(0);
    await esperarPaso(page, "Recibido");

    await cancelarPedido(page).click();
    await boton(page, "Sí, cancelar").click();
    await expect(texto(page, "Este pedido se canceló")).toBeVisible();
    await expect(page.getByRole("list", { name: "Pasos", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Cobrar/ })).toHaveCount(0);

    // No se le pueden registrar pagos: la pantalla de cobro devuelve al pedido.
    await page.goto("/pedidos/1/cobrar");
    await expect(page).toHaveURL(/\/pedidos\/1$/);
  });
});

test.describe("sesión", () => {
  test("sin sesión, /pedidos redirige a /login", async ({ page }) => {
    await page.goto("/pedidos");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Ingresar" })).toBeVisible();
  });

  test("Salir cierra la sesión", async ({ page }) => {
    await entrar(page);
    const salir = boton(page, "Salir");
    expect((await salir.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await salir.click();
    await expect(texto(page, "¿Querés cerrar la sesión?")).toBeVisible();
    await boton(page, "Sí, salir").click();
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
});
