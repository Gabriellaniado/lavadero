import { expect, type Locator, type Page } from "@playwright/test";
import type { Sql } from "postgres";
import type { Estado, Medio } from "../db/schema";
import { assertE2e } from "./env";

// El cliente de postgres lo crea y lo cierra cada spec: este módulo se comparte entre archivos.
export async function limpiarBase(sql: Sql): Promise<void> {
  const [fila] = await sql<{ nombre: string }[]>`select current_database() as nombre`;
  assertE2e(fila?.nombre ?? "");
  await sql`TRUNCATE pagos, pedidos, clientes, sesiones, intentos_login RESTART IDENTITY`;
}

type Semilla = {
  usuario?: string;
  nombre?: string;
  telefono?: string | null;
  numero?: number;
  total?: number;
  estado?: Estado;
  pagado?: number;
  medio?: Medio;
};

export async function sembrarPedido(sql: Sql, s: Semilla = {}): Promise<number> {
  const usuario = s.usuario ?? "demo";
  if (usuario !== "demo") {
    await sql`
      insert into lavaderos (nombre, usuario, password_hash) values ('Otro lavadero', ${usuario}, 'sin-acceso')
      on conflict (usuario) do nothing`;
  }
  const [lavadero] = await sql<{ id: number }[]>`select id from lavaderos where usuario = ${usuario}`;
  const telefono = s.telefono === undefined ? "5491123456789" : s.telefono;
  const [cliente] = await sql<{ id: number }[]>`
    insert into clientes (lavadero_id, nombre, telefono)
    values (${lavadero.id}, ${s.nombre ?? "Ana Pérez"}, ${telefono}) returning id`;
  const [pedido] = await sql<{ id: number }[]>`
    insert into pedidos (lavadero_id, cliente_id, numero, total, estado)
    values (${lavadero.id}, ${cliente.id}, ${s.numero ?? 1}, ${s.total ?? 8000}, ${s.estado ?? "recibido"})
    returning id`;
  if (s.pagado) {
    await sql`
      insert into pagos (lavadero_id, pedido_id, monto, medio)
      values (${lavadero.id}, ${pedido.id}, ${s.pagado}, ${s.medio ?? "efectivo"})`;
  }
  return pedido.id;
}

// Los controles son client components: antes de interactuar hay que esperar la hidratación.
export async function ir(page: Page, ruta: string): Promise<void> {
  await page.goto(ruta);
  await page.waitForLoadState("networkidle");
}

export async function entrar(page: Page): Promise<void> {
  await ir(page, "/login");
  await page.getByLabel("Usuario").fill("demo");
  await page.getByLabel("Contraseña").fill("demo");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/pedidos$/);
  await page.waitForLoadState("networkidle");
}

export const boton = (page: Page, name: string | RegExp): Locator =>
  page.getByRole("button", { name, exact: true });
export const link = (page: Page, name: string | RegExp): Locator =>
  page.getByRole("link", { name, exact: true });
export const texto = (page: Page, t: string): Locator => page.getByText(t, { exact: true });

// first(): el mismo monto puede repetirse en el botón "Cobrar $X" o en el total.
export async function falta(page: Page, monto: string): Promise<void> {
  await expect(texto(page, "Falta cobrar")).toBeVisible();
  await expect(page.getByText(monto, { exact: true }).first()).toBeVisible();
}

// "Cancelar pedido" es un link chico que dispara una acción: se acepta cualquiera de los dos roles.
export const cancelarPedido = (page: Page): Locator =>
  link(page, "Cancelar pedido").or(boton(page, "Cancelar pedido"));

// Filtrado por texto: Next agrega su propio role=alert (el anunciador de rutas).
export const mensaje = (page: Page, t: RegExp): Locator => page.getByText(t);

export async function esperarPaso(page: Page, paso: string): Promise<void> {
  const actual = page.getByRole("list", { name: "Pasos", exact: true }).locator('[aria-current="step"]');
  await expect(actual).toHaveCount(1);
  await expect(actual).toContainText(paso);
}

export async function volver(page: Page, id = 1): Promise<void> {
  const enlace = page.getByRole("link", { name: "Volver" });
  await expect(enlace).toHaveAttribute("href", `/pedidos/${id}`);
  await enlace.click();
  await expect(page).toHaveURL(new RegExp(`/pedidos/${id}$`));
  await page.waitForLoadState("networkidle");
}

export async function llenarAlta(
  page: Page,
  datos: { nombre?: string; telefono?: string; total?: string; senia?: { monto: string; medio: string } } = {},
): Promise<void> {
  await page.getByLabel("Nombre", { exact: true }).fill(datos.nombre ?? "Ana Pérez");
  await page.getByLabel("Teléfono").fill(datos.telefono ?? "011 15-2345-6789");
  await page.getByLabel("Total").fill(datos.total ?? "8.000");
  if (datos.senia) {
    await page.getByLabel(/^Seña/).fill(datos.senia.monto);
    await elegir(page, datos.senia.medio);
  }
}

/** Carga el primer pedido por la interfaz y deja la página adentro de /pedidos/1. */
export async function cargarPedido(
  page: Page,
  total = "8.000",
  senia?: { monto: string; medio: string; falta: string },
): Promise<void> {
  await ir(page, "/pedidos/nuevo");
  await llenarAlta(page, { total, senia });
  await boton(page, "Guardar pedido").click();
  await expect(page).toHaveURL(/\/pedidos\/1\/guardado$/);
  await link(page, "Ver el pedido").click();
  await expect(page).toHaveURL(/\/pedidos\/1$/);
  await falta(page, senia?.falta ?? `$${total}`);
  await page.waitForLoadState("networkidle");
}

// Se toca la etiqueta, como una persona: el input puede estar oculto detrás de un radio grande.
export async function elegir(page: Page, opcion: string): Promise<void> {
  await page.locator("label").filter({ hasText: opcion }).click();
  await expect(page.getByRole("radio", { name: new RegExp(opcion) })).toBeChecked();
}

/** Sin monto es "Pagó todo". Termina en /pedidos/<id>. */
export async function pagar(page: Page, monto: string | null, medio: string, id = 1): Promise<void> {
  await ir(page, `/pedidos/${id}/cobrar`);
  if (monto === null) {
    await elegir(page, "Pagó todo");
  } else {
    await elegir(page, "Pagó una parte");
    await page.getByLabel("¿Cuánto pagó?").fill(monto);
  }
  await elegir(page, medio);
  await boton(page, "Guardar pago").click();
  await expect(page).toHaveURL(new RegExp(`/pedidos/${id}(\\?.*)?$`));
  await page.waitForLoadState("networkidle");
}

export const filaDePago = (page: Page, enHistorial: string): Locator =>
  page.getByRole("listitem").filter({ hasText: enHistorial });

export async function esperarTachado(fila: Locator, enHistorial: string): Promise<void> {
  await expect
    .poll(() =>
      fila.getByText(enHistorial).evaluate((el) => {
        for (let n: Element | null = el; n; n = n.parentElement) {
          if (getComputedStyle(n).textDecorationLine.includes("line-through")) return true;
        }
        return false;
      }),
    )
    .toBe(true);
  await expect(fila.getByRole("button", { name: "Anular", exact: true })).toHaveCount(0);
}

export async function anular(page: Page, enHistorial: string, id = 1): Promise<void> {
  await ir(page, `/pedidos/${id}/pagos`);
  const fila = filaDePago(page, enHistorial);
  await fila.getByRole("button", { name: "Anular", exact: true }).click();
  await fila.getByRole("button", { name: "Confirmar", exact: true }).click();
  await esperarTachado(fila, enHistorial);
}
