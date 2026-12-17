import { beforeAll, describe, expect, it } from "vitest";
import { autenticar } from "@/lib/auth";
import { cajaDelDia } from "@/lib/caja";
import { anularPago, registrarPago } from "@/lib/pagos";
import { hashPassword } from "@/lib/password";
import { listarPedidos } from "@/lib/pedidos/buscar";
import { crearPedido } from "@/lib/pedidos/crear";
import { cancelar, entregar, marcarListo } from "@/lib/pedidos/estado";
import { saldoDePedido } from "@/lib/saldo";
import type { Medio } from "@/db/schema";
import { fakeDb } from "../helpers/fakeDb";

const conCodigo = (codigo: string) => expect.objectContaining({ codigo });
const escrituras = (f: ReturnType<typeof fakeDb>) =>
  f.llamadas.filter((l) => l.op !== "select");

describe("autenticar", () => {
  let hash: string;
  beforeAll(async () => {
    hash = await hashPassword("clave");
  });

  it.each([["", "clave"], ["   ", "clave"], ["ana", ""]])(
    "usuario %j y contraseña %j no consultan la base",
    async (usuario, password) => {
      const f = fakeDb([]);
      expect(await autenticar(f.db, usuario, password)).toBeNull();
      expect(f.llamadas).toHaveLength(0);
    },
  );

  it("normaliza el usuario antes de buscar", async () => {
    const f = fakeDb([[]]);
    await autenticar(f.db, "  AnA ", "clave");
    expect(f.where(0).params).toEqual(["ana"]);
  });

  it("usuario inexistente da null", async () => {
    expect(await autenticar(fakeDb([[]]).db, "ana", "clave")).toBeNull();
  });

  it("contraseña incorrecta da null", async () => {
    const f = fakeDb([[{ id: 7, passwordHash: hash }]]);
    expect(await autenticar(f.db, "ana", "otra")).toBeNull();
  });

  it("contraseña correcta da el id del lavadero", async () => {
    const f = fakeDb([[{ id: 7, passwordHash: hash }]]);
    expect(await autenticar(f.db, "ana", "clave")).toEqual({ lavaderoId: 7 });
  });
});

describe("cajaDelDia", () => {
  it.each([
    "", "hoy", "2026-3-1", "2026-02-30", "2026-02-29", "2026-04-31", "2026-13-01",
    "2026-00-10", "2026-12-00", "0026-01-01", "16/12/2026", "2026-12-16T00:00",
  ])(
    "rechaza la fecha %j sin consultar",
    async (fecha) => {
      const f = fakeDb([]);
      await expect(cajaDelDia(f.db, 1, fecha)).rejects.toEqual(conCodigo("DATOS_INVALIDOS"));
      expect(f.llamadas).toHaveLength(0);
    },
  );

  it.each([
    ["2026-12-31", "2026-12-31", "2027-01-01"],
    ["2026-02-28", "2026-02-28", "2026-03-01"],
    ["2028-02-29", "2028-02-29", "2028-03-01"],
  ])("%s va de %s a %s a las 03:00Z (día argentino) y filtra por lavadero", async (fecha, desde, hasta) => {
    const f = fakeDb([[], [{ total: 0 }], [{ pagado: 0 }]]);
    await cajaDelDia(f.db, 9, fecha);
    const { params } = f.where(0);
    expect(params).toContain(9);
    expect(params).toContain(`${desde}T03:00:00.000Z`);
    expect(params).toContain(`${hasta}T03:00:00.000Z`);
  });

  it("suma por medio, con 0 en los medios sin pagos", async () => {
    const f = fakeDb([
      [{ medio: "efectivo", total: 1000 }, { medio: "tarjeta", total: "250" }],
      [{ total: 5000 }],
      [{ pagado: 1800 }],
    ]);
    expect(await cajaDelDia(f.db, 1, "2026-12-16")).toEqual({
      porMedio: { efectivo: 1000, transferencia: 0, mercado_pago: 0, tarjeta: 250 },
      cobrado: 1250,
      porCobrar: 3200,
    });
  });

  it("sin filas de totales, falta cobrar 0", async () => {
    const f = fakeDb([[], [], []]);
    expect((await cajaDelDia(f.db, 1, "2026-12-16")).porCobrar).toBe(0);
  });
});

describe("saldoDePedido", () => {
  it("pedido ajeno o inexistente: NO_ENCONTRADO", async () => {
    await expect(saldoDePedido(fakeDb([[]]).db, 1, 2)).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
  });

  it("total menos lo pagado vigente", async () => {
    const f = fakeDb([[{ total: 8000 }], [{ pagado: 3000 }]]);
    expect(await saldoDePedido(f.db, 1, 2)).toBe(5000);
    expect(f.where(1).sql).toContain('"anulado_at" is null');
  });

  it("sin fila de suma, el saldo es el total", async () => {
    expect(await saldoDePedido(fakeDb([[{ total: 8000 }], []]).db, 1, 2)).toBe(8000);
  });
});

describe("registrarPago", () => {
  const pedido = [{ id: 2, estado: "listo" }];
  const datos = { monto: 1000, medio: "efectivo" as Medio };

  it("pedido ajeno o inexistente: NO_ENCONTRADO", async () => {
    const f = fakeDb([[]]);
    await expect(registrarPago(f.db, 1, 2, datos)).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
  });

  it("bloquea la fila del pedido con FOR UPDATE", async () => {
    const f = fakeDb([[]]);
    await registrarPago(f.db, 1, 2, datos).catch(() => {});
    expect(f.llamadas[0].metodos.for).toEqual(["update"]);
  });

  it.each([
    [{ monto: 1.5, medio: "efectivo" }],
    [{ monto: 0, medio: "efectivo" }],
    [{ monto: -3, medio: "efectivo" }],
    [{ monto: NaN, medio: "efectivo" }],
    [{ monto: Infinity, medio: "efectivo" }],
    [{ monto: 1000, medio: "cheque" }],
  ])("datos inválidos %j no escriben", async (malos) => {
    const f = fakeDb([pedido]);
    await expect(registrarPago(f.db, 1, 2, malos as typeof datos)).rejects.toEqual(conCodigo("DATOS_INVALIDOS"));
    expect(escrituras(f)).toEqual([]);
  });

  it("pedido ajeno con monto inválido: NO_ENCONTRADO antes que DATOS_INVALIDOS", async () => {
    await expect(
      registrarPago(fakeDb([[]]).db, 1, 2, { monto: 0, medio: "efectivo" }),
    ).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
  });

  it("pedido cancelado con monto inválido: DATOS_INVALIDOS antes que PEDIDO_CANCELADO", async () => {
    const f = fakeDb([[{ id: 2, estado: "cancelado" }]]);
    await expect(registrarPago(f.db, 1, 2, { monto: -1, medio: "efectivo" })).rejects.toEqual(conCodigo("DATOS_INVALIDOS"));
  });

  it("pedido cancelado: PEDIDO_CANCELADO", async () => {
    const f = fakeDb([[{ id: 2, estado: "cancelado" }]]);
    await expect(registrarPago(f.db, 1, 2, datos)).rejects.toEqual(conCodigo("PEDIDO_CANCELADO"));
    expect(escrituras(f)).toEqual([]);
  });

  it("monto mayor al saldo: SUPERA_SALDO", async () => {
    const f = fakeDb([pedido, [{ total: 1500 }], [{ pagado: 600 }]]);
    await expect(registrarPago(f.db, 1, 2, datos)).rejects.toEqual(conCodigo("SUPERA_SALDO"));
    expect(escrituras(f)).toEqual([]);
  });

  it.each(["listo", "entregado"])("pedido %s: monto igual al saldo se inserta", async (estado) => {
    const f = fakeDb([[{ id: 2, estado }], [{ total: 1000 }], [{ pagado: 0 }], [{ id: 33 }]]);
    expect(await registrarPago(f.db, 1, 2, datos)).toEqual({ id: 33 });
    expect(escrituras(f)[0].metodos.values).toEqual([
      { lavaderoId: 1, pedidoId: 2, monto: 1000, medio: "efectivo" },
    ]);
  });
});

describe("anularPago", () => {
  const inicial = [{ id: 5, pedidoId: 2 }];

  it.each([
    ["el pago no existe", [[]]],
    ["el pedido no es del lavadero", [inicial, []]],
    ["el pago desapareció tras el lock", [inicial, [{ id: 2 }], []]],
  ])("NO_ENCONTRADO si %s", async (_caso, cola) => {
    const f = fakeDb(cola as unknown[][]);
    await expect(anularPago(f.db, 1, 5)).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
    expect(escrituras(f)).toEqual([]);
  });

  it("pago ya anulado: YA_ANULADO", async () => {
    const f = fakeDb([inicial, [{ id: 2 }], [{ id: 5, anuladoAt: new Date() }]]);
    await expect(anularPago(f.db, 1, 5)).rejects.toEqual(conCodigo("YA_ANULADO"));
    expect(escrituras(f)).toEqual([]);
  });

  it("marca anuladoAt, con el pedido bloqueado", async () => {
    const f = fakeDb([inicial, [{ id: 2 }], [{ id: 5, anuladoAt: null }], []]);
    await anularPago(f.db, 1, 5);
    expect(f.llamadas[1].metodos.for).toEqual(["update"]);
    expect(escrituras(f)[0].metodos.set).toEqual([{ anuladoAt: expect.any(Date) }]);
    expect(f.where(3).params).toEqual([5, 1]);
  });
});

describe("transiciones de estado", () => {
  const con = (estado: string) => [{ id: 2, estado }];

  it.each([marcarListo, entregar, cancelar])("%o: pedido ajeno da NO_ENCONTRADO", async (op) => {
    await expect(op(fakeDb([[]]).db, 1, 2)).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
  });

  it.each([
    [marcarListo, "listo"], [marcarListo, "entregado"], [marcarListo, "cancelado"],
    [entregar, "recibido"], [entregar, "entregado"], [entregar, "cancelado"],
    [cancelar, "entregado"], [cancelar, "cancelado"],
  ])("%o desde %s: TRANSICION_INVALIDA", async (op, estado) => {
    const f = fakeDb([con(estado)]);
    await expect(op(f.db, 1, 2)).rejects.toEqual(conCodigo("TRANSICION_INVALIDA"));
    expect(escrituras(f)).toEqual([]);
  });

  it("marcarListo pasa de recibido a listo", async () => {
    const f = fakeDb([con("recibido"), []]);
    await marcarListo(f.db, 1, 2);
    expect(escrituras(f)[0].metodos.set).toEqual([{ estado: "listo" }]);
  });

  it("entregar con saldo: SALDO_PENDIENTE", async () => {
    const f = fakeDb([con("listo"), [{ total: 1000 }], [{ pagado: 999 }]]);
    await expect(entregar(f.db, 1, 2)).rejects.toEqual(conCodigo("SALDO_PENDIENTE"));
    expect(escrituras(f)).toEqual([]);
  });

  it("entregar sin saldo pasa a entregado", async () => {
    const f = fakeDb([con("listo"), [{ total: 1000 }], [{ pagado: 1000 }], []]);
    await entregar(f.db, 1, 2);
    expect(escrituras(f)[0].metodos.set).toEqual([{ estado: "entregado" }]);
  });

  it.each(["recibido", "listo"])("cancelar desde %s con pagos vigentes: TIENE_PAGOS", async (estado) => {
    const f = fakeDb([con(estado), [{ id: 8 }]]);
    await expect(cancelar(f.db, 1, 2)).rejects.toEqual(conCodigo("TIENE_PAGOS"));
    expect(escrituras(f)).toEqual([]);
  });

  it.each(["recibido", "listo"])("cancelar desde %s sin pagos pasa a cancelado", async (estado) => {
    const f = fakeDb([con(estado), [], []]);
    await cancelar(f.db, 1, 2);
    expect(f.where(1).sql).toContain('"anulado_at" is null');
    expect(escrituras(f)[0].metodos.set).toEqual([{ estado: "cancelado" }]);
  });
});

describe("crearPedido", () => {
  const lav = [{ id: 1 }];

  it("lavadero inexistente: NO_ENCONTRADO", async () => {
    await expect(
      crearPedido(fakeDb([[]]).db, 1, { nombre: "Ana", total: 10 }),
    ).rejects.toEqual(conCodigo("NO_ENCONTRADO"));
  });

  it.each([
    [{ nombre: "   ", total: 10 }],
    [{ nombre: "Ana", total: 0 }],
    [{ nombre: "Ana", total: 1.5 }],
    [{ nombre: "Ana", total: -100 }],
    [{ nombre: "Ana", total: NaN }],
    [{ nombre: "Ana", total: Infinity }],
    [{ nombre: "", total: 10 }],
    [{ nombre: "Ana", total: 2147483648 }],
    [{ nombre: "Ana", total: 10, telefono: "123" }],
  ])("datos inválidos %j no escriben", async (datos) => {
    const f = fakeDb([lav]);
    await expect(crearPedido(f.db, 1, datos)).rejects.toEqual(conCodigo("DATOS_INVALIDOS"));
    expect(escrituras(f)).toEqual([]);
  });

  it.each([
    [{ monto: 0, medio: "efectivo" }, "DATOS_INVALIDOS"],
    [{ monto: -1, medio: "efectivo" }, "DATOS_INVALIDOS"],
    [{ monto: 1.5, medio: "efectivo" }, "DATOS_INVALIDOS"],
    [{ monto: NaN, medio: "efectivo" }, "DATOS_INVALIDOS"],
    [{ monto: 1000 }, "DATOS_INVALIDOS"],
    [{ monto: 1000, medio: "" }, "DATOS_INVALIDOS"],
    [{ monto: 1000, medio: "cheque" }, "DATOS_INVALIDOS"],
    [{ monto: 8001, medio: "efectivo" }, "SUPERA_SALDO"],
  ])("seña %j: %s y no escribe", async (senia, codigo) => {
    const f = fakeDb([lav]);
    await expect(
      crearPedido(f.db, 1, { nombre: "Ana", total: 8000, senia: senia as { monto: number; medio: Medio } }),
    ).rejects.toEqual(conCodigo(codigo));
    expect(escrituras(f)).toEqual([]);
  });

  it.each([3000, 8000])("seña válida de %i inserta el pago del pedido creado", async (monto) => {
    const f = fakeDb([
      lav, [{ id: 40 }], [{ maxNumero: 0 }], [{ id: 90, numero: 1 }],
      [{ id: 90, estado: "recibido" }], [{ total: 8000 }], [{ pagado: 0 }], [{ id: 5 }],
    ]);
    await crearPedido(f.db, 1, { nombre: "Ana", total: 8000, senia: { monto, medio: "tarjeta" } });
    expect(escrituras(f).at(-1)?.metodos.values).toEqual([
      { lavaderoId: 1, pedidoId: 90, monto, medio: "tarjeta" },
    ]);
  });

  it.each(["Juan", "Ana María"])("teléfono conocido con otro nombre (%s) crea otro cliente", async (nombre) => {
    const f = fakeDb([lav, [{ id: 12, nombre: "Ana" }], [{ id: 42 }], [{ maxNumero: 3 }], [{ id: 92, numero: 4 }]]);
    await crearPedido(f.db, 1, { nombre, telefono: "11 2345-6789", total: 10 });
    expect(escrituras(f)[0].metodos.values).toEqual([{ lavaderoId: 1, nombre, telefono: "5491123456789" }]);
    expect(escrituras(f)[1].metodos.values[0]).toMatchObject({ clienteId: 42 });
  });

  it("el nombre se compara sin mayúsculas, también con acentos", async () => {
    const f = fakeDb([lav, [{ id: 12, nombre: "José Núñez" }], [{ maxNumero: 3 }], [{ id: 92, numero: 4 }]]);
    await crearPedido(f.db, 1, { nombre: "  JOSÉ NÚÑEZ ", telefono: "11 2345-6789", total: 10 });
    expect(escrituras(f)).toHaveLength(1);
    expect(escrituras(f)[0].metodos.values[0]).toMatchObject({ clienteId: 12 });
  });

  it.each([undefined, "", "   "])("teléfono %j crea un cliente sin teléfono", async (telefono) => {
    const f = fakeDb([lav, [{ id: 40 }], [{ maxNumero: 6 }], [{ id: 90, numero: 7 }]]);
    expect(await crearPedido(f.db, 1, { nombre: " Ana ", telefono, total: 10 })).toEqual({ id: 90, numero: 7 });
    expect(escrituras(f)[0].metodos.values).toEqual([{ lavaderoId: 1, nombre: "Ana", telefono: null }]);
    expect(escrituras(f)[1].metodos.values).toEqual([
      { lavaderoId: 1, clienteId: 40, numero: 7, total: 10, estado: "recibido" },
    ]);
  });

  it("teléfono nuevo crea el cliente con el teléfono normalizado", async () => {
    const f = fakeDb([lav, [], [{ id: 41 }], [], [{ id: 91, numero: 1 }]]);
    await crearPedido(f.db, 1, { nombre: "Ana", telefono: "11 2345-6789", total: 10 });
    expect(escrituras(f)[0].metodos.values).toEqual([{ lavaderoId: 1, nombre: "Ana", telefono: "5491123456789" }]);
    expect(escrituras(f)[1].metodos.values[0]).toMatchObject({ clienteId: 41, numero: 1 });
  });

  it("teléfono y nombre conocidos reutilizan el cliente", async () => {
    const f = fakeDb([lav, [{ id: 12, nombre: "Ana" }], [{ maxNumero: 3 }], [{ id: 92, numero: 4 }]]);
    await crearPedido(f.db, 1, { nombre: "Ana", telefono: "11 2345-6789", total: 10 });
    expect(escrituras(f)).toHaveLength(1);
    expect(escrituras(f)[0].metodos.values[0]).toMatchObject({ clienteId: 12, numero: 4 });
  });
});

describe("listarPedidos", () => {
  const params = async (filtro?: Parameters<typeof listarPedidos>[2]) => {
    const f = fakeDb([[]]);
    await listarPedidos(f.db, 4, filtro);
    return f.where(0).params;
  };

  it.each([undefined, { texto: "   " }])("sin estado ni búsqueda (%j) trae sólo los pendientes", async (filtro) => {
    const p = await params(filtro);
    expect(p).toContain(4);
    expect(p.flat()).toEqual(expect.arrayContaining(["recibido", "listo"]));
    expect(p.flat()).not.toContain("entregado");
    expect(p.flat()).not.toContain("cancelado");
  });

  it("agrega el estado", async () => {
    expect(await params({ estado: "listo" })).toEqual([4, "listo"]);
  });

  it.each([
    ["Ana", ["%Ana%"]],
    ["100%_\\", ["%100\\%\\_\\\\%"]],
    ["#12", ["%#12%", 12]],
    ["9", ["%9%", 9]],
    ["123", ["%123%", 123]],
    ["1234", ["%1234%", 1234, "%1234%"]],
    ["99999999999", ["%99999999999%", "%99999999999%"]],
    ["11 2345-6789", ["%11 2345-6789%", "%1123456789%", "5491123456789"]],
    ["#", ["%#%"]],
  ])("texto %j busca con %j", async (texto, esperados) => {
    expect(await params({ texto })).toEqual([4, ...esperados]);
  });

  it.each([
    [{ estado: "entregado" as const, limite: 11 }, [11]],
    [{ estado: "entregado" as const, texto: "ana", limite: 21 }, [21]],
    [{ estado: "entregado" as const }, undefined],
  ])("%j → limit %j en la query", async (filtro, esperado) => {
    const f = fakeDb([[]]);
    await listarPedidos(f.db, 4, filtro);
    expect(f.llamadas[0].metodos.limit).toEqual(esperado);
  });

  it("calcula el saldo como total menos pagado", async () => {
    const createdAt = new Date();
    const base = { cliente: "Ana", telefono: null, estado: "listo", total: 5000, createdAt };
    const f = fakeDb([[
      { ...base, id: 1, numero: 2, pagado: 1200 },
      { ...base, id: 2, numero: 1, pagado: null },
    ]]);
    expect((await listarPedidos(f.db, 4)).map((p) => p.saldo)).toEqual([3800, 5000]);
  });
});
