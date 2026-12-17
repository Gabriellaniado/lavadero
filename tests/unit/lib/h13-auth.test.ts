import { beforeEach, describe, expect, it, vi } from "vitest";
import { autenticar } from "@/lib/auth";
import { verificarPassword } from "@/lib/password";
import { fakeDb } from "../helpers/fakeDb";

vi.mock("@/lib/password", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/password")>()),
  verificarPassword: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(verificarPassword).mockReset();
});

describe("autenticar con usuario inexistente", () => {
  it("igual verifica la contraseña, contra un hash bien formado", async () => {
    vi.mocked(verificarPassword).mockResolvedValue(false);
    await autenticar(fakeDb([[]]).db, "nadie", "secreta");
    expect(verificarPassword).toHaveBeenCalledExactlyOnceWith(
      "secreta",
      expect.stringMatching(/^[0-9a-f]{32}:[0-9a-f]{128}$/),
    );
  });

  it("devuelve null aunque la verificación diera true", async () => {
    vi.mocked(verificarPassword).mockResolvedValue(true);
    expect(await autenticar(fakeDb([[]]).db, "nadie", "secreta")).toBeNull();
  });
});
