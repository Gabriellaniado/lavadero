import { afterEach, vi } from "vitest";

// Unitario = sin base de datos: ningún test llega al cliente real.
vi.mock("@/db/client", () => ({ getDb: vi.fn() }));

afterEach(async () => {
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
