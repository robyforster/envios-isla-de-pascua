# 🗿 Envíos a Isla de Pascua

Extensión para **Mercado Libre Chile** que muestra, en cada producto, si **llega a Isla de Pascua (Rapa Nui)**, cuánto cuesta el envío **con tu cuenta** (incluidos los beneficios **meli+**) y cuándo llega. Permite ocultar con un clic los productos que no se envían a la isla.

Funciona en **Microsoft Edge**, **Chrome**, **Safari en Mac** y **Safari en iPhone**.

> Proyecto independiente: no está afiliado a Mercado Libre ni lo respalda Mercado Libre.

---

## 🔗 Enlaces para compartir

| Para… | Enlace |
|---|---|
| **Instalar en Microsoft Edge** (computador) | https://microsoftedge.microsoft.com/addons/detail/ekejcmkohhnpalpjchgicjjoclemecoa |
| **Instalar en iPhone** (Safari + app Userscripts) | https://raw.githubusercontent.com/robyforster/envios-isla-de-pascua/main/iphone/envios-isla-de-pascua.user.js |
| **App Userscripts** (gratis, necesaria en iPhone) | Busca **"Userscripts"** de Justin Wasack en la App Store |
| **Este proyecto** (código, instrucciones, novedades) | https://github.com/robyforster/envios-isla-de-pascua |

**Mensaje listo para WhatsApp:**

> 🗿 ¿Compras en Mercado Libre desde Rapa Nui? Esta extensión te muestra en cada producto si **llega a Isla de Pascua**, cuánto cuesta el envío (con meli+ incluido) y te deja ocultar los que no llegan.
> 💻 Edge: https://microsoftedge.microsoft.com/addons/detail/ekejcmkohhnpalpjchgicjjoclemecoa
> 📱 iPhone: instala la app gratis "Userscripts" y abre en Safari https://raw.githubusercontent.com/robyforster/envios-isla-de-pascua/main/iphone/envios-isla-de-pascua.user.js
> Instrucciones: https://github.com/robyforster/envios-isla-de-pascua

---

## Qué hace

**En los resultados de búsqueda**, cada producto recibe una etiqueta:

- ✅ **Llega a Isla de Pascua**: dice si es a domicilio o con retiro en agencia, el costo del envío y la fecha estimada.
- ❌ **No envía a Isla de Pascua**, o no hay stock.
- ⚪ **Sin dato**: por ejemplo, fichas de catálogo con varias opciones de compra.

Si en Mercado Libre eliges una dirección fuera de la isla (por ejemplo, para comprarle a alguien en el continente), las etiquetas siguen indicando si el producto llega a Isla de Pascua, pero los que no llegan ya no se ven atenuados.

**Un panel 🗿** abajo a la derecha muestra cuántos productos llegan. Tócalo para plegarlo o desplegarlo; en el teléfono parte plegado. Desplegado tiene:

- **Ocultar los que no llegan** y **Ocultar sin dato**.
- **Mi plan:** *Automático* (recomendado), *Sin meli+*, *meli+ Esencial* o *meli+ Total*. En automático, la extensión detecta tu plan sola si tienes la sesión iniciada en Mercado Libre.

**En la página de cada producto** aparece el mismo aviso arriba del título.

**Aviso del carro** (desde la 1.1.9): en noviembre de 2026, el carro de Mercado Libre rechazaba los productos que llegan a la isla ("No disponible para tu dirección actual"); solo se podían comprar uno por uno con **«Comprar ahora»**. Como eso puede cambiar, la extensión lee tu carro una vez al día (sin modificarlo) y, si sigue rechazándolos, lo avisa en el panel y en la ficha. Si no tiene cómo saberlo (por ejemplo, con el carro vacío), advierte que podría pasar. Solo avisa con tu dirección en la isla; con una del continente no dice nada.

### Cómo calcula el envío

**Con tu sesión iniciada y tu dirección en Isla de Pascua** (desde la 1.1.5), la extensión pregunta a la **calculadora de envíos de Mercado Libre**, la misma de "Más detalles y formas de entrega" en cada ficha. Así obtiene el costo **exacto para tu cuenta**: con meli+, envíos gratis y la tarifa real de productos grandes. La etiqueta lo dice como **"$X con tu cuenta"** o **"envío gratis con tu cuenta"**. Un ejemplo de por qué hace falta: para una cocina, la cotización pública decía $30.000, pero el checkout cobraba $101.101.

**Sin sesión, o si tu dirección no está en la isla**, usa el método anterior:

1. Consulta la **cotización pública de envíos** de Mercado Libre con la comuna de Isla de Pascua como destino. Así sabe si el producto llega, el tipo de entrega, la fecha y el precio de lista del envío.
2. Si tienes **meli+** (Esencial y Total tienen las mismas reglas de envío), aplica sus beneficios:
   - **Productos desde $9.990** con etiqueta meli+: meli+ cubre hasta **$8.000** del envío y pagas la diferencia. Ejemplo comprobado: un envío de $27.490 queda en $19.490.
   - **Productos bajo $9.990:** descuento en el envío. Ejemplo comprobado: $9.090 queda en $6.090. La etiqueta lo marca con "≈".
3. En los **casos dudosos**, revisa la **ficha del producto** con tu sesión para ver si Mercado Libre dice "Retira gratis" o "Llega gratis" para tu dirección. Si lo dice, muestra **"envío gratis con tu cuenta"**. Esto existe porque el "Envío gratis" de las tarjetas es genérico y a veces no aplica a la isla.

Los resultados se guardan unas horas para no repetir consultas: los de tu cuenta, 2 horas y por separado para cada cuenta y dirección; los de la cotización pública, 6 horas. Si inicias sesión o cambias de dirección, toca **↻ Actualizar envíos** en el panel.

### Privacidad

- No recopila, guarda ni envía datos personales, y no tiene analítica.
- Solo se comunica con **Mercado Libre**: su cotización pública de envíos (`api.mercadolibre.com`) y sus propias páginas (`mercadolibre.cl`), usando tu sesión para ver los mismos precios que verías tú.
- De la calculadora de envíos solo lee la comuna de destino y las opciones de envío. Tu dirección y tus datos no se guardan ni salen de Mercado Libre.
- Del carro solo lee si cada producto se puede enviar a tu dirección, y guarda únicamente la conclusión (acepta o no) con la fecha, nunca qué productos tienes.

---

## Instalar

### Microsoft Edge (Windows o Mac)

Abre el [enlace de la tienda](https://microsoftedge.microsoft.com/addons/detail/ekejcmkohhnpalpjchgicjjoclemecoa) y haz clic en **Obtener**. Se actualiza sola.

### iPhone (Safari)

1. Instala la app gratuita **Userscripts** desde la App Store (de Justin Wasack).
2. En **Ajustes → Apps → Safari → Extensiones → Userscripts**, actívala y permite **mercadolibre.cl**.
3. En **Safari**, abre el [enlace del script](https://raw.githubusercontent.com/robyforster/envios-isla-de-pascua/main/iphone/envios-isla-de-pascua.user.js).
4. Toca **aA** (o el ícono de extensiones) → **Userscripts** → **Install**.
5. Abre `listado.mercadolibre.cl` en Safari con tu sesión iniciada.

**Actualizar:** en el menú de Userscripts, toca la **nube con flecha** ☁️↓.

Funciona en **Safari**, no en la app de Mercado Libre. Si al tocar un producto **o al buscar** se abre la app, es porque iOS quedó recordando "abrir en la app". Para volver a Safari, toca **"mercadolibre.cl ›"** en la esquina superior derecha de la app, o en Safari mantén presionado cualquier enlace de Mercado Libre y elige **Abrir**: iOS lo recuerda y desde ahí también las búsquedas se quedan en Safari.

Más detalles en [`iphone/LEEME.md`](iphone/LEEME.md).

### Chrome (modo desarrollador)

1. Descarga este repositorio con **Code → Download ZIP** y descomprímelo.
2. Abre `chrome://extensions`, activa **Modo de desarrollador** y haz clic en **Cargar descomprimida**.
3. Elige la carpeta `ml-isla-de-pascua`.

### Safari en Mac

Requiere **Xcode**, que es gratis en la App Store.

1. Descarga este repositorio (**Code → Download ZIP**, o `git clone`).
2. En la Terminal, dentro de la carpeta, ejecuta:
   ```bash
   ./build-safari.sh
   ```
   El script genera el proyecto de Xcode desde el código, lo compila y abre la app.
3. En Safari: **Ajustes → Avanzado →** "Mostrar funciones para desarrolladores web"; luego **Ajustes → Desarrollador →** "Permitir extensiones sin firmar"; y **Ajustes → Extensiones →** activa la extensión.

Para actualizarla, descarga los cambios (`git pull`) y vuelve a ejecutar `./build-safari.sh`.

Como la app no está firmada por Apple, Safari desactiva "Permitir extensiones sin firmar" cada vez que se cierra. Para evitarlo hay que publicarla con una cuenta de desarrollador de Apple.

---

## Estado y versiones

| Versión | Novedades | Edge | iPhone (GitHub) |
|---|---|---|---|
| **1.1.9** | Avisa si el carro de Mercado Libre no está aceptando envíos a la isla (hay que usar «Comprar ahora»). Lo revisa una vez al día leyendo el carro, sin modificarlo, y solo con tu dirección en la isla. Las respuestas que llegan tarde después de **↻ Actualizar envíos** ya no se guardan. | En revisión (enviada el 27/11/2026) | ✅ Publicada |
| **1.1.8** | Sin poder identificar la cuenta, la revisión de fichas tampoco se guarda entre visitas. Las consultas que estaban en curso al tocar **↻ Actualizar envíos** ya no pisan los resultados nuevos. | ✅ Publicada | ✅ Publicada |
| **1.1.7** | Si Mercado Libre no indica de qué cuenta es la cotización, el precio exacto se usa solo en esa página y no se guarda. La revisión de fichas también se guarda por cuenta. Con una dirección elegida fuera de la isla, ya no atenúa los productos que no llegan (las etiquetas siguen como referencia). Pruebas automáticas en GitHub. | Reemplazada por 1.1.8 | ✅ Publicada |
| **1.1.6** | La extensión ya no revisa la página sin parar (ahorra batería). Los precios guardados se separan por cuenta y dirección, y el panel tiene un botón **↻ Actualizar envíos**. Si no detecta meli+, lo dice en vez de suponer "sin meli+". | Reemplazada por 1.1.8 | ✅ Publicada |
| **1.1.5** | Con sesión iniciada, el costo y la fecha salen de la calculadora de envíos de Mercado Libre para tu dirección: es el valor exacto, también en productos grandes. | Reemplazada por 1.1.6 | ✅ Publicada |
| **1.1.4** | Panel plegable (plegado por defecto en el teléfono) y por debajo de los avisos de Mercado Libre, para poder cerrarlos. | Incluida en 1.1.5 | ✅ |
| **1.1.3** | En iPhone, la búsqueda y los enlaces entre partes de Mercado Libre se abren en Safari en vez de la app. | Incluida en 1.1.5 | ✅ |
| **1.1.2** | Detección de envío por texto (sitio móvil). Detecta tu plan meli+ desde tu página de suscripción. | Incluida en 1.1.5 | ✅ |
| **1.1.1** | Costo de envío con meli+. Revisa la ficha en los casos dudosos. Las etiquetas ya no se montan sobre otras tarjetas. Ignora los enlaces de categorías. | Reemplazada por 1.1.5 | — |
| **1.1.0** | Primera versión en la tienda de Edge (visibilidad oculta). | Reemplazada por 1.1.1 | — |

---

## Para desarrolladores

### Estructura

- `ml-isla-de-pascua/`: la extensión (Manifest V3).
  - `parse.js`: lectura de las respuestas de Mercado Libre (calculadora y API), sin DOM ni red. Tiene pruebas.
  - `content.js`: etiquetas, panel, caché, reglas meli+ y revisión de fichas.
  - `background.js`: consulta fichas y plan meli+ con la sesión (Chrome y Edge).
  - `content.css`: estilos.
- `iphone/envios-isla-de-pascua.user.js`: el userscript para iPhone. **Se genera**; no se edita a mano.
- `build-userscript.py`: genera el userscript desde `ml-isla-de-pascua/`.
- `tests/`: pruebas de `parse.js` con respuestas de ejemplo (sin datos personales). Se ejecutan con `node --test tests/` (Node 18 o más nuevo). GitHub las corre solo en cada cambio (`.github/workflows/tests.yml`) y revisa que el userscript esté generado desde el código actual.
- `build-safari.sh`: genera el proyecto de Xcode desde `ml-isla-de-pascua/`, lo compila y abre la app de Safari para Mac. El proyecto (`safari-app/`) no se guarda en el repositorio porque se regenera.

### Publicar una versión nueva

1. Cambia el código en `ml-isla-de-pascua/` y sube `version` en `manifest.json`. Corre las pruebas: `node --test tests/`.
   Luego prueba en condiciones reales con [`PRUEBAS-FUNCIONALES.md`](PRUEBAS-FUNCIONALES.md) antes de juntar con `main`.
2. Genera el userscript:
   ```bash
   python3 build-userscript.py
   ```
3. Haz commit y push. Los iPhone la reciben al tocar ☁️↓ en Userscripts.
4. **Edge:** empaqueta la carpeta en un .zip y súbelo en Partner Center → Packages → Replace.
5. **Safari en Mac:** ejecuta `./build-safari.sh`.

### Notas técnicas

- La calculadora (`www.mercadolibre.cl/gz/shipping-calculator?item_id=…`) trae en su HTML `destinationValue` (región_ciudad de la dirección de la cuenta) y `shipping_promises` (tipo, `cost` final, `free_shipping`, fechas). Sin sesión, redirige a elegir una dirección y no trae esos datos. Desde otra parte del sitio se consulta en segundo plano (Chrome, Edge) o con un marco invisible de `www` (`/ayuda#ipc-calc`) que devuelve solo el resultado ya leído (Safari, iPhone).
- La cotización pública solo entrega el **precio de lista**. Lo que ve cada usuario (meli+, promociones) solo aparece en la ficha y en el checkout.
- En **Safari**, las consultas en segundo plano de una extensión **no llevan la sesión del usuario**. Por eso, ahí la ficha se revisa en un **marco invisible del mismo sitio** (`#ipc-probe=ID`), y el plan meli+ se lee igual (`/melimas#ipc-meli`).
- El sitio móvil de Mercado Libre usa otros nombres de clase. Por eso la frase de envío ("Retira/Llega … entre/el/mañana…") se busca por texto.
