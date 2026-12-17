import { expect, it } from "vitest";
import { autenticar } from "@/lib/auth";
import { crearDbDeTest, crearLavadero } from "@/tests/helpers/db";

it("autenticar devuelve el id del lavadero de ese usuario y esa contraseña", async () => {
  const db = await crearDbDeTest();
  const ana = await crearLavadero(db, { usuario: "ana", password: "secreta" });
  const beto = await crearLavadero(db, { usuario: "beto", password: "clave-beto" });

  expect(await autenticar(db, " ANA ", "secreta")).toEqual({ lavaderoId: ana.id });
  expect(await autenticar(db, "beto", "clave-beto")).toEqual({ lavaderoId: beto.id });
  expect(await autenticar(db, "ana", "clave-beto")).toBeNull();
  expect(await autenticar(db, "nadie", "secreta")).toBeNull();
});
