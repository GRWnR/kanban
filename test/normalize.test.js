import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, color, optColor, optDate, optPriority } from "../public/normalize.js";

test("rechaza entradas que no son un estado", () => {
  for (const v of [null, undefined, 1, "x", {}, { boards: "x" }, { boards: [] }, { boards: [null, 3] }]) {
    assert.equal(normalize(v), null);
  }
});

test("completa campos que faltan con valores por defecto", () => {
  const s = normalize({ boards: [{ columns: [{ cards: [{}] }] }] });
  const b = s.boards[0];
  assert.equal(b.name, "Tablero");
  assert.equal(b.columns[0].name, "Columna");
  assert.equal(b.columns[0].cards[0].title, "Sin título");
  assert.ok(b.id && b.columns[0].id && b.columns[0].cards[0].id);
});

test("descarta etiquetas de tarjeta que no existen en el tablero", () => {
  const s = normalize({
    boards: [{ labels: [{ id: "l1", name: "A" }], columns: [{ cards: [{ title: "t", labels: ["l1", "zz"] }] }] }]
  });
  assert.deepEqual(s.boards[0].columns[0].cards[0].labels, ["l1"]);
});

test("valida colores hexadecimales", () => {
  assert.equal(color("#abcdef"), "#abcdef");
  assert.equal(color("red"), "#0079bf");
  assert.equal(optColor("#ABCDEF"), "#ABCDEF");
  assert.equal(optColor("#abc"), null);
  assert.equal(optColor(undefined), null);
});

test("valida la fecha de vencimiento", () => {
  assert.equal(optDate("2026-03-15"), "2026-03-15");
  for (const v of ["2026-02-31", "2026-13-01", "15/03/2026", "2026-3-5", "", null, undefined, 20260315, {}]) {
    assert.equal(optDate(v), null, String(v));
  }
});

test("valida la prioridad", () => {
  for (const p of ["low", "medium", "high", "urgent"]) assert.equal(optPriority(p), p);
  for (const v of ["", "LOW", "toString", "__proto__", null, undefined, 1]) assert.equal(optPriority(v), null, String(v));
});

test("las tarjetas guardan due y priority, y las antiguas los rellenan con null", () => {
  const s = normalize({ boards: [{ columns: [{ cards: [
    { title: "nueva", due: "2026-03-15", priority: "high" },
    { title: "vieja" },
    { title: "mala", due: "ayer", priority: "ya" }
  ] }] }] });
  const [a, b, c] = s.boards[0].columns[0].cards;
  assert.deepEqual([a.due, a.priority], ["2026-03-15", "high"]);
  assert.deepEqual([b.due, b.priority], [null, null]);
  assert.deepEqual([c.due, c.priority], [null, null]);
  assert.deepEqual(normalize(s), s);
});

test("es idempotente", () => {
  const once = normalize({ boards: [{ name: "X", columns: [{ name: "C", cards: [{ title: "T", desc: "d" }] }] }] });
  assert.deepEqual(normalize(once), once);
});
