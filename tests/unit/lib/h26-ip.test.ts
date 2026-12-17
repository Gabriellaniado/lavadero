import { describe, expect, it } from "vitest";
import { ipDelCliente } from "@/lib/ip";

describe("ipDelCliente", () => {
  it.each<[string, Record<string, string>, string]>([
    ["x-real-ip", { "x-real-ip": "203.0.113.1" }, "203.0.113.1"],
    ["x-real-ip gana a x-forwarded-for", { "x-real-ip": "203.0.113.1", "x-forwarded-for": "198.51.100.9" }, "203.0.113.1"],
    ["primer valor de x-real-ip", { "x-real-ip": "203.0.113.1, 10.0.0.1" }, "203.0.113.1"],
    ["x-forwarded-for", { "x-forwarded-for": "198.51.100.9" }, "198.51.100.9"],
    ["primer valor de x-forwarded-for, recortado", { "x-forwarded-for": "  198.51.100.9 , 10.0.0.1" }, "198.51.100.9"],
    ["IPv6", { "x-real-ip": "2001:db8::1" }, "2001:db8::1"],
    ["x-real-ip en blanco cae a x-forwarded-for", { "x-real-ip": "   ", "x-forwarded-for": "198.51.100.9" }, "198.51.100.9"],
    ["ninguno", {}, "local"],
    ["ambos vacíos", { "x-real-ip": "", "x-forwarded-for": "" }, "local"],
  ])("%s", (_caso, headers, esperada) => {
    expect(ipDelCliente(new Headers(headers))).toBe(esperada);
  });
});
