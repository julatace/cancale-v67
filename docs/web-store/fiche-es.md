# Ficha de Chrome Web Store — textos para pegar (español)

> 23 dic. 2026 · paquete `public/VRM-extension-webstore.zip` (`node scripts/paquet-web-store.cjs`, comprobado por
> `node scripts/audit-web-store.cjs`). Guía paso a paso (en francés): `LISEZMOI.md`.
> En la consola: « Ficha de Play Store » → menú de idiomas → añadir **español**, y pegar este archivo.
> Cada permiso y cada sitio del manifiesto tiene SU línea abajo, entre acentos graves: `audit-web-store.cjs` se pone en
> rojo si falta una.

---

## 1. Ficha de la tienda

**Nombre** (leído del paquete, `_locales/es`): VRM — herramienta del revendedor

**Resumen** (leído del paquete, `_locales/es/messages.json`, 103 caracteres de 132):
<!-- resume -->
Conecta tus cuentas de Vinted, Leboncoin, eBay y Vestiaire Collective a VRM: anuncios, ventas, paquetes y etiquetas.
<!-- /resume -->

**Descripción**:
<!-- description -->
VRM es la herramienta de gestión para revendedores de segunda mano (https://vrm.center). Esta extensión conecta la app VRM con tus propias cuentas de Vinted, desde tu navegador: ya no tienes que copiar nada a mano.

Para quién: vendedores de segunda mano que llevan una o varias cuentas en estos sitios y quieren sus ventas, sus paquetes y sus cifras en un mismo lugar.

Lo que hace por ti
• Guarda en tu espacio VRM lo que estos sitios ya muestran sobre tu propia actividad cuando los abres: anuncios, ventas, compras, mensajes, ofertas, saldos, etiquetas de envío.
• Recupera las etiquetas de envío de tus ventas, listas para imprimir con el número de almacenamiento del artículo.
• Lee los códigos de recogida de tus paquetes y su estado en el transportista.
• Con tu clic en VRM: volver a publicar o editar un anuncio de Vinted, bajar o restablecer un precio, ocultar o mostrar un anuncio, activar el modo vacaciones, responder a un mensaje, aceptar, rechazar o hacer una oferta, generar una etiqueta de envío.
• Solo si las activas en VRM (desactivadas por defecto): aceptar ofertas de Vinted por encima del precio mínimo que fijaste, responder a las ofertas por tramos sin bajar nunca de tu suelo, bajar un precio según TU regla tras unos días sin venta, ocultar en Vinted un anuncio cuya venta está probada en otro sitio, enviar tu mensaje a quienes marcan tu anuncio como favorito.
• Para algunas acciones (volver a publicar, rellenar el formulario de un anuncio), hace clic ella misma en la página del sitio, a petición tuya y ante tus ojos. Mientras actúa por ti en el sitio, una pantalla lo indica, con « Detener todo ».
• Con la IA, si tu plan la incluye y la pides o la activas: redactar un anuncio, proponer una respuesta, escribir un mensaje a los favoritos. Primero la IA integrada en Chrome, en tu dispositivo; si no, la IA en línea de VRM, que envía a Google (API Gemini) la foto, el anuncio o la conversación correspondiente.

Sus salvaguardas
• Solo actúa en nombre de la cuenta conectada en la pestaña, nunca de otra.
• Como máximo 50 acciones por hora y por cuenta (ajuste por defecto), una petición a la vez; se detiene cuando el sitio pide una pausa, y en seco ante la primera verificación anti-robot.
• Nunca lee la contraseña de tus cuentas de reventa ni tu historial de navegación.
• Lo que lee va a TU cuenta VRM; la IA en línea, solo si la usas, envía a Google el extracto útil. Nada se vende, nada se usa para publicidad.

Vinted y eBay están abiertos a todos; Leboncoin y Vestiaire Collective llegarán pronto. Se necesita una cuenta VRM (vrm.center); un plan gratuito permite usar la extensión en una cuenta de Vinted, y los planes de pago, lo que incluyen y sus precios están en https://vrm.center/tarifs; por ahora la app VRM está en francés. Lo que la extensión lee y envía: https://vrm.center/legal/extension.html

Las condiciones de Vinted no permiten herramientas externas sin su acuerdo: Vinted puede limitar o suspender una cuenta. Activas los automatismos tú y aceptas este riesgo.

VRM es una herramienta independiente, ni afiliada ni respaldada por Vinted, eBay, Leboncoin o Vestiaire Collective.
<!-- /description -->

**Categoría**: Productividad → **Herramientas** (o *Flujo de trabajo y planificación*). Nunca « Compras ».
**Imágenes** (en `docs/web-store/images/`, datos inventados): `icone-128.png`; capturas `es-capture-1-journee.png` …
`es-capture-5-extension.png` (1280 × 800); `es-tuile-440x280.png`; `es-tuile-1400x560.png`.

---

## 2. Prácticas de privacidad

(La consola tiene UNA sola pestaña de privacidad para todos los idiomas: pega la versión francesa o inglesa. Esta
traducción sirve para leerla.)

### Finalidad única
<!-- objectif -->
Conectar las propias cuentas de reventa del usuario (Vinted y eBay; Leboncoin y Vestiaire Collective solo con su permiso opcional) con su espacio VRM: guardar en VRM su actividad de venta leída en estos sitios y ejecutar en esas cuentas las acciones de venta que pide desde VRM.
<!-- /objectif -->

### Justificación de los permisos

| permiso | justificación |
|---|---|
| `cookies` | Leer las cookies de sesión de Vinted (access_token_web, refresh_token_web, anon_id) para saber qué cuenta de Vinted está conectada y actuar solo en su nombre; estos tokens solo se guardan en el espacio VRM del usuario si lo acepta (« Autorizar » en la extensión; si no, no salen del navegador), para ejecutar las acciones que pide. No se lee ninguna otra cookie. |
| `storage` | Conservar el estado de la extensión entre dos despertares del service worker: sesión VRM, contadores del límite de acciones por hora, órdenes pendientes, fechas de las tareas. |
| `unlimitedStorage` | No perder nunca ese estado porque el almacenamiento local de 10 MB esté lleno: una escritura rechazada olvidaría una pausa o un límite de seguridad. No se envía nada a otro sitio por ello. |
| `alarms` | Relanzar las tareas periódicas: lectura de las cuentas (cada 10 a 20 minutos), fotos pendientes, renovación de la sesión VRM. |
| `offscreen` | Abrir un documento invisible de la extensión para usar el modelo de lenguaje integrado en Chrome (en el dispositivo) cuando el service worker no lo ofrece: redactar una respuesta a un comprador, si el vendedor lo activó y su plan lo incluye. No se carga ninguna página web. El modelo funciona en el dispositivo y nada va a un proveedor de IA; solo el texto que ha escrito se anota en el registro de la IA del vendedor, en su espacio VRM (30 días). |
| `scripting` | Ejecutar, en la pestaña de Vinted, Leboncoin o Vestiaire Collective que el usuario ya abrió, las lecturas y acciones que pide, desde la propia página (mismo origen, mismas cookies). Solo se ejecutan archivos y funciones del paquete. Para Leboncoin y Vestiaire Collective, accesos opcionales: sus scripts de página se registran (`chrome.scripting.registerContentScripts`) solo cuando el usuario concede el acceso, y se retiran si lo revoca. |
| `tabs` | Encontrar la pestaña del sitio o de VRM ya abierta, abrir la página útil (VRM, formulario de anuncio) cuando el usuario lo pide, y decir a VRM qué sitios de reventa están abiertos en este navegador (sí o no, sin su dirección); la dirección de las pestañas no se guarda ni se envía. |
| `downloads` | Reconocer el PDF de una etiqueta de envío que el usuario descarga de Vinted, para guardarlo con la venta, y guardar los archivos que él mismo pide (etiquetas PDF, copia de sus ajustes); cualquier otra descarga se ignora. |
| `contextMenus` | Añadir al clic derecho sobre el icono de la extensión « Estado de la extensión ». Ningún otro menú, ninguna lectura de página. |
| `power` | Mantener el ordenador despierto (la pantalla puede apagarse) solo mientras una automatización que el usuario activó está en marcha y su ajuste « Mantener el ordenador despierto » está activado; liberado en caso contrario. |
| `notifications` | Avisar al usuario en su ordenador de un evento en SUS cuentas (por ejemplo, Vestiaire Collective que valida o rechaza uno de sus anuncios, una cuenta pausada por seguridad); un clic abre VRM. Ninguna publicidad. |

### Permisos de host

| sitio | justificación |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Las cuentas de Vinted del usuario: leer su actividad, ejecutar sus acciones. Solo los países de Vinted con euro (más vinted.com): otra moneda nunca se lee ni se convierte. |
| `https://*.vinted.net/*` | Las fotos de sus anuncios de Vinted (servidor de imágenes de Vinted), para adjuntarlas al mismo anuncio en otro sitio. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` ; opcional, pedido con Vestiaire : `https://*.amazonaws.com/*` | Vinted y Vestiaire Collective sirven los PDF de las etiquetas desde un almacenamiento Amazon S3; la extensión los descarga para guardarlos con la venta. |
| opcional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Las cuentas de Leboncoin del usuario. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| opcional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Las cuentas de eBay del usuario: preparar un anuncio desde VRM, recuperar la etiqueta de una venta. eBay.de, eBay.it y eBay.es: solo recuperar la etiqueta de envío ya pagada por el comprador de una venta en ese sitio (nunca una compra de etiqueta). No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| opcional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Las fotos públicas de SUS anuncios de eBay: solo la huella de una foto (nunca la imagen, sin cookie), para reconocer la misma foto que un anuncio de Vinted. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| opcional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Las cuentas de Vestiaire Collective del usuario: leer su actividad, publicar o releer el anuncio que deposita desde VRM. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Leer el estado público de los paquetes que el usuario espera (número de seguimiento) cuando el servidor de VRM no puede; como máximo 12 lecturas por hora y por transportista. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (solo scripts de contenido) | En una página de seguimiento que el usuario abrió, leer solo la dirección de la página (el número de seguimiento), nunca su contenido. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de datos de VRM, donde se guarda el espacio del usuario (Unión Europea). |
| `https://vrm.center/*` | La app VRM, que dirige la extensión; el número de la última versión; una configuración firmada hecha solo de DATOS (rutas de lectura, nombres de campos, traducciones de estados) ; una lista de direcciones de lectura de Vinted, sin firmar, cuya forma comprueba la extensión y que solo puede apuntar a Vinted ; leída como máximo cada 6 horas. |
| opcionales (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Solicitados SOLO cuando el usuario lo activa (ajustes de la extensión y luego « Permitir » de Chrome): leer, en su propio espacio de la herramienta de compra que usa, sus compras y números de seguimiento para guardarlos en VRM. Desactivado ⇒ permiso devuelto a Chrome. |

### Código remoto
« **No, no uso código remoto** ». Todo el código viene en el paquete; lo que llega de vrm.center (órdenes, configuración
firmada) son datos comprobados con una lista blanca, nunca ejecutados.

### Uso de los datos
Las mismas casillas que en `fiche-fr.md` (identificación, finanzas, autenticación, comunicaciones, actividad, contenido
del sitio; ni salud, ni ubicación, ni historial web). Política: `https://vrm.center/legal/extension.html`

---

## 3. Instrucciones de prueba
El texto para el revisor de Google está en inglés en `fiche-en.md` (sección 3).

## 4. Distribución
Gratis · **Oculta** (instalable solo con el enlace; misma revisión que una ficha pública) · todas las regiones.
