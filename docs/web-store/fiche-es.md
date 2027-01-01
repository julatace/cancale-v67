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
Conecta tus cuentas de Vinted y eBay a VRM: anuncios, ventas, paquetes y etiquetas, desde tu navegador.
<!-- /resume -->

**Descripción**:
<!-- description -->
VRM ayuda a los revendedores de segunda mano a llevar su actividad en un solo lugar. La extensión añade un panel en Vinted y guarda tus anuncios, tus ventas y tus paquetes en tu cuenta VRM. Ya no tienes que copiar nada a mano.

LO QUE VES
• Tus ventas y tu beneficio, calculado con tus precios de compra.
• Tus anuncios, con sus visitas, sus favoritos y tu número de almacenaje.
• Tus mensajes, tus ofertas y los compradores que marcaron un artículo como favorito.
• Tus paquetes: por dónde van, y los códigos de recogida de los que te esperan.
• Tus compras hechas con Kops o Souk, si autorizas su lectura (planes Pro y Elite).

LO QUE HACES, EN UN CLIC
• Imprimir las etiquetas de envío de tus ventas, con el número de almacenaje del artículo.
• Republicar uno o varios anuncios, en el orden que elijas: VRM hace una copia, elimina el anuncio antiguo y publica la copia.
• Crear, modificar, ocultar o eliminar un anuncio, cambiar un precio.
• Responder a un mensaje, aceptar, rechazar o hacer una oferta, dejar una valoración.
• Escribir a una serie de compradores que marcaron un artículo como favorito, con una oferta si quieres, después de revisar el texto y la lista.
• Para eBay, si lo autorizas: preparar un anuncio y recuperar la etiqueta de una venta.

LO QUE PUEDE FUNCIONAR SOLO, SI LO ACTIVAS
Estos automatismos están apagados al principio. Una vez activados, actúan sin volver a preguntarte:
• aceptar, rechazar o contraofertar según tus precios;
• bajar un precio según tu regla;
• republicar a la hora elegida o cuando un anuncio envejece, volver a publicar un artículo que tienes en varias unidades;
• preparar borradores, crear las etiquetas de envío.
Ningún mensaje sale sin que hayas visto el texto y el destinatario.

LO QUE ESTÁ SIEMPRE ACTIVO
Cuando la venta de un artículo queda probada en otro sitio conectado a VRM, su anuncio se oculta en Vinted, para no venderlo dos veces. No se elimina. Esta protección depende de tu plan.

CÓMO ACTÚA VRM EN EL SITIO
VRM actúa por ti mediante solicitudes enviadas desde la página del sitio abierta en tu navegador, o rellenando su formulario. Los automatismos dejan entre las acciones pausas de duración variable, al azar, y respetan un límite por hora. Si el sitio pide una verificación, se detienen hasta que la hayas hecho.

TÚ TIENES EL CONTROL
• VRM solo actúa para la cuenta abierta en la pestaña.
• 50 acciones por hora como máximo, salvo que cambies este ajuste (100 como máximo).
• Mientras trabaja en la página, una pantalla lo indica, con un botón para detenerlo todo.

TUS DATOS
Nada de tu cuenta de venta va a VRM antes de que lo aceptes. La extensión no lee ni la contraseña de tus cuentas de venta ni tu historial de navegación. Lo que lee va a tu cuenta VRM. No se vende nada, nada sirve para publicidad. Si usas la IA en línea, el anuncio o la conversación correspondiente se envía a Google para preparar el texto. Detalles: https://vrm.center/legal/extension.html

ANTES DE INSTALAR
• Necesitas una cuenta VRM. Hay un plan gratuito, con límites.
• Según el plan: los automatismos y la ocultación automática empiezan con Starter; el beneficio, los números que da VRM, y Kops o Souk empiezan con Pro. Qué incluye cada plan, y si ya está abierto: https://vrm.center/tarifs
• La extensión está en español; la aplicación web de VRM está en francés por ahora.
• Las condiciones de Vinted no permiten herramientas externas sin su acuerdo: el sitio puede limitar o suspender una cuenta.

VRM es una herramienta independiente. No está afiliada a Vinted ni a eBay, ni aprobada por ellos.
<!-- /description -->

**Categoría**: Productividad → **Herramientas** (o *Flujo de trabajo y planificación*). Nunca « Compras ».
**Imágenes** (en `docs/web-store/images/`, datos inventados): `icone-128.png`; capturas, en este orden: `es/capture-1-accueil.png`, `es/capture-2-ventes.png`, `es/capture-3-annonces.png`, `es/capture-4-republication.png`, `es/capture-5-acheteurs.png` (1280 × 800). Los mosaicos son comunes a todos los idiomas: `tuile-440x280.png`, `bandeau-1400x560.png`.

---

## 2. Prácticas de privacidad

(La consola tiene UNA sola pestaña de privacidad para todos los idiomas: pega la versión francesa o inglesa. Esta
traducción sirve para leerla.)

### Finalidad única
<!-- objectif -->
Conectar las propias cuentas de reventa del usuario (Vinted; eBay solo con su permiso opcional) con su espacio VRM: guardar en VRM su actividad de venta leída en estos sitios y ejecutar en esas cuentas las acciones de venta que pide desde VRM.
<!-- /objectif -->

### Justificación de los permisos

| permiso | justificación |
|---|---|
| `cookies` | Leer las cookies de sesión de Vinted (access_token_web, refresh_token_web, anon_id) para saber qué cuenta de Vinted está conectada y actuar solo en su nombre; estos tokens solo se guardan en el espacio VRM del usuario si lo acepta (« Autorizar » en la extensión; si no, no salen del navegador), para ejecutar las acciones que pide. No se lee ninguna otra cookie. |
| `storage` | Conservar el estado de la extensión entre dos despertares del service worker: sesión VRM, contadores del límite de acciones por hora, órdenes pendientes, fechas de las tareas. |
| `unlimitedStorage` | No perder nunca ese estado porque el almacenamiento local de 10 MB esté lleno: una escritura rechazada olvidaría una pausa o un límite de seguridad. No se envía nada a otro sitio por ello. |
| `alarms` | Relanzar las tareas periódicas: lectura de las cuentas (cada 10 a 20 minutos), fotos pendientes, renovación de la sesión VRM. |
| `offscreen` | Abrir un documento invisible de la extensión para usar el modelo de lenguaje integrado en Chrome (en el dispositivo) cuando el service worker no lo ofrece: redactar una respuesta a un comprador, si el vendedor lo activó y su plan lo incluye. No se carga ninguna página web. El modelo funciona en el dispositivo y nada va a un proveedor de IA; solo el texto que ha escrito se anota en el registro de la IA del vendedor, en su espacio VRM (30 días). |
| `scripting` | Ejecutar, en la pestaña de Vinted que el usuario ya abrió, las lecturas y acciones que pide, desde la propia página (mismo origen, mismas cookies). Solo se ejecutan archivos y funciones del paquete. |
| `tabs` | Encontrar la pestaña del sitio o de VRM ya abierta, abrir la página útil (VRM, formulario de anuncio) cuando el usuario lo pide, y decir a VRM qué sitios de reventa están abiertos en este navegador (sí o no, sin su dirección); la dirección de las pestañas no se guarda ni se envía. |
| `downloads` | Reconocer el PDF de una etiqueta de envío que el usuario descarga de Vinted, para guardarlo con la venta, y guardar los archivos que él mismo pide (etiquetas PDF, copia de sus ajustes); cualquier otra descarga se ignora. |
| `contextMenus` | Añadir al clic derecho sobre el icono de la extensión « Estado de la extensión ». Ningún otro menú, ninguna lectura de página. |
| `power` | Mantener el ordenador despierto (la pantalla puede apagarse) solo mientras una automatización que el usuario activó está en marcha y su ajuste « Mantener el ordenador despierto » está activado; liberado en caso contrario. |
| `notifications` | Avisar al usuario en su ordenador de un evento en SUS cuentas: uno de sus automatismos que se detiene (verificación o pausa pedida por el sitio), o una acción que pidió rechazada por el control de seguridad. Un clic abre VRM o el panel. Ninguna publicidad. |

### Permisos de host

| sitio | justificación |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Las cuentas de Vinted del usuario: leer su actividad, ejecutar sus acciones. Solo los países de Vinted con euro (más vinted.com): otra moneda nunca se lee ni se convierte. |
| `https://*.vinted.net/*` | Las fotos de sus anuncios de Vinted (servidor de imágenes de Vinted), para adjuntarlas al mismo anuncio en otro sitio. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Vinted sirve los PDF de las etiquetas desde estas direcciones exactas de Amazon S3; la extensión descarga el de una venta para guardarlo con ella. |
| opcional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Las cuentas de eBay del usuario: preparar un anuncio desde VRM, recuperar la etiqueta de una venta. eBay.de, eBay.it y eBay.es: solo recuperar la etiqueta de envío ya pagada por el comprador de una venta en ese sitio (nunca una compra de etiqueta). No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| opcional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Las fotos públicas de SUS anuncios de eBay: solo la huella de una foto (nunca la imagen, sin cookie), para reconocer la misma foto que un anuncio de Vinted. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Leer el estado público de los paquetes que el usuario espera (número de seguimiento) cuando el servidor de VRM no puede; como máximo 12 lecturas por hora y por transportista. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (solo scripts de contenido) | En una página de seguimiento que el usuario abrió, leer solo la dirección de la página (el número de seguimiento), nunca su contenido. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de datos de VRM, donde se guarda el espacio del usuario (Unión Europea). |
| `https://vrm.center/*` | La app VRM, que dirige la extensión; el número de la última versión; una configuración firmada hecha solo de DATOS (rutas de lectura, nombres de campos, traducciones de estados) ; una lista de direcciones de lectura de Vinted, sin firmar, cuya forma comprueba la extensión y que solo puede apuntar a Vinted ; leída como máximo cada 6 horas. |
| opcionales (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Kops y Souk, herramientas de compra que el usuario quizá ya utiliza. No se pide nada al instalar: Chrome pregunta solo cuando el usuario decide leer una de ellas y pulsa « Permitir » (planes de pago Pro y Elite). La extensión lee entonces, en su propio espacio de esa herramienta, sus cuentas de compra, sus compras, el seguimiento, el punto y el código de recogida, y la vista previa de sus conversaciones, para guardarlos en su cuenta VRM. No pulsa nada ni envía ningún mensaje allí. Desactivado ⇒ el acceso se devuelve a Chrome. |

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

---

## Fuera del paquete de la tienda — no pegar nada de aquí

Estos accesos son de la versión instalada a mano. Deben retirarse del paquete de la tienda antes del envío (`audit-web-store` H lo comprueba).

| accès | |
|---|---|
| `https://*.amazonaws.com/*` | Vestiaire Collective |
| opcional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Las cuentas de Leboncoin del usuario. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
| opcional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Las cuentas de Vestiaire Collective del usuario: leer su actividad, publicar o releer el anuncio que deposita desde VRM. No se pide al instalar: solo cuando el usuario toca «Autorizar» en la extensión; sin este acceso, no se lee ni se hace nada en este sitio. |
