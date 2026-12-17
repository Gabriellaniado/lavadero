import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { e2eDatabaseUrl } from "./env";
import { boton, entrar, limpiarBase } from "./helpers";

const sql = postgres(e2eDatabaseUrl, { max: 1 });

test.beforeEach(async () => {
  await limpiarBase(sql);
});

test.afterAll(async () => {
  await sql.end();
});

test("después de Salir, una copia de la cookie anterior no sirve", async ({ page, context }) => {
  await entrar(page);
  const viejas = await context.cookies();
  expect(viejas.map((c) => c.name)).toContain("lavadero_session");

  await boton(page, "Salir").click();
  await boton(page, "Sí, salir").click();
  await expect(page).toHaveURL(/\/login$/);

  await context.addCookies(viejas);
  await page.goto("/pedidos");
  await expect(page).toHaveURL(/\/login$/);
  await expect(boton(page, "Ingresar")).toBeVisible();
  expect((await context.cookies()).map((c) => c.name)).not.toContain("lavadero_session");
});
