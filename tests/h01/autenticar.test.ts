import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { crearDbDeTest, crearLavadero } from "@/tests/helpers/db";

describe("autenticar", () => {
  let db: Db;
  let anaId: number;

  beforeEach(async () => {
    db = await crearDbDeTest();
    ({ id: anaId } = await crearLavadero(db, {
      usuario: "ana",
      password: "secreta",
    }));
  });

  describe("credenciales correctas", () => {
    it("devuelve el lavaderoId del lavadero", async () => {
      expect(await autenticar(db, "ana", "secreta")).toEqual({
        lavaderoId: anaId,
      });
    });
  });

  describe("credenciales incorrectas", () => {
    it("devuelve null con una contraseña incorrecta", async () => {
      expect(await autenticar(db, "ana", "otra")).toBeNull();
    });

    it("devuelve null con una contraseña vacía", async () => {
      expect(await autenticar(db, "ana", "")).toBeNull();
    });

    it("devuelve null con un usuario inexistente", async () => {
      expect(await autenticar(db, "nadie", "secreta")).toBeNull();
    });

    it("devuelve null con un usuario vacío", async () => {
      expect(await autenticar(db, "", "secreta")).toBeNull();
    });
  });

  describe("normalización del usuario", () => {
    it.each([" Ana ", "ANA", "Ana", "  ana", "ana  "])(
      "entra escribiendo %j",
      async (usuario) => {
        expect(await autenticar(db, usuario, "secreta")).toEqual({
          lavaderoId: anaId,
        });
      },
    );

    it("con el usuario normalizado, la contraseña incorrecta sigue dando null", async () => {
      expect(await autenticar(db, " Ana ", "otra")).toBeNull();
    });
  });

  describe("dos lavaderos", () => {
    let betoId: number;

    beforeEach(async () => {
      ({ id: betoId } = await crearLavadero(db, {
        usuario: "beto",
        password: "clave-beto",
      }));
    });

    it("la credencial de ana devuelve sólo el id de ana", async () => {
      expect(await autenticar(db, "ana", "secreta")).toEqual({
        lavaderoId: anaId,
      });
    });

    it("la credencial de beto devuelve sólo el id de beto", async () => {
      expect(await autenticar(db, "beto", "clave-beto")).toEqual({
        lavaderoId: betoId,
      });
    });

    it("el usuario de uno con la contraseña del otro devuelve null", async () => {
      expect(await autenticar(db, "ana", "clave-beto")).toBeNull();
      expect(await autenticar(db, "beto", "secreta")).toBeNull();
    });

    it("con la misma contraseña, cada usuario devuelve su propio id", async () => {
      const { id: caroId } = await crearLavadero(db, {
        usuario: "caro",
        password: "secreta",
      });

      expect(await autenticar(db, "caro", "secreta")).toEqual({
        lavaderoId: caroId,
      });
      expect(await autenticar(db, "ana", "secreta")).toEqual({
        lavaderoId: anaId,
      });
    });
  });
});
