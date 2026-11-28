# Pruebas funcionales

Lista para probar cada versión en condiciones reales **antes de juntarla con `main`**.
Complementa las pruebas automáticas (`node --test tests/`), que solo cubren la lectura de
las respuestas de Mercado Libre y no lo que se ve en la página.

**La referencia siempre es Mercado Libre.** En cada producto, abre la ficha y toca
**"Más detalles y formas de entrega"**: lo que dice ahí, para tu dirección, es lo que debe
decir la etiqueta. Si difieren, anota el producto y la diferencia.

Los productos de ejemplo cambian de precio y de stock. Si alguno ya no sirve, reemplázalo
por otro del mismo tipo.

---

## 1. Preparación

| | Qué hacer |
|---|---|
| Versión | Confirma que el navegador tiene la versión a probar (Safari Mac: `./build-safari.sh`; iPhone: ☁️↓ en Userscripts; Edge/Chrome: "Cargar descomprimida" con `ml-isla-de-pascua/`). |
| Escenario A | Sesión iniciada en Mercado Libre, dirección elegida **en Isla de Pascua**. |
| Escenario B | Sesión iniciada, dirección elegida **en el continente**. |
| Escenario C | **Sin sesión** (ventana privada o sesión cerrada). |

---

## 2. Casos por producto

Hazlos en el **escenario A** en los tres navegadores. Los marcados con **B** y **C** se
repiten también en esos escenarios.

| # | Tipo de producto | Ejemplo | Qué debe decir la etiqueta (A) | B / C |
|---|---|---|---|---|
| P1 | Voluminoso (la API pública cobra menos que el checkout) | Cocina Midea Mcg-4qsg24nsbk | ✅ Llega · a domicilio · **mismo costo y fecha que "Más detalles"** · "con tu cuenta" | **B, C** |
| P2 | Envío gratis con tu cuenta | Un libro con "Llega gratis" en la ficha | ✅ Llega · **envío gratis con tu cuenta** | **C** |
| P3 | meli+ cubre una parte (producto desde $9.990) | Un libro de ~$11.000 con costo de envío | ✅ Llega · **$X con tu cuenta**, igual al checkout | |
| P4 | Producto bajo $9.990 | Un libro de ~$5.000 | ✅ Llega · costo igual a "Más detalles" | |
| P5 | Retiro en agencia | Cualquiera que diga "Retira entre…" | ✅ Llega · **retiro en agencia** · fechas iguales a la ficha | |
| P6 | No envía a la isla | Un taladro inalámbrico | ❌ **No envía a Isla de Pascua** | **B, C** |
| P7 | Sin stock | Un producto agotado | ❌ Sin stock (o ⚪ Sin dato, nunca ✅) | |
| P8 | Ficha de catálogo con varias opciones de compra | Búsqueda que muestre "Ver opciones de compra" | ⚪ Varias opciones de compra | |

**Escenario B (dirección en el continente):** las etiquetas siguen hablando de la isla, los ❌
**no se ven atenuados** y el panel dice *"Tu dirección elegida no es de Isla de Pascua…"*.

**Escenario C (sin sesión):** P1 muestra el **precio público** (más bajo que el real, sin
"con tu cuenta"); P2 puede mostrar "≈" o "si aplica meli+"; P6 sigue ❌.

---

## 3. Panel y botón

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| U1 | Abrir una búsqueda | Panel 🗿 abajo a la derecha con contadores ✅ ❌ ⚪. En el teléfono parte plegado. |
| U2 | Tocar el encabezado del panel | Se pliega y despliega; la elección se recuerda al recargar. |
| U3 | "Ocultar los que no llegan" / "Ocultar sin dato" | Desaparecen esas tarjetas; al desmarcar, vuelven. En el escenario B también ocultan. |
| U4 | "Mi plan" en Automático | Dice "Detectado: meli+ …" con sesión de socio, o "meli+ no detectado: elige tu plan". |
| U5 | **↻ Actualizar envíos** | Todas las etiquetas vuelven a "⏳ Revisando…" y terminan con los mismos valores. |
| U6 | Tocar Actualizar **varias veces seguidas, rápido** | Termina igual que U5; ninguna etiqueta queda en ⏳ ni muestra valores mezclados. |
| U7 | Cambiar la dirección en Mercado Libre (A → B) y tocar Actualizar | Pasa al comportamiento del escenario B sin recargar. Y al revés (B → A). |
| U8 | Cerrar sesión y tocar Actualizar | Pasa al escenario C (precios públicos). |

---

## 4. Ficha de un producto

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| F1 | Abrir la ficha de P1 | El mismo aviso que en la búsqueda, arriba del título. |
| F2 | En una ficha con varios vendedores, cambiar de vendedor | El aviso se actualiza para el vendedor elegido. |

---

## 5. Solo iPhone

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| I1 | Buscar con el teclado ("Buscar") | La búsqueda se abre **en Safari**, no en la app. |
| I2 | Tocar una sugerencia del buscador y luego un producto | Todo se queda en Safari. |
| I3 | Si algo abre la app | Mantener presionado un enlace de Mercado Libre → **Abrir**, y repetir I1. Si sigue abriendo la app, es un problema de la extensión. |
| I4 | Aviso "Abre la app" de Mercado Libre | El panel queda por debajo y el aviso se puede cerrar. |

---

## 5b. Aviso del carro (desde la 1.1.9)

Con sesión y dirección en Isla de Pascua.

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| K1 | Con productos que llegan en el carro (bloqueados en Mercado Libre): buscar algo y abrir el panel | El panel dice **"🛒 El carro de Mercado Libre no está aceptando envíos a la isla (revisado el …)"**. |
| K2 | Abrir la ficha de un producto que llega | Bajo el aviso verde aparece la misma línea 🛒 con «Comprar ahora». En uno que no llega, no aparece. |
| K3 | Con el carro vacío (y sin revisión guardada; en Safari: borrar datos del sitio) | Aparece **"🛒 Ojo: el carro de Mercado Libre podría no aceptar envíos a la isla…"**. |
| K4 | Elegir una dirección del continente, con productos activos en el carro | No aparece ninguna línea 🛒 (ni en el panel ni en la ficha). |
| K4b | Cerrar sesión en Mercado Libre | No aparece ninguna línea 🛒. |
| K5 | Abrir el carro de Mercado Libre | La extensión no cambia nada del carro (mismos productos y cantidades). |

---

## 6. Rendimiento

| # | Qué hacer | Qué debe pasar |
|---|---|---|
| R1 | Dejar una búsqueda quieta 1–2 minutos (Mac: Monitor de Actividad) | La pestaña de Mercado Libre baja a ~0–1 % de CPU y su tiempo de CPU casi no sube. |

---

## Registro

Copia esta tabla al probar cada versión (en el commit, en el pull request o en un mensaje).

| Versión | Fecha | Navegador | Escenario | Casos OK | Fallas (caso + detalle) |
|---|---|---|---|---|---|
| | | | | | |
