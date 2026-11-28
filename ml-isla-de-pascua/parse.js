// ML → Isla de Pascua: lectura de las respuestas de Mercado Libre (calculadora, API
// pública, carro) y la lógica de rondas de "Actualizar envíos".
// Funciones puras (sin DOM ni red), para poder probarlas con Node: tests/parse.test.js.
// En la extensión se cargan antes que content.js y quedan en globalThis.IPC_PARSE.

(() => {
  "use strict";

  const CITY_ID = "TUxDQ0lTTDQ1NjI3"; // Isla De Pascua, Región de Valparaíso

  // Huella corta (FNV-1a de 32 bits) para no guardar el id de usuario ni la dirección
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  // Extrae el arreglo JSON que sigue a `key` (p. ej. "shipping_promises":[…]) en un HTML
  function jsonArrayAfter(html, key) {
    const i = html.indexOf(key);
    if (i < 0) return null;
    const start = html.indexOf("[", i + key.length);
    if (start < 0 || start > i + key.length + 2) return null;
    let depth = 0, inStr = false;
    for (let k = start; k < html.length; k++) {
      const c = html[k];
      if (inStr) {
        if (c === "\\") k++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === "[") depth++;
      else if (c === "]" && --depth === 0) {
        try { return JSON.parse(html.slice(start, k + 1)); } catch (_) { return null; }
      }
    }
    return null;
  }

  // Calculadora de envíos de la ficha (www.mercadolibre.cl/gz/shipping-calculator).
  // Resultado:
  //   null                         → sin sesión: no se sabe la dirección (usar la API)
  //   { away: true, ctx }          → la dirección de la cuenta no está en la isla (usar la API)
  //   { unknown: true, ctx }       → formato que no se reconoce (usar la API para este producto)
  //   { status: "ok"|"no", exact: true, ctx, … } → cotización real para la cuenta
  // `ctx` identifica cuenta + dirección (sin guardarlas): si cambia, la caché no sirve.
  // Sin "user_id" no se puede saber de qué cuenta es: ctx = null y el resultado se usa
  // solo en esa página, sin guardarlo (dos cuentas no deben compartir precios).
  function parseCalc(html) {
    if (!html || typeof html !== "string") return null;
    const dest = (html.match(/"destinationValue":"([^"]*)"/) || [])[1];
    if (!dest) return null;
    const user = (html.match(/"user_id":(\d+)/) || [])[1] || "";
    const addr = (html.match(/"buyer_address":\{"text":"([^"]*)"/) || [])[1] || "";
    const ctx = user ? hash(user + "|" + dest + "|" + addr) : null;
    if (!dest.endsWith(CITY_ID)) return { away: true, ctx };
    const list = jsonArrayAfter(html, '"shipping_promises":');
    const opts = (Array.isArray(list) ? list : []).filter(
      (p) => p && typeof p.cost === "number" && p.cost >= 0 && (p.type === "address" || p.type === "agency")
    );
    if (opts.length) {
      // La más barata; a igual precio, a domicilio
      const best = opts.reduce((a, b) =>
        b.cost < a.cost || (b.cost === a.cost && b.type === "address" && a.type !== "address") ? b : a);
      const edt = best.estimated_delivery_time || {};
      return {
        status: "ok",
        exact: true,
        ctx,
        cost: best.free_shipping ? 0 : best.cost,
        type: best.type,
        date: edt.date || null,
        dateTo: (edt.offset && edt.offset.date) || null,
      };
    }
    if (Array.isArray(list) && !list.length && /no podemos enviar este producto/i.test(html))
      return { status: "no", exact: true, ctx, reason: "No envía a Isla de Pascua" };
    return { unknown: true, ctx };
  }

  // API pública: /items/{ID}/shipping_options?city_to=…
  // Los 404 "NSOPublicAPI" sin "not found" son rechazos de ruta: en nov 2026 coincidieron
  // con "no podemos enviar este producto" en la calculadora en todos los casos probados.
  function classifyApi(status, body) {
    body = body || {};
    const ok = status >= 200 && status < 300;
    if (ok && Array.isArray(body.options) && body.options.length) {
      const best = body.options.reduce((a, b) => ((b.cost ?? 1e12) < (a.cost ?? 1e12) ? b : a));
      return {
        status: "ok",
        cost: best.cost,
        type: best.shipping_option_type, // "address" (a domicilio) | "agency" (retiro en agencia)
        date: best.estimated_delivery_time?.date || null,
        dateTo: best.estimated_delivery_time?.offset?.date || null,
      };
    }
    const detail = JSON.stringify(body.cause || body.message || "");
    if (/stock out/i.test(detail)) return { status: "no", reason: "Sin stock" };
    if (/route|restricted/i.test(detail)) return { status: "no", reason: "No envía a Isla de Pascua" };
    if (ok) return { status: "no", reason: "Sin opciones de envío" };
    if (status === 404 && /NSOPublicAPI/i.test(body.message || "") && !/not found/i.test(detail))
      return { status: "no", reason: "No envía a Isla de Pascua" };
    return { status: "unknown", reason: `Sin dato (${status})` };
  }

  // Claves de caché. Las de la cuenta llevan la huella; sin huella no se guardan
  // entre visitas (me/pdp devuelven null): el resultado vale solo en esa página.
  const cacheKeys = {
    pub: (id) => "ipc3:pub:" + id,
    me: (ctx, id) => (ctx ? `ipc3:me:${ctx}:${id}` : null),
    pdp: (ctx, id) => (ctx ? `pdp:${ctx}:${id}` : null),
  };

  // ---------- carro de compras (www.mercadolibre.cl/gz/cart/v2) ----------
  // El HTML del carro trae, por cada producto, su estado de envío a la dirección de la
  // cuenta: "item":{"id":"MLC…",…,"item_status":"not_shippable"|"paused"|…}.
  // En nov 2026, con dirección en la isla, todos los productos que llegaban según la
  // calculadora salían "not_shippable" (solo se podían comprar con "Comprar ahora").
  // Resultado: null (sin sesión o formato desconocido) | { items: [{ id, status }] }.
  // No se guarda nada del carro: solo se usa para sacar la conclusión (cartVerdict).
  function parseCart(html) {
    if (!html || typeof html !== "string") return null;
    const items = [];
    const seen = new Set();
    for (const m of html.matchAll(/"item":\{"id":"(MLC\d+)"[^{}]*?"item_status":"([a-z_]+)"/g)) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      items.push({ id: m[1], status: m[2] });
    }
    if (items.length) return { items };
    // Carro vacío: la página lo dice con el total de productos en 0
    if (/"total_items_count":0\b/.test(html)) return { items: [] };
    return null;
  }

  // ¿El carro acepta productos que llegan a la isla? Compara el estado del carro con lo
  // que sabe la extensión de cada producto (results: id -> resultado de la consulta).
  //   "blocked" → productos que llegan aparecen como no enviables en el carro
  //   "works"   → productos que llegan aparecen disponibles en el carro
  //   "mixed"   → hay de los dos
  //   null      → no hay con qué concluir (carro vacío, agotados, pausados…)
  const CART_BLOCKED = new Set(["not_shippable"]);
  // "active": comprobado el 27/11/2026 con una dirección en Santiago ("available", por si acaso)
  const CART_OK = new Set(["active", "available"]);
  function cartVerdict(items, results) {
    let blocked = 0, works = 0;
    for (const it of items || []) {
      const r = results && (results instanceof Map ? results.get(it.id) : results[it.id]);
      if (!r || r.status !== "ok") continue; // solo cuentan los que sí llegan a la isla
      if (CART_BLOCKED.has(it.status)) blocked++;
      else if (CART_OK.has(it.status)) works++;
    }
    if (blocked && works) return "mixed";
    if (blocked) return "blocked";
    if (works) return "works";
    return null;
  }

  // Aviso del carro para el panel y la ficha ("" = no mostrar nada).
  //   where: "island" (sesión con dirección en la isla, confirmada por la calculadora),
  //          "away" (dirección elegida fuera de la isla) o "unknown" (sin sesión, o la
  //          calculadora no respondió).
  //   info:  última conclusión guardada { state, seen, ctx } (o null); ctx: huella actual.
  // Solo se avisa con la dirección de la isla confirmada: con una dirección del
  // continente el carro sí funciona, y un aviso ahí llevaría a error.
  const CART_KEEP_MS = 14 * 24 * 60 * 60 * 1000; // una conclusión vale 14 días
  function cartMessage(where, info, ctx, now) {
    if (where !== "island") return "";
    const fresh = !!(info && info.state && info.ctx === ctx && now - info.seen < CART_KEEP_MS);
    if (fresh && info.state === "works") return "";
    if (fresh && (info.state === "blocked" || info.state === "mixed")) {
      const d = new Date(info.seen);
      const when = `${d.getDate()}/${d.getMonth() + 1}`;
      return info.state === "blocked"
        ? `🛒 El carro de Mercado Libre no está aceptando envíos a la isla (revisado el ${when}). Compra cada producto con «Comprar ahora».`
        : `🛒 El carro rechazó algunos productos que sí llegan a la isla (revisado el ${when}). Si no te deja, usa «Comprar ahora».`;
    }
    // Sin datos (carro vacío, nunca revisado, o la revisión es antigua)
    return "🛒 Ojo: el carro de Mercado Libre podría no aceptar envíos a la isla. Si no te deja comprar, usa «Comprar ahora» en el producto.";
  }

  // ---------- rondas de consulta ----------
  // "Actualizar envíos" empieza una ronda nueva. Lo que se pidió en una ronda anterior y
  // responde tarde no debe tocar la pantalla ni la caché: guard(fn) solo ejecuta fn si
  // la ronda no cambió desde que se creó.
  function createRounds() {
    let gen = 0;
    return {
      current: () => gen,
      next: () => ++gen,
      guard(fn) {
        const mine = gen;
        return (...args) => (mine === gen ? fn(...args) : undefined);
      },
    };
  }

  const api = { CITY_ID, hash, jsonArrayAfter, parseCalc, classifyApi, cacheKeys, parseCart, cartVerdict, cartMessage, createRounds };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.IPC_PARSE = api;
})();
