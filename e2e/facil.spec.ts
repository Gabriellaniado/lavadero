import { expect, test, type Locator, type Page } from "@playwright/test";
import postgres from "postgres";
import type { Estado } from "../db/schema";
import { e2eDatabaseUrl } from "./env";
import {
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
  llenarAlta,
  pagar,
  sembrarPedido,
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

const menu = (page: Page) => page.getByRole("navigation", { name: "Menú", exact: true });

async function altoMinimo(control: Locator): Promise<void> {
  await expect(control).toBeVisible();
  expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
}

test.describe("H09 menú", () => {
  const pantallas = [
    { ruta: "/pedidos", actual: "Pedidos" },
    { ruta: "/pedidos/nuevo", actual: "Nuevo" },
    { ruta: "/caja", actual: "Caja" },
  ];
  const links = [
    { nombre: "Pedidos", href: "/pedidos" },
    { nombre: "Nuevo", href: "/pedidos/nuevo" },
    { nombre: "Caja", href: "/caja" },
  ];

  for (const { ruta, actual } of pantallas) {
    test(`en ${ruta} está abajo y marca ${actual}`, async ({ page }) => {
      await ir(page, ruta);
      await expect(menu(page).getByRole("link")).toHaveCount(3);
      for (const { nombre, href } of links) {
        // Nombre exacto: el emoji no forma parte del nombre accesible.
        const item = menu(page).getByRole("link", { name: nombre, exact: true });
        await expect(item).toHaveAttribute("href", href);
        await expect(item.locator('[aria-hidden="true"]')).toHaveText(/\p{Extended_Pictographic}/u);
        if (nombre === actual) await expect(item).toHaveAttribute("aria-current", "page");
        else await expect(item).not.toHaveAttribute("aria-current", "page");
      }

      const caja = await menu(page).boundingBox();
      const alto = page.viewportSize()?.height ?? 0;
      expect(caja).not.toBeNull();
      expect(caja!.y).toBeGreaterThan(alto * 0.75);
      expect(caja!.y + caja!.height).toBeLessThanOrEqual(alto + 1);

      await expect(boton(page, "Salir")).toBeVisible();
      expect((await boton(page, "Salir").boundingBox())?.y ?? alto).toBeLessThan(alto * 0.2);
    });
  }

  test("queda fijo al hacer scroll en una lista larga", async ({ page }) => {
    for (let n = 1; n <= 25; n++) {
      await sembrarPedido(sql, { numero: n, telefono: null, nombre: `Cliente ${n}` });
    }
    await ir(page, "/pedidos");
    const antes = await menu(page).boundingBox();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(menu(page)).toBeInViewport();
    expect((await menu(page).boundingBox())?.y).toBeCloseTo(antes?.y ?? -1, 0);
  });

  for (const sub of ["", "/guardado", "/cobrar", "/pagos"]) {
    test(`no está en /pedidos/<id>${sub}, ni tampoco Salir`, async ({ page }) => {
      const id = await sembrarPedido(sql);
      const respuesta = await page.goto(`/pedidos/${id}${sub}`);
      expect(respuesta?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveURL(new RegExp(`/pedidos/${id}${sub}$`));
      // Algo que sólo tiene la pantalla real: un 404 tampoco tiene menú.
      await expect(
        sub === "/guardado" ? page.getByRole("heading", { name: "¡Pedido guardado!" }) : page.getByRole("link", { name: "Volver" }),
      ).toBeVisible();
      await expect(menu(page)).toHaveCount(0);
      await expect(boton(page, "Salir")).toHaveCount(0);
    });
  }
});

test.describe("H09 palabras de la lista", () => {
  test.beforeEach(async ({ page }) => {
    await sembrarPedido(sql, { numero: 1, nombre: "Uno Llega", telefono: null, estado: "recibido", pagado: 3000 });
    await sembrarPedido(sql, { numero: 2, nombre: "Dos Espera", telefono: null, estado: "listo", pagado: 8000 });
    await sembrarPedido(sql, { numero: 3, nombre: "Tres Retiro", telefono: null, estado: "entregado", pagado: 8000 });
    await sembrarPedido(sql, { numero: 4, nombre: "Cuatro Anulo", telefono: null, estado: "cancelado" });
    await ir(page, "/pedidos");
  });

  const fila = (page: Page, nombre: string) => page.getByRole("listitem").filter({ hasText: nombre });

  test("pestañas", async ({ page }) => {
    for (const nombre of ["Todos", "Llegaron", "Listos", "Se fueron", "Cancelados"]) {
      await expect(link(page, nombre)).toBeVisible();
    }
    for (const nombre of ["Recibidos", "Entregados"]) {
      await expect(link(page, nombre)).toHaveCount(0);
    }
  });

  const filtros = [
    ["Llegaron", "Uno Llega"],
    ["Listos", "Dos Espera"],
    ["Se fueron", "Tres Retiro"],
    ["Cancelados", "Cuatro Anulo"],
  ];
  for (const [pestana, cliente] of filtros) {
    test(`la pestaña ${pestana} filtra`, async ({ page }) => {
      await link(page, pestana).click();
      await expect(fila(page, cliente)).toBeVisible();
      for (const [, otro] of filtros) {
        if (otro !== cliente) await expect(fila(page, otro)).toHaveCount(0);
      }
    });
  }

  test("etiquetas de cada pedido", async ({ page }) => {
    for (const [nombre, etiqueta] of [
      ["Uno Llega", "Llegó"],
      ["Dos Espera", "Lista"],
      ["Tres Retiro", "Se fue"],
      ["Cuatro Anulo", "Cancelado"],
    ]) {
      await expect(fila(page, nombre).getByText(etiqueta, { exact: true })).toBeVisible();
    }
    for (const vieja of ["Recibido", "Listo", "Entregado"]) {
      await expect(texto(page, vieja)).toHaveCount(0);
    }
  });

  test("Falta $5.000 si debe y Pago si no", async ({ page }) => {
    await expect(fila(page, "Uno Llega").getByText("Falta $5.000", { exact: true })).toBeVisible();
    await expect(fila(page, "Dos Espera").getByText("Pago", { exact: true })).toBeVisible();
    await expect(fila(page, "Tres Retiro").getByText("Pago", { exact: true })).toBeVisible();
    await expect(page.getByText(/Saldo/)).toHaveCount(0);
    await expect(texto(page, "Pagado")).toHaveCount(0);
  });

  test("no hay un + Nuevo duplicado arriba", async ({ page }) => {
    await expect(page.getByRole("link", { name: "+ Nuevo" })).toHaveCount(0);
    await expect(page.locator('a[href="/pedidos/nuevo"]')).toHaveCount(1);
  });
});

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

  test("Cargar otro abre el formulario", async ({ page }) => {
    const id = await sembrarPedido(sql);
    await ir(page, `/pedidos/${id}/guardado`);
    await link(page, "Cargar otro").click();
    await expect(page).toHaveURL(/\/pedidos\/nuevo$/);
    await expect(boton(page, "Guardar pedido")).toBeVisible();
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

  test("pregunta antes de guardar", async ({ page }) => {
    await intentarComoJuan(page);
    await expect(page).toHaveURL(/\/pedidos\/nuevo$/);
    await altoMinimo(boton(page, "Sí, es Ana Pérez"));
    await altoMinimo(boton(page, "No, cambiar el teléfono"));
    expect(await contar()).toEqual({ pedidos: 1, clientes: 1 });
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

  test("con el mismo nombre, sin importar mayúsculas ni espacios, guarda directo", async ({ page }) => {
    await ir(page, "/pedidos/nuevo");
    await llenarAlta(page, { nombre: "  ana PÉREZ  " });
    await boton(page, "Guardar pedido").click();
    await expect(page).toHaveURL(/\/pedidos\/2\/guardado$/);
    expect(await contar()).toEqual({ pedidos: 2, clientes: 1 });
  });

  test("lo controla la server action: el cliente apareció después de que el formulario buscó", async ({ page }) => {
    await limpiarBase(sql);
    await ir(page, "/pedidos/nuevo");
    await llenarAlta(page, { nombre: "Juan Gómez" });
    await page.getByLabel("Total").focus();
    // Deja terminar el debounce (250 ms) y la búsqueda del navegador, que no encuentra a nadie.
    await page.waitForTimeout(800);
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Ana Pérez")).toHaveCount(0);

    await sembrarPedido(sql);
    await boton(page, "Guardar pedido").click();
    await expect(page.getByText(pregunta)).toBeVisible();
    expect(await contar()).toEqual({ pedidos: 1, clientes: 1 });
  });
});

test("H09 la caja dice Falta cobrar", async ({ page }) => {
  await ir(page, "/caja");
  await expect(texto(page, "Falta cobrar")).toBeVisible();
  await expect(page.getByText("Por cobrar")).toHaveCount(0);
});

test.describe("H10 encabezado y pasos", () => {
  test("barra con Volver y el número, y el nombre del cliente", async ({ page }) => {
    await sembrarPedido(sql, { usuario: "otro-e2e" });
    const id = await sembrarPedido(sql, { numero: 7 });
    await ir(page, `/pedidos/${id}`);
    await expect(page.getByRole("link", { name: "Volver" })).toHaveAttribute("href", "/pedidos");
    await expect(texto(page, "Pedido 7")).toBeVisible();
    await expect(texto(page, `Pedido ${id}`)).toHaveCount(0);
    await expect(texto(page, "Ana Pérez")).toBeVisible();
  });

  const pasos: [Estado, string][] = [
    ["recibido", "Llegó"],
    ["listo", "Lista"],
    ["entregado", "Se fue"],
  ];
  for (const [estado, paso] of pasos) {
    test(`${estado}: el paso actual es ${paso}`, async ({ page }) => {
      const id = await sembrarPedido(sql, { estado });
      await ir(page, `/pedidos/${id}`);
      const lista = page.getByRole("list", { name: "Pasos", exact: true });
      await expect(lista.getByRole("listitem")).toHaveText([/Llegó/, /Lista/, /Se fue/]);
      await esperarPaso(page, paso);
    });
  }

  test("cancelado: en vez de los pasos, Este pedido se canceló", async ({ page }) => {
    const id = await sembrarPedido(sql, { estado: "cancelado" });
    await ir(page, `/pedidos/${id}`);
    await expect(texto(page, "Este pedido se canceló")).toBeVisible();
    await expect(page.getByRole("list", { name: "Pasos", exact: true })).toHaveCount(0);
  });
});

test.describe("H10 tabla de botones", () => {
  type Caso = {
    estado: Estado;
    pagado: number;
    grande: "Ya está lista" | "Entregar" | "Cobrar $5.000" | null;
    cobrarChico?: boolean;
    aviso?: boolean;
  };

  const casos: Caso[] = [
    { estado: "recibido", pagado: 3000, grande: "Ya está lista", cobrarChico: true },
    { estado: "recibido", pagado: 8000, grande: "Ya está lista" },
    { estado: "listo", pagado: 3000, grande: "Cobrar $5.000", aviso: true },
    { estado: "listo", pagado: 8000, grande: "Entregar", aviso: true },
    { estado: "entregado", pagado: 3000, grande: "Cobrar $5.000" },
    { estado: "entregado", pagado: 8000, grande: null },
    { estado: "cancelado", pagado: 0, grande: null },
  ];
  for (const caso of casos) {
    const saldo = 8000 - caso.pagado;
    test(`${caso.estado}, ${caso.estado === "cancelado" ? "cualquier saldo" : `saldo ${saldo}`}`, async ({ page }) => {
      const id = await sembrarPedido(sql, { estado: caso.estado, pagado: caso.pagado });
      await ir(page, `/pedidos/${id}`);
      await expect(link(page, "Ver pagos")).toHaveAttribute("href", `/pedidos/${id}/pagos`);

      if (caso.estado !== "cancelado") {
        if (saldo > 0) {
          await falta(page, "$5.000");
          await expect(texto(page, "Está pago")).toHaveCount(0);
        } else {
          await expect(texto(page, "Está pago")).toBeVisible();
          await expect(texto(page, "Falta cobrar")).toHaveCount(0);
        }
      }

      const ya = boton(page, "Ya está lista");
      const entregar = boton(page, "Entregar");
      if (caso.grande === "Ya está lista") await altoMinimo(ya);
      else await expect(ya).toHaveCount(0);
      if (caso.grande === "Entregar") await altoMinimo(entregar);
      else await expect(entregar).toHaveCount(0);

      const cobrarConMonto = page.getByRole("link", { name: /^Cobrar \$/ });
      if (caso.grande === "Cobrar $5.000") {
        await expect(cobrarConMonto).toHaveCount(1);
        await expect(link(page, "Cobrar $5.000")).toHaveAttribute("href", `/pedidos/${id}/cobrar`);
        await altoMinimo(link(page, "Cobrar $5.000"));
      } else {
        await expect(cobrarConMonto).toHaveCount(0);
      }

      if (caso.cobrarChico) {
        await expect(link(page, "Cobrar")).toHaveAttribute("href", `/pedidos/${id}/cobrar`);
      } else {
        await expect(link(page, "Cobrar")).toHaveCount(0);
      }

      const aviso = link(page, "Avisarle que está lista");
      if (caso.aviso) {
        await expect(aviso).toHaveAttribute("href", /^https:\/\/wa\.me\/5491123456789(\?|$)/);
        await expect(aviso).toHaveAttribute("target", "_blank");
      } else {
        await expect(aviso).toHaveCount(0);
      }

      const puedeCancelar =
        (caso.estado === "recibido" || caso.estado === "listo") && caso.pagado === 0;
      await expect(cancelarPedido(page)).toHaveCount(puedeCancelar ? 1 : 0);

      // Lo que no se puede hacer no aparece: nada deshabilitado.
      await expect(page.locator("button:disabled, [aria-disabled='true']")).toHaveCount(0);
    });
  }

  for (const estado of ["recibido", "listo"] as const) {
    test(`${estado} sin pagos: está Cancelar pedido`, async ({ page }) => {
      const id = await sembrarPedido(sql, { estado });
      await ir(page, `/pedidos/${id}`);
      await expect(cancelarPedido(page)).toBeVisible();
    });
  }

  test("listo y sin teléfono: se dice que no se le puede avisar", async ({ page }) => {
    const id = await sembrarPedido(sql, { estado: "listo", telefono: null });
    await ir(page, `/pedidos/${id}`);
    await expect(texto(page, "No se le puede avisar: el cliente no dejó teléfono")).toBeVisible();
    await expect(link(page, "Avisarle que está lista")).toHaveCount(0);
  });
});

test.describe("H10 cobrar y pagos", () => {
  test.beforeEach(async ({ page }) => {
    await cargarPedido(page);
  });

  test("Cobrar muestra cuánto falta, con los valores por defecto y el campo sólo para una parte", async ({ page }) => {
    await link(page, "Cobrar").click();
    await expect(page).toHaveURL(/\/pedidos\/1\/cobrar$/);
    await page.waitForLoadState("networkidle");

    await expect(page.getByText(/\$8\.000/).first()).toBeVisible();
    await expect(page.getByRole("radio", { name: /Pagó todo/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Efectivo/ })).toBeChecked();
    for (const medio of [/Transferencia/, /Mercado Pago/, /Tarjeta/]) {
      await expect(page.getByRole("radio", { name: medio })).not.toBeChecked();
    }
    await expect(page.getByLabel("¿Cuánto pagó?")).toHaveCount(0);

    await elegir(page, "Pagó una parte");
    await expect(page.getByLabel("¿Cuánto pagó?")).toHaveAttribute("inputmode", "numeric");
    await altoMinimo(boton(page, "Guardar pago"));
    await volver(page);
  });

  test("Pagó todo cobra el saldo entero, no el total", async ({ page }) => {
    await pagar(page, "3.000", "Efectivo");
    await pagar(page, null, "Tarjeta");
    await expect(texto(page, "Está pago")).toBeVisible();

    await ir(page, "/pedidos/1/pagos");
    await expect(page.getByRole("listitem").filter({ hasText: "$3.000 · Efectivo" })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "$5.000 · Tarjeta" })).toBeVisible();
    await volver(page);
  });

  test("un error de negocio muestra el mensaje", async ({ page }) => {
    await ir(page, "/pedidos/1/cobrar");
    await elegir(page, "Pagó una parte");
    await page.getByLabel("¿Cuánto pagó?").fill("9.000");
    await boton(page, "Guardar pago").click();
    await expect(page.getByText(/El monto supera el saldo pendiente/)).toBeVisible();
    await expect(page).toHaveURL(/\/pedidos\/1\/cobrar$/);
  });
});

test.describe("H10 rutas que no corresponden", () => {
  for (const sub of ["", "/guardado", "/cobrar", "/pagos"]) {
    test(`/pedidos/<id>${sub} con id inexistente da 404`, async ({ page }) => {
      const respuesta = await page.goto(`/pedidos/999999${sub}`);
      expect(respuesta?.status()).toBe(404);
    });

    test(`/pedidos/<id>${sub} de otro lavadero da 404`, async ({ page }) => {
      const id = await sembrarPedido(sql, { usuario: "otro-e2e" });
      const respuesta = await page.goto(`/pedidos/${id}${sub}`);
      expect(respuesta?.status()).toBe(404);
    });
  }

  test("/cobrar de un pedido cancelado redirige al pedido", async ({ page }) => {
    const id = await sembrarPedido(sql, { estado: "cancelado" });
    await page.goto(`/pedidos/${id}/cobrar`);
    await expect(page).toHaveURL(new RegExp(`/pedidos/${id}$`));
  });

  test("/cobrar de un pedido sin saldo redirige al pedido", async ({ page }) => {
    const id = await sembrarPedido(sql, { pagado: 8000 });
    await page.goto(`/pedidos/${id}/cobrar`);
    await expect(page).toHaveURL(new RegExp(`/pedidos/${id}$`));
  });
});
