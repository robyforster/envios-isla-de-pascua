// Pruebas de ml-isla-de-pascua/parse.js. Ejecutar:  node --test tests/
// Los HTML imitan la estructura real de la calculadora de envíos de Mercado Libre
// (nov 2026), sin datos personales: usuario, dirección y montos son de ejemplo.

const test = require("node:test");
const assert = require("node:assert/strict");
const { CITY_ID, parseCalc, classifyApi, jsonArrayAfter, cacheKeys, parseCart, cartVerdict, cartMessage, createRounds } = require("../ml-isla-de-pascua/parse.js");

const ISLAND = "CL-VS_" + CITY_ID;
const SANTIAGO = "CL-RM_TUxDQ0xBUzc5OTM"; // otra ciudad, solo de ejemplo

function calcHtml({ dest = ISLAND, user = "1000001", addr = "Calle Ejemplo 123", promises, text = "" } = {}) {
  const parts = [`<html><body><script>melidata("add","user",{${user ? `"user_id":${user}` : ""}});</script>`];
  parts.push(`<div>Opciones de envío ${text}</div>`);
  parts.push(`<script>window.__STATE__={"buyer_address":{"text":"${addr}","color":"BLACK"},`);
  if (promises !== undefined) parts.push(`"event_data":{"item_id":"MLC1","shipping_promises":${JSON.stringify(promises)}},`);
  parts.push(`"destinationValue":"${dest}"};</script></body></html>`);
  return parts.join("");
}
const promise = (type, cost, extra = {}) => ({
  type,
  cost,
  list_cost: 0,
  free_shipping: false,
  discount_type: "none",
  estimated_delivery_time: { date: "2026-11-20T03:00:00Z", offset: { date: "2026-11-25T03:00:00Z" } },
  ...extra,
});

// ---------- calculadora ----------

test("producto voluminoso: usa el costo real de la cuenta, no el de la API", () => {
  const q = parseCalc(calcHtml({ promises: [promise("address", 101101)] }));
  assert.equal(q.status, "ok");
  assert.equal(q.exact, true);
  assert.equal(q.cost, 101101);
  assert.equal(q.type, "address");
  assert.equal(q.date, "2026-11-20T03:00:00Z");
  assert.equal(q.dateTo, "2026-11-25T03:00:00Z");
});

test("envío gratis con la cuenta (free_shipping) queda en $0", () => {
  const q = parseCalc(calcHtml({ promises: [promise("agency", 0, { free_shipping: true, list_cost: 3250 })] }));
  assert.equal(q.status, "ok");
  assert.equal(q.cost, 0);
  assert.equal(q.type, "agency");
});

test("meli+ cubre parte: se usa el costo final que cobra Mercado Libre", () => {
  const q = parseCalc(calcHtml({ promises: [promise("agency", 1090, { discount_type: "ratio" })] }));
  assert.equal(q.cost, 1090);
});

test("con varias opciones elige la más barata; a igual precio, a domicilio", () => {
  let q = parseCalc(calcHtml({ promises: [promise("address", 9000), promise("agency", 5990)] }));
  assert.equal(q.cost, 5990);
  assert.equal(q.type, "agency");
  q = parseCalc(calcHtml({ promises: [promise("agency", 5990), promise("address", 5990)] }));
  assert.equal(q.type, "address");
});

test("no envía: lista vacía y el aviso de Mercado Libre", () => {
  const q = parseCalc(calcHtml({ promises: [], text: "Por el momento no podemos enviar este producto a tu ubicación actual." }));
  assert.equal(q.status, "no");
  assert.equal(q.exact, true);
});

test("lista vacía sin el aviso: no se inventa un 'No envía'", () => {
  const q = parseCalc(calcHtml({ promises: [] }));
  assert.equal(q.unknown, true);
});

test("sin sesión (página para elegir dirección): null, se usa la API", () => {
  assert.equal(parseCalc('<html><body><div id="addresses-hub"></div></body></html>'), null);
  assert.equal(parseCalc(""), null);
  assert.equal(parseCalc(null), null);
});

test("dirección de la cuenta fuera de la isla: away, se usa la API", () => {
  const q = parseCalc(calcHtml({ dest: SANTIAGO, promises: [promise("address", 3990)] }));
  assert.equal(q.away, true);
  assert.equal(q.status, undefined);
});

test("formato desconocido (sin shipping_promises): unknown, nunca 'exacto'", () => {
  const q = parseCalc(calcHtml({}));
  assert.equal(q.unknown, true);
  assert.equal(q.exact, undefined);
});

test("opciones con forma inesperada se ignoran", () => {
  const q = parseCalc(calcHtml({ promises: [{ type: "address", cost: "gratis" }, { type: "drone", cost: 10 }] }));
  assert.equal(q.unknown, true);
});

// ---------- cuenta y dirección (caché) ----------

test("la huella cambia con otra cuenta o con otra dirección, y no guarda los datos", () => {
  const p = [promise("address", 5000)];
  const a = parseCalc(calcHtml({ user: "111", addr: "Calle A 1", promises: p })).ctx;
  const a2 = parseCalc(calcHtml({ user: "111", addr: "Calle A 1", promises: [promise("agency", 0)] })).ctx;
  const otherUser = parseCalc(calcHtml({ user: "222", addr: "Calle A 1", promises: p })).ctx;
  const otherAddr = parseCalc(calcHtml({ user: "111", addr: "Calle B 2", promises: p })).ctx;
  assert.equal(a, a2, "misma cuenta y dirección → misma huella");
  assert.notEqual(a, otherUser, "otra cuenta → otra huella");
  assert.notEqual(a, otherAddr, "otra dirección → otra huella");
  assert.ok(!a.includes("111") && !/calle/i.test(a), "la huella no contiene el usuario ni la dirección");
});

test("también hay huella cuando la dirección está fuera de la isla o el formato es raro", () => {
  assert.ok(parseCalc(calcHtml({ dest: SANTIAGO })).ctx);
  assert.ok(parseCalc(calcHtml({})).ctx);
});

test("sin user_id: precio exacto igual, pero sin huella (no se guarda entre visitas)", () => {
  const a = parseCalc(calcHtml({ user: "", addr: "Calle A 1", promises: [promise("address", 5000)] }));
  const b = parseCalc(calcHtml({ user: "", addr: "Calle A 1", promises: [promise("address", 5000)] }));
  assert.equal(a.status, "ok");
  assert.equal(a.exact, true);
  assert.equal(a.ctx, null);
  assert.equal(b.ctx, null, "dos cuentas sin user_id no comparten huella");
});

test("claves de caché: la de la cuenta lleva la huella; sin huella no se guarda", () => {
  assert.equal(cacheKeys.pub("MLC1"), "ipc3:pub:MLC1");
  assert.equal(cacheKeys.me(null, "MLC1"), null);
  assert.notEqual(cacheKeys.me("aaa", "MLC1"), cacheKeys.me("bbb", "MLC1"));
  assert.ok(cacheKeys.me("aaa", "MLC1").startsWith("ipc3:me:"));
});

test("claves de la revisión de fichas: separadas por cuenta; sin huella no se guardan", () => {
  assert.notEqual(cacheKeys.pdp("aaa", "MLC1"), cacheKeys.pdp("bbb", "MLC1"));
  assert.ok(cacheKeys.pdp("aaa", "MLC1").startsWith("pdp:"));
  assert.equal(cacheKeys.pdp(null, "MLC1"), null);
  assert.equal(cacheKeys.pdp("", "MLC1"), null);
});

// ---------- extracción de JSON ----------

test("jsonArrayAfter respeta corchetes y comillas dentro de textos", () => {
  const html = 'x "k":[{"a":"[no]","b":"comilla \\" ]"},[1,2]] y';
  assert.deepEqual(jsonArrayAfter(html, '"k":'), [{ a: "[no]", b: 'comilla " ]' }, [1, 2]]);
  assert.equal(jsonArrayAfter("sin clave", '"k":'), null);
  assert.equal(jsonArrayAfter('"k":[1,2', '"k":'), null);
});

// ---------- API pública ----------

test("API 200 con opciones: la más barata", () => {
  const r = classifyApi(200, {
    options: [
      { cost: 9090, shipping_option_type: "agency", estimated_delivery_time: { date: "2026-11-20T00:00:00-03:00" } },
      { cost: 30000, shipping_option_type: "address" },
    ],
  });
  assert.deepEqual(r, { status: "ok", cost: 9090, type: "agency", date: "2026-11-20T00:00:00-03:00", dateTo: null });
});

test("API 404 de ruta (NSOPublicAPI): No envía", () => {
  const r = classifyApi(404, { message: "NSOPublicAPI error", cause: [{ "trace-id": "x" }, { detail: "no available options" }] });
  assert.equal(r.status, "no");
});

test("API 404 de producto inexistente: Sin dato, no 'No envía'", () => {
  const r = classifyApi(404, { message: "NSOPublicAPI error", cause: [{ detail: "item not found" }] });
  assert.equal(r.status, "unknown");
});

test("API 403, 500 o cuerpo vacío: Sin dato", () => {
  assert.equal(classifyApi(403, { message: "forbidden" }).status, "unknown");
  assert.equal(classifyApi(500, {}).status, "unknown");
  assert.equal(classifyApi(404, {}).status, "unknown");
  assert.equal(classifyApi(0, null).status, "unknown");
});

test("API: sin stock y ruta restringida", () => {
  assert.equal(classifyApi(400, { cause: ["stock out"] }).reason, "Sin stock");
  assert.equal(classifyApi(400, { message: "route restricted" }).reason, "No envía a Isla de Pascua");
  assert.equal(classifyApi(200, { options: [] }).reason, "Sin opciones de envío");
});

// ---------- carro de compras ----------
// Imita el bloque "tracking" del carro (nov 2026), sin datos personales.
function cartHtml(items, total = items.length) {
  const its = items.map(([id, status]) =>
    `{"quantity":1,"unit_price":6490,"currency_id":"CLP","item":{"id":"${id}","variation_id":"not_apply","listing_type":"gold_special","combinable":false,"item_status":"${status}","highlights":{"id":"not_apply"},"pid":"MLCU1"}}`);
  return `<html><script>{"tracking":{"loyalty_level":6,"items":[${its.join(",")}]},"resale":{"total_items_count":${total}}}</script></html>`;
}

test("carro: lee id y estado de envío de cada producto, sin repetir", () => {
  const c = parseCart(cartHtml([["MLC2085771646", "not_shippable"], ["MLC4465852524", "paused"], ["MLC2085771646", "not_shippable"]]));
  assert.deepEqual(c.items, [
    { id: "MLC2085771646", status: "not_shippable" },
    { id: "MLC4465852524", status: "paused" },
  ]);
});

test("carro vacío: lista vacía; sin sesión o sin datos: null", () => {
  assert.deepEqual(parseCart(cartHtml([], 0)), { items: [] });
  assert.equal(parseCart("<html>Ingresa tu e-mail</html>"), null);
  assert.equal(parseCart(""), null);
});

test("carro: concluye si acepta los productos que llegan a la isla", () => {
  const ok = { status: "ok" }, no = { status: "no" };
  const res = new Map([["MLC1", ok], ["MLC2", ok], ["MLC3", no]]);
  assert.equal(cartVerdict([{ id: "MLC1", status: "not_shippable" }], res), "blocked");
  assert.equal(cartVerdict([{ id: "MLC1", status: "active" }], res), "works");
  assert.equal(cartVerdict([{ id: "MLC1", status: "active" }, { id: "MLC2", status: "not_shippable" }], res), "mixed");
  // Un producto que no llega a la isla y el carro rechaza no dice nada del carro
  assert.equal(cartVerdict([{ id: "MLC3", status: "not_shippable" }], res), null);
  // Pausados, agotados o sin consulta: sin conclusión
  assert.equal(cartVerdict([{ id: "MLC1", status: "paused" }, { id: "MLC9", status: "not_shippable" }], res), null);
  assert.equal(cartVerdict([], res), null);
});

// ---------- rondas ("Actualizar envíos") ----------

test("una respuesta de la ronda anterior que llega tarde no se aplica ni se guarda", async () => {
  const rounds = createRounds();
  const shown = [], saved = [];
  // Consulta controlada: se resuelve cuando la prueba quiere
  const pending = () => { let resolve; const p = new Promise((r) => (resolve = r)); return { p, resolve }; };
  const run = (q) => {
    const apply = rounds.guard((r) => shown.push(r));
    const save = rounds.guard((r) => saved.push(r));
    return q.p.then((r) => { save(r); apply(r); });
  };

  const old = pending();
  const doneOld = run(old); // ronda 0
  rounds.next(); // el usuario presiona "Actualizar"
  const fresh = pending();
  const doneFresh = run(fresh); // ronda 1

  fresh.resolve("nueva");
  await doneFresh;
  old.resolve("vieja"); // la vieja llega después
  await doneOld;

  assert.deepEqual(shown, ["nueva"]);
  assert.deepEqual(saved, ["nueva"]);
  assert.equal(rounds.current(), 1);
});

// ---------- aviso del carro ----------

test("aviso del carro: nunca con dirección del continente ni sin saber la dirección", () => {
  const now = Date.UTC(2026, 10, 27, 15);
  const blocked = { state: "blocked", seen: now - 3600e3, ctx: "abc" };
  // Dirección del continente con carro activo (o lo que sea guardado): nada
  assert.equal(cartMessage("away", blocked, "abc", now), "");
  assert.equal(cartMessage("away", null, "abc", now), "");
  // Sin sesión o sin respuesta de la calculadora: nada
  assert.equal(cartMessage("unknown", blocked, "abc", now), "");
  assert.equal(cartMessage("unknown", null, null, now), "");
});

test("aviso del carro con dirección en la isla", () => {
  const now = Date.UTC(2026, 10, 27, 15);
  const day = 24 * 3600e3;
  // Bloqueado reciente: lo dice con la fecha
  assert.match(cartMessage("island", { state: "blocked", seen: now - day, ctx: "abc" }, "abc", now), /no está aceptando.*Comprar ahora/);
  assert.match(cartMessage("island", { state: "mixed", seen: now - day, ctx: "abc" }, "abc", now), /algunos productos/);
  // El carro acepta: nada
  assert.equal(cartMessage("island", { state: "works", seen: now - day, ctx: "abc" }, "abc", now), "");
  // Sin datos, de otra cuenta/dirección o de hace más de 14 días: advertencia general
  assert.match(cartMessage("island", null, "abc", now), /podría no aceptar/);
  assert.match(cartMessage("island", { state: "works", seen: now - day, ctx: "otra" }, "abc", now), /podría no aceptar/);
  assert.match(cartMessage("island", { state: "blocked", seen: now - 15 * day, ctx: "abc" }, "abc", now), /podría no aceptar/);
});
