// ML → Isla de Pascua: lectura de las respuestas de Mercado Libre.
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

  const api = { CITY_ID, hash, jsonArrayAfter, parseCalc, classifyApi, cacheKeys };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.IPC_PARSE = api;
})();
