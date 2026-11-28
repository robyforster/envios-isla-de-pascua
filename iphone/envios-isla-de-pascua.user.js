// ==UserScript==
// @name         Envíos a Isla de Pascua
// @description  Marca que productos de Mercado Libre Chile llegan a Isla de Pascua y oculta los que no. No oficial.
// @version      1.1.9
// @namespace    https://github.com/robyforster/envios-isla-de-pascua
// @homepageURL  https://github.com/robyforster/envios-isla-de-pascua
// @updateURL    https://raw.githubusercontent.com/robyforster/envios-isla-de-pascua/main/iphone/envios-isla-de-pascua.user.js
// @downloadURL  https://raw.githubusercontent.com/robyforster/envios-isla-de-pascua/main/iphone/envios-isla-de-pascua.user.js
// @match        *://*.mercadolibre.cl/*
// @run-at       document-end
// @inject-into  content
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==

(() => {
  // Estilos de la extensión
  const css = ".ipc-badge {\n  font: 600 12px/1.35 -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n  margin: 6px 8px 8px;\n  padding: 5px 8px;\n  border-radius: 6px;\n  background: #eef2f5;\n  color: #333;\n}\n.ipc-badge[data-status=\"ok\"] { background: #e3f6e8; color: #0b6b2b; }\n.ipc-badge[data-status=\"no\"] { background: #fde8e8; color: #9b1c1c; }\n.ipc-badge[data-status=\"unknown\"] { background: #f1f1f1; color: #666; }\n\n.ipc-no { opacity: 0.45; }\n/* Dirección elegida fuera de la isla: se informa, pero no se atenúa */\n.ipc-away .ipc-no { opacity: 1; }\n.ipc-hidden { display: none !important; }\n\n.ipc-pdp {\n  font: 600 14px/1.4 -apple-system, BlinkMacSystemFont, sans-serif;\n  padding: 8px 12px;\n  margin: 0 0 12px;\n  border-radius: 8px;\n  background: #eef2f5;\n}\n.ipc-pdp[data-status=\"ok\"] { background: #e3f6e8; color: #0b6b2b; }\n.ipc-pdp[data-status=\"no\"] { background: #fde8e8; color: #9b1c1c; }\n.ipc-pdp .ipc-cart-note { font-weight: 500; font-size: 13px; color: #8a5a00; margin-top: 4px; }\n\n#ipc-panel {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n  /* Por debajo de las ventanas de Mercado Libre (p. ej. \"Abre la app\"), que deben\n     poder cerrarse; por encima del contenido normal de la página. */\n  z-index: 900;\n  background: #fff;\n  color: #222;\n  border: 1px solid #ddd;\n  border-radius: 10px;\n  box-shadow: 0 6px 24px rgba(0,0,0,.18);\n  padding: 10px 14px;\n  font: 13px/1.5 -apple-system, BlinkMacSystemFont, sans-serif;\n  min-width: 210px;\n}\n#ipc-panel .ipc-head {\n  all: unset;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  cursor: pointer;\n  margin-bottom: 6px;\n}\n#ipc-panel .ipc-title { font-weight: 700; }\n#ipc-panel .ipc-stats { color: #444; white-space: nowrap; }\n#ipc-panel .ipc-chevron { margin-left: auto; color: #888; }\n#ipc-panel.ipc-collapsed { padding: 6px 12px; min-width: 0; }\n#ipc-panel.ipc-collapsed .ipc-head { margin-bottom: 0; }\n#ipc-panel.ipc-collapsed .ipc-name { display: none; }\n#ipc-panel.ipc-collapsed > :not(.ipc-head) { display: none; }\n#ipc-panel label { display: block; cursor: pointer; }\n#ipc-panel input { margin-right: 6px; }\n#ipc-panel .ipc-plan { margin-top: 4px; }\n#ipc-panel select { margin-left: 4px; font: inherit; }\n#ipc-panel .ipc-refresh { display: block; margin: 6px 0 2px; padding: 3px 8px; font: inherit; font-size: 12px; cursor: pointer; border: 1px solid #ccc; border-radius: 6px; background: #f7f7f7; color: #333; }\n#ipc-panel .ipc-detected { font-size: 11px; color: #666; }\n#ipc-panel .ipc-away-note { font-size: 11px; color: #8a5a00; margin-top: 4px; max-width: 260px; }\n#ipc-panel .ipc-cart-note { font-size: 11px; color: #8a5a00; margin-top: 4px; max-width: 260px; }\n\n/* Mercado Libre fija la altura de cada casilla de la grilla (height: 100%).\n   Con la etiqueta, la tarjeta queda más alta y se montaba sobre la fila o el\n   bloque de abajo. Se deja crecer la casilla para que la fila se ajuste. */\n.ui-search-layout__item.ipc-card {\n  height: auto !important;\n  max-height: none !important;\n}\n";
  const addStyle = () => {
    const s = document.createElement("style");
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  };
  addStyle();

  const gm = typeof GM !== "undefined" && GM && GM.getValue ? GM : null;
  const isCacheKey = (k) => /^(ipc\d*|pdp):/.test(k);
  const parse = (v) => { try { return v == null ? undefined : JSON.parse(v); } catch (_) { return undefined; } };

  const browser = {
    runtime: { sendMessage: async () => ({ free: null }) },
    storage: {
      local: {
        async get(k) {
          let raw;
          try {
            if (isCacheKey(k)) raw = sessionStorage.getItem("ipc-us:" + k);
            else raw = gm ? await gm.getValue(k) : localStorage.getItem("ipc-us:" + k);
          } catch (_) {}
          return { [k]: parse(raw) };
        },
        async set(obj) {
          for (const [k, v] of Object.entries(obj)) {
            const raw = JSON.stringify(v);
            try {
              if (isCacheKey(k)) sessionStorage.setItem("ipc-us:" + k, raw);
              else if (gm) await gm.setValue(k, raw);
              else localStorage.setItem("ipc-us:" + k, raw);
            } catch (_) {}
          }
        },
      },
    },
  };
  const chrome = browser;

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

  // ML → Isla de Pascua
  // Consulta la API pública de envíos de Mercado Libre para cada producto visible
  // usando como destino la ciudad "Isla De Pascua" (id TUxDQ0lTTDQ1NjI3) y
  // marca / oculta los que no llegan.

  (() => {
    "use strict";

    // Lectura de respuestas de Mercado Libre: parse.js (se carga antes que este archivo)
    const { CITY_ID, parseCalc, classifyApi, cacheKeys, parseCart, cartVerdict, cartMessage, createRounds } = globalThis.IPC_PARSE;
    const API = (id) =>
      `https://api.mercadolibre.com/items/${id}/shipping_options?city_to=${CITY_ID}`;
    const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas
    const MAX_PARALLEL = 4;

    const ext = typeof browser !== "undefined" ? browser : chrome;
    const store = ext?.storage?.local;

    // ---------- estado ----------
    let hideNo = false;
    let hideUnknown = false;
    let collapsed = null; // null = según el ancho de pantalla (plegado en teléfonos)
    // Plan meli+ del usuario. Reglas de envío de mercadolibre.cl/melimas (nov 2026):
    // - Carritos desde $9.990 en productos con etiqueta meli+: envío gratis; si el
    //   envío cuesta más de $8.000, se paga la diferencia.
    // - Bajo $9.990: descuento observado en checkout de $3.000 ($9.090 -> $6.090).
    // Hoy Esencial y Total tienen las mismas reglas de envío; quedan separadas
    // por si Mercado Libre las cambia.
    const PLANS = {
      none: { name: "Sin meli+" },
      // Detectado automáticamente: se sabe que es socio, no si es Esencial o Total
      // (para envíos da lo mismo: las reglas son iguales)
      meliplus: { name: "meli+", threshold: 9990, freeCap: 8000, underDiscount: 3000 },
      esencial: { name: "meli+ Esencial", threshold: 9990, freeCap: 8000, underDiscount: 3000 },
      total: { name: "meli+ Total", threshold: 9990, freeCap: 8000, underDiscount: 3000 },
    };
    let plan = "auto"; // "auto" | "none" | "esencial" | "total"

    // ¿El usuario con sesión iniciada es socio meli+? El menú de la cuenta (en todas
    // las páginas de ML) muestra a los socios una insignia "…beneficios por ser Meli más".
    function detectMeliPlus() {
      // La clase cambia según la página (búsqueda, ficha…); la imagen de meli+ y su texto no
      for (const img of document.querySelectorAll("img[src*='meliplus'], .user-menu__user-pill-image, [class*='user-pill'] img")) {
        if (/por ser meli\s*(\+|m[aá]s)/i.test(img.alt || "")) return true;
      }
      // En el sitio móvil la insignia no siempre está: se usa lo leído de /melimas
      return !!(meliInfo && meliInfo.member);
    }
    function effectivePlan() {
      if (plan !== "auto") return plan;
      if (meliInfo && meliInfo.member && PLANS[meliInfo.plan]) return meliInfo.plan;
      return detectMeliPlus() ? "meliplus" : "none";
    }

    // ---------- plan meli+ leído de www.mercadolibre.cl/melimas ----------
    // Esa página dice "Eres Meli+ Total" (o Esencial) a los socios. Se lee cada 12 horas
    // y se guarda, así sirve también en páginas donde la insignia no aparece (iPhone).
    const MELI_TTL_MS = 12 * 60 * 60 * 1000;
    let meliInfo = null; // { member: bool, plan: "esencial"|"total"|…, t }
    function parseMeli(html) {
      if (!html) return null;
      const m = String(html).match(/Eres Meli\+\s*(Esencial|Total|Mega)/i);
      if (m) return { member: true, plan: m[1].toLowerCase() };
      if (/Suscr[ií]bete a Meli\+/i.test(html) && !/account-verification|captcha/i.test(html.slice(0, 5000))) return { member: false, plan: "none" };
      return null;
    }

    // ¿Mercado Libre ya dice "gratis" para la cuenta y dirección del usuario?
    // Ese texto lo calcula ML con la sesión (incluye meli+), la API pública no.
    const FREE_RE = /(env[ií]o|llega|retira)\s+gratis/i;
    function textWithoutOurs(el) {
      if (!el) return "";
      let t = el.innerText || el.textContent || "";
      el.querySelectorAll(".ipc-badge, .ipc-pdp").forEach((b) => { t = t.replace(b.innerText || b.textContent || "", ""); });
      return t;
    }
    const memCache = new Map(); // clave de caché -> resultado
    const inflight = new Map(); // id -> Promise: un producto repetido en la página se consulta una vez
    const queue = [];
    let running = 0;
    // Rondas: "Actualizar" empieza una nueva y los resultados de antes ya no se aplican
    // (lógica en parse.js, createRounds, con pruebas)
    const rounds = createRounds();
    const counts = { ok: 0, no: 0, unknown: 0, pending: 0 };

    // ---------- caché ----------
    // Cotización pública: "ipc3:pub:ID", 6 horas (no depende de quién compra).
    // Cotización con la cuenta: "ipc3:me:CTX:ID", 2 horas. CTX es una huella de la cuenta y
    // de la dirección (parse.js): con otra cuenta u otra dirección, esos resultados no se usan.
    // El botón "Actualizar" del panel ignora todo lo guardado antes de presionarlo.
    const ME_TTL_MS = 2 * 60 * 60 * 1000;
    const { pub: pubKey, me: meKey, pdp: pdpKey } = cacheKeys;
    let refreshedAt = 0;
    async function cacheGet(key, ttl) {
      if (memCache.has(key)) return memCache.get(key);
      if (!store) return null;
      try {
        const v = (await store.get(key))?.[key];
        if (v && v.t > refreshedAt && Date.now() - v.t < ttl) {
          memCache.set(key, v.r);
          return v.r;
        }
      } catch (_) {}
      return null;
    }
    function cacheSet(key, r) {
      memCache.set(key, r);
      if (!store || r.status === "unknown") return;
      try { store.set({ [key]: { t: Date.now(), r } }); } catch (_) {}
    }
    // Borra lo vencido y lo de versiones anteriores ("ipc:", "ipc2:"), para que no crezca
    async function purgeCache() {
      if (!store || typeof store.remove !== "function") return; // userscript: usa sessionStorage
      try {
        const all = await store.get(null);
        if (!all || typeof all !== "object") return;
        const now = Date.now();
        const old = [];
        for (const [k, v] of Object.entries(all)) {
          if (/^ipc2?:/.test(k)) { old.push(k); continue; }
          if (!/^(ipc3|pdp):/.test(k)) continue;
          const ttl = k.startsWith("ipc3:me:") ? ME_TTL_MS : CACHE_TTL_MS;
          if (!v || typeof v.t !== "number" || now - v.t >= ttl) old.push(k);
        }
        if (old.length) await store.remove(old);
      } catch (_) {}
    }

    // ---------- cotización real con la cuenta del usuario ----------
    // La calculadora de envíos de la ficha (www.mercadolibre.cl/gz/shipping-calculator)
    // cotiza para la dirección elegida en la cuenta, con meli+, envíos gratis y la tarifa
    // real de productos voluminosos. La API pública solo da un precio genérico: una cocina
    // salía $30.000 en la API y $101.101 en el checkout (nov 2026). Se usa cuando hay
    // sesión y la dirección de la cuenta está en Isla de Pascua; si no, se usa la API.
    // La lectura del HTML está en parse.js (parseCalc), con pruebas en tests/.
    const CALC_URL = (id) =>
      `https://www.mercadolibre.cl/gz/shipping-calculator?item_id=${id}&new_version=true&modal=true&informative=true&page_context=vpp&location=true&quantity=1`;

    // Cómo se consigue el HTML con la sesión: desde la parte en segundo plano (Chrome,
    // Edge), directo si ya estamos en www, o con un marco invisible de www (Safari, iPhone).
    let calcOff = false; // sin sesión o dirección fuera de la isla: no insistir en esta página
    async function realQuote(id) {
      if (calcOff) return null;
      const myGen = rounds.current();
      let q = null;
      try {
        if (location.hostname === "www.mercadolibre.cl") {
          const res = await fetch(CALC_URL(id), { credentials: "include" });
          q = res.ok ? parseCalc(await res.text()) : null;
        } else {
          const resp = await ext.runtime.sendMessage({ type: "ipc-calc", id }).catch(() => null);
          q = parseCalc(resp && resp.html);
          // Sin sesión en segundo plano (Safari no la envía): probar con el marco
          if (!q) q = await proxyCalc(id);
        }
      } catch (_) {}
      if ((!q || q.away) && myGen === rounds.current()) calcOff = true;
      return q;
    }

    // Cuenta y dirección de esta página: se averiguan con la primera consulta a la
    // calculadora, y esa misma respuesta se usa para ese producto.
    // Resuelve a { exact, ctx }: exact = hay sesión con dirección en la isla; ctx = huella
    // de cuenta + dirección (null si no se pudo identificar la cuenta).
    let ctxPromise = null;
    let pageCtx = null; // huella conocida en esta página (también la usa la revisión de fichas)
    const firstQuote = new Map(); // id -> respuesta ya obtenida al averiguar la cuenta
    function calcContext(id) {
      if (!ctxPromise) {
        const myGen = rounds.current();
        ctxPromise = realQuote(id).then((q) => {
          const ctx = (q && q.ctx) || null;
          // Si se presionó "Actualizar" mientras tanto, no tocar el estado de la nueva ronda
          if (myGen === rounds.current()) {
            if (q) firstQuote.set(id, q);
            pageCtx = ctx;
            onIsland = !!(q && !q.away); // antes de setAway, que repinta los avisos
            setAway(!!(q && q.away));
            // Con sesión y dirección en la isla: revisar (una vez al día) si el carro acepta
            // los productos que llegan
            if (q && !q.away) refreshCart(ctx);
          }
          return { exact: !!(q && !q.away), ctx };
        });
      }
      return ctxPromise;
    }

    // Botón "Actualizar envíos": olvida lo guardado y vuelve a consultar esta página
    // (por ejemplo, después de iniciar sesión o de cambiar la dirección en Mercado Libre)
    function refreshAll() {
      refreshedAt = Date.now();
      rounds.next();
      memCache.clear();
      inflight.clear();
      firstQuote.clear();
      pdpMem.clear();
      queue.length = 0;
      pdpQueue.length = 0;
      ctxPromise = null;
      pageCtx = null;
      calcOff = false;
      onIsland = false;
      setAway(false);
      counts.pending = 0;
      document.querySelectorAll(".ipc-card").forEach((c) => {
        c.classList.remove("ipc-card", "ipc-pending", "ipc-ok", "ipc-no", "ipc-unknown", "ipc-hidden");
        delete c.dataset.ipcId;
        c._ipcR = undefined;
        c._ipcPdp = undefined;
      });
      pdp.id = null;
      scan();
    }

    // Dirección elegida en Mercado Libre fuera de la isla (p. ej. comprando para alguien en
    // el continente): las etiquetas siguen diciendo si llega a Isla de Pascua, pero no se
    // atenúan los productos, porque para esa compra sí pueden servir.
    let away = false;
    let onIsland = false; // sesión con dirección en la isla, confirmada por la calculadora
    function setAway(v) {
      away = v;
      document.documentElement.classList.toggle("ipc-away", v);
      showDetected();
      paintPdp(); // el aviso del carro depende de la dirección
    }

    // ---------- ¿el carro acepta envíos a la isla? ----------
    // En nov 2026 el carro de Mercado Libre rechazaba ("No disponible para tu dirección
    // actual") todos los productos que llegaban a la isla; solo se podían comprar con
    // "Comprar ahora". Como eso puede cambiar, una vez al día se lee la página del carro
    // (sin tocarlo) y se compara el estado de cada producto con lo que sabe la extensión.
    // Se guarda solo la conclusión, la fecha y la huella de cuenta + dirección; nunca qué
    // productos hay en el carro. Sin datos (carro vacío, sin sesión) se avisa que podría
    // no aceptarlos.
    const CART_TTL_MS = 24 * 60 * 60 * 1000; // revisar como máximo una vez al día
    const CART_MAX_ITEMS = 6; // productos del carro que se consultan para concluir
    let cartInfo = null; // { state: "blocked"|"mixed"|"works", seen, checked, ctx }
    let cartBusy = false;
    const onCartPage = () => location.hostname === "www.mercadolibre.cl" && /^\/gz\/cart\b/.test(location.pathname);

    async function loadCartInfo() {
      try {
        const v = (await store?.get("ipcCart"))?.ipcCart;
        if (v && typeof v.checked === "number") cartInfo = v;
      } catch (_) {}
    }

    async function cartHtmlParsed() {
      if (location.hostname === "www.mercadolibre.cl") {
        // En el mismo carro se lee la página abierta; en otra parte de www, se descarga
        if (onCartPage()) return parseCart(document.documentElement.innerHTML);
        const res = await fetch("/gz/cart/v2", { credentials: "include" });
        return res.ok ? parseCart(await res.text()) : null;
      }
      const resp = await ext.runtime.sendMessage({ type: "ipc-cart" }).catch(() => null);
      return parseCart(resp && resp.html) || (await proxyCart()); // Safari / iPhone: marco de www
    }

    async function refreshCart(ctx) {
      const same = cartInfo && cartInfo.ctx === ctx;
      if (cartBusy || (same && !onCartPage() && Date.now() - cartInfo.checked < CART_TTL_MS)) return;
      cartBusy = true;
      try {
        const cart = await cartHtmlParsed();
        if (!cart) return; // sin sesión o formato desconocido: se conserva lo que había
        const results = new Map();
        const sample = cart.items
          .filter((it) => it.status === "not_shippable" || it.status === "active" || it.status === "available")
          .slice(0, CART_MAX_ITEMS);
        for (const it of sample) results.set(it.id, await check(it.id));
        const state = cartVerdict(sample, results);
        const now = Date.now();
        const prev = same ? cartInfo : null;
        cartInfo = state
          ? { state, seen: now, checked: now, ctx }
          : { state: prev ? prev.state : null, seen: prev ? prev.seen : 0, checked: now, ctx };
        // Sin huella de cuenta no se guarda: vale solo en esta página
        if (ctx) { try { store?.set({ ipcCart: cartInfo }); } catch (_) {} }
        showDetected();
        paintPdp();
      } catch (_) {
      } finally {
        cartBusy = false;
      }
    }

    // Aviso del carro para el panel y la ficha (decisión en parse.js, cartMessage):
    // solo con la dirección de la isla confirmada por la calculadora
    function cartNote() {
      const where = onIsland ? "island" : away ? "away" : "unknown";
      return cartMessage(where, cartInfo, pageCtx, Date.now());
    }

    // ---------- consulta ----------
    function check(id) {
      if (!inflight.has(id)) {
        const p = checkNow(id).finally(() => { if (inflight.get(id) === p) inflight.delete(id); });
        inflight.set(id, p);
      }
      return inflight.get(id);
    }
    async function checkNow(id) {
      // Si se presiona "Actualizar" mientras la consulta está en curso, la respuesta se
      // devuelve igual (quien la pidió decide si la usa), pero no se guarda en la caché:
      // podría quedar una respuesta vieja con hora nueva.
      const save = rounds.guard((fn) => fn());
      const c = calcOff ? null : await calcContext(id);
      if (c && c.exact) {
        // Sin huella (no se identificó la cuenta) solo vale lo consultado en esta página
        const key = meKey(c.ctx, id) || "mem:" + id;
        const hit = c.ctx ? await cacheGet(key, ME_TTL_MS) : memCache.get(key);
        if (hit) return hit;
        let q = firstQuote.get(id);
        firstQuote.delete(id);
        if (!q) q = await realQuote(id);
        if (q && (q.status === "ok" || q.status === "no")) {
          const saveKey = meKey(q.ctx, id);
          save(() => (saveKey ? cacheSet(saveKey, q) : memCache.set("mem:" + id, q)));
          return q;
        }
      }
      const hit = await cacheGet(pubKey(id), CACHE_TTL_MS);
      if (hit) return hit;
      const r = await apiQuote(id);
      save(() => cacheSet(pubKey(id), r));
      return r;
    }

    async function apiQuote(id) {
      try {
        let res;
        // Reintenta errores temporales (424, 429, 5xx) hasta 2 veces
        for (let attempt = 0; attempt < 3; attempt++) {
          res = await fetch(API(id), { credentials: "omit" });
          if (![424, 429, 500, 502, 503, 504].includes(res.status)) break;
          await new Promise((ok) => setTimeout(ok, 800 * (attempt + 1)));
        }
        const body = await res.json().catch(() => ({}));
        return classifyApi(res.status, body);
      } catch (e) {
        return { status: "unknown", reason: "Error de red" };
      }
    }

    function pump() {
      while (running < MAX_PARALLEL && queue.length) {
        const { id, card, round } = queue.shift();
        running++;
        check(id)
          .then((r) => { if (card._ipcGen === round) apply(card, r); })
          .finally(() => {
            running--;
            counts.pending--;
            renderPanel();
            pump();
          });
      }
    }

    // ---------- DOM: encontrar productos ----------
    const CARD_SELECTORS = [
      "li.ui-search-layout__item",
      ".ui-search-result",
      ".poly-card",
      ".andes-card",
      ".promotion-item",
      "li",
    ];

    function idFromHref(href) {
      if (!href) return null;
      // Los avisos (Ad) pasan por enlaces de seguimiento con la URL real codificada adentro
      let s = href;
      for (let i = 0; i < 3; i++) {
        try { const d = decodeURIComponent(s); if (d === s) break; s = d; } catch (_) { break; }
      }
      // id real de la publicación (las fichas de catálogo lo traen en wid / item_id)
      let m = s.match(/(?:[?&#]|\b)(?:wid|item_id)[=:](MLC-?\d{8,})/i);
      if (m) return m[1].replace("-", "").toUpperCase();
      // URL de publicación: articulo.mercadolibre.cl/MLC-123..., sin contar /p/MLC (catálogo) ni MLCU
      m = s.match(/(?<!\/p\/)(?<![A-Z])MLC-?(\d{8,})/i);
      if (m && !/\/p\/MLC-?\d+$/i.test(s.slice(0, m.index + m[0].length))) return "MLC" + m[1];
      return null;
    }

    function findCard(a) {
      for (const sel of CARD_SELECTORS) {
        const c = a.closest(sel);
        if (c) return c;
      }
      return null;
    }

    function register(card, id) {
      card.dataset.ipcId = id || "none";
      card.classList.add("ipc-card");
      if (!id) {
        // Ficha de catálogo con varias opciones de compra: no hay una sola publicación que revisar
        apply(card, { status: "unknown", reason: "Varias opciones de compra: abre el producto para ver" });
        return;
      }
      card.classList.add("ipc-pending");
      addBadge(card, "⏳ Revisando envío a Isla de Pascua…", "pending");
      counts.pending++;
      card._ipcGen = rounds.current();
      queue.push({ id, card, round: card._ipcGen });
    }

    function scan() {
      // Página de un producto individual: solo un aviso arriba del título, sin marcar enlaces
      const isItemPage =
        document.querySelector(".ui-pdp-container, .ui-pdp, .ui-pdp-header") ||
        /articulo\.mercadolibre\.cl|\/p\/MLC|\/up\/MLCU/i.test(location.href);
      if (isItemPage) { scanItemPage(); return; }

      // 1) Tarjetas de resultados de búsqueda: se revisan todos sus enlaces
      for (const card of document.querySelectorAll("li.ui-search-layout__item, .ui-search-layout > li")) {
        if (card.dataset.ipcId) continue;
        const links = [...card.querySelectorAll("a[href]")];
        if (!links.length) continue;
        let id = null;
        for (const a of links) if ((id = idFromHref(a.href))) break;
        register(card, id);
      }

      // 2) Otras páginas (ofertas, tiendas…): por enlace
      for (const a of document.querySelectorAll('a[href*="MLC"]')) {
        const card = findCard(a);
        if (!card || card.dataset.ipcId || card.closest("#ipc-panel") || card.closest(".ipc-card")) continue;
        // Filtros, categorías, menús y migas de pan no son productos
        if (a.closest(".ui-search-sidebar, aside, nav, header, footer, .andes-breadcrumb, [class*='filter'], [class*='breadcrumb']")) continue;
        const id = idFromHref(a.href);
        if (id) register(card, id);
      }
      renderPanel();
      pump();
    }

    // Mercado Libre vuelve a dibujar la ficha después de cargar (y al cambiar de vendedor),
    // lo que borra el aviso. Por eso se guarda el resultado y el aviso se repone cada vez
    // que desaparece.
    const pdp = { id: null, result: null, box: null };

    function scanItemPage() {
      // El id de la publicación que se está viendo (en fichas de catálogo cambia según el vendedor elegido)
      const inputId = (document.querySelector('input[name="item_id"]')?.value || "").toUpperCase();
      const id = (/^MLC\d+$/.test(inputId) && inputId) || idFromHref(location.href);
      if (!id) return;
      const header = document.querySelector(".ui-pdp-header") || document.querySelector("h1");
      if (!header || !header.parentElement) return;

      if (id !== pdp.id) {
        pdp.id = id;
        pdp.result = null;
        // Se descarta si cambió de publicación o de ronda ("Actualizar") mientras tanto
        check(id).then(rounds.guard((r) => {
          if (pdp.id !== id) return;
          pdp.result = r;
          paintPdp();
        }));
      }

      if (!pdp.box) {
        pdp.box = document.createElement("div");
        pdp.box.className = "ipc-pdp";
      }
      if (!pdp.box.isConnected || pdp.box.nextElementSibling !== header) {
        header.parentElement.insertBefore(pdp.box, header);
      }
      paintPdp();
    }

    // Frase principal de envío de la ficha: "Retira gratis entre…", "Llega gratis mañana",
    // "Retira entre el 17 y el 20/nov…". Se busca en el texto de la página y no por nombres
    // de clase, porque el sitio móvil (iPhone) usa otros. Se saltan las recomendaciones
    // (tarjetas "poly" y carruseles), la descripción del vendedor y nuestras etiquetas.
    const PROMISE_RE = /\b(Retira|Llega)\s+(gratis\s+)?(entre|el|hoy|mañana|en|antes|a partir)\b/i;
    const NOT_PRODUCT = ".ipc-pdp, .ipc-badge, #ipc-panel, [class*='poly-'], [class*='recommendation'], [class*='carousel'], [class*='description'], [class*='questions'], [class*='reviews'], footer, header, nav, script, style, noscript";

    function pdpPromise() {
      const root = document.querySelector("main, #root-app, .ui-pdp-container") || document.body;
      if (!root) return null;
      const walker = document.createTreeWalker(root, 1 /* NodeFilter.SHOW_ELEMENT */);
      let el;
      while ((el = walker.nextNode())) {
        // Elementos "hoja" de texto: el más chico que contiene la frase completa
        if (el.children.length > 4) continue;
        const t = el.textContent || "";
        if (t.length > 200 || !PROMISE_RE.test(t)) continue;
        if (el.closest(NOT_PRODUCT)) continue;
        const m = t.match(PROMISE_RE);
        return { el, free: !!m[2] };
      }
      return null;
    }

    function pdpSaysFree() {
      const p = pdpPromise();
      return !!(p && p.free);
    }

    function paintPdp() {
      if (!pdp.box) return;
      const text = pdp.result
        ? labelFor(pdp.result, pdpSaysFree(), pdpPrice(), pdpHasMeliTag())
        : "⏳ Revisando envío a Isla de Pascua…";
      const status = pdp.result ? pdp.result.status : "pending";
      // Si llega a la isla, debajo va el aviso del carro (si corresponde)
      const note = status === "ok" ? cartNote() : "";
      let main = pdp.box.querySelector(".ipc-pdp-main");
      if (!main) {
        pdp.box.textContent = "";
        main = document.createElement("div");
        main.className = "ipc-pdp-main";
        pdp.box.appendChild(main);
      }
      if (main.textContent !== text) main.textContent = text;
      let n = pdp.box.querySelector(".ipc-cart-note");
      if (note && !n) {
        n = document.createElement("div");
        n.className = "ipc-cart-note";
        pdp.box.appendChild(n);
      }
      if (n && !note) n.remove();
      else if (n && n.textContent !== note) n.textContent = note;
      if (pdp.box.dataset.status !== status) pdp.box.dataset.status = status;
    }

    // ---------- DOM: marcar ----------
    const fmtCLP = (n) => "$" + Math.round(n).toLocaleString("es-CL");
    const fmtDate = (s) => {
      // Usar la fecha tal como la entrega ML (hora continental), no convertida
      // a la zona horaria del equipo (en la isla correría un día hacia atrás).
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
      if (!m) return "";
      const d = new Date(+m[1], +m[2] - 1, +m[3]);
      return d.toLocaleDateString("es-CL", { day: "numeric", month: "short" });
    };

    // Precio de la ficha: el que la página declara oficialmente (meta itemprop=price);
    // los demás números de la ficha incluyen cuotas, variantes y recomendaciones.
    function pdpPrice() {
      const meta = document.querySelector('meta[itemprop="price"]');
      if (meta && +meta.content) return +meta.content;
      return priceOf(document.querySelector(".ui-pdp-price__second-line") || document.querySelector(".ui-pdp-price"));
    }

    // Sello rosado "meli+" (ícono con aria-label "Meli Más") junto al envío
    const MELI_TAG_SEL = "svg[aria-label='Meli Más'], svg[aria-label='Meli más'], use[href*='meli_plus']";
    function pdpHasMeliTag() {
      // El sello meli+ va junto a la frase de envío: se busca cerca de ella
      const p = pdpPromise();
      let box = p && p.el;
      for (let i = 0; box && i < 4; i++) {
        if (box.querySelector(MELI_TAG_SEL)) return true;
        box = box.parentElement;
      }
      for (const el of document.querySelectorAll(MELI_TAG_SEL)) {
        if (el.closest("[class*='xprod-lib-shipping'], [class*='ui-pdp-shipping'], [class*='ui-pdp-pickup']") &&
            !el.closest(NOT_PRODUCT)) return true;
      }
      return false;
    }

    // Precio del producto en la tarjeta o en la ficha (el actual, no el tachado)
    function priceOf(el) {
      if (!el) return null;
      const meta = el.querySelector?.('meta[itemprop="price"]');
      if (meta && +meta.content) return +meta.content;
      for (const f of el.querySelectorAll(".andes-money-amount__fraction")) {
        if (f.closest("s, del, [class*='previous'], [class*='original'], .ipc-badge, .ipc-pdp")) continue;
        const n = +String(f.textContent).replace(/\D/g, "");
        if (n) return n;
      }
      return null;
    }

    function costText(r, freeForUser, price, tagged) {
      // Cotización real de la calculadora: ya incluye meli+ y lo que aplique a la cuenta
      if (r.exact) return r.cost === 0 ? "envío gratis con tu cuenta" : `${fmtCLP(r.cost)} con tu cuenta`;
      if (freeForUser) return "envío gratis con tu cuenta";
      if (r.cost === 0) return "envío gratis";
      if (r.cost == null) return "";
      const p = PLANS[effectivePlan()];
      if (!p || !p.threshold) return `${fmtCLP(r.cost)} (precio de lista)`;
      const list = fmtCLP(r.cost);
      if (price != null && price >= p.threshold) {
        // Desde el umbral: meli+ cubre hasta el tope ($8.000) y se paga el resto
        // (confirmado en checkout: rack $27.490 -> $19.490)
        const rest = Math.max(0, r.cost - p.freeCap);
        // Con el sello meli+ en la tarjeta se sabe que aplica; sin él, solo "si aplica"
        const how = tagged ? `con ${p.name}` : `si aplica ${p.name}`;
        return `${rest === 0 ? "gratis" : fmtCLP(rest)} ${how} (lista ${list})`;
      }
      const withPlan = Math.max(0, r.cost - p.underDiscount);
      return `≈ ${withPlan === 0 ? "gratis" : fmtCLP(withPlan)} con ${p.name} (lista ${list})`;
    }

    function labelFor(r, freeForUser = false, price = null, tagged = false, note = "") {
      if (r.status === "ok") {
        const cost = costText(r, freeForUser, price, tagged);
        const how = r.type === "agency" ? "retiro en agencia" : "a domicilio";
        const when = r.date ? ` · llega ${fmtDate(r.date)}${r.dateTo && r.dateTo !== r.date ? "–" + fmtDate(r.dateTo) : ""}` : "";
        return `✅ Llega a Isla de Pascua · ${how}${cost ? " · " + cost : ""}${when}${note ? " · " + note : ""}`;
      }
      if (r.status === "no") return `❌ ${r.reason}`;
      return `⚪ ${r.reason}`;
    }

    function addBadge(card, text, status) {
      let b = card.querySelector(".ipc-badge");
      if (!b) {
        b = document.createElement("div");
        b.className = "ipc-badge";
        // Dentro de la tarjeta blanca, bajo el precio/envío
        const host =
          card.querySelector(".poly-card__content, .ui-search-result__content-wrapper, .ui-search-result__content") ||
          card.querySelector(".poly-card, .andes-card") ||
          card;
        host.appendChild(b);
      }
      b.textContent = text;
      b.dataset.status = status;
    }

    function paintCard(card) {
      const r = card._ipcR;
      if (!r) return;
      const note = card._ipcPdp === "checking" ? "revisando la ficha…" : "";
      addBadge(card, labelFor(r, card._ipcPdp === true, card._ipcPrice, card._ipcTagged, note), r.status);
    }

    function apply(card, r) {
      card.classList.remove("ipc-pending");
      card.classList.add("ipc-" + r.status);
      counts[r.status]++;
      card._ipcR = r;
      // El "Envío gratis" de las tarjetas es genérico: no considera el costo real a la
      // isla ni el tope de meli+ (un rack decía "gratis" y en el checkout costaba $19.490,
      // y una raqueta con el mismo sello salió gratis). Por eso, en los casos dudosos se
      // revisa la ficha del producto, que sí lo calcula para la cuenta y dirección.
      card._ipcFree = false;
      card._ipcPrice = priceOf(card);
      card._ipcTagged = !!card.querySelector(MELI_TAG_SEL);
      card._ipcPdp = undefined;
      if (needsPdpCheck(card, r)) {
        card._ipcPdp = "checking";
        pdpQueue.push(card);
        pumpPdp();
      }
      paintCard(card);
      updateVisibility(card);
    }

    // ---------- revisión de la ficha (casos dudosos) ----------
    // Dudoso = llega, el envío tiene costo según la API, y además la tarjeta dice
    // "Envío gratis" o el plan meli+ podría cubrirlo (precio desde el umbral y envío
    // sobre el tope). Suelen ser pocos por página.
    function needsPdpCheck(card, r) {
      if (r.status !== "ok" || r.exact || !(r.cost > 0) || !card.dataset.ipcId || card.dataset.ipcId === "none") return false;
      if (FREE_RE.test(textWithoutOurs(card))) return true;
      const p = PLANS[effectivePlan()];
      return !!(p && p.threshold && card._ipcPrice != null && card._ipcPrice >= p.threshold && r.cost > p.freeCap);
    }

    const PDP_PARALLEL = 2;
    const pdpQueue = [];
    const pdpMem = new Map();
    let pdpRunning = 0;

    async function pdpCheck(id) {
      if (pdpMem.has(id)) return pdpMem.get(id);
      const myGen = rounds.current();
      // Depende de la cuenta (dice si es gratis para ella): lleva la huella de la página.
      // Sin huella (no se identificó la cuenta) no se guarda: vale solo en esta página.
      const key = pdpKey(pageCtx, id);
      if (key) {
        try {
          const got = (await store?.get(key))?.[key];
          if (got && got.t > refreshedAt && Date.now() - got.t < CACHE_TTL_MS) {
            if (myGen === rounds.current()) pdpMem.set(id, got.free);
            return got.free;
          }
        } catch (_) {}
      }
      let free = null;
      try {
        const resp = await ext.runtime.sendMessage({ type: "ipc-pdp-shipping", id });
        free = resp && typeof resp.free === "boolean" ? resp.free : null;
      } catch (_) {}
      // Safari no envía la sesión en la consulta en segundo plano: se abre la ficha
      // en un marco invisible del mismo sitio (que sí la lleva) y se lee desde ahí.
      if (free === null) free = await framedProbe(id);
      // Si se presionó "Actualizar" mientras tanto, este resultado ya no corresponde
      if (myGen !== rounds.current()) return free;
      pdpMem.set(id, free);
      if (key && free !== null) { try { store?.set({ [key]: { t: Date.now(), free } }); } catch (_) {} }
      return free;
    }

    function pumpPdp() {
      while (pdpRunning < PDP_PARALLEL && pdpQueue.length) {
        const card = pdpQueue.shift();
        if (!card.isConnected) continue;
        const myGen = card._ipcGen;
        pdpRunning++;
        pdpCheck(card.dataset.ipcId)
          .then((free) => { if (card._ipcGen === myGen && myGen === rounds.current()) { card._ipcPdp = free; paintCard(card); } })
          .finally(() => { pdpRunning--; pumpPdp(); });
      }
    }

    function updateVisibility(card) {
      const hide =
        (hideNo && card.classList.contains("ipc-no")) ||
        (hideUnknown && card.classList.contains("ipc-unknown"));
      card.classList.toggle("ipc-hidden", hide);
    }

    // ---------- panel flotante ----------
    let panel;
    function renderPanel() {
      if (!document.querySelector(".ipc-card")) return;
      if (!panel) {
        panel = document.createElement("div");
        panel.id = "ipc-panel";
        panel.innerHTML = `
          <button type="button" class="ipc-head" aria-expanded="true" title="Mostrar u ocultar opciones">
            <span class="ipc-title"><span aria-hidden="true">🗿</span><span class="ipc-name"> Isla de Pascua</span></span>
            <span class="ipc-stats"></span>
            <span class="ipc-chevron" aria-hidden="true">▾</span>
          </button>
          <label><input type="checkbox" data-k="no"> Ocultar los que no llegan</label>
          <label><input type="checkbox" data-k="unknown"> Ocultar sin dato</label>
          <label class="ipc-plan">Mi plan:
            <select data-k="plan">
              <option value="auto">Automático</option>
              <option value="none">Sin meli+</option>
              <option value="esencial">meli+ Esencial</option>
              <option value="total">meli+ Total</option>
            </select>
          </label>
          <button type="button" class="ipc-refresh" title="Volver a consultar los envíos de esta página">↻ Actualizar envíos</button>`;
        document.body.appendChild(panel);
        // Plegado: en pantallas angostas (iPhone) por defecto, para no tapar la página
        // ni los avisos de Mercado Libre. Se recuerda lo que elija el usuario.
        const setCollapsed = (c) => {
          panel.classList.toggle("ipc-collapsed", c);
          panel.querySelector(".ipc-head").setAttribute("aria-expanded", String(!c));
          panel.querySelector(".ipc-chevron").textContent = c ? "▸" : "▾";
        };
        setCollapsed(collapsed === null ? window.innerWidth < 700 : collapsed);
        panel.querySelector(".ipc-refresh").addEventListener("click", refreshAll);
        panel.querySelector(".ipc-head").addEventListener("click", () => {
          collapsed = !panel.classList.contains("ipc-collapsed");
          setCollapsed(collapsed);
          try { store?.set({ ipcPrefs: { hideNo, hideUnknown, plan, collapsed } }); } catch (_) {}
        });
        panel.querySelectorAll("input, select").forEach((inp) => {
          const k = inp.dataset.k;
          if (k === "plan") { const o = inp.querySelector(`option[value="${plan}"]`); if (o) o.selected = true; }
          else inp.checked = k === "no" ? hideNo : hideUnknown;
          inp.addEventListener("change", () => {
            if (k === "no") hideNo = inp.checked;
            else if (k === "unknown") hideUnknown = inp.checked;
            else plan = inp.value === "auto" || PLANS[inp.value] ? inp.value : "auto";
            showDetected();
            try { store?.set({ ipcPrefs: { hideNo, hideUnknown, plan, collapsed } }); } catch (_) {}
            document.querySelectorAll(".ipc-card").forEach((c) => {
              updateVisibility(c);
              if (k === "plan" && c._ipcR) {
                // Cambió el plan: puede que ahora haga falta revisar la ficha
                if (c._ipcPdp === undefined && needsPdpCheck(c, c._ipcR)) { c._ipcPdp = "checking"; pdpQueue.push(c); pumpPdp(); }
                paintCard(c);
              }
            });
          });
        });
      }
      showDetected();
      // Contar lo que hay en pantalla (si ML redibuja tarjetas, no se cuentan dos veces)
      const n = (s) => document.querySelectorAll(".ipc-card.ipc-" + s).length;
      const pending = n("pending");
      // Solo si cambian: escribir en la página dispara el observador (y otra revisión)
      const stats = `✅ ${n("ok")}  ❌ ${n("no")}  ⚪ ${n("unknown")}` + (pending > 0 ? `  ⏳ ${pending}` : "");
      const el = panel.querySelector(".ipc-stats");
      if (el.textContent !== stats) el.textContent = stats;
    }

    function showDetected() {
      if (!panel) return;
      let d = panel.querySelector(".ipc-detected");
      if (!d) {
        d = document.createElement("div");
        d.className = "ipc-detected";
        panel.appendChild(d);
      }
      const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
      const t = plan !== "auto" ? ""
        : meliInfo && meliInfo.member && meliInfo.plan ? `Detectado: meli+ ${cap(meliInfo.plan)}`
        : detectMeliPlus() ? "Detectado: socio meli+"
        : meliInfo && meliInfo.member === false ? "Detectado: sin meli+"
        : "meli+ no detectado: elige tu plan";
      if (d.textContent !== t) d.textContent = t;
      let a = panel.querySelector(".ipc-away-note");
      if (away && !a) {
        a = document.createElement("div");
        a.className = "ipc-away-note";
        a.textContent = "Tu dirección elegida no es de Isla de Pascua: no se atenúan productos.";
        panel.insertBefore(a, d);
      } else if (!away && a) a.remove();
      // Aviso del carro: solo si hay productos que llegan en la página
      const note = document.querySelector(".ipc-card.ipc-ok") ? cartNote() : "";
      let c = panel.querySelector(".ipc-cart-note");
      if (note && !c) {
        c = document.createElement("div");
        c.className = "ipc-cart-note";
        panel.insertBefore(c, d);
      }
      if (c && !note) c.remove();
      else if (c && c.textContent !== note) c.textContent = note;
    }

    // ---------- iPhone: quedarse en Safari ----------
    // iOS abre en la app de Mercado Libre los toques en enlaces hacia otro subdominio
    // (www → listado, listado → articulo…) y los envíos del buscador. Si la navegación la
    // hace la página (location.assign) en vez del toque, normalmente se queda en Safari.
    function isIOS() {
      const nav = typeof navigator !== "undefined" ? navigator : {};
      const ua = nav.userAgent || "";
      return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
    }

    function searchUrl(q) {
      const slug = q.trim().toLowerCase().replace(/\s+/g, "-");
      return "https://listado.mercadolibre.cl/" + encodeURIComponent(slug).replace(/%2D/gi, "-");
    }

    function keepInSafari() {
      const ML = /(^|\.)mercadolibre\.cl$/i;
      const go = (url) => location.assign(url);

      // Enlaces hacia otro subdominio de Mercado Libre
      document.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target && e.target.closest && e.target.closest("a[href]");
        if (!a || (a.target && a.target !== "_self")) return;
        let u;
        try { u = new URL(a.href, location.href); } catch (_) { return; }
        if (!/^https?:$/.test(u.protocol) || !ML.test(u.hostname) || u.hostname === location.hostname) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        go(u.href);
      }, true);

      // Buscador: envío del formulario…
      const SEARCH_INPUT = "input[name='as_word'], input[type='search'], input[name='q'], input[aria-label*='usca' i], input[placeholder*='usca' i]";
      document.addEventListener("submit", (e) => {
        const inp = e.target && e.target.querySelector && e.target.querySelector(SEARCH_INPUT);
        if (!inp || !inp.value.trim()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        go(searchUrl(inp.value));
      }, true);

      // …o tecla "Buscar"/"Ir" del teclado en buscadores que no usan formulario
      document.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.isComposing) return;
        const t = e.target;
        if (!t || t.tagName !== "INPUT" || !t.matches(SEARCH_INPUT) || !t.value.trim()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        go(searchUrl(t.value));
      }, true);
    }

    // ---------- inicio ----------
    async function init() {
      if (isIOS()) keepInSafari();
      try {
        const p = (await store?.get("ipcPrefs"))?.ipcPrefs;
        if (p) {
          hideNo = !!p.hideNo;
          hideUnknown = !!p.hideUnknown;
          plan = p.plan === "auto" || PLANS[p.plan] ? p.plan : "auto";
          collapsed = typeof p.collapsed === "boolean" ? p.collapsed : null;
        }
        const mi = (await store?.get("ipcMeli"))?.ipcMeli;
        if (mi && typeof mi.member === "boolean") meliInfo = mi;
      } catch (_) {}
      await loadCartInfo();
      scan();
      refreshMeli();
      purgeCache();
      let t;
      // Solo los cambios de Mercado Libre: los de nuestras etiquetas y panel no cuentan
      // (si contaran, cada revisión programaría otra, sin fin)
      const OURS = "#ipc-panel, .ipc-badge, .ipc-pdp";
      const ours = (n) => {
        const el = n && (n.nodeType === 1 ? n : n.parentElement);
        return !!(el && el.closest && el.closest(OURS));
      };
      new MutationObserver((records) => {
        if (records.every((m) => ours(m.target) || [...m.addedNodes, ...m.removedNodes].every(ours))) return;
        clearTimeout(t);
        t = setTimeout(scan, 400);
      }).observe(document.body, { childList: true, subtree: true });
    }

    async function refreshMeli() {
      if (meliInfo && Date.now() - (meliInfo.t || 0) < MELI_TTL_MS) return;
      let info = null;
      try {
        if (location.hostname === "www.mercadolibre.cl") {
          // Misma página del sitio: se descarga directo con la sesión
          const r = await fetch("/melimas", { credentials: "include" });
          if (r.ok) info = parseMeli(await r.text());
        } else {
          const resp = await ext.runtime.sendMessage({ type: "ipc-meli" }).catch(() => null);
          if (resp && typeof resp.member === "boolean") info = resp;
          if (!info) info = await framedMeli(); // Safari / iPhone
        }
      } catch (_) {}
      if (!info) return;
      meliInfo = { ...info, t: Date.now() };
      try { store?.set({ ipcMeli: meliInfo }); } catch (_) {}
      repaintAll();
    }

    function repaintAll() {
      document.querySelectorAll(".ipc-card").forEach((c) => {
        if (!c._ipcR) return;
        if (c._ipcPdp === undefined && needsPdpCheck(c, c._ipcR)) { c._ipcPdp = "checking"; pdpQueue.push(c); pumpPdp(); }
        paintCard(c);
      });
      paintPdp();
      showDetected();
    }

    // ---------- ficha en un marco invisible ----------
    // La página de resultados abre articulo.mercadolibre.cl/MLC-… (redirige a la ficha)
    // en un marco oculto con "#ipc-probe=ID". Esta misma extensión corre dentro del
    // marco, espera a que aparezca la frase de envío y avisa al marco padre.
    const PROBE_TIMEOUT_MS = 20000;
    let probeChain = Promise.resolve();

    function framedProbe(id) {
      const run = () => new Promise((resolve) => {
        const f = document.createElement("iframe");
        f.setAttribute("aria-hidden", "true");
        f.tabIndex = -1;
        f.style.cssText =
          "position:fixed;left:-10000px;top:0;width:1024px;height:800px;opacity:0;pointer-events:none;border:0";
        let done = false;
        const finish = (free) => {
          if (done) return;
          done = true;
          window.removeEventListener("message", onMsg);
          clearTimeout(timer);
          f.remove();
          resolve(free);
        };
        const onMsg = (ev) => {
          if (!/(^|\.)mercadolibre\.cl$/.test(new URL(ev.origin).hostname)) return;
          const d = ev.data;
          if (ev.source !== f.contentWindow) return;
          if (d && d.ipcProbe === true && d.id === id) finish(typeof d.free === "boolean" ? d.free : null);
        };
        const timer = setTimeout(() => finish(null), PROBE_TIMEOUT_MS);
        window.addEventListener("message", onMsg);
        f.src = "https://articulo.mercadolibre.cl/" + id.replace(/^MLC-?/i, "MLC-") + "#ipc-probe=" + id;
        document.body.appendChild(f);
      });
      // De a una ficha a la vez, para no cargar de más la página
      const p = probeChain.then(run, run);
      probeChain = p.catch(() => {});
      return p;
    }

    // /melimas en un marco invisible (mismo mecanismo que las fichas)
    function framedMeli() {
      return new Promise((resolve) => {
        if (!document.body) return resolve(null);
        const f = document.createElement("iframe");
        f.setAttribute("aria-hidden", "true");
        f.tabIndex = -1;
        f.style.cssText =
          "position:fixed;left:-10000px;top:0;width:1024px;height:800px;opacity:0;pointer-events:none;border:0";
        let done = false;
        const finish = (v) => {
          if (done) return;
          done = true;
          window.removeEventListener("message", onMsg);
          clearTimeout(timer);
          f.remove();
          resolve(v);
        };
        const onMsg = (ev) => {
          if (!/(^|\.)mercadolibre\.cl$/.test(new URL(ev.origin).hostname)) return;
          const d = ev.data;
          if (ev.source !== f.contentWindow) return;
          if (d && d.ipcMeli === true) finish(d.info && typeof d.info.member === "boolean" ? d.info : null);
        };
        const timer = setTimeout(() => finish(null), PROBE_TIMEOUT_MS);
        window.addEventListener("message", onMsg);
        f.src = "https://www.mercadolibre.cl/melimas#ipc-meli";
        document.body.appendChild(f);
      });
    }

    // Dentro del marco de /melimas: leer el plan y responder
    function runMeliProbe() {
      const started = Date.now();
      const tick = () => {
        const html = document.documentElement ? document.documentElement.innerHTML : "";
        const info = /Eres Meli\+/i.test(html) || Date.now() - started > 6000 ? parseMeli(html) : null;
        if (info || Date.now() - started > PROBE_TIMEOUT_MS - 2000) {
          window.parent.postMessage({ ipcMeli: true, info }, "*");
          return;
        }
        setTimeout(tick, 500);
      };
      tick();
    }

    // Calculadora de envíos a través de un único marco invisible de www (Safari, iPhone y
    // respaldo en Chrome/Edge). El marco pide la calculadora con la sesión y devuelve
    // solo el resultado ya leído (nunca el HTML, que trae la dirección del usuario).
    let calcFrame = null; // Promise<Window|null>
    const calcWaiting = new Map(); // id -> resolve
    function calcFrameReady() {
      if (calcFrame) return calcFrame;
      calcFrame = new Promise((resolve) => {
        if (!document.body) return resolve(null);
        const f = document.createElement("iframe");
        f.setAttribute("aria-hidden", "true");
        f.tabIndex = -1;
        f.style.cssText =
          "position:fixed;left:-10000px;top:0;width:10px;height:10px;opacity:0;pointer-events:none;border:0";
        const timer = setTimeout(() => resolve(null), PROBE_TIMEOUT_MS);
        window.addEventListener("message", (ev) => {
          if (ev.origin !== "https://www.mercadolibre.cl" || ev.source !== f.contentWindow) return;
          const d = ev.data;
          if (!d) return;
          if (d.ipcCalcReady === true) { clearTimeout(timer); resolve(f.contentWindow); }
          if (d.ipcCalcRes === true && calcWaiting.has(d.id)) {
            calcWaiting.get(d.id)(d.q || null);
            calcWaiting.delete(d.id);
          }
          if (d.ipcCartRes === true && cartWaiting) {
            cartWaiting(d.cart || null);
            cartWaiting = null;
          }
        });
        f.src = "https://www.mercadolibre.cl/ayuda#ipc-calc";
        document.body.appendChild(f);
      });
      return calcFrame;
    }
    async function proxyCalc(id) {
      const win = await calcFrameReady();
      if (!win) { calcFrame = null; return null; }
      return new Promise((resolve) => {
        calcWaiting.set(id, resolve);
        win.postMessage({ ipcCalcReq: true, id }, "https://www.mercadolibre.cl");
        setTimeout(() => { if (calcWaiting.has(id)) { calcWaiting.delete(id); resolve(null); } }, PROBE_TIMEOUT_MS);
      });
    }
    // Carro de compras por el mismo marco de www (Safari, iPhone). Devuelve solo los ids y
    // estados de envío ya leídos (parseCart), no la página.
    let cartWaiting = null; // resolve del pedido en curso (uno a la vez: cartBusy)
    async function proxyCart() {
      const win = await calcFrameReady();
      if (!win) { calcFrame = null; return null; }
      return new Promise((resolve) => {
        cartWaiting = resolve;
        win.postMessage({ ipcCartReq: true }, "https://www.mercadolibre.cl");
        setTimeout(() => { if (cartWaiting === resolve) { cartWaiting = null; resolve(null); } }, PROBE_TIMEOUT_MS);
      });
    }

    // Dentro del marco de www: responder pedidos de páginas de mercadolibre.cl
    function runCalcProxy() {
      window.addEventListener("message", async (ev) => {
        let host = "";
        try { host = new URL(ev.origin).hostname; } catch (_) {}
        if (ev.source !== window.parent || !/(^|\.)mercadolibre\.cl$/.test(host)) return;
        const d = ev.data;
        if (d && d.ipcCartReq === true) {
          let cart = null;
          try {
            const res = await fetch("/gz/cart/v2", { credentials: "include" });
            cart = res.ok ? parseCart(await res.text()) : null;
          } catch (_) {}
          window.parent.postMessage({ ipcCartRes: true, cart }, ev.origin);
          return;
        }
        if (!d || d.ipcCalcReq !== true || !/^MLC\d{6,}$/.test(d.id || "")) return;
        let q = null;
        try {
          const res = await fetch(CALC_URL(d.id), { credentials: "include" });
          q = res.ok ? parseCalc(await res.text()) : null;
        } catch (_) {}
        window.parent.postMessage({ ipcCalcRes: true, id: d.id, q }, ev.origin);
      });
      window.parent.postMessage({ ipcCalcReady: true }, "*");
    }

    // Dentro del marco: leer la frase de envío de la ficha y responder
    function runProbe() {
      const id = (location.hash.match(/ipc-probe=(MLC\d+)/i) || [])[1];
      if (!id) return;
      const started = Date.now();
      const tick = () => {
        const p = pdpPromise();
        if (p || Date.now() - started > PROBE_TIMEOUT_MS - 2000) {
          window.parent.postMessage({ ipcProbe: true, id, free: p ? p.free : null }, "*");
          return;
        }
        setTimeout(tick, 500);
      };
      tick();
    }

    const inFrame = (() => {
      try { return !!window.top && window.top !== window.self; } catch (_) { return true; }
    })();
    if (inFrame) {
      // En marcos solo actúa si es nuestro marco de revisión; en otros (avisos, etc.) nada
      if (/#ipc-probe=/i.test(location.href)) runProbe();
      else if (/#ipc-meli\b/i.test(location.href)) runMeliProbe();
      else if (/#ipc-calc\b/i.test(location.href) && location.hostname === "www.mercadolibre.cl") runCalcProxy();
    } else {
      init();
    }
  })();
})();
