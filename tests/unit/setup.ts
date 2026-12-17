import { afterEach, vi } from "vitest";

// Unitario = sin base de datos: ningún test llega al cliente real.
vi.mock("@/db/client", () => ({ getDb: vi.fn() }));

// next/font sólo funciona compilado por Next.
vi.mock("next/font/google", () => ({
  JetBrains_Mono: () => ({ className: "", variable: "", style: { fontFamily: "monospace" } }),
}));

afterEach(async () => {
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
