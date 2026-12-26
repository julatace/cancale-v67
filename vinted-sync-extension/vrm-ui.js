// ════════════════════════════════════════════════════════════════════════════
//  VRM-UI — LA FEUILLE ET LES PIÈCES COMMUNES DE L'EXTENSION (5.406, 17 nov.)
//
//  Julien : « fait tout mieux sur l'extension déjà parce qu'elle est horrible ».
//  UNE feuille de style et UN jeu de pièces pour TOUT ce que l'extension montre :
//  la carte du logo (Vinted, Leboncoin, Vestiaire, eBay), la fenêtre de l'icône,
//  l'écran « action en cours », la ligne sous ses annonces, l'encart d'achat, les
//  alertes du formulaire de dépôt, les messages brefs et les bandeaux.
//  Le look « design v2 » de l'app (src/designV2/*.css) : la COQUE bleue, la
//  PORCELAINE (blanc le jour, bleu-nuit la nuit) posée dessus, UN plein, l'étiquette
//  N° en KRAFT comme signature, l'ambre pour un geste, jamais violet ni rouge (sauf
//  deux paires sous un N°, §7).
//  Pièces : `.vu-coque` (le panneau), `.vu-plaque` (la porcelaine), `.vu-btn`
//  (`.vu-plein` · `.vu-sec` · `.vu-lien`), `.vu-seg` (contrôle segmenté), `.vu-n`
//  (étiquette kraft), `.vu-barre` (progression), `.vu-point` (état), `.vu-bandeau`,
//  `.vu-toast`, `.vu-sous` (ligne secondaire).
//  Textes : `T(clé, vars)` — fr, en, es, it, de, choisis par la langue du NAVIGATEUR
//  (la règle de chrome.i18n) ; une clé absente ⇒ le français ; `scripts/audit-extension-feuille.cjs`
//  exige les cinq langues et les mêmes {variables} pour chaque clé.
//  Contraste ≥ 4,5:1 mesuré (scripts/bancs/extension-surfaces.cjs), cibles ≥ 44 px.
//  Aucune lecture de la page, aucune requête : des styles et du texte.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_UI) return;
  // <logos-transporteurs> — COPIE de src/transporteursVisuels.js (scripts/recopier-logos-extension.cjs). Ne pas modifier ici.
  const LOGOS_TRANSP = {"chronopost":{"nom":"Chronopost","fond":"#FFFFFF","svg":"<g transform=\"translate(5 4.4) scale(.55)\"><path fill=\"#009BDE\" d=\"M20 0L40 11V30.5L20 42L0 30.5V11Z\"/><path fill=\"#006FB1\" d=\"M0 11.2L20 21.8V42L0 30.5Z\"/><path d=\"M0 11.2L20 21.8V42M20 21.8L31.6 15.4\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"3.8\"/></g>"},"mondialrelay":{"nom":"Mondial Relay","fond":"#C8105F","svg":"<circle cx=\"15.2\" cy=\"7.7\" r=\"2.5\" fill=\"#FFFFFF\"/><path d=\"M10 28.8V19.6A7 7 0 0 1 17 12.6H19.6V17.2H17.4A2.6 2.6 0 0 0 14.8 19.8V26.6Z\" fill=\"#FFFFFF\"/><rect x=\"19.6\" y=\"12.6\" width=\"4.8\" height=\"4.6\" fill=\"#F4B9CC\"/>"},"colissimo":{"nom":"Colissimo","fond":"#FFFFFF","svg":"<g stroke=\"#FFFFFF\" stroke-width=\".9\" stroke-linejoin=\"round\"><path d=\"M16 4.5 27 10.6 16 16.7 5 10.6Z\" fill=\"#FFC627\"/><path d=\"M5 10.6 16 16.7V28.2L5 22.1Z\" fill=\"#F25C19\"/><path d=\"M16 16.7 27 10.6V22.1L16 28.2Z\" fill=\"#F8A017\"/></g>"},"vinted":{"nom":"Vinted Go","fond":"#007782","svg":"<g transform=\"translate(5 5) scale(.92)\"><path fill=\"#FFFFFF\" d=\"M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.99 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.63 0 19.317 0z\"/></g>"},"relaiscolis":{"nom":"Relais Colis","fond":"#FFFFFF","svg":"<text x=\"16\" y=\"14.6\" text-anchor=\"middle\" fill=\"#1D1D1F\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"800\" font-size=\"8.8\" letter-spacing=\"-0.3\" textLength=\"22\" lengthAdjust=\"spacingAndGlyphs\">Relais</text><text x=\"16\" y=\"24.4\" text-anchor=\"middle\" fill=\"#1D1D1F\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"800\" font-size=\"8.8\" letter-spacing=\"-0.3\" textLength=\"20\" lengthAdjust=\"spacingAndGlyphs\">Colis</text>"},"dpd":{"nom":"DPD","fond":"#FFFFFF","svg":"<g transform=\"translate(4.5 4.5) scale(.96)\"><path fill=\"#414042\" d=\"M16.01 10.71a.364.364 0 01-.343-.006l-.558-.331a.43.43 0 01-.182-.312l-.014-.65a.363.363 0 01.165-.3l6.7-3.902L12.377.085A.799.799 0 0012 0a.798.798 0 00-.377.085l-9.4 5.124 10.53 6.13c.098.054.172.181.172.295v8.944c0 .112-.08.241-.178.294l-.567.315c-.171.062-.256.043-.361 0l-.569-.315a.362.362 0 01-.175-.294v-7.973a.223.223 0 00-.095-.156L1.702 7.048v10.579c0 .236.167.528.371.648l9.556 5.636c.102.06.237.09.371.089a.745.745 0 00.371-.09l9.557-5.635a.835.835 0 00.37-.648V7.047Z\"/></g>"},"ups":{"nom":"UPS","fond":"#351C15","svg":"<g transform=\"translate(4.6 4) scale(1)\"><path fill=\"#FFB500\" d=\"M11.668 14.544l-.028-5.226c.138-.055.387-.111.608-.111.995 0 1.41.774 1.41 2.682 0 1.853-.47 2.765-1.438 2.765-.22 0-.441-.055-.552-.11zM3.124 7.438c4.203-3.843 9.29-4.866 14.018-4.866 1.3 0 2.544.083 3.76.194h-.028v11.253c0 2.184-.774 3.926-2.295 5.171-1.355 1.134-5.447 2.959-6.581 3.456-1.161-.525-5.253-2.378-6.581-3.456-1.493-1.244-2.295-3.014-2.295-5.171V7.438zm12.664 2.599c.028.912.276 1.576 1.687 2.406.747.442 1.051.747 1.051 1.272 0 .581-.387.94-1.023.94-.553 0-1.189-.304-1.631-.691v1.576c.553.304 1.217.525 1.88.525 1.687 0 2.433-1.189 2.461-2.267.028-.995-.249-1.742-1.659-2.571-.608-.387-1.134-.636-1.106-1.244 0-.581.525-.802.995-.802.581 0 1.161.332 1.521.691V8.378c-.304-.221-.94-.581-1.88-.553-1.135.028-2.296.829-2.296 2.212zm-5.834 9.484h1.714l-.028-3.594c.166.028.415.083.774.083 1.908 0 2.986-1.687 2.986-4.175 0-2.461-1.106-4.009-3.152-4.009-.94 0-1.687.221-2.295.608v11.087zm-5.945-6.166c0 1.797.829 2.71 2.516 2.71 1.051 0 1.908-.249 2.571-.691V7.991H7.41v6.387c-.194.138-.47.221-.802.221-.774 0-.885-.719-.885-1.189V7.991H4.009v5.364zM22.12 2.295v11.723c0 2.516-.94 4.645-2.765 6.111-1.549 1.3-6.332 3.429-7.355 3.871-1.023-.442-5.806-2.571-7.355-3.843-1.797-1.465-2.765-3.594-2.765-6.111V2.295C4.756.747 8.074 0 12 0s7.244.747 10.12 2.295zm-.304.221c-2.71-1.465-6-2.184-9.788-2.184s-7.079.746-9.788 2.184v11.502c0 2.433.912 4.452 2.627 5.862 1.576 1.3 6.581 3.484 7.161 3.76.581-.249 5.585-2.433 7.161-3.733 1.714-1.41 2.627-3.429 2.627-5.862V2.516z\"/></g>"},"gls":{"nom":"GLS","fond":"#061AB1","svg":"<text x=\"16\" y=\"20.4\" text-anchor=\"middle\" fill=\"#FFD100\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"900\" font-size=\"12.5\" letter-spacing=\"-0.4\" textLength=\"22\" lengthAdjust=\"spacingAndGlyphs\">GLS</text>"},"colisprive":{"nom":"Colis Privé","fond":"#EE7203","svg":"<text x=\"16\" y=\"14.6\" text-anchor=\"middle\" fill=\"#FFFFFF\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"800\" font-size=\"8.8\" letter-spacing=\"-0.3\" textLength=\"20\" lengthAdjust=\"spacingAndGlyphs\">Colis</text><text x=\"16\" y=\"24.4\" text-anchor=\"middle\" fill=\"#FFFFFF\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"800\" font-size=\"8.8\" letter-spacing=\"-0.3\" textLength=\"20\" lengthAdjust=\"spacingAndGlyphs\">Privé</text>"},"shop2shop":{"nom":"Chronopost Shop2Shop","fond":"#FFFFFF","svg":"<g transform=\"translate(5 4.4) scale(.55)\"><path fill=\"#009BDE\" d=\"M20 0L40 11V30.5L20 42L0 30.5V11Z\"/><path fill=\"#006FB1\" d=\"M0 11.2L20 21.8V42L0 30.5Z\"/><path d=\"M0 11.2L20 21.8V42M20 21.8L31.6 15.4\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"3.8\"/></g>"},"laposte":{"nom":"La Poste","fond":"#FFCD00","svg":"<path d=\"M4.5 19.5 27.5 8.5 15.6 21.4Z\" fill=\"#003DA5\"/><path d=\"M15.6 21.4 27.5 8.5 19.4 25Z\" fill=\"#39A8E5\"/>"},"inpost":{"nom":"Mondial Relay","fond":"#C8105F","svg":"<circle cx=\"15.2\" cy=\"7.7\" r=\"2.5\" fill=\"#FFFFFF\"/><path d=\"M10 28.8V19.6A7 7 0 0 1 17 12.6H19.6V17.2H17.4A2.6 2.6 0 0 0 14.8 19.8V26.6Z\" fill=\"#FFFFFF\"/><rect x=\"19.6\" y=\"12.6\" width=\"4.8\" height=\"4.6\" fill=\"#F4B9CC\"/>"},"dhl":{"nom":"DHL","fond":"#FFCC00","svg":"<g transform=\"translate(3.04 3.04) scale(1.08)\"><path fill=\"#1D1D1B\" d=\"M4.22 10.303l-.767 1.043h4.18c.21 0 .208.078.105.218-.105.142-.28.39-.386.534-.054.073-.154.207.171.207h1.71l.505-.69c.314-.426.028-1.312-1.095-1.312H4.22zm7.204 0l-1.475 2.002h5.39l1.473-2.002H14.61l-.843 1.146h-.985l.846-1.146h-2.203zm6.105 0l-1.474 2.002h2.334l1.472-2.002H17.53zm-12.845 1.3l-1.54 2.094h3.754c1.24 0 1.932-.844 2.145-1.136h-2.56c-.326 0-.226-.133-.172-.207.107-.143.283-.388.388-.53.104-.14.107-.22-.105-.22h-1.91zM0 12.562v.242h3.398l.176-.242H0zm9.762 0l-.836 1.136h2.203l.836-1.136H9.762zm3.185 0l-.836 1.136h2.203l.836-1.136h-2.203zm2.918 0s-.159.22-.238.326c-.276.374-.033.81.87.81h3.538l.834-1.136h-5.004zm5.408 0l-.177.242H24v-.242h-2.727zM0 13.01v.24h3.068l.178-.24H0zm20.943 0l-.175.24H24v-.24h-3.057zM0 13.457v.24h2.74l.176-.24H0zm20.615 0l-.177.24H24v-.24h-3.385z\"/></g>"},"fedex":{"nom":"FedEx","fond":"#FFFFFF","svg":"<svg x=\"3\" y=\"11.9\" width=\"26\" height=\"8.2\" viewBox=\"0 8.6 21.95 6.9\" overflow=\"hidden\"><path fill=\"#1D1D1F\" d=\"M22.498 14.298c-.016-.414.345-.751.75-.755a.745.745 0 0 1 .752.755.755.755 0 0 1-.751.745c-.395.002-.759-.346-.751-.745zm.759-.083c.067-.02.164-.042.162-.13.007-.09-.086-.133-.162-.134h-.163v.263c0 .001.165-.002.163.001zm-.163.107v.418h-.14v-.91h.327c.156-.021.294.092.286.253a.218.218 0 0 1-.156.19c.162.083.108.322.173.467h-.156a2.355 2.355 0 0 1-.04-.205c-.018-.093-.047-.229-.17-.213h-.124zm.76-.024a.603.603 0 0 0-.605-.632c-.338-.012-.62.302-.605.632a.619.619 0 0 0 .605.622.61.61 0 0 0 .605-.622zm-5.052-.579l-.878 1.008h-1.306l1.559-1.745-1.56-1.75h1.355l.902.997.878-.998h1.306l-1.543 1.743 1.559 1.753h-1.371l-.901-1.008zm-4.703-.352v-.827h1.904v-1.506l1.724 1.948-1.724 1.941v-1.556h-1.904zm1.56 1.36h-3.2V9.044h3.224v1.024H13.77v1.163h1.888v.958h-1.904v1.522h1.904v1.016zm-5.705-.655c-.54.017-.878-.552-.877-1.04-.01-.507.307-1.123.878-1.105.579-.025.871.6.845 1.103.023.501-.29 1.062-.846 1.042zM4.743 12.41c.076-.358.403-.67.78-.663a.788.788 0 0 1 .803.663H4.743zm15.182.564l1.815-2.047h-2.125l-.74.844-.763-.844h-4.037v-.548h1.912V8.741H10.84v2.58c-.362-.448-.981-.559-1.526-.492-.782.123-1.427.762-1.634 1.514-.254-.958-1.179-1.588-2.157-1.554-.781.009-1.6.365-1.987 1.071v-.818h-1.87v-.9h2.043v-1.4H0v6.287h1.666v-2.644h1.666a7.59 7.59 0 0 0-.082.622c-.013 1.232 1.042 2.27 2.274 2.236a2.204 2.204 0 0 0 2.157-1.432H6.254c-.14.268-.441.38-.73.36-.457.009-.83-.417-.829-.86h2.914c.083 1.027.988 1.966 2.043 1.947a1.53 1.53 0 0 0 1.19-.639v.41h7.215l.754-.86.754.86h2.192l-1.832-2.055z\"/></svg>"},"amazon":{"nom":"Amazon","fond":"#FFFFFF","svg":"<text x=\"16\" y=\"17.2\" text-anchor=\"middle\" fill=\"#232F3E\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"800\" font-size=\"9.4\" letter-spacing=\"-0.3\" textLength=\"24\" lengthAdjust=\"spacingAndGlyphs\">amazon</text><path d=\"M7.4 20.6C12.6 23.6 19.6 23.6 24.2 20.4\" fill=\"none\" stroke=\"#FF9900\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><path d=\"M22.2 19.4 24.6 20.2 23.9 22.6\" fill=\"none\" stroke=\"#FF9900\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},"brt":{"nom":"BRT","fond":"#FFFFFF","svg":"<text x=\"16\" y=\"20.2\" text-anchor=\"middle\" fill=\"#1D1D1F\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"900\" font-size=\"12\" letter-spacing=\"-0.2\" textLength=\"22\" lengthAdjust=\"spacingAndGlyphs\">BRT</text>"},"seur":{"nom":"SEUR","fond":"#FFFFFF","svg":"<text x=\"16\" y=\"20\" text-anchor=\"middle\" fill=\"#1D1D1F\" font-family=\"-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif\" font-weight=\"900\" font-size=\"10.6\" letter-spacing=\"-0.3\" textLength=\"24\" lengthAdjust=\"spacingAndGlyphs\">SEUR</text>"}};
  const LISERE_TRANSP = "<rect x=\".5\" y=\".5\" width=\"31\" height=\"31\" rx=\"7.6\" fill=\"none\" stroke=\"#7F7F7F\" stroke-opacity=\".3\" stroke-width=\"1\" vector-effect=\"non-scaling-stroke\"/>";
  // </logos-transporteurs>
  const MOTS = {
    // 5.486 — « Achats d'un autre outil Vinted » (phase 1 : la forme ; jamais le nom d'un outil dans un texte visible)
    tt_titre: { fr: "Achats d’un autre outil", en: "Purchases from another tool", es: "Compras de otra herramienta", it: "Acquisti da un altro strumento", de: "Käufe aus einem anderen Tool" },
    tt_note: { fr: "VRM lit ses comptes et achats, par leur identifiant.", en: "VRM reads its accounts and purchases, by their ID.", es: "VRM lee sus cuentas y compras, por su identificador.", it: "VRM legge i suoi account e acquisti, tramite il loro ID.", de: "VRM liest dort Konten und Käufe, über ihre Kennung." },
    tt_off: { fr: "Éteint", en: "Off", es: "Apagado", it: "Spento", de: "Aus" },
    tt_on_rien: { fr: "Allumé · ouvre ses pages Achats", en: "On · open its Purchases pages", es: "Activado · abre sus páginas de compras", it: "Attivo · apri le sue pagine Acquisti", de: "An · öffne dort die Käufe" },
    tt_on_n: { fr: "Allumé · {n} page(s) apprise(s)", en: "On · {n} page(s) learned", es: "Activado · {n} página(s) aprendida(s)", it: "Attivo · {n} pagina/e appresa/e", de: "An · {n} Seite(n) gelernt" },
    tt_allumer: { fr: "Allumer", en: "Turn on", es: "Activar", it: "Attiva", de: "Einschalten" },
    tt_eteindre: { fr: "Éteindre", en: "Turn off", es: "Apagar", it: "Spegni", de: "Ausschalten" },
    tt_sait_pas: { fr: "Ce navigateur ne sait pas le faire.", en: "This browser cannot do it.", es: "Este navegador no puede hacerlo.", it: "Questo browser non può farlo.", de: "Dieser Browser kann das nicht." },
    tt_p_titre: { fr: "Lire un autre outil Vinted", en: "Read another Vinted tool", es: "Leer otra herramienta de Vinted", it: "Leggere un altro strumento Vinted", de: "Ein anderes Vinted-Tool lesen" },
    tt_p_texte: { fr: "VRM relèvera la forme des pages Achats et Suivi, quand tu les ouvres.", en: "VRM will note the shape of the Purchases and Tracking pages when you open them.", es: "VRM anotará la forma de las páginas de compras y seguimiento cuando las abras.", it: "VRM annoterà la forma delle pagine Acquisti e Tracciamento quando le apri.", de: "VRM merkt sich den Aufbau der Seiten Käufe und Sendungsverfolgung, wenn du sie öffnest." },
    tt_p_pied: { fr: "Jamais une valeur, aucune requête envoyée, rien écrit sur l’outil.", en: "Never a value, no request sent, nothing written to the tool.", es: "Nunca un valor, ninguna solicitud enviada, nada escrito en la herramienta.", it: "Mai un valore, nessuna richiesta inviata, niente scritto sullo strumento.", de: "Nie ein Wert, keine Anfrage gesendet, nichts ins Tool geschrieben." },
    // 5.700 (18 déc.) : la carte « Lire Kops dans VRM ? » (tiers.html, fenêtre de l'icône sur l'outil).
    tt2_titre: { fr: "Lire {o} dans VRM ?", en: "Read {o} in VRM?", es: "¿Leer {o} en VRM?", it: "Leggere {o} in VRM?", de: "{o} in VRM lesen?" },
    tt2_texte: { fr: "VRM lit ce que {o} affiche déjà. Rien n’est cliqué, rien n’est envoyé.", en: "VRM reads what {o} already shows. Nothing is clicked, nothing is sent.", es: "VRM lee lo que {o} ya muestra. No se pulsa nada, no se envía nada.", it: "VRM legge ciò che {o} mostra già. Niente clic, niente invii.", de: "VRM liest, was {o} schon anzeigt. Nichts wird geklickt, nichts gesendet." },
    tt2_comptes: { fr: "Tes comptes", en: "Your accounts", es: "Tus cuentas", it: "I tuoi account", de: "Deine Konten" },
    tt2_achats: { fr: "Tes achats, suivi et point relais", en: "Your purchases, tracking and pickup point", es: "Tus compras, seguimiento y punto de recogida", it: "I tuoi acquisti, tracciamento e punto di ritiro", de: "Deine Käufe, Sendungsverfolgung und Abholstelle" },
    tt2_messages: { fr: "Tes messages", en: "Your messages", es: "Tus mensajes", it: "I tuoi messaggi", de: "Deine Nachrichten" },
    tt2_plus_tard: { fr: "Plus tard", en: "Later", es: "Más tarde", it: "Più tardi", de: "Später" },
    tt2_ok: { fr: "C’est fait. Le robot VRM lit {o}.", en: "Done. The VRM robot is reading {o}.", es: "Hecho. El robot de VRM lee {o}.", it: "Fatto. Il robot VRM legge {o}.", de: "Erledigt. Der VRM-Roboter liest {o}." },
    // 5.753 (21 déc., `vtoolssouk`) : lire V-Tools ou Souk est dans l'offre « Toutes les plateformes » (20 €) seulement.
    tt3_offre_titre: { fr: "Lire {o} avec VRM", en: "Read {o} with VRM", es: "Leer {o} con VRM", it: "Leggere {o} con VRM", de: "{o} mit VRM lesen" },
    tt3_offre_texte: { fr: "Inclus dans l’offre Pro. Rien n’est lu pour l’instant.", en: "Included in the Pro plan. Nothing is read for now.", es: "Incluido en la oferta Pro. Por ahora no se lee nada.", it: "Incluso nell’offerta Pro. Per ora non viene letto nulla.", de: "Im Angebot Pro enthalten. Vorerst wird nichts gelesen." },
    tt3_offre_voir: { fr: "Voir les offres", en: "See plans", es: "Ver ofertas", it: "Vedi offerte", de: "Angebote ansehen" },
    tt_p_autoriser: { fr: "Autoriser", en: "Allow", es: "Permitir", it: "Consenti", de: "Erlauben" },
    tt_p_fermer: { fr: "Fermer", en: "Close", es: "Cerrar", it: "Chiudi", de: "Schließen" },
    // (23 déc.) La carte « Autoriser eBay ? » (autoriser.html) — la seule page de l'extension qui nomme eBay : ouverte par l'app.
    ae_titre: { fr: "Autoriser eBay ?", en: "Allow eBay?", es: "¿Autorizar eBay?", it: "Autorizzare eBay?", de: "eBay erlauben?" },
    ae_texte: { fr: "Pour les gestes eBay que tu lances depuis l’app VRM. Rien n’est lu sur eBay sans eux.", en: "For the eBay actions you start from the VRM app. Nothing is read on eBay without them.", es: "Para las acciones de eBay que lanzas desde la app VRM. Sin ellas no se lee nada en eBay.", it: "Per le azioni eBay che avvii dall’app VRM. Senza di esse non si legge nulla su eBay.", de: "Für die eBay-Aktionen, die du in der VRM-App startest. Ohne sie wird auf eBay nichts gelesen." },
    ae_preparer: { fr: "Préparer une annonce sur eBay", en: "Prepare a listing on eBay", es: "Preparar un anuncio en eBay", it: "Preparare un annuncio su eBay", de: "Ein Angebot auf eBay vorbereiten" },
    ae_etiquette: { fr: "Récupérer l’étiquette déjà payée", en: "Get the already-paid label", es: "Recuperar la etiqueta ya pagada", it: "Recuperare l’etichetta già pagata", de: "Das bereits bezahlte Etikett holen" },
    ae_photos: { fr: "Reconnaître et reprendre tes photos", en: "Recognise and reuse your photos", es: "Reconocer y reutilizar tus fotos", it: "Riconoscere e riutilizzare le tue foto", de: "Deine Fotos erkennen und wiederverwenden" },
    ae_autoriser: { fr: "Autoriser eBay", en: "Allow eBay", es: "Autorizar eBay", it: "Autorizza eBay", de: "eBay erlauben" },
    ae_ok: { fr: "C’est autorisé. Relance ton geste dans l’app.", en: "Allowed. Start your action again in the app.", es: "Autorizado. Vuelve a lanzar tu acción en la app.", it: "Autorizzato. Rilancia la tua azione nell’app.", de: "Erlaubt. Starte deine Aktion in der App erneut." },
    ae_refus: { fr: "Pas autorisé : rien n’est fait sur eBay.", en: "Not allowed: nothing is done on eBay.", es: "No autorizado: no se hace nada en eBay.", it: "Non autorizzato: nulla viene fatto su eBay.", de: "Nicht erlaubt: auf eBay passiert nichts." },
    // (23 déc., 5.793 `lbcvcoptionnel`) La carte « Autoriser Leboncoin et Vestiaire ? » (autoriser.html?site=sites|leboncoin|vestiaire).
    as_titre: { fr: "Autoriser Leboncoin et Vestiaire ?", en: "Allow Leboncoin and Vestiaire?", es: "¿Autorizar Leboncoin y Vestiaire?", it: "Autorizzare Leboncoin e Vestiaire?", de: "Leboncoin und Vestiaire erlauben?" },
    as_titre_lbc: { fr: "Autoriser Leboncoin ?", en: "Allow Leboncoin?", es: "¿Autorizar Leboncoin?", it: "Autorizzare Leboncoin?", de: "Leboncoin erlauben?" },
    as_titre_vc: { fr: "Autoriser Vestiaire ?", en: "Allow Vestiaire?", es: "¿Autorizar Vestiaire?", it: "Autorizzare Vestiaire?", de: "Vestiaire erlauben?" },
    as_texte: { fr: "VRM lit tes pages sur ces sites. Rien n’y est lu sans ton accord.", en: "VRM reads your pages on these sites. Nothing is read there without your consent.", es: "VRM lee tus páginas en estos sitios. Nada se lee sin tu permiso.", it: "VRM legge le tue pagine su questi siti. Nulla viene letto senza il tuo consenso.", de: "VRM liest deine Seiten auf diesen Websites. Ohne deine Zustimmung wird dort nichts gelesen." },
    as_lire: { fr: "Lire tes annonces, ventes et messages", en: "Read your listings, sales and messages", es: "Leer tus anuncios, ventas y mensajes", it: "Leggere annunci, vendite e messaggi", de: "Deine Anzeigen, Verkäufe und Nachrichten lesen" },
    as_gestes: { fr: "Faire les gestes que tu lances depuis VRM", en: "Do the actions you start from VRM", es: "Hacer las acciones que lanzas desde VRM", it: "Fare le azioni che avvii da VRM", de: "Die Aktionen ausführen, die du in VRM startest" },
    as_rien: { fr: "Rien d’autre sur ces sites", en: "Nothing else on these sites", es: "Nada más en estos sitios", it: "Nient’altro su questi siti", de: "Sonst nichts auf diesen Websites" },
    as_autoriser: { fr: "Autoriser les deux", en: "Allow both", es: "Autorizar los dos", it: "Autorizza entrambi", de: "Beide erlauben" },
    as_autoriser_lbc: { fr: "Autoriser Leboncoin", en: "Allow Leboncoin", es: "Autorizar Leboncoin", it: "Autorizza Leboncoin", de: "Leboncoin erlauben" },
    as_autoriser_vc: { fr: "Autoriser Vestiaire", en: "Allow Vestiaire", es: "Autorizar Vestiaire", it: "Autorizza Vestiaire", de: "Vestiaire erlauben" },
    as_ok: { fr: "C’est autorisé. Recharge tes onglets de ces sites.", en: "Allowed. Reload your tabs on these sites.", es: "Autorizado. Recarga tus pestañas de estos sitios.", it: "Autorizzato. Ricarica le schede di questi siti.", de: "Erlaubt. Lade deine Tabs dieser Websites neu." },
    as_refus: { fr: "Pas autorisé : rien n’est lu sur ces sites.", en: "Not allowed: nothing is read on these sites.", es: "No autorizado: no se lee nada en estos sitios.", it: "Non autorizzato: nulla viene letto su questi siti.", de: "Nicht erlaubt: auf diesen Websites wird nichts gelesen." },
    tt_p_ok: { fr: "C’est allumé. Ouvre ses pages Achats.", en: "It is on. Open its Purchases pages.", es: "Está activado. Abre sus páginas de compras.", it: "È attivo. Apri le sue pagine Acquisti.", de: "Es ist an. Öffne dort die Käufe." },
    tt_p_refus: { fr: "Pas autorisé : rien n’est lu.", en: "Not allowed: nothing is read.", es: "No permitido: no se lee nada.", it: "Non consentito: non viene letto nulla.", de: "Nicht erlaubt: Es wird nichts gelesen." },
    // 5.577 (`kopscapte`, `kopsparcours`) — ce qui est rangé, et « Tout lire » (jamais le nom d'un outil)
    tt_import_n: { fr: "{a} achat(s) · {c} compte(s) rangés", en: "{a} purchase(s) · {c} account(s) saved", es: "{a} compra(s) · {c} cuenta(s) guardadas", it: "{a} acquisto/i · {c} account salvati", de: "{a} Kauf/Käufe · {c} Konto/Konten gespeichert" },
    tt_import_rien: { fr: "Ouvre ses pages Achats et Comptes", en: "Open its Purchases and Accounts pages", es: "Abre sus páginas de compras y cuentas", it: "Apri le sue pagine Acquisti e Account", de: "Öffne dort Käufe und Konten" },
    tt_sans_id: { fr: "{n} ligne(s) sans identité : ouvre la commande pour la relier", en: "{n} row(s) without an ID: open the order to link it", es: "{n} fila(s) sin identificador: abre el pedido para vincularlo", it: "{n} riga/e senza ID: apri l’ordine per collegarlo", de: "{n} Zeile(n) ohne Kennung: öffne die Bestellung, um sie zu verknüpfen" },
    tt_lire_tout: { fr: "Tout lire", en: "Read everything", es: "Leer todo", it: "Leggi tutto", de: "Alles lesen" },
    tt_pause: { fr: "Pause", en: "Pause", es: "Pausa", it: "Pausa", de: "Pause" },
    tt_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    tt_arreter: { fr: "Arrêter", en: "Stop", es: "Detener", it: "Ferma", de: "Stoppen" },
    tt_pc_marche: { fr: "VRM lit cet outil · étape {e}/{n} · {l} commande(s) lue(s)", en: "VRM is reading this tool · step {e}/{n} · {l} order(s) read", es: "VRM lee esta herramienta · paso {e}/{n} · {l} pedido(s) leído(s)", it: "VRM legge questo strumento · passo {e}/{n} · {l} ordine/i letto/i", de: "VRM liest dieses Tool · Schritt {e}/{n} · {l} Bestellung(en) gelesen" },
    tt_pc_pause: { fr: "Lecture en pause", en: "Reading paused", es: "Lectura en pausa", it: "Lettura in pausa", de: "Lesen pausiert" },
    tt_pc_fini: { fr: "Tout est lu", en: "Everything is read", es: "Todo leído", it: "Tutto letto", de: "Alles gelesen" },
    tt_pc_arrete: { fr: "Lecture arrêtée", en: "Reading stopped", es: "Lectura detenida", it: "Lettura fermata", de: "Lesen gestoppt" },
    tt_pc_note: { fr: "Lecture seule : rien acheté, rien envoyé, rien écrit.", en: "Read only: nothing bought, sent or written.", es: "Solo lectura: nada comprado, enviado ni escrito.", it: "Sola lettura: niente acquistato, inviato o scritto.", de: "Nur lesen: nichts gekauft, gesendet oder geschrieben." },
    // 5.578 (`outilsuivi`) — le suivi de connexion d'un outil (Kops, VTools) : étapes vraies, jamais un minuteur.
    tt_su_autorise: { fr: "Autorisation accordée", en: "Permission granted", es: "Permiso concedido", it: "Autorizzazione concessa", de: "Erlaubnis erteilt" },
    tt_su_page: { fr: "Page lue", en: "Page read", es: "Página leída", it: "Pagina letta", de: "Seite gelesen" },
    tt_su_comptes: { fr: "{n} compte(s) trouvé(s)", en: "{n} account(s) found", es: "{n} cuenta(s) encontrada(s)", it: "{n} account trovato/i", de: "{n} Konto/Konten gefunden" },
    tt_su_achats: { fr: "{n} achat(s) lu(s)", en: "{n} purchase(s) read", es: "{n} compra(s) leída(s)", it: "{n} acquisto/i letto/i", de: "{n} Kauf/Käufe gelesen" },
    tt_su_achats_sur: { fr: "{n}/{t} commandes ouvertes", en: "{n}/{t} orders opened", es: "{n}/{t} pedidos abiertos", it: "{n}/{t} ordini aperti", de: "{n}/{t} Bestellungen geöffnet" },
    tt_su_fini: { fr: "Terminé", en: "Done", es: "Terminado", it: "Finito", de: "Fertig" },
    tt_su_e_session: { fr: "Connecte l’extension à VRM", en: "Connect the extension to VRM", es: "Conecta la extensión a VRM", it: "Collega l’estensione a VRM", de: "Verbinde die Erweiterung mit VRM" },
    tt_su_e_lecture: { fr: "VRM injoignable · réessai seul", en: "VRM unreachable · retrying", es: "VRM inaccesible · reintento", it: "VRM irraggiungibile · nuovo tentativo", de: "VRM nicht erreichbar · neuer Versuch" },
    tt_su_e_onglet: { fr: "Onglet refusé · relance « Tout lire »", en: "Tab refused · start “Read everything” again", es: "Pestaña rechazada · vuelve a «Leer todo»", it: "Scheda rifiutata · riavvia «Leggi tutto»", de: "Tab abgelehnt · „Alles lesen“ neu starten" },
    tt_su_e_chemins: { fr: "Menu pas trouvé · ouvre ses Achats", en: "Menu not found · open its Purchases", es: "Menú no encontrado · abre sus compras", it: "Menu non trovato · apri i suoi Acquisti", de: "Menü nicht gefunden · öffne dort die Käufe" },
    // 5.577 (7 déc., « ca doit etre automatique ») — le mode, la demande du droit, la lecture de fond, la déconnexion
    tt_pc_fond: { fr: "lit tes comptes d’achat · {l} commande(s) lue(s)", en: "is reading your buying accounts · {l} order(s) read", es: "lee tus cuentas de compra · {l} pedido(s) leído(s)", it: "legge i tuoi account di acquisto · {l} ordine/i letto/i", de: "liest deine Einkaufskonten · {l} Bestellung(en) gelesen" },
    tt_mode: { fr: "Lecture", en: "Reading", es: "Lectura", it: "Lettura", de: "Lesen" },
    tt_mode_auto: { fr: "Automatique", en: "Automatic", es: "Automática", it: "Automatica", de: "Automatisch" },
    tt_mode_ouverture: { fr: "Quand je l’ouvre", en: "When I open it", es: "Cuando la abro", it: "Quando lo apro", de: "Wenn ich es öffne" },
    tt_mode_eteint: { fr: "Éteint", en: "Off", es: "Apagada", it: "Spenta", de: "Aus" },
    tt_bandeau: { fr: "Autorise VRM à lire tes comptes d’achat", en: "Allow VRM to read your buying accounts", es: "Permite que VRM lea tus cuentas de compra", it: "Consenti a VRM di leggere i tuoi account di acquisto", de: "Erlaube VRM, deine Einkaufskonten zu lesen" },
    tt_deco: { fr: "Déconnecté de l’outil : reconnecte-toi", en: "Signed out of the tool: sign in again", es: "Sesión cerrada en la herramienta: vuelve a entrar", it: "Disconnesso dallo strumento: riaccedi", de: "Im Tool abgemeldet: melde dich wieder an" },
    // 5.424 — « Publier aussi sur… » (la feuille avant / après, la frise)
    ac_aussi: { fr: "Publier aussi sur…", en: "Also list on…", es: "Publicar también en…", it: "Pubblica anche su…", de: "Auch einstellen auf…" },
    pa_titre: { fr: "Publier aussi sur…", en: "Also list on…", es: "Publicar también en…", it: "Pubblica anche su…", de: "Auch einstellen auf…" },
    pa_n: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    pa_n_1: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    pa_ici: { fr: "Cette annonce", en: "This listing", es: "Este anuncio", it: "Questo annuncio", de: "Diese Anzeige" },
    pa_sur: { fr: "Sur", en: "On", es: "En", it: "Su", de: "Auf" },
    pa_prix_sur: { fr: "Prix sur {site}", en: "Price on {site}", es: "Precio en {site}", it: "Prezzo su {site}", de: "Preis auf {site}" },
    pa_meme: { fr: "Le même", en: "The same", es: "El mismo", it: "Lo stesso", de: "Gleich" },
    pa_compte_ok: { fr: "{site} : compte de l’onglet vérifié", en: "{site}: tab account checked", es: "{site}: cuenta de la pestaña verificada", it: "{site}: account della scheda verificato", de: "{site}: Konto des Tabs geprüft" },
    pa_compte_ko: { fr: "{site} : {raison}", en: "{site}: {raison}", es: "{site}: {raison}", it: "{site}: {raison}", de: "{site}: {raison}" },
    pa_vers: { fr: "Vinted → {site}", en: "Vinted → {site}", es: "Vinted → {site}", it: "Vinted → {site}", de: "Vinted → {site}" },
    pa_champ: { fr: "Champ", en: "Field", es: "Campo", it: "Campo", de: "Feld" },
    pa_a_choisir: { fr: "à choisir", en: "to choose", es: "por elegir", it: "da scegliere", de: "zu wählen" },
    pa_choisir: { fr: "Choisir…", en: "Choose…", es: "Elegir…", it: "Scegli…", de: "Wählen…" },
    pa_pret: { fr: "Prêt", en: "Ready", es: "Listo", it: "Pronto", de: "Bereit" },
    pa_deja: { fr: "Déjà publiée sur {site}", en: "Already listed on {site}", es: "Ya publicado en {site}", it: "Già pubblicato su {site}", de: "Schon auf {site} eingestellt" },
    pa_voir: { fr: "Voir sur {site}", en: "View on {site}", es: "Ver en {site}", it: "Vedi su {site}", de: "Auf {site} ansehen" },
    pa_refus: { fr: "Pas publiable sur {site} : {raison}", en: "Can’t list on {site}: {raison}", es: "No se puede publicar en {site}: {raison}", it: "Non pubblicabile su {site}: {raison}", de: "Nicht auf {site} einstellbar: {raison}" },
    pa_photos: { fr: "Photos dans l’ordre · {n}", en: "Photos in order · {n}", es: "Fotos en orden · {n}", it: "Foto in ordine · {n}", de: "Fotos in Reihenfolge · {n}" },
    pa_photos_trop: { fr: "{n} photo(s) de trop : seules les 10 premières partent", en: "{n} extra photo(s): only the first 10 go", es: "{n} foto(s) de más: solo salen las 10 primeras", it: "{n} foto in più: partono solo le prime 10", de: "{n} Foto(s) zu viel: nur die ersten 10 gehen" },
    pa_arrondi: { fr: "à l’euro supérieur (le site ne prend pas les centimes)", en: "rounded up to the euro (no cents on this site)", es: "redondeado al euro superior (el sitio no acepta céntimos)", it: "arrotondato all’euro superiore (il sito non accetta centesimi)", de: "auf den Euro aufgerundet (keine Cents auf dieser Seite)" },
    pa_sous_plancher: { fr: "sous ton plancher ({p}) : choisis un taux plus haut", en: "below your floor ({p}): pick a higher rate", es: "por debajo de tu mínimo ({p}): elige un porcentaje mayor", it: "sotto il tuo minimo ({p}): scegli una percentuale più alta", de: "unter deinem Mindestpreis ({p}): wähle einen höheren Satz" },
    pa_ref: { fr: "+ « {ref} » (relie la vente plus tard)", en: "+ “{ref}” (links the sale later)", es: "+ «{ref}» (enlaza la venta después)", it: "+ «{ref}» (collega la vendita poi)", de: "+ „{ref}“ (verknüpft den Verkauf später)" },
    pa_coupe: { fr: "coupé au dernier mot (limite du site)", en: "cut at the last word (site limit)", es: "cortado en la última palabra (límite del sitio)", it: "tagliato all’ultima parola (limite del sito)", de: "beim letzten Wort gekürzt (Limit der Seite)" },
    pa_rien_ne_part: { fr: "Rien ne part tant qu’un champ est à choisir.", en: "Nothing goes while a field is still to choose.", es: "Nada sale mientras quede un campo por elegir.", it: "Non parte nulla finché un campo è da scegliere.", de: "Nichts geht raus, solange ein Feld zu wählen ist." },
    pa_publier_n: { fr: "Publier sur {n} site(s)", en: "List on {n} site(s)", es: "Publicar en {n} sitio(s)", it: "Pubblica su {n} sito/i", de: "Auf {n} Seite(n) einstellen" },
    pa_conf: { fr: "VRM ouvre le dépôt de chaque site dans un onglet, remplit chaque champ comme toi, relit tout contre l’annonce Vinted, puis publie — une fois par site, sans option payante.", en: "VRM opens each site’s listing form in a tab, fills every field like you would, checks everything against the Vinted listing, then publishes — once per site, no paid option.", es: "VRM abre el formulario de cada sitio en una pestaña, rellena cada campo como tú, lo revisa todo contra el anuncio de Vinted y publica: una vez por sitio, sin opción de pago.", it: "VRM apre il modulo di ogni sito in una scheda, compila ogni campo come faresti tu, ricontrolla tutto con l’annuncio Vinted e pubblica — una volta per sito, senza opzioni a pagamento.", de: "VRM öffnet das Formular jeder Seite in einem Tab, füllt jedes Feld wie du, prüft alles gegen die Vinted-Anzeige und veröffentlicht – einmal pro Seite, ohne kostenpflichtige Option." },
    pa_confirmer: { fr: "Confirmer la publication", en: "Confirm listing", es: "Confirmar la publicación", it: "Conferma la pubblicazione", de: "Einstellen bestätigen" },
    pa_charge: { fr: "VRM lit l’annonce et prépare chaque site…", en: "VRM is reading the listing and preparing each site…", es: "VRM lee el anuncio y prepara cada sitio…", it: "VRM legge l’annuncio e prepara ogni sito…", de: "VRM liest die Anzeige und bereitet jede Seite vor…" },
    pa_en_cours: { fr: "Publication en cours — l’onglet de travail montre chaque étape", en: "Listing in progress — the work tab shows every step", es: "Publicación en curso: la pestaña de trabajo muestra cada paso", it: "Pubblicazione in corso — la scheda di lavoro mostra ogni passaggio", de: "Einstellen läuft – der Arbeits-Tab zeigt jeden Schritt" },
    pa_fini: { fr: "Terminé", en: "Done", es: "Terminado", it: "Finito", de: "Fertig" },
    pa_arreter: { fr: "Tout arrêter", en: "Stop everything", es: "Pararlo todo", it: "Ferma tutto", de: "Alles stoppen" },
    pa_e_attente: { fr: "En attente", en: "Waiting", es: "En espera", it: "In attesa", de: "Wartet" },
    pa_e_en_cours: { fr: "En cours", en: "In progress", es: "En curso", it: "In corso", de: "Läuft" },
    pa_e_publiee: { fr: "Publiée", en: "Listed", es: "Publicado", it: "Pubblicato", de: "Eingestellt" },
    pa_e_arrete: { fr: "Arrêtée avant « Publier »", en: "Stopped before “Publish”", es: "Parado antes de «Publicar»", it: "Fermato prima di «Pubblica»", de: "Vor „Veröffentlichen“ gestoppt" },
    pa_e_pas_su: { fr: "Peut-être publiée : à vérifier sur le site", en: "Maybe listed: check on the site", es: "Quizá publicado: compruébalo en el sitio", it: "Forse pubblicato: controlla sul sito", de: "Vielleicht eingestellt: auf der Seite prüfen" },
    pa_ecart: { fr: "{champ} : voulu « {a} », la page montre « {l} »", en: "{champ}: wanted “{a}”, the page shows “{l}”", es: "{champ}: se quería «{a}», la página muestra «{l}»", it: "{champ}: voluto «{a}», la pagina mostra «{l}»", de: "{champ}: gewollt „{a}“, die Seite zeigt „{l}“" },
    pa_pas_relu: { fr: "{champ} : pas trouvé sur la page", en: "{champ}: not found on the page", es: "{champ}: no encontrado en la página", it: "{champ}: non trovato sulla pagina", de: "{champ}: auf der Seite nicht gefunden" },
    pa_f_verifie: { fr: "Vérifié", en: "Checked", es: "Verificado", it: "Verificato", de: "Geprüft" },
    pa_f_onglet: { fr: "Onglet", en: "Tab", es: "Pestaña", it: "Scheda", de: "Tab" },
    pa_f_compte: { fr: "Compte", en: "Account", es: "Cuenta", it: "Account", de: "Konto" },
    pa_f_photos: { fr: "Photos", en: "Photos", es: "Fotos", it: "Foto", de: "Fotos" },
    pa_f_champs: { fr: "Champs", en: "Fields", es: "Campos", it: "Campi", de: "Felder" },
    pa_f_relu: { fr: "Relu", en: "Checked again", es: "Revisado", it: "Ricontrollato", de: "Nachgeprüft" },
    pa_f_publie: { fr: "Publié", en: "Published", es: "Publicado", it: "Pubblicato", de: "Veröffentlicht" },
    pa_f_retenue: { fr: "Reliée au N°", en: "Linked to the No.", es: "Enlazado al N.º", it: "Collegato al N°", de: "Mit Nr. verknüpft" },
    pa_c_titre: { fr: "Titre", en: "Title", es: "Título", it: "Titolo", de: "Titel" },
    pa_c_description: { fr: "Description", en: "Description", es: "Descripción", it: "Descrizione", de: "Beschreibung" },
    pa_c_categorie: { fr: "Catégorie", en: "Category", es: "Categoría", it: "Categoria", de: "Kategorie" },
    pa_c_univers: { fr: "Univers", en: "Department", es: "Sección", it: "Reparto", de: "Bereich" },
    pa_c_type: { fr: "Type", en: "Type", es: "Tipo", it: "Tipo", de: "Typ" },
    pa_c_marque: { fr: "Marque", en: "Brand", es: "Marca", it: "Marca", de: "Marke" },
    pa_c_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    pa_c_etat: { fr: "État", en: "Condition", es: "Estado", it: "Condizioni", de: "Zustand" },
    pa_c_couleur: { fr: "Couleur", en: "Colour", es: "Color", it: "Colore", de: "Farbe" },
    pa_c_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    pa_c_photos: { fr: "Photos", en: "Photos", es: "Fotos", it: "Foto", de: "Fotos" },
    // 5.410 — panneau comme Vintex
    au6_retour: { fr: 'Automatisations', en: 'Automations', es: 'Automatizaciones', it: 'Automazioni', de: 'Automatisierungen' },
    li_titre: { fr: "Intéressés sur Leboncoin · {n}", en: "Interested on Leboncoin · {n}", es: "Interesados en Leboncoin · {n}", it: "Interessati su Leboncoin · {n}", de: "Interessenten auf Leboncoin · {n}" },
    li_n: { fr: "{n} intéressé(s) · {a} attendent ta réponse", en: "{n} interested · {a} waiting for your reply", es: "{n} interesado(s) · {a} esperan tu respuesta", it: "{n} interessato/i · {a} aspettano la tua risposta", de: "{n} Interessent(en) · {a} warten auf deine Antwort" },
    li_voir: { fr: "Voir", en: "View", es: "Ver", it: "Vedi", de: "Ansehen" },
    li_personne: { fr: "Une personne · {n} message(s) de sa part", en: "One person · {n} message(s) from them", es: "Una persona · {n} mensaje(s) suyo(s)", it: "Una persona · {n} messaggio/i suo/i", de: "Eine Person · {n} Nachricht(en) von ihr" },
    li_attend: { fr: "attend ta réponse", en: "waiting for your reply", es: "espera tu respuesta", it: "aspetta la tua risposta", de: "wartet auf deine Antwort" },
    li_deja: { fr: "déjà écrit par VRM", en: "already written by VRM", es: "ya escrito por VRM", it: "già scritto da VRM", de: "schon von VRM geschrieben" },
    li_pas_appris: { fr: "VRM n’a pas encore appris l’envoi sur Leboncoin : écris une fois à la main dans une conversation, puis reviens.", en: "VRM hasn’t learned how to send on Leboncoin yet: write once by hand in a conversation, then come back.", es: "VRM aún no aprendió el envío en Leboncoin: escribe una vez a mano en una conversación y vuelve.", it: "VRM non ha ancora imparato l’invio su Leboncoin: scrivi una volta a mano in una conversazione, poi torna.", de: "VRM hat das Senden auf Leboncoin noch nicht gelernt: schreib einmal von Hand in einem Gespräch und komm zurück." },
    li_conf: { fr: "Écrire à {n} personne(s) ? Un message à la fois, {a} à {b} s au hasard entre deux, {m} au plus par toucher.", en: "Write to {n} person(s)? One message at a time, {a}–{b} s at random between two, {m} at most per tap.", es: "¿Escribir a {n} persona(s)? Un mensaje a la vez, {a}–{b} s al azar entre dos, {m} como máximo por toque.", it: "Scrivere a {n} persona/e? Un messaggio alla volta, {a}–{b} s a caso tra due, {m} al massimo per tocco.", de: "An {n} Person(en) schreiben? Eine Nachricht nach der anderen, {a}–{b} s zufällig dazwischen, höchstens {m} pro Tipp." },
    li_oui: { fr: "Oui, leur écrire", en: "Yes, write to them", es: "Sí, escribirles", it: "Sì, scrivi loro", de: "Ja, ihnen schreiben" },
    li_ecrire: { fr: "Leur écrire ({n})", en: "Write to them ({n})", es: "Escribirles ({n})", it: "Scrivi loro ({n})", de: "Ihnen schreiben ({n})" },
    li_parti: { fr: "La série est partie : un message à la fois.", en: "The series has started: one message at a time.", es: "La serie ha empezado: un mensaje a la vez.", it: "La serie è partita: un messaggio alla volta.", de: "Die Serie läuft: eine Nachricht nach der anderen." },
    li_serie: { fr: "Série en cours · {n} restant(s)", en: "Series in progress · {n} left", es: "Serie en curso · {n} restante(s)", it: "Serie in corso · {n} rimanente/i", de: "Serie läuft · {n} übrig" },
    li_aucun: { fr: "Aucun intéressé lu pour ce compte.", en: "No interested people read for this account.", es: "Ningún interesado leído para esta cuenta.", it: "Nessun interessato letto per questo account.", de: "Keine Interessenten für dieses Konto gelesen." },
    g6_vc_date: { fr: "Vestiaire : la date de mise en ligne est lue quand Vestiaire la dit ; sinon VRM compte depuis le jour où il l’a vue en ligne (au moins) — jamais plus tôt.", en: "Vestiaire: the listing date is read when Vestiaire gives it; otherwise VRM counts from the day it first saw it online (at least) — never earlier.", es: "Vestiaire: la fecha se lee cuando Vestiaire la da; si no, VRM cuenta desde el día en que lo vio en línea (al menos), nunca antes.", it: "Vestiaire: la data viene letta quando Vestiaire la indica; altrimenti VRM conta dal giorno in cui l’ha visto online (almeno), mai prima.", de: "Vestiaire: Das Datum wird gelesen, wenn Vestiaire es nennt; sonst zählt VRM ab dem Tag, an dem es online gesehen wurde (mindestens) – nie früher." },
    g6_monter_q: { fr: "Monter à {p} ? (prix vu {avant})", en: "Raise to {p}? (price seen {avant})", es: "¿Subir a {p}? (precio visto {avant})", it: "Aumentare a {p}? (prezzo visto {avant})", de: "Auf {p} erhöhen? (gesehener Preis {avant})" },
    g6_monter_oui: { fr: "Oui, monter", en: "Yes, raise", es: "Sí, subir", it: "Sì, aumenta", de: "Ja, erhöhen" },
    g6_au_moins: { fr: "au moins depuis {d}", en: "since at least {d}", es: "desde al menos {d}", it: "almeno dal {d}", de: "mindestens seit {d}" },
    g6_au_moins_note: { fr: "Vestiaire ne dit pas la date : VRM l’a vu en ligne pour la première fois ce jour-là.", en: "Vestiaire does not give the date: VRM first saw it online that day.", es: "Vestiaire no da la fecha: VRM lo vio en línea por primera vez ese día.", it: "Vestiaire non dà la data: VRM l’ha visto online per la prima volta quel giorno.", de: "Vestiaire nennt kein Datum: VRM hat es an diesem Tag zuerst online gesehen." },
    g6_verif_cours: { fr: "Vérification de chaque annonce chez Vinted…", en: "Checking each listing on Vinted…", es: "Comprobando cada anuncio en Vinted…", it: "Verifica di ogni annuncio su Vinted…", de: "Jede Anzeige wird bei Vinted geprüft…" },
    g6_verif_recap: { fr: "{v} vérifiée(s) · {c} corrigée(s) seule(s) · {a} à corriger avant de lancer", en: "{v} checked · {c} fixed automatically · {a} to fix before starting", es: "{v} comprobado(s) · {c} corregido(s) solo(s) · {a} por corregir antes de lanzar", it: "{v} verificato/i · {c} corretto/i da solo · {a} da correggere prima di avviare", de: "{v} geprüft · {c} selbst korrigiert · {a} vor dem Start zu korrigieren" },
    g6_verif_absentes: { fr: "{n} absente(s) chez Vinted (ne partiront pas)", en: "{n} missing on Vinted (won’t go)", es: "{n} ausente(s) en Vinted (no saldrán)", it: "{n} assente/i su Vinted (non partiranno)", de: "{n} bei Vinted nicht mehr da (gehen nicht raus)" },
    g6_verif_pas: { fr: "{n} pas vérifiée(s) maintenant (vérifiées au départ)", en: "{n} not checked now (checked at start)", es: "{n} sin comprobar ahora (se comprobarán al salir)", it: "{n} non verificato/i ora (verificati alla partenza)", de: "{n} jetzt nicht geprüft (beim Start geprüft)" },
    g6_v_ok: { fr: "Prête", en: "Ready", es: "Lista", it: "Pronta", de: "Bereit" },
    g6_v_corrige: { fr: "Corrigée seule", en: "Fixed automatically", es: "Corregida sola", it: "Corretta da sola", de: "Selbst korrigiert" },
    g6_v_a_corriger: { fr: "À corriger", en: "To fix", es: "Por corregir", it: "Da correggere", de: "Zu korrigieren" },
    g6_v_absente: { fr: "Absente chez Vinted", en: "Missing on Vinted", es: "Ausente en Vinted", it: "Assente su Vinted", de: "Bei Vinted nicht da" },
    g6_v_pas_verifie: { fr: "Vérifiée au départ", en: "Checked at start", es: "Se comprobará al salir", it: "Verificata alla partenza", de: "Beim Start geprüft" },
    g6_manque: { fr: "Manque : {m}", en: "Missing: {m}", es: "Falta: {m}", it: "Manca: {m}", de: "Fehlt: {m}" },
    g6_choisir: { fr: "Choisir : {nom}", en: "Choose: {nom}", es: "Elegir: {nom}", it: "Scegli: {nom}", de: "Wählen: {nom}" },
    g6_retirer: { fr: "Retirer de la file", en: "Remove from the queue", es: "Quitar de la cola", it: "Togli dalla coda", de: "Aus der Liste nehmen" },
    g6_lancer_ferme: { fr: "« Lancer » reste fermé : {n} annonce(s) à corriger.", en: "“Start” stays closed: {n} listing(s) to fix.", es: "«Lanzar» sigue cerrado: {n} anuncio(s) por corregir.", it: "«Avvia» resta chiuso: {n} annuncio/i da correggere.", de: "„Starten“ bleibt gesperrt: {n} Anzeige(n) zu korrigieren." },
    g6_toutes_absentes: { fr: "Toutes ces annonces sont absentes chez Vinted.", en: "All these listings are missing on Vinted.", es: "Todos estos anuncios faltan en Vinted.", it: "Tutti questi annunci mancano su Vinted.", de: "Alle diese Anzeigen fehlen bei Vinted." },
    g6_ecrire_message: { fr: "Écris d’abord ton message (Automatisations)", en: "Write your message first (Automations)", es: "Escribe primero tu mensaje (Automatizaciones)", it: "Scrivi prima il tuo messaggio (Automazioni)", de: "Schreib zuerst deine Nachricht (Automatisierungen)" },
    ac_publier: { fr: "Publier sur…", en: "Publish on…", es: "Publicar en…", it: "Pubblica su…", de: "Veröffentlichen auf…" },
    g6_prix_titre: { fr: "Changer le prix · {n} annonce(s)", en: "Change price · {n} listing(s)", es: "Cambiar precio · {n} anuncio(s)", it: "Cambia prezzo · {n} annuncio/i", de: "Preis ändern · {n} Anzeige(n)" },
    g6_prix_vu: { fr: "Prix vu {p}", en: "Price seen {p}", es: "Precio visto {p}", it: "Prezzo visto {p}", de: "Gesehener Preis {p}" },
    g6_plancher_mini: { fr: "plancher : ton prix mini {p}", en: "floor: your minimum price {p}", es: "mínimo: tu precio mínimo {p}", it: "soglia: il tuo prezzo minimo {p}", de: "Untergrenze: dein Mindestpreis {p}" },
    g6_plancher_achat: { fr: "plancher : ta règle = {p}", en: "floor: your rule = {p}", es: "mínimo: tu regla = {p}", it: "soglia: la tua regola = {p}", de: "Untergrenze: deine Regel = {p}" },
    g6_plancher_pas_su: { fr: "plancher pas su (ni prix mini ni achat)", en: "floor unknown (no minimum or purchase price)", es: "mínimo desconocido", it: "soglia non nota", de: "Untergrenze unbekannt" },
    g6_nouveau_prix: { fr: "Nouveau prix", en: "New price", es: "Nuevo precio", it: "Nuovo prezzo", de: "Neuer Preis" },
    g6_confirmer: { fr: "Confirmer", en: "Confirm", es: "Confirmar", it: "Conferma", de: "Bestätigen" },
    g6_prix_vide: { fr: "Écris au moins un nouveau prix.", en: "Enter at least one new price.", es: "Escribe al menos un precio nuevo.", it: "Scrivi almeno un nuovo prezzo.", de: "Gib mindestens einen neuen Preis ein." },
    g6_prix_resultat: { fr: "{n} prix envoyé(s), {r} refusé(s)", en: "{n} price(s) sent, {r} refused", es: "{n} precio(s) enviado(s), {r} rechazado(s)", it: "{n} prezzo/i inviato/i, {r} rifiutato/i", de: "{n} Preis(e) gesendet, {r} abgelehnt" },
    g6_sous_plancher: { fr: "sous le plancher {p}", en: "below the floor {p}", es: "bajo el mínimo {p}", it: "sotto la soglia {p}", de: "unter der Untergrenze {p}" },
    g6_hausse: { fr: "une hausse demande ta confirmation", en: "a raise needs your confirmation", es: "una subida necesita tu confirmación", it: "un aumento richiede la tua conferma", de: "eine Erhöhung braucht deine Bestätigung" },
    g6_atelier_titre: { fr: "Republier · {n} annonce(s)", en: "Relist · {n} listing(s)", es: "Republicar · {n} anuncio(s)", it: "Ripubblica · {n} annuncio/i", de: "Neu einstellen · {n} Anzeige(n)" },
    g6_atelier_ordre: { fr: "Dans cet ordre : coffre → brouillon → suppression → mise en ligne, une à la fois.", en: "In this order: vault → draft → deletion → back online, one at a time.", es: "En este orden: copia → borrador → eliminación → publicación, una a una.", it: "In quest’ordine: copia → bozza → eliminazione → pubblicazione, una alla volta.", de: "In dieser Reihenfolge: Sicherung → Entwurf → Löschen → online, eine nach der anderen." },
    g6_monter: { fr: "Monter", en: "Move up", es: "Subir", it: "Sposta su", de: "Nach oben" },
    g6_descendre: { fr: "Descendre", en: "Move down", es: "Bajar", it: "Sposta giù", de: "Nach unten" },
    g6_espacement: { fr: "Espacement", en: "Spacing", es: "Intervalo", it: "Intervallo", de: "Abstand" },
    g6_fixe: { fr: "Fixe", en: "Fixed", es: "Fijo", it: "Fisso", de: "Fest" },
    g6_aleatoire: { fr: "Au hasard", en: "Random", es: "Aleatorio", it: "Casuale", de: "Zufällig" },
    g6_toutes: { fr: "Toutes les", en: "Every", es: "Cada", it: "Ogni", de: "Alle" },
    g6_entre: { fr: "Entre", en: "Between", es: "Entre", it: "Tra", de: "Zwischen" },
    rq_photos: { fr: "Modifier les photos", en: "Edit photos", es: "Editar fotos", it: "Modifica foto", de: "Fotos bearbeiten" },
    rq_photos_toutes: { fr: "Pour toutes les photos de toutes les annonces.", en: "For every photo of every listing.", es: "Para todas las fotos de todos los anuncios.", it: "Per tutte le foto di tutti gli annunci.", de: "Für alle Fotos aller Anzeigen." },
    rq_retourner: { fr: "Retourner", en: "Flip", es: "Voltear", it: "Capovolgi", de: "Spiegeln" },
    rq_flipH: { fr: "Miroir", en: "Mirror", es: "Espejo", it: "Specchio", de: "Spiegeln" },
    rq_flipV: { fr: "À l'envers", en: "Upside down", es: "Al revés", it: "Capovolta", de: "Kopfüber" },
    rqv_transformer: { fr: "Transformer", en: "Transform", es: "Transformar", it: "Trasforma", de: "Umformen" },
    rqv_ajuster: { fr: "Ajuster", en: "Adjust", es: "Ajustar", it: "Regola", de: "Anpassen" },
    rqv_cadre: { fr: "Cadre", en: "Frame", es: "Marco", it: "Cornice", de: "Rahmen" },
    rqv_reinit: { fr: "Réinitialiser", en: "Reset", es: "Restablecer", it: "Reimposta", de: "Zurücksetzen" },
    rqv_toutes: { fr: "Appliqué à toutes les photos.", en: "Applied to every photo.", es: "Aplicado a todas las fotos.", it: "Applicato a tutte le foto.", de: "Gilt für alle Fotos." },
    rqv_titre: { fr: "Republication · {n} articles", en: "Relisting · {n} items", es: "Republicación · {n} artículos", it: "Ripubblicazione · {n} articoli", de: "Neu einstellen · {n} Artikel" },
    rqv_plus: { fr: "Augmenter", en: "Increase", es: "Aumentar", it: "Aumenta", de: "Erhöhen" },
    rqv_moins: { fr: "Diminuer", en: "Decrease", es: "Bajar", it: "Riduci", de: "Senken" },
    rqv_fixe: { fr: "Fixer à", en: "Set to", es: "Fijar en", it: "Fissa a", de: "Festlegen auf" },
    rqv_valeur: { fr: "Valeur", en: "Value", es: "Valor", it: "Valore", de: "Wert" },
    rqv_arrondi: { fr: "Arrondir à l'euro", en: "Round to the euro", es: "Redondear al euro", it: "Arrotonda all'euro", de: "Auf Euro runden" },
    rqv_entre: { fr: "Délai entre les publications", en: "Delay between listings", es: "Espera entre publicaciones", it: "Attesa tra le pubblicazioni", de: "Pause zwischen Veröffentlichungen" },
    rqv_tout_de_suite: { fr: "La première commence tout de suite.", en: "The first one starts right away.", es: "La primera empieza ya.", it: "La prima inizia subito.", de: "Die erste startet sofort." },
    rqv_delai: { fr: "Temps en brouillon avant la mise en ligne", en: "Time as a draft before going live", es: "Tiempo en borrador antes de publicar", it: "Tempo in bozza prima della pubblicazione", de: "Zeit als Entwurf vor Veröffentlichung" },
    rqv_reprend: { fr: "Vinted a demandé une pause. Reprise seule à {h}.", en: "Vinted asked for a pause. Resumes by itself at {h}.", es: "Vinted pidió una pausa. Se reanuda sola a las {h}.", it: "Vinted ha chiesto una pausa. Riprende da sola alle {h}.", de: "Vinted verlangt eine Pause. Geht um {h} allein weiter." },
    rqv_preced: { fr: "Photo précédente", en: "Previous photo", es: "Foto anterior", it: "Foto precedente", de: "Vorheriges Foto" },
    rqv_suiv: { fr: "Photo suivante", en: "Next photo", es: "Foto siguiente", it: "Foto successiva", de: "Nächstes Foto" },
    rqv_republier: { fr: "Republier", en: "Relist", es: "Republicar", it: "Ripubblica", de: "Neu einstellen" },
    rq_recadrer: { fr: "Recadrer", en: "Crop", es: "Recortar", it: "Ritaglia", de: "Zuschneiden" },
    rq_aucun: { fr: "Aucun", en: "None", es: "Ninguno", it: "Nessuno", de: "Keiner" },
    rq_cadre: { fr: "Cadre blanc", en: "White frame", es: "Marco blanco", it: "Cornice bianca", de: "Weißer Rahmen" },
    rq_incliner: { fr: "Incliner", en: "Tilt", es: "Inclinar", it: "Inclina", de: "Neigen" },
    rq_titre: { fr: "Modifier le titre", en: "Edit title", es: "Editar título", it: "Modifica titolo", de: "Titel ändern" },
    rq_titre_prefixe: { fr: "Au début", en: "At start", es: "Al inicio", it: "All'inizio", de: "Am Anfang" },
    rq_titre_suffixe: { fr: "À la fin", en: "At end", es: "Al final", it: "Alla fine", de: "Am Ende" },
    rq_titre_remplacer: { fr: "Remplacer", en: "Replace", es: "Reemplazar", it: "Sostituisci", de: "Ersetzen" },
    rq_chercher: { fr: "Texte à remplacer", en: "Text to replace", es: "Texto a reemplazar", it: "Testo da sostituire", de: "Zu ersetzender Text" },
    rq_texte: { fr: "Texte", en: "Text", es: "Texto", it: "Testo", de: "Text" },
    rq_prix: { fr: "Modifier le prix", en: "Edit price", es: "Editar precio", it: "Modifica prezzo", de: "Preis ändern" },
    rq_prix_pct: { fr: "Variation du prix", en: "Price change", es: "Variación del precio", it: "Variazione del prezzo", de: "Preisänderung" },
    ac_publier_brouillons: { fr: "Publier les brouillons", en: "Publish drafts", es: "Publicar borradores", it: "Pubblica le bozze", de: "Entwürfe veröffentlichen" },
    ac_cloud: { fr: "Sauvegarder dans le cloud", en: "Save to the cloud", es: "Guardar en la nube", it: "Salva nel cloud", de: "In der Cloud sichern" },
    a_conf_brouillons: { fr: "Mettre en ligne {n} brouillon(s) ?", en: "Publish {n} draft(s)?", es: "¿Publicar {n} borrador(es)?", it: "Pubblicare {n} bozza/e?", de: "{n} Entwurf/Entwürfe veröffentlichen?" },
    a_brouillons_ok: { fr: "{n} brouillon(s) publié(s)", en: "{n} draft(s) published", es: "{n} borrador(es) publicados", it: "{n} bozza/e pubblicata/e", de: "{n} Entwurf/Entwürfe veröffentlicht" },
    a_cloud_ok: { fr: "{n} annonce(s) enregistrée(s) dans VRM", en: "{n} listing(s) saved in VRM", es: "{n} anuncio(s) guardados en VRM", it: "{n} annuncio/i salvati in VRM", de: "{n} Anzeige(n) in VRM gesichert" },
    a_cloud_manque: { fr: "{n} pas lue(s) dans ton dressing", en: "{n} not found in your wardrobe", es: "{n} no leídos en tu armario", it: "{n} non letti nel tuo armadio", de: "{n} nicht in deinem Kleiderschrank gelesen" },
    rq_cloud: { fr: "Sauvegarder dans le cloud", en: "Save to the cloud", es: "Guardar en la nube", it: "Salva nel cloud", de: "In der Cloud sichern" },
    rq_publier: { fr: "Publier automatiquement", en: "Publish automatically", es: "Publicar automáticamente", it: "Pubblica automaticamente", de: "Automatisch veröffentlichen" },
    rq_delai: { fr: "Délai avant publication", en: "Delay before publishing", es: "Espera antes de publicar", it: "Attesa prima della pubblicazione", de: "Wartezeit vor Veröffentlichung" },
    rq_delai_note: { fr: "Tiré au hasard autour. Trop court : rythme repérable.", en: "Randomised around it. Too short looks robotic.", es: "Al azar alrededor. Muy corto: ritmo detectable.", it: "Casuale intorno. Troppo breve: ritmo riconoscibile.", de: "Zufällig drumherum. Zu kurz wirkt maschinell." },
    rq_brouillons: { fr: "Les brouillons restent sur Vinted, non publiés.", en: "Drafts stay on Vinted, unpublished.", es: "Los borradores quedan en Vinted, sin publicar.", it: "Le bozze restano su Vinted, non pubblicate.", de: "Entwürfe bleiben auf Vinted, unveröffentlicht." },
    rq_taches: { fr: "Tâches · {f}/{n} terminée(s)", en: "Tasks · {f}/{n} done", es: "Tareas · {f}/{n} terminada(s)", it: "Attività · {f}/{n} completata/e", de: "Aufgaben · {f}/{n} erledigt" },
    rq_photo_n: { fr: "Envoi de la photo {i}/{n}…", en: "Uploading photo {i}/{n}…", es: "Enviando la foto {i}/{n}…", it: "Invio della foto {i}/{n}…", de: "Foto {i}/{n} wird hochgeladen…" },
    g6_luminosite: { fr: "Luminosité", en: "Brightness", es: "Brillo", it: "Luminosità", de: "Helligkeit" },
    g6_contraste: { fr: "Contraste", en: "Contrast", es: "Contraste", it: "Contrasto", de: "Kontrast" },
    g6_saturation: { fr: "Saturation", en: "Saturation", es: "Saturación", it: "Saturazione", de: "Sättigung" },
    g6_zoom: { fr: "Zoom", en: "Zoom", es: "Zoom", it: "Zoom", de: "Zoom" },
    g6_rotation: { fr: "Rotation", en: "Rotation", es: "Rotación", it: "Rotazione", de: "Drehung" },
    g6_lancer: { fr: "Lancer", en: "Start", es: "Lanzar", it: "Avvia", de: "Starten" },
    g6_atelier_suivi: { fr: "Republier en cours · {i}/{n}", en: "Relisting · {i}/{n}", es: "Republicando · {i}/{n}", it: "Ripubblicazione · {i}/{n}", de: "Neu einstellen · {i}/{n}" },
    g6_e_attente: { fr: "En attente", en: "Waiting", es: "En espera", it: "In attesa", de: "Wartet" },
    g6_e_cours: { fr: "En cours", en: "In progress", es: "En curso", it: "In corso", de: "Läuft" },
    g6_e_fait: { fr: "Fait", en: "Done", es: "Hecho", it: "Fatto", de: "Erledigt" },
    g6_e_planifiee: { fr: "Mise en ligne prévue", en: "Going online soon", es: "Publicación prevista", it: "Pubblicazione prevista", de: "Online geplant" },
    g6_e_arret: { fr: "Arrêtée", en: "Stopped", es: "Detenida", it: "Fermata", de: "Gestoppt" },
    g6_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    // 5.464 (`repubsansrisque`) : l'état de chaque paire, en clair — à faire · en cours : étape · en ligne ✓ · arrêtée après : étape.
    rs_a_faire: { fr: "À faire", en: "To do", es: "Por hacer", it: "Da fare", de: "Offen" },
    rs_en_ligne: { fr: "En ligne ✓", en: "Online ✓", es: "En línea ✓", it: "Online ✓", de: "Online ✓" },
    rs_cours: { fr: "En cours : {e}", en: "In progress: {e}", es: "En curso: {e}", it: "In corso: {e}", de: "Läuft: {e}" },
    rs_arretee: { fr: "Arrêtée après : {e}", en: "Stopped after: {e}", es: "Detenida tras: {e}", it: "Fermata dopo: {e}", de: "Gestoppt nach: {e}" },
    rs_arretee_avant: { fr: "Arrêtée avant de commencer", en: "Stopped before starting", es: "Detenida antes de empezar", it: "Fermata prima di iniziare", de: "Vor dem Start gestoppt" },
    rs_cachee: { fr: "Plus visible sur Vinted : reprends-la", en: "Not visible on Vinted: resume it", es: "Ya no visible en Vinted: reanúdala", it: "Non più visibile su Vinted: riprendila", de: "Nicht mehr auf Vinted sichtbar: fortsetzen" },
    rs_en_vol: { fr: "Réponse de Vinted pas lue", en: "Vinted's answer not read", es: "Respuesta de Vinted sin leer", it: "Risposta di Vinted non letta", de: "Antwort von Vinted nicht gelesen" },
    rs_e_coffre: { fr: "sauvegarde", en: "backup", es: "copia", it: "copia", de: "Sicherung" },
    rs_e_brouillon: { fr: "brouillon", en: "draft", es: "borrador", it: "bozza", de: "Entwurf" },
    rs_e_supprimee: { fr: "suppression", en: "deletion", es: "eliminación", it: "eliminazione", de: "Löschen" },
    rs_e_enligne: { fr: "mise en ligne", en: "going online", es: "publicación", it: "pubblicazione", de: "Online stellen" },
    rs_afinir_titre: { fr: "Republications à finir · {n}", en: "Relistings to finish · {n}", es: "Republicaciones por terminar · {n}", it: "Ripubblicazioni da finire · {n}", de: "Neu einstellen, offen · {n}" },
    rs_afinir_note: { fr: "Rien n'est refait : VRM continue d'où c'est.", en: "Nothing is redone: VRM picks up where it stopped.", es: "No se rehace nada: VRM sigue donde paró.", it: "Niente viene rifatto: VRM riprende da dove si è fermato.", de: "Nichts wird wiederholt: VRM macht dort weiter." },
    rs_repris: { fr: "Reprise : en ligne ✓", en: "Resumed: online ✓", es: "Reanudada: en línea ✓", it: "Ripresa: online ✓", de: "Fortgesetzt: online ✓" },
    rs8_titre_1: { fr: "Cet article n’est plus en ligne", en: "This item is no longer online", es: "Este artículo ya no está en línea", it: "Questo articolo non è più online", de: "Dieser Artikel ist nicht mehr online" },
    rs8_titre_n: { fr: "{n} articles ne sont plus en ligne", en: "{n} items are no longer online", es: "{n} artículos ya no están en línea", it: "{n} articoli non sono più online", de: "{n} Artikel sind nicht mehr online" },
    rs8_dit: { fr: "L’ancienne annonce est supprimée, la nouvelle n’est pas sortie.", en: "The old listing is deleted, the new one never went up.", es: "El anuncio antiguo se borró y el nuevo no salió.", it: "Il vecchio annuncio è stato eliminato, il nuovo non è uscito.", de: "Die alte Anzeige ist gelöscht, die neue ist nicht erschienen." },
    rs8_laisser: { fr: "Non, laisser", en: "No, leave it", es: "No, dejarlo", it: "No, lascia", de: "Nein, lassen" },
    rs7_hors_1: { fr: "1 article hors ligne · republication pas finie", en: "1 item offline · relist not finished", es: "1 artículo fuera de línea · republicación sin terminar", it: "1 articolo offline · ripubblicazione non finita", de: "1 Artikel offline · Neueinstellen nicht fertig" },
    rs7_hors_n: { fr: "{n} articles hors ligne · republication pas finie", en: "{n} items offline · relist not finished", es: "{n} artículos fuera de línea · republicación sin terminar", it: "{n} articoli offline · ripubblicazione non finita", de: "{n} Artikel offline · Neueinstellen nicht fertig" },
    rs7_finir_1: { fr: "1 à finir", en: "1 to finish", es: "1 por terminar", it: "1 da finire", de: "1 offen" },
    rs7_finir_n: { fr: "{n} à finir", en: "{n} to finish", es: "{n} por terminar", it: "{n} da finire", de: "{n} offen" },
    rs7_remettre: { fr: "Remettre en ligne", en: "Put back online", es: "Volver a publicar", it: "Rimetti online", de: "Wieder online stellen" },
    rs7_voir: { fr: "Voir le détail", en: "See details", es: "Ver detalle", it: "Vedi dettagli", de: "Details ansehen" },
    rs7_repris_n: { fr: "{n} reprises : en ligne ✓", en: "{n} resumed: online ✓", es: "{n} reanudadas: en línea ✓", it: "{n} riprese: online ✓", de: "{n} fortgesetzt: online ✓" },
    // 5.422 (`repubprogramme`) : « Lancer maintenant » ou « Programmer à … » — SON heure, confirmée.
    g6_quand: { fr: "Quand", en: "When", es: "Cuándo", it: "Quando", de: "Wann" },
    g6_maintenant: { fr: "Lancer maintenant", en: "Start now", es: "Lanzar ahora", it: "Avvia ora", de: "Jetzt starten" },
    g6_programmer: { fr: "Programmer à…", en: "Schedule for…", es: "Programar a las…", it: "Programma alle…", de: "Planen für…" },
    g6_programmer_btn: { fr: "Programmer", en: "Schedule", es: "Programar", it: "Programma", de: "Planen" },
    g6_prog_heure: { fr: "Date et heure", en: "Date and time", es: "Fecha y hora", it: "Data e ora", de: "Datum und Uhrzeit" },
    g6_prog_ouvert: { fr: "Garde ce navigateur ouvert, avec l’onglet vinted.fr de ce compte : sinon rien ne part.", en: "Keep this browser open, with this account’s vinted.fr tab: otherwise nothing starts.", es: "Deja este navegador abierto, con la pestaña vinted.fr de esta cuenta: si no, no sale nada.", it: "Tieni aperto questo browser, con la scheda vinted.fr di questo account: altrimenti non parte nulla.", de: "Lass diesen Browser offen, mit dem vinted.fr-Tab dieses Kontos: sonst startet nichts." },
    g6_prog_heure_ko: { fr: "Choisis une heure au moins 2 min plus tard, dans les 30 prochains jours.", en: "Pick a time at least 2 min from now, within the next 30 days.", es: "Elige una hora al menos 2 min más tarde, en los próximos 30 días.", it: "Scegli un’ora almeno 2 min più tardi, nei prossimi 30 giorni.", de: "Wähle eine Zeit mindestens 2 Min. später, innerhalb der nächsten 30 Tage." },
    g6_q_soir: { fr: "ce soir à {h}", en: "tonight at {h}", es: "esta noche a las {h}", it: "stasera alle {h}", de: "heute Abend um {h}" },
    g6_q_auj: { fr: "aujourd’hui à {h}", en: "today at {h}", es: "hoy a las {h}", it: "oggi alle {h}", de: "heute um {h}" },
    g6_q_demain: { fr: "demain à {h}", en: "tomorrow at {h}", es: "mañana a las {h}", it: "domani alle {h}", de: "morgen um {h}" },
    g6_q_le: { fr: "le {j} à {h}", en: "on {j} at {h}", es: "el {j} a las {h}", it: "il {j} alle {h}", de: "am {j} um {h}" },
    g6_paire: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    g6_paire_art: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    g6_paires: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    g6_paires_art: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    g6_prog_esp: { fr: "espacés de {a} à {b} min", en: "{a} to {b} min apart", es: "separados de {a} a {b} min", it: "a {a}–{b} min l’uno dall’altro", de: "im Abstand von {a} bis {b} Min." },
    g6_prog_esp_fixe: { fr: "espacés de {a} min", en: "{a} min apart", es: "separados {a} min", it: "a {a} min l’uno dall’altro", de: "im Abstand von {a} Min." },
    g6_prog_conf: { fr: "Republier {p} {quand}, {e} ?", en: "Relist {p} {quand}, {e}?", es: "¿Republicar {p} {quand}, {e}?", it: "Ripubblicare {p} {quand}, {e}?", de: "{p} {quand} neu einstellen, {e}?" },
    g6_prog_conf_un: { fr: "Republier {p} {quand} ?", en: "Relist {p} {quand}?", es: "¿Republicar {p} {quand}?", it: "Ripubblicare {p} {quand}?", de: "{p} {quand} neu einstellen?" },
    g6_prog_titre: { fr: "Republication programmée", en: "Scheduled relisting", es: "Republicación programada", it: "Ripubblicazione programmata", de: "Geplantes Neueinstellen" },
    g6_prog_attente: { fr: "{p} {quand}, {e}, dans ton ordre.", en: "{p} {quand}, {e}, in your order.", es: "{p} {quand}, {e}, en tu orden.", it: "{p} {quand}, {e}, nel tuo ordine.", de: "{p} {quand}, {e}, in deiner Reihenfolge." },
    g6_prog_attente_un: { fr: "{p} {quand}.", en: "{p} {quand}.", es: "{p} {quand}.", it: "{p} {quand}.", de: "{p} {quand}." },
    g6_prog_annuler: { fr: "Annuler la programmation", en: "Cancel the schedule", es: "Cancelar la programación", it: "Annulla la programmazione", de: "Planung abbrechen" },
    g6_prog_pas: { fr: "Pas partie {quand}", en: "Did not start {quand}", es: "No salió {quand}", it: "Non partita {quand}", de: "Nicht gestartet {quand}" },
    g6_prog_r_ferme: { fr: "Le navigateur était fermé (ou endormi) à l’heure dite : rien n’est parti.", en: "The browser was closed (or asleep) at that time: nothing was sent.", es: "El navegador estaba cerrado (o en reposo) a esa hora: no salió nada.", it: "Il browser era chiuso (o in sospensione) a quell’ora: non è partito nulla.", de: "Der Browser war zu der Zeit geschlossen (oder im Ruhezustand): nichts wurde gestartet." },
    g6_prog_r_onglet: { fr: "Aucun onglet vinted.fr n’était ouvert à l’heure dite : rien n’est parti.", en: "No vinted.fr tab was open at that time: nothing was sent.", es: "No había ninguna pestaña vinted.fr abierta a esa hora: no salió nada.", it: "Nessuna scheda vinted.fr era aperta a quell’ora: non è partito nulla.", de: "Zu der Zeit war kein vinted.fr-Tab offen: nichts wurde gestartet." },
    g6_prog_r_compte: { fr: "L’onglet vinted.fr n’était pas sur ce compte à l’heure dite : rien n’est parti.", en: "The vinted.fr tab was not on this account at that time: nothing was sent.", es: "La pestaña vinted.fr no estaba en esta cuenta a esa hora: no salió nada.", it: "La scheda vinted.fr non era su questo account a quell’ora: non è partito nulla.", de: "Der vinted.fr-Tab war zu der Zeit nicht auf diesem Konto: nichts wurde gestartet." },
    g6_prog_r_en_cours: { fr: "Un autre atelier tournait déjà à l’heure dite : rien n’est parti.", en: "Another relisting was already running at that time: nothing was sent.", es: "Otra republicación ya estaba en curso a esa hora: no salió nada.", it: "Un’altra ripubblicazione era già in corso a quell’ora: non è partito nulla.", de: "Zu der Zeit lief schon ein anderes Neueinstellen: nichts wurde gestartet." },
    g6_prog_r_stockage: { fr: "Le stockage de l’extension ne répondait pas : rien n’est parti. Recharge l’extension.", en: "The extension’s storage did not respond: nothing was sent. Reload the extension.", es: "El almacenamiento de la extensión no respondía: no salió nada. Recarga la extensión.", it: "La memoria dell’estensione non rispondeva: non è partito nulla. Ricarica l’estensione.", de: "Der Speicher der Erweiterung antwortete nicht: nichts wurde gestartet. Lade die Erweiterung neu." },
    // 23 déc. (`repub30j`, `pausetout`, `annulergeste`, Julien : « Les 8 »)
    g6_prog_titre_n: { fr: "{n} republications programmées", en: "{n} scheduled relistings", es: "{n} republicaciones programadas", it: "{n} ripubblicazioni programmate", de: "{n} geplante Neueinstellungen" },
    g6_prog_decaler: { fr: "Décaler", en: "Move", es: "Mover", it: "Sposta", de: "Verschieben" },
    g6_prog_decaler_q: { fr: "Décaler cette republication à {quand} ?", en: "Move this relisting to {quand}?", es: "¿Mover esta republicación a {quand}?", it: "Spostare questa ripubblicazione a {quand}?", de: "Diese Neueinstellung auf {quand} verschieben?" },
    g6_prog_reessayer: { fr: "Réessayer", en: "Try again", es: "Reintentar", it: "Riprova", de: "Erneut versuchen" },
    g6_prog_r_pause: { fr: "Tout était en pause à l’heure dite : rien n’est parti.", en: "Everything was paused at that time: nothing was sent.", es: "Todo estaba en pausa a esa hora: no se envió nada.", it: "Era tutto in pausa a quell’ora: non è partito nulla.", de: "Zu dieser Zeit war alles pausiert: nichts wurde gesendet." },
    g6_prog_journal: { fr: "Journal", en: "Log", es: "Registro", it: "Registro", de: "Verlauf" },
    g6_pj_programme: { fr: "{h} · programmé : {p} {quand}", en: "{h} · scheduled: {p} {quand}", es: "{h} · programado: {p} {quand}", it: "{h} · programmato: {p} {quand}", de: "{h} · geplant: {p} {quand}" },
    g6_pj_decale: { fr: "{h} · décalé : {p} {quand}", en: "{h} · moved: {p} {quand}", es: "{h} · movido: {p} {quand}", it: "{h} · spostato: {p} {quand}", de: "{h} · verschoben: {p} {quand}" },
    g6_pj_annule: { fr: "{h} · annulé : {p} {quand}", en: "{h} · cancelled: {p} {quand}", es: "{h} · cancelado: {p} {quand}", it: "{h} · annullato: {p} {quand}", de: "{h} · abgebrochen: {p} {quand}" },
    g6_pj_partie: { fr: "{h} · parti : {p}", en: "{h} · started: {p}", es: "{h} · salió: {p}", it: "{h} · partito: {p}", de: "{h} · gestartet: {p}" },
    g6_pj_pas_partie: { fr: "{h} · pas parti : {p} {quand}", en: "{h} · did not start: {p} {quand}", es: "{h} · no salió: {p} {quand}", it: "{h} · non partito: {p} {quand}", de: "{h} · nicht gestartet: {p} {quand}" },
    g6_pj_relance: { fr: "{h} · relancé à la main : {p}", en: "{h} · restarted by hand: {p}", es: "{h} · relanzado a mano: {p}", it: "{h} · riavviato a mano: {p}", de: "{h} · von Hand neu gestartet: {p}" },
    pt_titre: { fr: "Tout mettre en pause", en: "Pause everything", es: "Pausar todo", it: "Metti tutto in pausa", de: "Alles pausieren" },
    pt_note: { fr: "Tous les comptes, tous les sites : rien n’est écrit. VRM continue de lire.", en: "All accounts, all sites: nothing is written. VRM keeps reading.", es: "Todas las cuentas, todos los sitios: no se escribe nada. VRM sigue leyendo.", it: "Tutti gli account, tutti i siti: non si scrive nulla. VRM continua a leggere.", de: "Alle Konten, alle Seiten: nichts wird geschrieben. VRM liest weiter." },
    pt_pause: { fr: "Tout mettre en pause", en: "Pause everything", es: "Pausar todo", it: "Metti tutto in pausa", de: "Alles pausieren" },
    pt_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    pt_on: { fr: "Tout est en pause depuis {h}", en: "Everything paused since {h}", es: "Todo en pausa desde las {h}", it: "Tutto in pausa dalle {h}", de: "Alles pausiert seit {h}" },
    pt_court: { fr: "Tout est en pause", en: "Everything is paused", es: "Todo está en pausa", it: "È tutto in pausa", de: "Alles ist pausiert" },
    pt_en_cours: { fr: "L’action en cours se termine, puis plus rien ne part.", en: "The current action finishes, then nothing else goes out.", es: "La acción en curso termina y luego no sale nada más.", it: "L’azione in corso finisce, poi non parte più nulla.", de: "Die laufende Aktion endet, danach geht nichts mehr raus." },
    pt_lectures: { fr: "Rien n’est écrit. Les lectures continuent.", en: "Nothing is written. Reading continues.", es: "No se escribe nada. La lectura continúa.", it: "Non si scrive nulla. La lettura continua.", de: "Nichts wird geschrieben. Das Lesen geht weiter." },
    pt_sautees_titre: { fr: "Sauté pendant la pause :", en: "Skipped during the pause:", es: "Omitido durante la pausa:", it: "Saltato durante la pausa:", de: "Während der Pause ausgelassen:" },
    pt_q_programme: { fr: "Republication programmée ({n} articles, {h})", en: "Scheduled relisting ({n} items, {h})", es: "Republicación programada ({n} artículos, {h})", it: "Ripubblicazione programmata ({n} articoli, {h})", de: "Geplante Neueinstellung ({n} Artikel, {h})" },
    pt_q_programme_1: { fr: "Republication programmée (1 article, {h})", en: "Scheduled relisting (1 item, {h})", es: "Republicación programada (1 artículo, {h})", it: "Ripubblicazione programmata (1 articolo, {h})", de: "Geplante Neueinstellung (1 Artikel, {h})" },
    pt_q_atelier: { fr: "Republication en série ({n} restants)", en: "Relisting series ({n} left)", es: "Serie de republicación ({n} restantes)", it: "Serie di ripubblicazione ({n} rimasti)", de: "Neueinstellungs-Serie ({n} übrig)" },
    pt_q_moteur: { fr: "Automatique : {s}", en: "Automatic: {s}", es: "Automático: {s}", it: "Automatico: {s}", de: "Automatisch: {s}" },
    pt_q_mel: { fr: "Mise en ligne différée", en: "Delayed going live", es: "Publicación diferida", it: "Pubblicazione differita", de: "Verzögerte Veröffentlichung" },
    pt_et_autres: { fr: "et {n} autres", en: "and {n} more", es: "y {n} más", it: "e altri {n}", de: "und {n} weitere" },
    pt_reprise: { fr: "Repris : {n} choses sautées pendant la pause", en: "Resumed: {n} things skipped during the pause", es: "Reanudado: {n} cosas omitidas durante la pausa", it: "Ripreso: {n} cose saltate durante la pausa", de: "Fortgesetzt: {n} Dinge während der Pause ausgelassen" },
    pt_reprise_1: { fr: "Repris : 1 chose sautée pendant la pause", en: "Resumed: 1 thing skipped during the pause", es: "Reanudado: 1 cosa omitida durante la pausa", it: "Ripreso: 1 cosa saltata durante la pausa", de: "Fortgesetzt: 1 Ding während der Pause ausgelassen" },
    pt_reprise_rien: { fr: "Repris : rien n’a été sauté", en: "Resumed: nothing was skipped", es: "Reanudado: no se omitió nada", it: "Ripreso: non è stato saltato nulla", de: "Fortgesetzt: nichts wurde ausgelassen" },
    pt_reprise_note: { fr: "Rien n’est relancé tout seul : relance ce que tu veux.", en: "Nothing restarts on its own: restart what you want.", es: "Nada se relanza solo: relanza lo que quieras.", it: "Nulla riparte da solo: riavvia ciò che vuoi.", de: "Nichts startet von selbst neu: starte, was du willst." },
    pt_reprise_file: { fr: "La file était déjà en pause avant : elle le reste.", en: "The queue was already paused before: it stays paused.", es: "La cola ya estaba en pausa antes: sigue así.", it: "La coda era già in pausa prima: resta così.", de: "Die Warteschlange war schon vorher pausiert: sie bleibt es." },
    pt_ok: { fr: "OK", en: "OK", es: "OK", it: "OK", de: "OK" },
    an_titre: { fr: "Annuler (10 min)", en: "Undo (10 min)", es: "Deshacer (10 min)", it: "Annulla (10 min)", de: "Rückgängig (10 Min.)" },
    an_prix: { fr: "Prix : {a} (avant {b})", en: "Price: {a} (before {b})", es: "Precio: {a} (antes {b})", it: "Prezzo: {a} (prima {b})", de: "Preis: {a} (vorher {b})" },
    an_masquee: { fr: "Annonce masquée", en: "Listing hidden", es: "Anuncio oculto", it: "Annuncio nascosto", de: "Anzeige ausgeblendet" },
    an_affichee: { fr: "Annonce affichée", en: "Listing shown", es: "Anuncio visible", it: "Annuncio visibile", de: "Anzeige eingeblendet" },
    an_modif: { fr: "Modifiée : {c}", en: "Edited: {c}", es: "Modificado: {c}", it: "Modificato: {c}", de: "Geändert: {c}" },
    an_c_prix: { fr: "prix", en: "price", es: "precio", it: "prezzo", de: "Preis" },
    an_c_titre: { fr: "titre", en: "title", es: "título", it: "titolo", de: "Titel" },
    an_c_description: { fr: "description", en: "description", es: "descripción", it: "descrizione", de: "Beschreibung" },
    an_c_couleurs: { fr: "couleurs", en: "colours", es: "colores", it: "colori", de: "Farben" },
    an_c_taille: { fr: "taille", en: "size", es: "talla", it: "taglia", de: "Größe" },
    an_c_autre: { fr: "autre", en: "other", es: "otro", it: "altro", de: "Sonstiges" },
    an_jusqua: { fr: "Annulable jusqu’à {h}", en: "Can be undone until {h}", es: "Se puede deshacer hasta las {h}", it: "Annullabile fino alle {h}", de: "Rückgängig bis {h}" },
    an_fait: { fr: "Annulé : l’état d’avant est remis, relu.", en: "Undone: the previous state is back, checked.", es: "Deshecho: el estado anterior está restaurado, verificado.", it: "Annullato: lo stato precedente è ripristinato, verificato.", de: "Rückgängig: der vorherige Zustand ist zurück, geprüft." },
    an_envol: { fr: "Annulation en cours…", en: "Undoing…", es: "Deshaciendo…", it: "Annullamento in corso…", de: "Wird rückgängig gemacht…" },
    an_pas: { fr: "Pas annulé : rien n’a changé.", en: "Not undone: nothing changed.", es: "No deshecho: nada cambió.", it: "Non annullato: nulla è cambiato.", de: "Nicht rückgängig: nichts geändert." },
    an_annuler: { fr: "Annuler", en: "Undo", es: "Deshacer", it: "Annulla", de: "Rückgängig" },
    an_en_cours: { fr: "…", en: "…", es: "…", it: "…", de: "…" },
    g6_prog_effacer: { fr: "Effacer", en: "Clear", es: "Borrar", it: "Cancella", de: "Entfernen" },
    g6_prog_relancer: { fr: "Relancer maintenant", en: "Start again now", es: "Relanzar ahora", it: "Riavvia ora", de: "Jetzt neu starten" },
    g6_arreter: { fr: "Arrêter", en: "Stop", es: "Detener", it: "Ferma", de: "Stoppen" },
    g6_publier_titre: { fr: "Publier", en: "Publish", es: "Publicar", it: "Pubblica", de: "Veröffentlichen" },
    g6_publier_sur: { fr: "Sur", en: "On", es: "En", it: "Su", de: "Auf" },
    g6_publier: { fr: "Publier", en: "Publish", es: "Publicar", it: "Pubblica", de: "Veröffentlichen" },
    g6_publier_quand_meme: { fr: "Publier quand même", en: "Publish anyway", es: "Publicar igualmente", it: "Pubblica comunque", de: "Trotzdem veröffentlichen" },
    g6_publie: { fr: "Envoyé : le dépôt s’ouvre sur le site.", en: "Sent: the listing form opens on the site.", es: "Enviado: el formulario se abre en el sitio.", it: "Inviato: il modulo si apre sul sito.", de: "Gesendet: das Formular öffnet sich auf der Seite." },
    g6_questions: { fr: "À préciser avant de publier :", en: "To clarify before publishing:", es: "Por precisar antes de publicar:", it: "Da precisare prima di pubblicare:", de: "Vor dem Veröffentlichen zu klären:" },
    g6_verifier: { fr: "À vérifier avant de publier :", en: "To check before publishing:", es: "Por revisar antes de publicar:", it: "Da verificare prima di pubblicare:", de: "Vor dem Veröffentlichen prüfen:" },
    g6_q_categorie: { fr: "Catégorie", en: "Category", es: "Categoría", it: "Categoria", de: "Kategorie" },
    g6_q_etat: { fr: "État", en: "Condition", es: "Estado", it: "Condizione", de: "Zustand" },
    g6_q_pointure: { fr: "Pointure", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    g6_q_marque: { fr: "Marque", en: "Brand", es: "Marca", it: "Marca", de: "Marke" },
    g6_q_autre: { fr: "À préciser", en: "To clarify", es: "Por precisar", it: "Da precisare", de: "Zu klären" },
    g6_offres: { fr: "Offres en attente · {n}", en: "Pending offers · {n}", es: "Ofertas pendientes · {n}", it: "Offerte in attesa · {n}", de: "Offene Angebote · {n}" },
    g6_accepter: { fr: "Accepter", en: "Accept", es: "Aceptar", it: "Accetta", de: "Annehmen" },
    g6_refuser: { fr: "Refuser", en: "Decline", es: "Rechazar", it: "Rifiuta", de: "Ablehnen" },
    g6_contre: { fr: "Contre-offre", en: "Counter-offer", es: "Contraoferta", it: "Controfferta", de: "Gegenangebot" },
    g6_contre_prix: { fr: "Ton prix", en: "Your price", es: "Tu precio", it: "Il tuo prezzo", de: "Dein Preis" },
    g6_accepter_q: { fr: "Accepter {p} ? Ça vend l’article.", en: "Accept {p}? This sells the item.", es: "¿Aceptar {p}? Esto vende el artículo.", it: "Accettare {p}? Questo vende l’articolo.", de: "{p} annehmen? Damit ist der Artikel verkauft." },
    g6_accepter_q_art: { fr: "Accepter {p} ? Ça vend l’article.", en: "Accept {p}? This sells the item.", es: "¿Aceptar {p}? Esto vende el artículo.", it: "Accettare {p}? Questo vende l’articolo.", de: "{p} annehmen? Damit ist der Artikel verkauft." },
    g6_refuser_q: { fr: "Refuser {p} ?", en: "Decline {p}?", es: "¿Rechazar {p}?", it: "Rifiutare {p}?", de: "{p} ablehnen?" },
    g6_verifie_accepter: { fr: "J’ai vérifié, accepter", en: "I checked, accept", es: "Lo he comprobado, aceptar", it: "Ho verificato, accetta", de: "Geprüft, annehmen" },
    g6_accepte_ok: { fr: "Offre acceptée.", en: "Offer accepted.", es: "Oferta aceptada.", it: "Offerta accettata.", de: "Angebot angenommen." },
    // 5.463 (`accepteroffre`) : la carte d'offre de la Messagerie — « Accepter vend la paire à X € », −N %, prix mini, garde du prix.
    g6_accepter_vend: { fr: "Accepter vend l’article à {p}.", en: "Accepting sells the item for {p}.", es: "Aceptar vende el artículo por {p}.", it: "Accettare vende l’articolo a {p}.", de: "Annehmen verkauft den Artikel für {p}." },
    g6_sous_prix: { fr: "−{n} % sous {p}", en: "−{n}% under {p}", es: "−{n} % bajo {p}", it: "−{n}% sotto {p}", de: "−{n} % unter {p}" },
    g6_mini: { fr: "ton mini {p}", en: "your minimum {p}", es: "tu mínimo {p}", it: "il tuo minimo {p}", de: "dein Minimum {p}" },
    g6_garde_q: { fr: "Sous ton plancher ({pl}) : accepter quand même à {p} ?", en: "Below your floor ({pl}): accept anyway at {p}?", es: "Por debajo de tu mínimo ({pl}): ¿aceptar igualmente a {p}?", it: "Sotto il tuo minimo ({pl}): accettare comunque a {p}?", de: "Unter deinem Minimum ({pl}): trotzdem für {p} annehmen?" },
    g6_garde_chute: { fr: "{p}, c’est {n} % sous le prix affiché : accepter quand même ?", en: "{p} is {n}% under the listed price: accept anyway?", es: "{p} está {n} % por debajo del precio: ¿aceptar igualmente?", it: "{p} è il {n}% sotto il prezzo: accettare comunque?", de: "{p} liegt {n} % unter dem Preis: trotzdem annehmen?" },
    g6_garde_oui: { fr: "Oui, accepter à {p}", en: "Yes, accept at {p}", es: "Sí, aceptar a {p}", it: "Sì, accetta a {p}", de: "Ja, für {p} annehmen" },
    g6_en_cours: { fr: "VRM ouvre la conversation sur Vinted et accepte…", en: "VRM opens the conversation on Vinted and accepts…", es: "VRM abre la conversación en Vinted y acepta…", it: "VRM apre la conversazione su Vinted e accetta…", de: "VRM öffnet die Unterhaltung auf Vinted und nimmt an…" },
    g6_accepte_vu: { fr: "Offre acceptée : vue acceptée dans la conversation.", en: "Offer accepted: seen as accepted in the conversation.", es: "Oferta aceptada: vista aceptada en la conversación.", it: "Offerta accettata: vista accettata nella conversazione.", de: "Angebot angenommen: in der Unterhaltung als angenommen gesehen." },
    lo_titre: { fr: "Offres Leboncoin · {n}", en: "Leboncoin offers · {n}", es: "Ofertas de Leboncoin · {n}", it: "Offerte Leboncoin · {n}", de: "Leboncoin-Angebote · {n}" },
    lo_en_cours: { fr: "VRM ouvre la conversation sur Leboncoin et répond…", en: "VRM opens the conversation on Leboncoin and answers…", es: "VRM abre la conversación en Leboncoin y responde…", it: "VRM apre la conversazione su Leboncoin e risponde…", de: "VRM öffnet die Unterhaltung auf Leboncoin und antwortet…" },
    lo_accepte_vu: { fr: "Offre acceptée : vue acceptée sur Leboncoin.", en: "Offer accepted: seen as accepted on Leboncoin.", es: "Oferta aceptada: vista aceptada en Leboncoin.", it: "Offerta accettata: vista accettata su Leboncoin.", de: "Angebot angenommen: auf Leboncoin als angenommen gesehen." },
    lo_refuse_vu: { fr: "Offre refusée : vue sur Leboncoin.", en: "Offer declined: seen on Leboncoin.", es: "Oferta rechazada: vista en Leboncoin.", it: "Offerta rifiutata: vista su Leboncoin.", de: "Angebot abgelehnt: auf Leboncoin gesehen." },
    lo_pas_sur: { fr: "Pas sûr : regarde la conversation sur Leboncoin.", en: "Not sure: check the conversation on Leboncoin.", es: "No es seguro: mira la conversación en Leboncoin.", it: "Non sicuro: guarda la conversazione su Leboncoin.", de: "Nicht sicher: sieh dir die Unterhaltung auf Leboncoin an." },
    lo_pas_appris: { fr: "Accepte ou refuse UNE offre toi-même sur Leboncoin : VRM apprend le bouton, puis le fera pour toi.", en: "Accept or decline ONE offer yourself on Leboncoin: VRM learns the button, then does it for you.", es: "Acepta o rechaza UNA oferta tú mismo en Leboncoin: VRM aprende el botón y luego lo hará por ti.", it: "Accetta o rifiuta UNA offerta tu stesso su Leboncoin: VRM impara il pulsante, poi lo farà per te.", de: "Nimm EIN Angebot selbst auf Leboncoin an oder lehne es ab: VRM lernt den Knopf und macht es dann für dich." },
    g6_refuse_ok: { fr: "Offre refusée.", en: "Offer declined.", es: "Oferta rechazada.", it: "Offerta rifiutata.", de: "Angebot abgelehnt." },
    g6_contre_ok: { fr: "Contre-offre envoyée.", en: "Counter-offer sent.", es: "Contraoferta enviada.", it: "Controfferta inviata.", de: "Gegenangebot gesendet." },
    // 5.474 (`offrespanneau` · `offreacheteur`, 1er déc.) : les offres partout dans le panneau — contre-offre Leboncoin, offres Vestiaire, « Faire une offre » sur Vinted.
    op_vc_titre: { fr: "Offres Vestiaire · {n}", en: "Vestiaire offers · {n}", es: "Ofertas de Vestiaire · {n}", it: "Offerte Vestiaire · {n}", de: "Vestiaire-Angebote · {n}" },
    op_vc_pas_appris: { fr: "Accepte ou refuse UNE offre toi-même sur Vestiaire : VRM apprend le bouton.", en: "Accept or decline ONE offer yourself on Vestiaire: VRM learns the button.", es: "Acepta o rechaza UNA oferta tú mismo en Vestiaire: VRM aprende el botón.", it: "Accetta o rifiuta UN’offerta tu stesso su Vestiaire: VRM impara il pulsante.", de: "Nimm EIN Angebot selbst auf Vestiaire an oder lehne es ab: VRM lernt den Knopf." },
    op_contre_pas_appris_lbc: { fr: "Fais UNE contre-offre toi-même sur Leboncoin : VRM l’apprend.", en: "Make ONE counter-offer yourself on Leboncoin: VRM learns it.", es: "Haz UNA contraoferta tú mismo en Leboncoin: VRM la aprende.", it: "Fai UNA controfferta tu stesso su Leboncoin: VRM la impara.", de: "Mach EIN Gegenangebot selbst auf Leboncoin: VRM lernt es." },
    op_contre_pas_appris_vc: { fr: "Fais UNE contre-offre toi-même sur Vestiaire : VRM l’apprend.", en: "Make ONE counter-offer yourself on Vestiaire: VRM learns it.", es: "Haz UNA contraoferta tú mismo en Vestiaire: VRM la aprende.", it: "Fai UNA controfferta tu stesso su Vestiaire: VRM la impara.", de: "Mach EIN Gegenangebot selbst auf Vestiaire: VRM lernt es." },
    op_vc_en_cours: { fr: "VRM ouvre l’offre sur Vestiaire et répond…", en: "VRM opens the offer on Vestiaire and answers…", es: "VRM abre la oferta en Vestiaire y responde…", it: "VRM apre l’offerta su Vestiaire e risponde…", de: "VRM öffnet das Angebot auf Vestiaire und antwortet…" },
    op_vc_accepte_vu: { fr: "Offre acceptée : vue sur Vestiaire.", en: "Offer accepted: seen on Vestiaire.", es: "Oferta aceptada: vista en Vestiaire.", it: "Offerta accettata: vista su Vestiaire.", de: "Angebot angenommen: auf Vestiaire gesehen." },
    op_vc_refuse_vu: { fr: "Offre refusée : vue sur Vestiaire.", en: "Offer declined: seen on Vestiaire.", es: "Oferta rechazada: vista en Vestiaire.", it: "Offerta rifiutata: vista su Vestiaire.", de: "Angebot abgelehnt: auf Vestiaire gesehen." },
    op_contre_vu: { fr: "Contre-offre envoyée : vue sur le site.", en: "Counter-offer sent: seen on the site.", es: "Contraoferta enviada: vista en el sitio.", it: "Controfferta inviata: vista sul sito.", de: "Gegenangebot gesendet: auf der Seite gesehen." },
    op_pas_sur: { fr: "Pas sûr : regarde sur le site avant de refaire.", en: "Not sure: check the site before trying again.", es: "No es seguro: mira el sitio antes de repetir.", it: "Non è sicuro: controlla il sito prima di riprovare.", de: "Nicht sicher: prüfe die Seite, bevor du es wiederholst." },
    op_contre_q: { fr: "Proposer {p} à l’acheteur ?", en: "Offer {p} to the buyer?", es: "¿Proponer {p} al comprador?", it: "Proporre {p} all’acquirente?", de: "{p} dem Käufer anbieten?" },
    op_garde_q: { fr: "Sous ton plancher ({pl}) : proposer quand même {p} ?", en: "Below your floor ({pl}): offer {p} anyway?", es: "Por debajo de tu mínimo ({pl}): ¿proponer {p} igualmente?", it: "Sotto il tuo minimo ({pl}): proporre comunque {p}?", de: "Unter deinem Minimum ({pl}): trotzdem {p} anbieten?" },
    op_garde_chute: { fr: "{p}, c’est {n} % sous le prix affiché : proposer quand même ?", en: "{p} is {n}% under the listed price: offer anyway?", es: "{p} está {n} % por debajo del precio: ¿proponer igualmente?", it: "{p} è il {n}% sotto il prezzo: proporre comunque?", de: "{p} liegt {n} % unter dem Preis: trotzdem anbieten?" },
    op_garde_oui: { fr: "Oui, proposer {p}", en: "Yes, offer {p}", es: "Sí, proponer {p}", it: "Sì, proponi {p}", de: "Ja, {p} anbieten" },
    op_proposer: { fr: "Proposer", en: "Offer", es: "Proponer", it: "Proponi", de: "Anbieten" },
    op_proposer_offre: { fr: "Proposer une offre", en: "Make an offer", es: "Proponer una oferta", it: "Proponi un’offerta", de: "Angebot vorschlagen" },
    op_faire_ok: { fr: "Offre envoyée : vue dans la conversation.", en: "Offer sent: seen in the conversation.", es: "Oferta enviada: vista en la conversación.", it: "Offerta inviata: vista nella conversazione.", de: "Angebot gesendet: im Gespräch gesehen." },
    op_en_cours: { fr: "VRM ouvre la conversation et tape ton prix…", en: "VRM opens the conversation and types your price…", es: "VRM abre la conversación y escribe tu precio…", it: "VRM apre la conversazione e digita il tuo prezzo…", de: "VRM öffnet das Gespräch und tippt deinen Preis…" },
    ac_supprimer: { fr: "Supprimer de Leboncoin", en: "Delete from Leboncoin", es: "Eliminar de Leboncoin", it: "Elimina da Leboncoin", de: "Von Leboncoin löschen" },
    a_supprime_ok: { fr: "Supprimée de Leboncoin.", en: "Deleted from Leboncoin.", es: "Eliminado de Leboncoin.", it: "Eliminato da Leboncoin.", de: "Von Leboncoin gelöscht." },
    ac_supprimer_vinted: { fr: "Supprimer de Vinted", en: "Delete from Vinted", es: "Eliminar de Vinted", it: "Elimina da Vinted", de: "Von Vinted löschen" },
    // 5.782 (23 déc., ext-qualite) : ne plaisent pas, publiée deux fois, exporter mes annonces.
    // 5.802 (`stagpanneau`) « Ces N annonces stagnent » (la règle de l'app, quoiRepublier) et « Republier ces N » (l'atelier).
    q_st_titre: { fr: "Annonces qui stagnent", en: "Listings that stall", es: "Anuncios estancados", it: "Annunci fermi", de: "Anzeigen, die stocken" },
    q_st_ligne: { fr: "{j} j · {v} vues · {f} favori(s)", en: "{j} d · {v} views · {f} favourite(s)", es: "{j} d · {v} vistas · {f} favorito(s)", it: "{j} g · {v} visite · {f} preferito/i", de: "{j} T · {v} Aufrufe · {f} Favorit(en)" },
    q_st_btn: { fr: "Republier ces {n}", en: "Relist these {n}", es: "Volver a publicar estos {n}", it: "Ripubblica questi {n}", de: "Diese {n} neu einstellen" },
    q_st_btn_1: { fr: "Republier celle-ci", en: "Relist this one", es: "Volver a publicar este", it: "Ripubblica questo", de: "Diese neu einstellen" },
    q_st_reste: { fr: "{n} autre(s), plus tard", en: "{n} more, later", es: "{n} más, luego", it: "Altri {n}, più tardi", de: "{n} weitere, später" },
    q_st_quota: { fr: "Limite du jour atteinte ({n}).", en: "Today's limit reached ({n}).", es: "Límite del día alcanzado ({n}).", it: "Limite del giorno raggiunto ({n}).", de: "Tageslimit erreicht ({n})." },
    q_st_passu: { fr: "Compteur du jour pas lu : réessaie.", en: "Today's counter not read: try again.", es: "Contador del día no leído: reinténtalo.", it: "Contatore del giorno non letto: riprova.", de: "Tageszähler nicht gelesen: erneut versuchen." },
    q_st_pause: { fr: "Tout est en pause.", en: "Everything is paused.", es: "Todo está en pausa.", it: "È tutto in pausa.", de: "Alles ist pausiert." },
    q_st_pourquoi: { fr: "En ligne depuis {j} jours ou plus, {v} vues au plus, {f} favori au plus : vues et favoris lus chez Vinted. Le bouton ouvre l’atelier : rien ne part sans ton « Lancer ».", en: "Online for {j}+ days, at most {v} views and {f} favourite: read on Vinted. The button opens the workshop: nothing goes out without your “Start”.", es: "En línea desde hace {j} días o más, {v} vistas como máximo, {f} favorito como máximo: leídos en Vinted. El botón abre el taller: nada sale sin tu «Lanzar».", it: "Online da {j} giorni o più, al massimo {v} visite e {f} preferito: letti su Vinted. Il pulsante apre il laboratorio: nulla parte senza il tuo «Avvia».", de: "Seit {j}+ Tagen online, höchstens {v} Aufrufe und {f} Favorit: bei Vinted gelesen. Der Knopf öffnet die Werkstatt: nichts geht ohne dein „Starten“." },
    q_fr_titre: { fr: "Ne plaisent pas", en: "Not getting likes", es: "No gustan", it: "Non piacciono", de: "Gefallen nicht" },
    q_fr_conseil: { fr: "Change la 1re photo ou revois le prix.", en: "Change the first photo or review the price.", es: "Cambia la 1.ª foto o revisa el precio.", it: "Cambia la 1ª foto o rivedi il prezzo.", de: "Ändere das erste Foto oder prüfe den Preis." },
    q_fr_ligne0: { fr: "{v} vues · 0 favori · {j} j", en: "{v} views · 0 favourites · {j} d", es: "{v} vistas · 0 favoritos · {j} d", it: "{v} visite · 0 preferiti · {j} g", de: "{v} Aufrufe · 0 Favoriten · {j} T" },
    q_fr_ligne1: { fr: "{v} vues · 1 favori · {j} j", en: "{v} views · 1 favourite · {j} d", es: "{v} vistas · 1 favorito · {j} d", it: "{v} visite · 1 preferito · {j} g", de: "{v} Aufrufe · 1 Favorit · {j} T" },
    q_fr_pourquoi: { fr: "Signalée avec au moins {v} vues, au plus {f} favori, en ligne depuis {j} jours. Vues, favoris ou date pas lus : rien n’est signalé.", en: "Flagged with at least {v} views, at most {f} favourite, online for {j} days. Views, favourites or date not read: nothing is flagged.", es: "Se señala con al menos {v} vistas, como mucho {f} favorito y {j} días en línea. Sin leer: no se señala nada.", it: "Segnalata con almeno {v} visite, al massimo {f} preferito, online da {j} giorni. Non letti: nulla è segnalato.", de: "Markiert ab {v} Aufrufen, höchstens {f} Favorit, seit {j} Tagen online. Nicht gelesen: nichts wird markiert." },
    q_fr_pas_su: { fr: "{n} annonces pas jugées.", en: "{n} listings not judged.", es: "{n} anuncios sin juzgar.", it: "{n} annunci non giudicati.", de: "{n} Anzeigen nicht beurteilt." },
    q_fr_pas_su_1: { fr: "1 annonce pas jugée.", en: "1 listing not judged.", es: "1 anuncio sin juzgar.", it: "1 annuncio non giudicato.", de: "1 Anzeige nicht beurteilt." },
    q_voir: { fr: "Voir", en: "View", es: "Ver", it: "Vedi", de: "Ansehen" },
    q_df_titre: { fr: "Publiée deux fois", en: "Listed twice", es: "Publicada dos veces", it: "Pubblicato due volte", de: "Doppelt eingestellt" },
    q_df_phrase: { fr: "Même photo : garde une annonce.", en: "Same photo: keep one listing.", es: "Misma foto: quédate con un anuncio.", it: "Stessa foto: tieni un annuncio.", de: "Gleiches Foto: behalte eine Anzeige." },
    q_df_garder: { fr: "Garder celle-ci", en: "Keep this one", es: "Quedarme esta", it: "Tieni questo", de: "Diese behalten" },
    q_df_pourquoi: { fr: "La même photo exacte (le même fichier) sur deux annonces en vente de ce compte. Le titre et le N° ne comptent pas. L’autre se supprime sur ton toucher, confirmé.", en: "The exact same photo (same file) on two listings for sale on this account. Title and No. don’t count. The other is deleted on your tap, confirmed.", es: "La misma foto exacta (el mismo archivo) en dos anuncios en venta de esta cuenta. El título y el N.º no cuentan. La otra se elimina con tu toque, confirmado.", it: "La stessa foto esatta (stesso file) su due annunci in vendita di questo account. Titolo e N. non contano. L’altro si elimina con il tuo tocco, confermato.", de: "Exakt dasselbe Foto (dieselbe Datei) auf zwei Anzeigen dieses Kontos. Titel und Nr. zählen nicht. Die andere wird auf deinen Tipp gelöscht, bestätigt." },
    q_ex_bouton: { fr: "Exporter mes annonces", en: "Export my listings", es: "Exportar mis anuncios", it: "Esporta i miei annunci", de: "Meine Anzeigen exportieren" },
    q_ex_note: { fr: "Un zip : tableau et photos.", en: "A zip: spreadsheet and photos.", es: "Un zip: tabla y fotos.", it: "Uno zip: tabella e foto.", de: "Ein Zip: Tabelle und Fotos." },
    q_ex_cours: { fr: "Export : {f} / {n} photos", en: "Export: {f} / {n} photos", es: "Exportación: {f} / {n} fotos", it: "Esportazione: {f} / {n} foto", de: "Export: {f} / {n} Fotos" },
    q_ex_arreter: { fr: "Arrêter", en: "Stop", es: "Detener", it: "Ferma", de: "Stoppen" },
    q_ex_coupe: { fr: "Export coupé : {f} / {n} photos.", en: "Export stopped: {f} / {n} photos.", es: "Exportación cortada: {f} / {n} fotos.", it: "Esportazione interrotta: {f} / {n} foto.", de: "Export unterbrochen: {f} / {n} Fotos." },
    q_ex_reprends: { fr: "Reprends quand tu veux.", en: "Resume whenever you like.", es: "Reanuda cuando quieras.", it: "Riprendi quando vuoi.", de: "Setze fort, wann du willst." },
    q_ex_frein: { fr: "Vinted freine les images : reprends plus tard.", en: "Vinted is slowing images: resume later.", es: "Vinted frena las imágenes: reanuda más tarde.", it: "Vinted rallenta le immagini: riprendi più tardi.", de: "Vinted bremst Bilder: später fortsetzen." },
    q_ex_pause: { fr: "Vinted est en pause : reprends plus tard.", en: "Vinted is paused: resume later.", es: "Vinted está en pausa: reanuda más tarde.", it: "Vinted è in pausa: riprendi più tardi.", de: "Vinted pausiert: später fortsetzen." },
    q_ex_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    q_ex_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    q_ex_fait: { fr: "Export téléchargé : {a} annonces, {p} photos.", en: "Export downloaded: {a} listings, {p} photos.", es: "Exportación descargada: {a} anuncios, {p} fotos.", it: "Esportazione scaricata: {a} annunci, {p} foto.", de: "Export geladen: {a} Anzeigen, {p} Fotos." },
    q_ex_parties: { fr: "En {k} fichiers zip.", en: "In {k} zip files.", es: "En {k} archivos zip.", it: "In {k} file zip.", de: "In {k} Zip-Dateien." },
    q_ex_manque: { fr: "{m} photos pas récupérées.", en: "{m} photos not retrieved.", es: "{m} fotos sin recuperar.", it: "{m} foto non recuperate.", de: "{m} Fotos nicht geholt." },
    q_ex_manque_1: { fr: "1 photo pas récupérée.", en: "1 photo not retrieved.", es: "1 foto sin recuperar.", it: "1 foto non recuperata.", de: "1 Foto nicht geholt." },
    q_ex_sans_desc: { fr: "{d} descriptions pas lues.", en: "{d} descriptions not read.", es: "{d} descripciones sin leer.", it: "{d} descrizioni non lette.", de: "{d} Beschreibungen nicht gelesen." },
    q_ex_sans_desc_1: { fr: "1 description pas lue.", en: "1 description not read.", es: "1 descripción sin leer.", it: "1 descrizione non letta.", de: "1 Beschreibung nicht gelesen." },
    q_ex_refaire: { fr: "Refaire l’export", en: "Export again", es: "Exportar de nuevo", it: "Esporta di nuovo", de: "Erneut exportieren" },
    q_ex_ko_lecture: { fr: "Annonces pas lues : réessaie.", en: "Listings not read: try again.", es: "Anuncios sin leer: reinténtalo.", it: "Annunci non letti: riprova.", de: "Anzeigen nicht gelesen: erneut versuchen." },
    q_ex_ko_vide: { fr: "Aucune annonce lue sur ce compte.", en: "No listing read on this account.", es: "Ningún anuncio leído en esta cuenta.", it: "Nessun annuncio letto su questo account.", de: "Keine Anzeige auf diesem Konto gelesen." },
    q_ex_ko_compte: { fr: "Connecte-toi à Vinted dans cet onglet.", en: "Log in to Vinted in this tab.", es: "Inicia sesión en Vinted en esta pestaña.", it: "Accedi a Vinted in questa scheda.", de: "Melde dich in diesem Tab bei Vinted an." },
    q_ex_ko_session: { fr: "Connecte l’extension à VRM.", en: "Connect the extension to VRM.", es: "Conecta la extensión a VRM.", it: "Collega l’estensione a VRM.", de: "Verbinde die Erweiterung mit VRM." },
    q_ex_ko_stockage: { fr: "Pas de place dans le navigateur.", en: "No room in the browser.", es: "Sin espacio en el navegador.", it: "Nessuno spazio nel browser.", de: "Kein Platz im Browser." },
    q_ex_ko_autre: { fr: "Export impossible : réessaie.", en: "Export failed: try again.", es: "Exportación fallida: reinténtalo.", it: "Esportazione non riuscita: riprova.", de: "Export fehlgeschlagen: erneut versuchen." },
    a_supprime_ok_vinted: { fr: "Supprimée de Vinted.", en: "Deleted from Vinted.", es: "Eliminado de Vinted.", it: "Eliminato da Vinted.", de: "Von Vinted gelöscht." },
    ac_supprimer_vc: { fr: "Supprimer de Vestiaire", en: "Delete from Vestiaire", es: "Eliminar de Vestiaire", it: "Elimina da Vestiaire", de: "Von Vestiaire löschen" },
    a_supprime_ok_vc: { fr: "Supprimée de Vestiaire : vu dans la page.", en: "Deleted from Vestiaire: seen on the page.", es: "Eliminado de Vestiaire: visto en la página.", it: "Eliminato da Vestiaire: visto nella pagina.", de: "Von Vestiaire gelöscht: auf der Seite gesehen." },
    a_vc_suppr_pas_appris: { fr: "« Supprimer » s’apprend une fois : supprime UNE annonce toi-même sur Vestiaire, depuis sa page, dans ce Chrome.", en: "“Delete” is learned once: delete ONE listing yourself on Vestiaire, from its page, in this Chrome.", es: "«Eliminar» se aprende una vez: elimina TÚ un anuncio en Vestiaire, desde su página, en este Chrome.", it: "«Elimina» si impara una volta: elimina TU un annuncio su Vestiaire, dalla sua pagina, in questo Chrome.", de: "„Löschen“ wird einmal gelernt: Lösche EINE Anzeige selbst auf Vestiaire, auf ihrer Seite, in diesem Chrome." },
    ac_republier_lbc: { fr: "Republier sur Leboncoin", en: "Relist on Leboncoin", es: "Volver a publicar en Leboncoin", it: "Ripubblica su Leboncoin", de: "Auf Leboncoin neu einstellen" },
    a_repub_lbc_lance: { fr: "Republication lancée : une annonce à la fois.", en: "Relisting started: one listing at a time.", es: "Republicación iniciada: un anuncio a la vez.", it: "Ripubblicazione avviata: un annuncio alla volta.", de: "Neueinstellung gestartet: eine Anzeige nach der anderen." },
    lr_titre: { fr: "Republications Leboncoin", en: "Leboncoin relistings", es: "Republicaciones Leboncoin", it: "Ripubblicazioni Leboncoin", de: "Leboncoin-Neueinstellungen" },
    lr_copie: { fr: "Copie gardée", en: "Copy kept", es: "Copia guardada", it: "Copia salvata", de: "Kopie gesichert" },
    lr_suppression: { fr: "Suppression…", en: "Deleting…", es: "Eliminando…", it: "Eliminazione…", de: "Wird gelöscht…" },
    lr_supprimee: { fr: "Supprimée, remise à suivre", en: "Deleted, relisting next", es: "Eliminado, se vuelve a publicar", it: "Eliminato, ripubblicazione a seguire", de: "Gelöscht, wird neu eingestellt" },
    lr_depot: { fr: "Remise en ligne…", en: "Posting again…", es: "Publicando de nuevo…", it: "Ripubblicazione…", de: "Wird neu eingestellt…" },
    lr_fait: { fr: "Republiée, même N°", en: "Relisted, same No.", es: "Republicado, mismo N.º", it: "Ripubblicato, stesso N.", de: "Neu eingestellt, gleiche Nr." },
    lr_incertain: { fr: "Pas sûr : regarde sur Leboncoin", en: "Not sure: check on Leboncoin", es: "No es seguro: mira en Leboncoin", it: "Non sicuro: controlla su Leboncoin", de: "Unsicher: auf Leboncoin prüfen" },
    lr_a_remettre: { fr: "Supprimée, pas encore remise", en: "Deleted, not relisted yet", es: "Eliminado, aún no publicado", it: "Eliminato, non ancora ripubblicato", de: "Gelöscht, noch nicht neu eingestellt" },
    lr_refuse: { fr: "Rien n’est parti", en: "Nothing was sent", es: "No se envió nada", it: "Non è partito nulla", de: "Nichts wurde gesendet" },
    lr_remettre: { fr: "Remettre en ligne", en: "Post again", es: "Volver a publicar", it: "Ripubblica", de: "Neu einstellen" },
    lr_compteur: { fr: "{f} / {n} republiées", en: "{f} / {n} relisted", es: "{f} / {n} republicados", it: "{f} / {n} ripubblicati", de: "{f} / {n} neu eingestellt" },
    lr_prochaine: { fr: "Prochaine vers {h}", en: "Next around {h}", es: "Siguiente hacia las {h}", it: "Prossimo verso le {h}", de: "Nächstes gegen {h}" },
    lr_coupe_1: { fr: "Coupé : 1 pas encore faite", en: "Stopped: 1 not done yet", es: "Cortado: 1 aún sin hacer", it: "Interrotto: 1 non ancora fatto", de: "Unterbrochen: 1 noch offen" },
    lr_court: { fr: "Supprimée puis remise, même N°.", en: "Deleted then relisted, same No.", es: "Borrada y vuelta a publicar, mismo N.º", it: "Eliminata e ripubblicata, stesso N.", de: "Gelöscht, neu eingestellt, gleiche Nr." },
    lr_photos_vrm: { fr: "Photos retouchées dans VRM.", en: "Photos edited in VRM.", es: "Fotos retocadas en VRM.", it: "Foto ritoccate in VRM.", de: "Fotos in VRM bearbeitet." },   // `repubretoucheslbc` (21 déc.)
    lr_coupe: { fr: "Coupé : {n} pas encore faites", en: "Stopped: {n} not done yet", es: "Cortado: {n} aún sin hacer", it: "Interrotto: {n} non ancora fatti", de: "Unterbrochen: {n} noch offen" },
    lr_reprendre: { fr: "Reprendre ({n})", en: "Resume ({n})", es: "Reanudar ({n})", it: "Riprendi ({n})", de: "Fortsetzen ({n})" },
    lr_question: { fr: "Leboncoin demande :", en: "Leboncoin asks:", es: "Leboncoin pide:", it: "Leboncoin chiede:", de: "Leboncoin fragt:" },
    lr_choisir: { fr: "Choisir…", en: "Choose…", es: "Elegir…", it: "Scegli…", de: "Auswählen…" },
    lr_repondre: { fr: "Répondre et republier", en: "Answer and relist", es: "Responder y republicar", it: "Rispondi e ripubblica", de: "Antworten und neu einstellen" },
    lr_espacement: { fr: "Temps entre deux, au hasard", en: "Time between two, random", es: "Tiempo entre dos, al azar", it: "Tempo tra due, a caso", de: "Zeit dazwischen, zufällig" },
    lr_esp_court: { fr: "15 à 40 s", en: "15 to 40 s", es: "15 a 40 s", it: "Da 15 a 40 s", de: "15 bis 40 s" },
    lr_esp_moyen: { fr: "1 à 3 min", en: "1 to 3 min", es: "1 a 3 min", it: "Da 1 a 3 min", de: "1 bis 3 Min." },
    lr_esp_long: { fr: "5 à 10 min", en: "5 to 10 min", es: "5 a 10 min", it: "Da 5 a 10 min", de: "5 bis 10 Min." },
    lr_ordre: { fr: "Dans l’ordre où tu les as cochées.", en: "In the order you ticked them.", es: "En el orden en que las marcaste.", it: "Nell’ordine in cui le hai spuntate.", de: "In der Reihenfolge deiner Auswahl." },
    rf_mode_auto: { fr: "Mode automatique", en: "Automatic mode", es: "Modo automático", it: "Modalità automatica", de: "Automatikmodus" },
    rf_mode_auto_note: { fr: "VRM écrit seul à qui met en favori, dans tes horaires et tes limites.", en: "VRM writes on its own to whoever favourites, within your hours and limits.", es: "VRM escribe solo a quien marca como favorito, en tus horarios y límites.", it: "VRM scrive da solo a chi mette nei preferiti, nei tuoi orari e limiti.", de: "VRM schreibt selbst an alle, die favorisieren – in deinen Zeiten und Grenzen." },
    rf_version: { fr: "Version {n}", en: "Version {n}", es: "Versión {n}", it: "Versione {n}", de: "Version {n}" },
    cb_titre: { fr: "Méthode de republication", en: "Relisting method", es: "Método de republicación", it: "Metodo di ripubblicazione", de: "Methode zum Neueinstellen" },
    cb_formulaire: { fr: "Par le formulaire de Vinted", en: "Through Vinted’s form", es: "Con el formulario de Vinted", it: "Con il modulo di Vinted", de: "Über das Vinted-Formular" },
    cb_formulaire_note: { fr: "VRM remplit le vrai formulaire dans un onglet vinted.fr en arrière-plan : photos, champs un par un, brouillon, suppression, mise en ligne. Environ 3 min par article. Vinted voit des clics faits par l’extension.", en: "VRM fills in the real form in a background vinted.fr tab: photos, fields one by one, draft, deletion, going live. About 3 min per item. Vinted sees clicks made by the extension.", es: "VRM rellena el formulario real en una pestaña de vinted.fr en segundo plano: fotos, campos uno a uno, borrador, eliminación, publicación. Unos 3 min por artículo. Vinted ve clics hechos por la extensión.", it: "VRM compila il vero modulo in una scheda vinted.fr in background: foto, campi uno per uno, bozza, eliminazione, pubblicazione. Circa 3 min per articolo. Vinted vede clic fatti dall’estensione.", de: "VRM füllt das echte Formular in einem vinted.fr-Tab im Hintergrund aus: Fotos, Felder einzeln, Entwurf, Löschen, Veröffentlichen. Etwa 3 Min. pro Artikel. Vinted sieht Klicks der Erweiterung." },
    cb_seule: { fr: "C’est la seule méthode : tout passe par la page de Vinted, aucune requête envoyée par VRM.", en: "It is the only method: everything goes through Vinted’s page, no request sent by VRM.", es: "Es el único método: todo pasa por la página de Vinted, VRM no envía ninguna petición.", it: "È l’unico metodo: tutto passa dalla pagina di Vinted, VRM non invia alcuna richiesta.", de: "Das ist die einzige Methode: alles läuft über die Vinted-Seite, VRM sendet keine Anfrage." },
    cb_directe_ignoree: { fr: "L’ancienne méthode « directe » enregistrée est ignorée : elle a été retirée.", en: "The saved former “direct” method is ignored: it has been removed.", es: "El antiguo método «directo» guardado se ignora: se ha retirado.", it: "Il vecchio metodo «diretto» salvato è ignorato: è stato rimosso.", de: "Die gespeicherte frühere „direkte“ Methode wird ignoriert: sie wurde entfernt." },
    cb_favoris_titre: { fr: "Messages aux favoris", en: "Messages to favourites", es: "Mensajes a favoritos", it: "Messaggi ai preferiti", de: "Nachrichten an Favoriten" },
    cb_sequence: { fr: "Message d’abord, puis l’offre", en: "Message first, then the offer", es: "Primero el mensaje, luego la oferta", it: "Prima il messaggio, poi l’offerta", de: "Erst die Nachricht, dann das Angebot" },
    cb_lot: { fr: "Message « lot » (la personne aime 2 articles ou plus de ce compte)", en: "“Bundle” message (the person likes 2 or more items of this account)", es: "Mensaje «lote» (la persona tiene 2 o más artículos de esta cuenta en favoritos)", it: "Messaggio «lotto» (la persona ha 2 o più articoli di questo account nei preferiti)", de: "„Bündel“-Nachricht (die Person mag 2 oder mehr Artikel dieses Kontos)" },
    cb_lot_note: { fr: "{username} = son pseudo. Envoyé une fois par personne, à la place du message choisi.", en: "{username} = their username. Sent once per person, instead of the chosen message.", es: "{username} = su usuario. Se envía una vez por persona, en lugar del mensaje elegido.", it: "{username} = il suo nome utente. Inviato una volta per persona, al posto del messaggio scelto.", de: "{username} = der Benutzername. Einmal pro Person gesendet, statt der gewählten Nachricht." },
    cb_offre: { fr: "Offre après le message : entre {a} et {b} s", en: "Offer after the message: between {a} and {b} s", es: "Oferta tras el mensaje: entre {a} y {b} s", it: "Offerta dopo il messaggio: tra {a} e {b} s", de: "Angebot nach der Nachricht: zwischen {a} und {b} s" },
    cb_offre_note: { fr: "Au prix de ta règle, jamais sous ton prix mini (sinon ta règle). Sans l’un ni l’autre, pas d’offre.", en: "At your rule’s price, never below your minimum price (otherwise your rule). With neither, no offer.", es: "Al precio de tu regla, nunca por debajo de tu precio mínimo (si no, tu regla). Sin ninguno, no hay oferta.", it: "Al prezzo della tua regola, mai sotto il tuo prezzo minimo (altrimenti la tua regola). Senza nessuno dei due, nessuna offerta.", de: "Zum Preis deiner Regel, nie unter deinem Mindestpreis (sonst deine Regel). Ohne beides kein Angebot." },
    cb_onglet: { fr: "VRM travaille dans un onglet vinted.fr en arrière-plan", en: "VRM is working in a background vinted.fr tab", es: "VRM trabaja en una pestaña de vinted.fr en segundo plano", it: "VRM lavora in una scheda vinted.fr in background", de: "VRM arbeitet in einem vinted.fr-Tab im Hintergrund" },
    cb_onglet_libre: { fr: "Onglet de travail de VRM (au repos)", en: "VRM’s work tab (idle)", es: "Pestaña de trabajo de VRM (en reposo)", it: "Scheda di lavoro di VRM (a riposo)", de: "Arbeits-Tab von VRM (in Ruhe)" },
    cb_voir: { fr: "Voir l’onglet", en: "Show the tab", es: "Ver la pestaña", it: "Mostra la scheda", de: "Tab anzeigen" },
    // 5.427 : la ligne discrète de l'onglet de travail (le texte complet reste en info-bulle et pour le lecteur d'écran).
    cb_onglet_court: { fr: "Onglet de travail actif", en: "Work tab active", es: "Pestaña de trabajo activa", it: "Scheda di lavoro attiva", de: "Arbeits-Tab aktiv" },
    cb_onglet_libre_court: { fr: "Onglet de travail au repos", en: "Work tab idle", es: "Pestaña de trabajo en reposo", it: "Scheda di lavoro a riposo", de: "Arbeits-Tab im Ruhezustand" },
    cb_voir_court: { fr: "Voir", en: "Show", es: "Ver", it: "Mostra", de: "Anzeigen" },
    // 5.478 (Julien, 1er déc. : panneau refait) : Paramètres sans texte inutile, le hasard dit comme tel, l'entrée de l'IA.
    pr7_titre: { fr: "Republication", en: "Relisting", es: "Republicación", it: "Ripubblicazione", de: "Neu einstellen" },
    pr7_ligne: { fr: "Tout passe par la page de Vinted.", en: "Everything goes through Vinted’s page.", es: "Todo pasa por la página de Vinted.", it: "Tutto passa dalla pagina di Vinted.", de: "Alles läuft über die Vinted-Seite." },
    cb_lot_court: { fr: "Message « lot »", en: "“Bundle” message", es: "Mensaje «lote»", it: "Messaggio «lotto»", de: "„Paket“-Nachricht" },
    cb_offre_hasard: { fr: "Offre après le message : {a}–{b} s, au hasard", en: "Offer after the message: {a}–{b} s, at random", es: "Oferta tras el mensaje: {a}–{b} s, al azar", it: "Offerta dopo il messaggio: {a}–{b} s, a caso", de: "Angebot nach der Nachricht: {a}–{b} s, zufällig" },
    cd_pause_hasard: { fr: "Pause entre deux messages : {a}–{b} s, au hasard", en: "Pause between two messages: {a}–{b} s, at random", es: "Pausa entre dos mensajes: {a}–{b} s, al azar", it: "Pausa tra due messaggi: {a}–{b} s, a caso", de: "Pause zwischen zwei Nachrichten: {a}–{b} s, zufällig" },
    hz_tot: { fr: "Au plus tôt", en: "Earliest", es: "Lo antes", it: "Al più presto", de: "Frühestens" },
    hz_tard: { fr: "Au plus tard", en: "Latest", es: "Lo más tarde", it: "Al più tardi", de: "Spätestens" },
    dep7_depose: { fr: "Déposé · {t}, {j}", en: "Dropped off · {t}, {j}", es: "Depositado · {t}, {j}", it: "Consegnato · {t}, {j}", de: "Abgegeben · {t}, {j}" },
    dep7_court: { fr: "Déposé", en: "Dropped off", es: "Depositado", it: "Consegnato", de: "Abgegeben" },
    dep7_transporteur: { fr: "le transporteur", en: "the carrier", es: "el transportista", it: "il corriere", de: "der Versanddienst" },
    cpt7_titre: { fr: "Choisir un compte", en: "Choose an account", es: "Elegir una cuenta", it: "Scegli un account", de: "Konto wählen" },
    cpt7_ici: { fr: "Connecté ici · tu peux agir", en: "Signed in here · you can act", es: "Conectada aquí · puedes actuar", it: "Connesso qui · puoi agire", de: "Hier angemeldet · du kannst handeln" },
    cpt9_titre: { fr: "Mes comptes", en: "My accounts", es: "Mis cuentas", it: "I miei account", de: "Meine Konten" },
    cpt9_ici: { fr: "Connecté ici", en: "Signed in here", es: "Conectada aquí", it: "Connesso qui", de: "Hier angemeldet" },
    cpt7_lecture: { fr: "Lecture seule", en: "Read only", es: "Solo lectura", it: "Sola lettura", de: "Nur lesen" },
    cpt7_lecture_court: { fr: "Lecture seule", en: "Read only", es: "Solo lectura", it: "Sola lettura", de: "Nur lesen" },
    cpt7_bandeau: { fr: "Lecture seule · ouvre ce compte pour agir", en: "Read only · open this account to act", es: "Solo lectura · abre esta cuenta para actuar", it: "Sola lettura · apri questo account per agire", de: "Nur lesen · öffne dieses Konto, um zu handeln" },
    cpt7_ouvrir: { fr: "Ouvrir ce compte", en: "Open this account", es: "Abrir esta cuenta", it: "Apri questo account", de: "Dieses Konto öffnen" },
    cpt7_retour: { fr: "Revenir au compte d’ici", en: "Back to this tab’s account", es: "Volver a la cuenta de aquí", it: "Torna all’account di qui", de: "Zurück zum Konto hier" },
    cpt7_voir_vrm: { fr: "Voir ses annonces et ventes", en: "See its listings and sales", es: "Ver sus anuncios y ventas", it: "Vedi annunci e vendite", de: "Anzeigen und Verkäufe ansehen" },
    cpt7_voir_vrm_note: { fr: "Dans VRM, tous les sites ensemble.", en: "In VRM, all sites together.", es: "En VRM, todos los sitios juntos.", it: "In VRM, tutti i siti insieme.", de: "In VRM, alle Seiten zusammen." },
    cpt7_pas_su: { fr: "tes comptes n’ont pas pu être lus.", en: "your accounts couldn’t be read.", es: "no se pudieron leer tus cuentas.", it: "impossibile leggere i tuoi account.", de: "deine Konten konnten nicht gelesen werden." },
    cpt7_pas_lu: { fr: "ce compte n’a pas encore été lu par l’extension.", en: "this account hasn’t been read by the extension yet.", es: "la extensión aún no ha leído esta cuenta.", it: "l’estensione non ha ancora letto questo account.", de: "dieses Konto wurde von der Erweiterung noch nicht gelesen." },
    ov7_titre: { fr: "Faire une offre", en: "Make an offer", es: "Hacer una oferta", it: "Fai un’offerta", de: "Angebot machen" },
    ov7_ton_prix: { fr: "Ton offre", en: "Your offer", es: "Tu oferta", it: "La tua offerta", de: "Dein Angebot" },
    ov7_prix_article: { fr: "Prix de l’article : {p}", en: "Item price: {p}", es: "Precio del artículo: {p}", it: "Prezzo dell’articolo: {p}", de: "Artikelpreis: {p}" },
    au7_on: { fr: "Activé : VRM écrit seul, dans tes limites.", en: "On: VRM writes on its own, within your caps.", es: "Activado: VRM escribe solo, dentro de tus límites.", it: "Attivo: VRM scrive da solo, nei tuoi limiti.", de: "An: VRM schreibt selbst, in deinen Limits." },
    au7_off: { fr: "Désactivé : rien ne part tout seul.", en: "Off: nothing is sent on its own.", es: "Desactivado: no sale nada solo.", it: "Disattivo: non parte nulla da solo.", de: "Aus: Nichts geht von selbst raus." },
    au7_reglages: { fr: "Réglages", en: "Settings", es: "Ajustes", it: "Impostazioni", de: "Einstellungen" },
    au7_rythme_hasard: { fr: "Entre {a} s et {b} s, au hasard", en: "Between {a} s and {b} s, at random", es: "Entre {a} s y {b} s, al azar", it: "Tra {a} s e {b} s, a caso", de: "Zwischen {a} s und {b} s, zufällig" },
    au7_rythme_prudent: { fr: "Entre 2 et 4 min, au hasard", en: "Between 2 and 4 min, at random", es: "Entre 2 y 4 min, al azar", it: "Tra 2 e 4 min, a caso", de: "Zwischen 2 und 4 Min., zufällig" },
    au7_normal: { fr: "Normal", en: "Normal", es: "Normal", it: "Normale", de: "Normal" },
    au7_prudent: { fr: "Prudent", en: "Careful", es: "Prudente", it: "Prudente", de: "Vorsichtig" },
    au7_heure: { fr: "Au plus par heure", en: "At most per hour", es: "Como máximo por hora", it: "Al massimo all’ora", de: "Höchstens pro Stunde" },
    au7_jour: { fr: "Au plus par jour", en: "At most per day", es: "Como máximo por día", it: "Al massimo al giorno", de: "Höchstens pro Tag" },
    au7_taux: { fr: "−{t} %", en: "−{t}%", es: "−{t} %", it: "−{t}%", de: "−{t} %" },
    au7_versions: { fr: "{n} versions", en: "{n} versions", es: "{n} versiones", it: "{n} versioni", de: "{n} Versionen" },
    au7_version_une: { fr: "1 version", en: "1 version", es: "1 versión", it: "1 versione", de: "1 Version" },
    au7_version_zero: { fr: "Aucune version", en: "No version", es: "Ninguna versión", it: "Nessuna versione", de: "Keine Version" },
    au7_hasard_pq: { fr: "Le temps entre deux messages est tiré au hasard dans la fourchette, jamais deux fois le même : il n’y a pas d’intervalle fixe.", en: "The time between two messages is drawn at random within the range, never the same twice: there is no fixed interval.", es: "El tiempo entre dos mensajes se elige al azar dentro del rango, nunca dos veces igual: no hay intervalo fijo.", it: "Il tempo tra due messaggi è estratto a caso nell’intervallo, mai due volte uguale: non c’è un intervallo fisso.", de: "Die Zeit zwischen zwei Nachrichten wird zufällig im Bereich gewählt, nie zweimal gleich: Es gibt kein festes Intervall." },
    ia_titre: { fr: "Messages écrits par l’IA", en: "Messages written by AI", es: "Mensajes escritos por la IA", it: "Messaggi scritti dall’IA", de: "Von der KI geschriebene Nachrichten" },
    ia_note: { fr: "Se règle dans VRM.", en: "Set in VRM.", es: "Se ajusta en VRM.", it: "Si regola in VRM.", de: "Wird in VRM eingestellt." },
    ia_ouvrir: { fr: "Ouvrir dans VRM", en: "Open in VRM", es: "Abrir en VRM", it: "Apri in VRM", de: "In VRM öffnen" },
    ia_pourquoi: { fr: "La clé se colle dans VRM et reste chez VRM : l’extension ne la voit jamais. Sans clé, tes versions écrites à la main partent comme avant.", en: "The key is pasted in VRM and stays there: the extension never sees it. Without a key, your hand-written versions are sent as before.", es: "La clave se pega en VRM y se queda allí: la extensión nunca la ve. Sin clave, tus versiones escritas a mano salen como antes.", it: "La chiave si incolla in VRM e resta lì: l’estensione non la vede mai. Senza chiave, le tue versioni scritte a mano partono come prima.", de: "Der Schlüssel wird in VRM eingefügt und bleibt dort: Die Erweiterung sieht ihn nie. Ohne Schlüssel gehen deine selbst geschriebenen Versionen wie bisher raus." },
    // 5.427 : le titre des feuilles du bas (poignée, titre et × sur une ligne).
    fe6_confirmer: { fr: "Message aux favoris", en: "Message to likers", es: "Mensaje a los favoritos", it: "Messaggio ai preferiti", de: "Nachricht an Favoriten" },
    fe6_auto: { fr: "Envoi automatique", en: "Automatic sending", es: "Envío automático", it: "Invio automatico", de: "Automatischer Versand" },
    fe6_stats: { fr: "Statistiques", en: "Statistics", es: "Estadísticas", it: "Statistiche", de: "Statistiken" },
    // 5.420 : bordereaux en un PDF, mode vacances, santé des comptes, parcours en étapes, ventes obtenues.
    imp_un_pdf_en_cours: { fr: "Assemblage de {n} bordereaux en un PDF…", en: "Combining {n} labels into one PDF…", es: "Uniendo {n} etiquetas en un PDF…", it: "Unione di {n} etichette in un PDF…", de: "{n} Etiketten werden zu einem PDF zusammengefügt…" },
    imp_un_pdf: { fr: "Un PDF de {n} bordereaux ({p} pages) ouvert dans un onglet : imprime-le de là.", en: "One PDF with {n} labels ({p} pages) opened in a tab: print it from there.", es: "Un PDF con {n} etiquetas ({p} páginas) abierto en una pestaña: imprímelo desde allí.", it: "Un PDF con {n} etichette ({p} pagine) aperto in una scheda: stampalo da lì.", de: "Ein PDF mit {n} Etiketten ({p} Seiten) in einem Tab geöffnet: von dort drucken." },
    imp_un_pdf_telecharge: { fr: "Un PDF de {n} bordereaux ({p} pages) téléchargé : ouvre-le pour l’imprimer.", en: "One PDF with {n} labels ({p} pages) downloaded: open it to print.", es: "Un PDF con {n} etiquetas ({p} páginas) descargado: ábrelo para imprimir.", it: "Un PDF con {n} etichette ({p} pagine) scaricato: aprilo per stampare.", de: "Ein PDF mit {n} Etiketten ({p} Seiten) heruntergeladen: zum Drucken öffnen." },
    imp_illisibles: { fr: "{n} bordereau(x) illisible(s) gardé(s) à part, ouvert(s) seul(s).", en: "{n} unreadable label(s) kept apart, opened on their own.", es: "{n} etiqueta(s) ilegible(s) aparte, abierta(s) sola(s).", it: "{n} etichetta/e illeggibile/i tenuta/e a parte, aperta/e da sola/e.", de: "{n} unlesbare(s) Etikett(en) separat geöffnet." },
    imp_un_pdf_absent: { fr: "Ce navigateur n’a pas pu assembler un seul PDF : les bordereaux sont ouverts un par un.", en: "This browser couldn’t make a single PDF: labels are opened one by one.", es: "Este navegador no pudo crear un solo PDF: las etiquetas se abren una a una.", it: "Questo browser non ha potuto creare un solo PDF: le etichette si aprono una per una.", de: "Dieser Browser konnte kein einzelnes PDF erstellen: Etiketten werden einzeln geöffnet." },
    va_titre: { fr: "Mode vacances", en: "Holiday mode", es: "Modo vacaciones", it: "Modalità vacanza", de: "Urlaubsmodus" },
    va_etat: { fr: "Ce compte", en: "This account", es: "Esta cuenta", it: "Questo account", de: "Dieses Konto" },
    va_note: { fr: "Lu sur ton profil Vinted. VRM touche l’interrupteur des réglages de Vinted dans l’onglet de travail.", en: "Read from your Vinted profile. VRM taps the switch in Vinted’s settings in the work tab.", es: "Leído en tu perfil de Vinted. VRM pulsa el interruptor de los ajustes de Vinted en la pestaña de trabajo.", it: "Letto dal tuo profilo Vinted. VRM tocca l’interruttore nelle impostazioni di Vinted nella scheda di lavoro.", de: "Aus deinem Vinted-Profil gelesen. VRM tippt den Schalter in den Vinted-Einstellungen im Arbeits-Tab." },
    va_on: { fr: "En vacances", en: "On holiday", es: "De vacaciones", it: "In vacanza", de: "Im Urlaub" },
    va_off: { fr: "Ouvert", en: "Open", es: "Abierta", it: "Aperto", de: "Geöffnet" },
    va_mettre: { fr: "Mettre en vacances", en: "Turn on holiday mode", es: "Activar vacaciones", it: "Attiva vacanza", de: "Urlaubsmodus an" },
    va_rouvrir: { fr: "Rouvrir le compte", en: "Reopen the account", es: "Reabrir la cuenta", it: "Riapri l’account", de: "Konto wieder öffnen" },
    va_q_on: { fr: "Mettre ce compte en vacances ? Tes annonces seront cachées tant que le mode est actif.", en: "Put this account on holiday? Your listings stay hidden while it is on.", es: "¿Poner esta cuenta de vacaciones? Tus anuncios quedan ocultos mientras esté activo.", it: "Mettere questo account in vacanza? I tuoi annunci restano nascosti finché è attivo.", de: "Dieses Konto in den Urlaub setzen? Deine Anzeigen bleiben verborgen, solange er aktiv ist." },
    va_q_off: { fr: "Rouvrir ce compte ? Tes annonces redeviennent visibles.", en: "Reopen this account? Your listings become visible again.", es: "¿Reabrir esta cuenta? Tus anuncios vuelven a verse.", it: "Riaprire questo account? I tuoi annunci tornano visibili.", de: "Dieses Konto wieder öffnen? Deine Anzeigen werden wieder sichtbar." },
    va_oui_on: { fr: "Oui, mettre en vacances", en: "Yes, turn on", es: "Sí, activar", it: "Sì, attiva", de: "Ja, einschalten" },
    va_oui_off: { fr: "Oui, rouvrir", en: "Yes, reopen", es: "Sí, reabrir", it: "Sì, riapri", de: "Ja, öffnen" },
    va_en_cours: { fr: "VRM ouvre les réglages de Vinted…", en: "VRM is opening Vinted’s settings…", es: "VRM abre los ajustes de Vinted…", it: "VRM apre le impostazioni di Vinted…", de: "VRM öffnet die Vinted-Einstellungen…" },
    va_deja: { fr: "Déjà dans cet état : rien n’a été touché.", en: "Already in this state: nothing was touched.", es: "Ya está así: no se ha tocado nada.", it: "Già in questo stato: non è stato toccato nulla.", de: "Bereits so: nichts wurde verändert." },
    va_fait_on: { fr: "Fait : Vinted montre le compte en vacances.", en: "Done: Vinted shows the account on holiday.", es: "Hecho: Vinted muestra la cuenta de vacaciones.", it: "Fatto: Vinted mostra l’account in vacanza.", de: "Erledigt: Vinted zeigt das Konto im Urlaub." },
    va_fait_off: { fr: "Fait : Vinted montre le compte ouvert.", en: "Done: Vinted shows the account open.", es: "Hecho: Vinted muestra la cuenta abierta.", it: "Fatto: Vinted mostra l’account aperto.", de: "Erledigt: Vinted zeigt das Konto geöffnet." },
    va_manque: { fr: "Vinted a changé sa page (élément « {m} » introuvable) : rien n’a été touché. Fais-le sur vinted.fr (Paramètres) une fois : VRM retiendra la page.", en: "Vinted changed its page (element “{m}” not found): nothing was touched. Do it once on vinted.fr (Settings): VRM will remember the page.", es: "Vinted cambió su página (elemento «{m}» no encontrado): no se tocó nada. Hazlo una vez en vinted.fr (Ajustes): VRM recordará la página.", it: "Vinted ha cambiato pagina (elemento «{m}» non trovato): nulla è stato toccato. Fallo una volta su vinted.fr (Impostazioni): VRM ricorderà la pagina.", de: "Vinted hat seine Seite geändert (Element „{m}“ nicht gefunden): nichts wurde verändert. Mach es einmal auf vinted.fr (Einstellungen): VRM merkt sich die Seite." },
    // 5.428 : courbe d’une annonce (cb_*), masquée par Vinted (md_*).
    cb_titre: { fr: "Vues et favoris", en: "Views and favourites", es: "Vistas y favoritos", it: "Visualizzazioni e preferiti", de: "Aufrufe und Favoriten" },
    cb_vues: { fr: "Vues", en: "Views", es: "Vistas", it: "Visualizzazioni", de: "Aufrufe" },
    cb_favoris: { fr: "Favoris", en: "Favourites", es: "Favoritos", it: "Preferiti", de: "Favoriten" },
    cb_pas_su: { fr: "— · la courbe n’a pas pu être lue.", en: "— · the curve couldn’t be read.", es: "— · no se pudo leer la curva.", it: "— · impossibile leggere la curva.", de: "— · Verlauf konnte nicht gelesen werden." },
    cb_vide: { fr: "— · aucun jour lu encore : la courbe se remplit à chaque lecture de ton dressing.", en: "— · no day read yet: it fills in each time your wardrobe is read.", es: "— · ningún día leído aún: se llena con cada lectura de tu armario.", it: "— · nessun giorno letto: si riempie a ogni lettura del tuo armadio.", de: "— · noch kein Tag gelesen: füllt sich bei jedem Lesen deines Kleiderschranks." },
    cb_pied: { fr: "{lus} jours lus sur {n} · ligne coupée = pas lu ce jour-là, rien n’est deviné.", en: "{lus} days read out of {n} · broken line = not read that day, nothing guessed.", es: "{lus} días leídos de {n} · línea cortada = no leído ese día, nada se adivina.", it: "{lus} giorni letti su {n} · linea interrotta = non letto quel giorno, niente è indovinato.", de: "{lus} von {n} Tagen gelesen · Lücke = an dem Tag nicht gelesen, nichts geraten." },
    cb_delta: { fr: "{d} depuis le {date}", en: "{d} since {date}", es: "{d} desde el {date}", it: "{d} dal {date}", de: "{d} seit {date}" },
    cb_jour: { fr: "{date} · {vues} vues · {fav} favoris", en: "{date} · {vues} views · {fav} favourites", es: "{date} · {vues} vistas · {fav} favoritos", it: "{date} · {vues} visualizzazioni · {fav} preferiti", de: "{date} · {vues} Aufrufe · {fav} Favoriten" },
    cb_pas_lu: { fr: "{date} · — pas lu", en: "{date} · — not read", es: "{date} · — no leído", it: "{date} · — non letto", de: "{date} · — nicht gelesen" },
    cb_r_p: { fr: "Prix baissé par VRM", en: "Price lowered by VRM", es: "Precio bajado por VRM", it: "Prezzo abbassato da VRM", de: "Preis von VRM gesenkt" },
    cb_r_q: { fr: "Prix changé", en: "Price changed", es: "Precio cambiado", it: "Prezzo cambiato", de: "Preis geändert" },
    cb_r_r: { fr: "Republiée", en: "Relisted", es: "Republicado", it: "Ripubblicato", de: "Neu eingestellt" },
    cb_r_m: { fr: "Masquée", en: "Hidden", es: "Ocultado", it: "Nascosto", de: "Verborgen" },
    cb_r_f: { fr: "Offre envoyée aux favoris", en: "Offer sent to favourites", es: "Oferta enviada a favoritos", it: "Offerta inviata ai preferiti", de: "Angebot an Favoriten gesendet" },
    md_titre: { fr: "Masquées par Vinted", en: "Hidden by Vinted", es: "Ocultados por Vinted", it: "Nascosti da Vinted", de: "Von Vinted verborgen" },
    md_masquee: { fr: "{a} masquée par Vinted", en: "{a} hidden by Vinted", es: "{a} ocultado por Vinted", it: "{a} nascosto da Vinted", de: "{a} von Vinted verborgen" },
    md_art_taille: { fr: "{t} taille {ta}", en: "{t} size {ta}", es: "{t} talla {ta}", it: "{t} taglia {ta}", de: "{t} Größe {ta}" },
    md_art_id: { fr: "L’annonce {id}", en: "Item {id}", es: "El anuncio {id}", it: "L’annuncio {id}", de: "Artikel {id}" },
    md_raison: { fr: "Raison : {r}", en: "Reason: {r}", es: "Motivo: {r}", it: "Motivo: {r}", de: "Grund: {r}" },
    md_sans_raison: { fr: "Vinted ne dit pas pourquoi", en: "Vinted doesn’t say why", es: "Vinted no dice por qué", it: "Vinted non dice perché", de: "Vinted sagt nicht, warum" },
    md_que_faire: { fr: "Que faire : {c}", en: "What to do: {c}", es: "Qué hacer: {c}", it: "Cosa fare: {c}", de: "Was tun: {c}" },
    md_prudence: { fr: "Si tu ne l’as pas masquée toi-même depuis ton téléphone.", en: "Unless you hid it yourself from your phone.", es: "Salvo que la ocultaras tú desde el móvil.", it: "A meno che tu non l’abbia nascosta dal telefono.", de: "Außer du hast ihn selbst am Handy verborgen." },
    md_ouvrir: { fr: "Ouvrir l’annonce", en: "Open the listing", es: "Abrir el anuncio", it: "Apri l’annuncio", de: "Artikel öffnen" },
    md_c_authenticite: { fr: "ajoute des photos de l’étiquette, de la boîte et de la preuve d’achat, puis réponds au message de Vinted.", en: "add photos of the label, box and proof of purchase, then answer Vinted’s message.", es: "añade fotos de la etiqueta, la caja y el ticket, y responde al mensaje de Vinted.", it: "aggiungi foto dell’etichetta, della scatola e della prova d’acquisto, poi rispondi a Vinted.", de: "füge Fotos von Etikett, Karton und Kaufbeleg hinzu und antworte Vinted." },
    md_c_photos: { fr: "remplace les photos signalées, puis enregistre l’annonce.", en: "replace the flagged photos, then save the listing.", es: "cambia las fotos señaladas y guarda el anuncio.", it: "sostituisci le foto segnalate, poi salva l’annuncio.", de: "ersetze die markierten Fotos und speichere den Artikel." },
    md_c_interdit: { fr: "lis le message de Vinted : cet article n’est peut-être pas autorisé.", en: "read Vinted’s message: this item may not be allowed.", es: "lee el mensaje de Vinted: quizá no se permite este artículo.", it: "leggi il messaggio di Vinted: forse l’articolo non è ammesso.", de: "lies die Nachricht von Vinted: der Artikel ist evtl. nicht erlaubt." },
    md_c_description: { fr: "corrige le titre, la marque ou la catégorie, puis enregistre l’annonce.", en: "fix the title, brand or category, then save the listing.", es: "corrige el título, la marca o la categoría y guarda el anuncio.", it: "correggi titolo, marca o categoria, poi salva l’annuncio.", de: "korrigiere Titel, Marke oder Kategorie und speichere." },
    md_c_autre: { fr: "ouvre l’annonce : Vinted y écrit ce qu’il attend.", en: "open the listing: Vinted says there what it expects.", es: "abre el anuncio: Vinted indica ahí lo que espera.", it: "apri l’annuncio: Vinted scrive lì cosa si aspetta.", de: "öffne den Artikel: Vinted schreibt dort, was nötig ist." },
    md_c_inconnu: { fr: "ouvre l’annonce et tes messages Vinted.", en: "open the listing and your Vinted messages.", es: "abre el anuncio y tus mensajes de Vinted.", it: "apri l’annuncio e i tuoi messaggi Vinted.", de: "öffne den Artikel und deine Vinted-Nachrichten." },
    sa_titre: { fr: "Santé", en: "Health", es: "Salud", it: "Salute", de: "Zustand" },
    sa_lecture: { fr: "Lecture…", en: "Reading…", es: "Leyendo…", it: "Lettura…", de: "Wird gelesen…" },
    sa_pas_su: { fr: "pas su : état des comptes pas lu.", en: "unknown: account state not read.", es: "desconocido: estado de las cuentas no leído.", it: "non noto: stato degli account non letto.", de: "unbekannt: Kontostatus nicht gelesen." },
    sa_aucun: { fr: "Aucun compte Vinted relié dans ce navigateur.", en: "No Vinted account linked in this browser.", es: "Ninguna cuenta de Vinted vinculada en este navegador.", it: "Nessun account Vinted collegato in questo browser.", de: "Kein Vinted-Konto in diesem Browser verbunden." },
    sa_ici: { fr: "· ouvert ici", en: "· open here", es: "· abierta aquí", it: "· aperto qui", de: "· hier geöffnet" },
    sa_e_bon: { fr: "Bon", en: "Good", es: "Bien", it: "Buono", de: "Gut" },
    sa_e_attention: { fr: "Attention", en: "Caution", es: "Atención", it: "Attenzione", de: "Achtung" },
    sa_e_pause: { fr: "Pause", en: "Paused", es: "Pausa", it: "Pausa", de: "Pause" },
    sa_e_passu: { fr: "—", en: "—", es: "—", it: "—", de: "—" },
    sa_r_bon: { fr: "Rien à signaler.", en: "Nothing to report.", es: "Nada que señalar.", it: "Niente da segnalare.", de: "Nichts zu melden." },
    sa_r_passu: { fr: "Le compteur d’actions n’a pas pu être lu.", en: "The action counter couldn’t be read.", es: "No se pudo leer el contador de acciones.", it: "Il contatore delle azioni non è stato letto.", de: "Der Aktionszähler konnte nicht gelesen werden." },
    // 5.802 (<compte-bloque-discret-regle>) la marque discrète d'un compte bloqué, seulement sur sa ligne de « Mes comptes ».
    // 5.802 (`gestesite`) l'offre rangée sur un autre site : revenir sur Vinted (aucun autre site nommé).
    st8_titre: { fr: "Site de ton offre", en: "Your plan's site", es: "Sitio de tu oferta", it: "Sito della tua offerta", de: "Seite deines Angebots" },
    st8_dit: { fr: "Ton offre est sur un autre site.", en: "Your plan is on another site.", es: "Tu oferta está en otro sitio.", it: "La tua offerta è su un altro sito.", de: "Dein Angebot gilt für eine andere Seite." },
    st8_passer: { fr: "Passer sur Vinted", en: "Switch to Vinted", es: "Pasar a Vinted", it: "Passa a Vinted", de: "Zu Vinted wechseln" },
    st8_conf_q: { fr: "Passer ton offre sur Vinted ?", en: "Switch your plan to Vinted?", es: "¿Pasar tu oferta a Vinted?", it: "Passare la tua offerta a Vinted?", de: "Dein Angebot auf Vinted umstellen?" },
    st8_conf_note: { fr: "Effet immédiat. Un changement tous les 30 jours.", en: "Takes effect now. One change every 30 days.", es: "Efecto inmediato. Un cambio cada 30 días.", it: "Effetto immediato. Un cambio ogni 30 giorni.", de: "Sofort wirksam. Ein Wechsel alle 30 Tage." },
    st8_non: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    st8_ok: { fr: "C’est fait : ton offre est sur Vinted.", en: "Done: your plan is on Vinted.", es: "Hecho: tu oferta está en Vinted.", it: "Fatto: la tua offerta è su Vinted.", de: "Erledigt: dein Angebot gilt für Vinted." },
    st8_trop_tot: { fr: "Prochain changement possible le {d}.", en: "Next change possible on {d}.", es: "Próximo cambio posible el {d}.", it: "Prossimo cambio possibile il {d}.", de: "Nächster Wechsel möglich am {d}." },
    // 5.802 (<num-tuile-regle>) l'emplacement du N° sur chaque tuile : le toucher ouvre la fiche dans VRM.
    nt_modifier: { fr: "N° {n} : le modifier dans VRM", en: "No. {n}: change it in VRM", es: "N.º {n}: cambiarlo en VRM", it: "N. {n}: modificalo in VRM", de: "Nr. {n}: in VRM ändern" },
    nt_poser: { fr: "Pas encore de N° : le poser dans VRM", en: "No number yet: set it in VRM", es: "Aún sin N.º: ponerlo en VRM", it: "Ancora nessun N.: impostalo in VRM", de: "Noch keine Nr.: in VRM festlegen" },
    rp19_reparation: { fr: "Lecture en réparation…", en: "Reading being repaired…", es: "Lectura en reparación…", it: "Lettura in riparazione…", de: "Lesen wird repariert…" },
    // (26 déc.) « Publier » (photos en vrac), le formulaire d'une annonce, « Parrainage », réécrire à la republication.
    v6_publier: { fr: "Publier", en: "Publish", es: "Publicar", it: "Pubblica", de: "Veröffentlichen" },
    pg9_activite: { fr: "Activité", en: "Activity", es: "Actividad", it: "Attività", de: "Aktivität" },
    pg9_emails: { fr: "E-mails", en: "Emails", es: "Correos", it: "E-mail", de: "E-Mails" },
    pg9_republier: { fr: "Republier", en: "Relist", es: "Volver a publicar", it: "Ripubblica", de: "Neu einstellen" },
    pg9_bordereaux: { fr: "Bordereaux", en: "Labels", es: "Etiquetas", it: "Etichette", de: "Versandetiketten" },
    pg9_retirer: { fr: "Colis à retirer", en: "Parcels to collect", es: "Paquetes por recoger", it: "Pacchi da ritirare", de: "Pakete abholen" },
    pg9_gestion: { fr: "Gestion", en: "Management", es: "Gestión", it: "Gestione", de: "Verwaltung" },
    pg9_statistiques: { fr: "Statistiques", en: "Statistics", es: "Estadísticas", it: "Statistiche", de: "Statistik" },
    pg9_comptabilite: { fr: "Comptabilité", en: "Accounting", es: "Contabilidad", it: "Contabilità", de: "Buchhaltung" },
    pg9_stock: { fr: "Stock", en: "Stock", es: "Stock", it: "Magazzino", de: "Bestand" },
    pg9_compte: { fr: "Compte", en: "Account", es: "Cuenta", it: "Account", de: "Konto" },
    pg9_moncompte: { fr: "Mon compte", en: "My account", es: "Mi cuenta", it: "Il mio account", de: "Mein Konto" },
    pg9_abonnement: { fr: "Abonnement", en: "Subscription", es: "Suscripción", it: "Abbonamento", de: "Abo" },
    pg9_ia_n: { fr: "{n} annonces écrites par l’IA par mois", en: "{n} AI-written listings a month", es: "{n} anuncios escritos por la IA al mes", it: "{n} annunci scritti dall’IA al mese", de: "{n} KI-geschriebene Anzeigen im Monat" },
    pg9_places: { fr: "Places de comptes restantes", en: "Account slots left", es: "Plazas de cuentas libres", it: "Posti account rimasti", de: "Freie Kontoplätze" },
    pg9_ext: { fr: "Extension et e-mails", en: "Extension and emails", es: "Extensión y correos", it: "Estensione ed e-mail", de: "Erweiterung und E-Mails" },
    pg9_version: { fr: "Version de l’extension", en: "Extension version", es: "Versión de la extensión", it: "Versione dell’estensione", de: "Version der Erweiterung" },
    pg9_mail_dernier: { fr: "Reliés, dernier reçu le {d}", en: "Linked, last received on {d}", es: "Vinculados, último recibido el {d}", it: "Collegate, ultima ricevuta il {d}", de: "Verbunden, zuletzt empfangen am {d}" },
    pg9_mail_aucun: { fr: "Aucun e-mail reçu pour l’instant", en: "No email received yet", es: "Ningún correo recibido por ahora", it: "Nessuna e-mail ricevuta per ora", de: "Noch keine E-Mail empfangen" },
    cl9_nom: { fr: "Cloud", en: "Cloud", es: "Nube", it: "Cloud", de: "Cloud" },
    cl9_chercher: { fr: "Rechercher une annonce gardée", en: "Search a saved listing", es: "Buscar un anuncio guardado", it: "Cerca un annuncio salvato", de: "Gespeicherte Anzeige suchen" },
    cl9_f_tout: { fr: "Tout", en: "All", es: "Todo", it: "Tutto", de: "Alle" },
    cl9_f_enligne: { fr: "En ligne", en: "Online", es: "En línea", it: "Online", de: "Online" },
    cl9_f_remettre: { fr: "Plus en ligne", en: "No longer online", es: "Ya no en línea", it: "Non più online", de: "Nicht mehr online" },
    cl9_tout: { fr: "Tout sauvegarder", en: "Save all", es: "Guardar todo", it: "Salva tutto", de: "Alles sichern" },
    cl9_en_cours: { fr: "Sauvegarde…", en: "Saving…", es: "Guardando…", it: "Salvataggio…", de: "Wird gesichert…" },
    cl9_tout_ok: { fr: "{n} annonces gardées.", en: "{n} listings saved.", es: "{n} anuncios guardados.", it: "{n} annunci salvati.", de: "{n} Anzeigen gesichert." },
    cl9_remettre: { fr: "Remettre en vente", en: "Put back on sale", es: "Volver a poner en venta", it: "Rimetti in vendita", de: "Wieder verkaufen" },
    cl9_main: { fr: "Recréer l’annonce", en: "Recreate the listing", es: "Recrear el anuncio", it: "Ricrea l’annuncio", de: "Anzeige neu erstellen" },
    cl9_conf_q: { fr: "Remettre cette annonce en vente ?", en: "Put this listing back on sale?", es: "¿Volver a poner este anuncio en venta?", it: "Rimettere in vendita questo annuncio?", de: "Diese Anzeige wieder verkaufen?" },
    cl9_conf_dit: { fr: "Elle a été vendue : remets-la seulement si l’article est chez toi. L’ancienne annonce n’est pas supprimée.", en: "It was sold: only put it back if you have the item. The old listing isn’t deleted.", es: "Se vendió: vuelve a ponerlo solo si tienes el artículo. El anuncio antiguo no se elimina.", it: "È stato venduto: rimettilo solo se hai l’articolo. Il vecchio annuncio non viene eliminato.", de: "Sie wurde verkauft: nur wieder einstellen, wenn du den Artikel hast. Die alte Anzeige wird nicht gelöscht." },
    cl9_remise: { fr: "C’est en ligne.", en: "It’s online.", es: "Ya está en línea.", it: "È online.", de: "Sie ist online." },
    cl9_partie: { fr: "C’est parti : suis-la dans Activité.", en: "Started: follow it in Activity.", es: "En marcha: síguelo en Actividad.", it: "Avviato: seguilo in Attività.", de: "Gestartet: verfolge es unter Aktivität." },
    cl9_pas_su: { fr: "VRM n’a pas pu lire le Cloud.", en: "VRM couldn’t read the Cloud.", es: "VRM no pudo leer la nube.", it: "VRM non ha potuto leggere il Cloud.", de: "VRM konnte die Cloud nicht lesen." },
    cl9_etat_pas_su: { fr: "Tes annonces ne sont pas lues en entier : ouvre ton dressing Vinted pour savoir ce qui est en ligne.", en: "Your listings aren’t fully read: open your Vinted wardrobe to see what’s online.", es: "Tus anuncios no están leídos del todo: abre tu armario de Vinted para saber qué está en línea.", it: "I tuoi annunci non sono letti per intero: apri il tuo armadio Vinted per sapere cosa è online.", de: "Deine Anzeigen sind nicht ganz gelesen: Öffne deinen Vinted-Kleiderschrank, um zu sehen, was online ist." },
    cl9_sans_texte: { fr: "Pas de description gardée.", en: "No description saved.", es: "Sin descripción guardada.", it: "Nessuna descrizione salvata.", de: "Keine Beschreibung gesichert." },
    cl9_photo: { fr: "{n} photo", en: "{n} photo", es: "{n} foto", it: "{n} foto", de: "{n} Foto" },
    cl9_photos: { fr: "{n} photos", en: "{n} photos", es: "{n} fotos", it: "{n} foto", de: "{n} Fotos" },
    cl9_plus: { fr: "Voir {n} de plus", en: "Show {n} more", es: "Ver {n} más", it: "Mostra altri {n}", de: "{n} weitere" },
    cl9_vide: { fr: "Aucune annonce gardée : touche « Tout sauvegarder ».", en: "No saved listing: tap “Save all”.", es: "Ningún anuncio guardado: toca «Guardar todo».", it: "Nessun annuncio salvato: tocca «Salva tutto».", de: "Keine gesicherte Anzeige: tippe auf „Alles sichern“." },
    cl9_e_enligne: { fr: "En ligne", en: "Online", es: "En línea", it: "Online", de: "Online" },
    cl9_e_vendue: { fr: "Vendue", en: "Sold", es: "Vendido", it: "Venduto", de: "Verkauft" },
    cl9_e_revenue: { fr: "Revenue chez toi", en: "Back with you", es: "De vuelta contigo", it: "Tornato da te", de: "Zurück bei dir" },
    cl9_e_absente: { fr: "Plus en ligne", en: "No longer online", es: "Ya no en línea", it: "Non più online", de: "Nicht mehr online" },
    cl9_e_republiee: { fr: "Republiée", en: "Relisted", es: "Republicado", it: "Ripubblicato", de: "Neu eingestellt" },
    cl9_e_passu: { fr: "—", en: "—", es: "—", it: "—", de: "—" },
    ann9_creer: { fr: "Créer une annonce", en: "Create a listing", es: "Crear un anuncio", it: "Crea un annuncio", de: "Anzeige erstellen" },
    ann9_cocher: { fr: "{a} : coche d’abord un ou plusieurs articles.", en: "{a}: tick one or more items first.", es: "{a}: marca antes uno o varios artículos.", it: "{a}: prima spunta uno o più articoli.", de: "{a}: Kreuze zuerst einen oder mehrere Artikel an." },
    a_cloud9: { fr: "Sauvegarder dans le Cloud", en: "Save to the Cloud", es: "Guardar en la nube", it: "Salva nel Cloud", de: "In der Cloud sichern" },
    ve9_num_auto: { fr: "N° VRM automatique", en: "Automatic VRM no.", es: "N.º VRM automático", it: "N. VRM automatico", de: "Automatische VRM-Nr." },
    ve9_achats: { fr: "Achats reliés", en: "Linked purchases", es: "Compras vinculadas", it: "Acquisti collegati", de: "Verknüpfte Käufe" },
    ve9_benefice: { fr: "Bénéfice", en: "Profit", es: "Beneficio", it: "Utile", de: "Gewinn" },
    ve9_historique: { fr: "Historique de l’acheteur", en: "Buyer history", es: "Historial del comprador", it: "Cronologia dell’acquirente", de: "Käuferverlauf" },
    pg9_s_achats: { fr: "Achats : chaque achat relié à sa vente", en: "Purchases: each one linked to its sale", es: "Compras: cada una vinculada a su venta", it: "Acquisti: ognuno collegato alla sua vendita", de: "Käufe: jeder mit seinem Verkauf verknüpft" },
    pg9_s_historique: { fr: "Acheteurs : tout ce qu’ils t’ont déjà acheté", en: "Buyers: everything they’ve already bought from you", es: "Compradores: todo lo que ya te compraron", it: "Acquirenti: tutto ciò che hanno già comprato da te", de: "Käufer: alles, was sie schon bei dir gekauft haben" },
    pg9_s_reecriture: { fr: "Republier : l’IA réécrit le titre et le texte", en: "Relist: AI rewrites the title and text", es: "Republicar: la IA reescribe el título y el texto", it: "Ripubblica: l’IA riscrive titolo e testo", de: "Neu einstellen: KI schreibt Titel und Text neu" },
    cl9_photos_lit: { fr: "Photos…", en: "Photos…", es: "Fotos…", it: "Foto…", de: "Fotos…" },
    cl9_recreer_ko: { fr: "Les photos n’ont pas pu être reprises : rien n’a été créé.", en: "The photos couldn’t be retrieved: nothing was created.", es: "No se pudieron recuperar las fotos: no se creó nada.", it: "Impossibile recuperare le foto: non è stato creato nulla.", de: "Die Fotos konnten nicht geladen werden: nichts wurde erstellt." },
    ve9_ia_epuise: { fr: "{a} sur {b} ce mois", en: "{a} of {b} this month", es: "{a} de {b} este mes", it: "{a} su {b} questo mese", de: "{a} von {b} diesen Monat" },
    or9_plus: { fr: "Autres gestes", en: "More actions", es: "Más acciones", it: "Altre azioni", de: "Weitere Aktionen" },
    ann9_mes: { fr: "Mes annonces", en: "My listings", es: "Mis anuncios", it: "I miei annunci", de: "Meine Anzeigen" },
    pg9_achats_jamais: { fr: "Achats pas encore lus", en: "Purchases not read yet", es: "Compras aún no leídas", it: "Acquisti non ancora letti", de: "Käufe noch nicht gelesen" },
    ah9_achats: { fr: "Achats chez toi", en: "Bought from you", es: "Compras contigo", it: "Acquisti da te", de: "Käufe bei dir" },
    ah9_total: { fr: "Montant", en: "Amount", es: "Importe", it: "Importo", de: "Betrag" },
    ah9_dernier: { fr: "Dernier", en: "Latest", es: "Último", it: "Ultimo", de: "Letzter" },
    ah9_note: { fr: "Note", en: "Rating", es: "Valoración", it: "Voto", de: "Bewertung" },
    ah9_litiges: { fr: "Litiges", en: "Disputes", es: "Disputas", it: "Controversie", de: "Streitfälle" },
    ah9_aucun: { fr: "Aucun achat chez toi", en: "No purchase from you", es: "Ninguna compra contigo", it: "Nessun acquisto da te", de: "Kein Kauf bei dir" },
    ah9_aucun_su: { fr: "Aucun achat connu chez toi", en: "No known purchase from you", es: "Ninguna compra conocida contigo", it: "Nessun acquisto noto da te", de: "Kein bekannter Kauf bei dir" },
    pg9_aide: { fr: "Aide", en: "Help", es: "Ayuda", it: "Aiuto", de: "Hilfe" },
    pg9_verrou: { fr: "{nom} : avec Pro", en: "{nom}: with Pro", es: "{nom}: con Pro", it: "{nom}: con Pro", de: "{nom}: mit Pro" },
    pg9_s_statistiques: { fr: "Statistiques : tes ventes et ton bénéfice, en courbes", en: "Statistics: your sales and profit, in charts", es: "Estadísticas: tus ventas y tu beneficio, en gráficos", it: "Statistiche: le tue vendite e il tuo utile, in grafici", de: "Statistik: deine Verkäufe und dein Gewinn als Grafik" },
    pg9_s_comptabilite: { fr: "Comptabilité : ton chiffre d’affaires à déclarer, prêt", en: "Accounting: your turnover to declare, ready", es: "Contabilidad: tus ingresos a declarar, listos", it: "Contabilità: il tuo fatturato da dichiarare, pronto", de: "Buchhaltung: dein zu meldender Umsatz, fertig" },
    pg9_s_stock: { fr: "Numéros attribués automatiquement par VRM", en: "Numbers assigned automatically by VRM", es: "Números asignados automáticamente por VRM", it: "Numeri assegnati automaticamente da VRM", de: "Nummern automatisch von VRM vergeben" },
    pg9_num_verrou: { fr: "Numéro VRM : avec Pro", en: "VRM number: with Pro", es: "Número VRM: con Pro", it: "Numero VRM: con Pro", de: "VRM-Nummer: mit Pro" },
    pg9_num: { fr: "N° VRM", en: "VRM no.", es: "N.º VRM", it: "N. VRM", de: "VRM-Nr." },
    pg9_repub_dit: { fr: "Coche les articles, puis touche « Republier ».", en: "Tick the items, then tap “Relist”.", es: "Marca los artículos y toca «Volver a publicar».", it: "Spunta gli articoli, poi tocca «Ripubblica».", de: "Artikel ankreuzen, dann „Neu einstellen“ tippen." },
    pg9_30j: { fr: "30 derniers jours", en: "Last 30 days", es: "Últimos 30 días", it: "Ultimi 30 giorni", de: "Letzte 30 Tage" },
    pg9_pas_lu: { fr: "Pas encore lu : ouvre VRM une fois.", en: "Not read yet: open VRM once.", es: "Aún no leído: abre VRM una vez.", it: "Non ancora letto: apri VRM una volta.", de: "Noch nicht gelesen: öffne VRM einmal." },
    pg9_ventes: { fr: "Ventes, 30 jours", en: "Sales, 30 days", es: "Ventas, 30 días", it: "Vendite, 30 giorni", de: "Verkäufe, 30 Tage" },
    pg9_ca: { fr: "Chiffre d’affaires, 30 jours", en: "Turnover, 30 days", es: "Ingresos, 30 días", it: "Fatturato, 30 giorni", de: "Umsatz, 30 Tage" },
    pg9_benefice: { fr: "Bénéfice, 30 jours", en: "Profit, 30 days", es: "Beneficio, 30 días", it: "Utile, 30 giorni", de: "Gewinn, 30 Tage" },
    pg9_avant: { fr: "{p} % sur les 30 jours d’avant", en: "{p}% vs the previous 30 days", es: "{p} % frente a los 30 días anteriores", it: "{p}% sui 30 giorni prima", de: "{p} % zu den 30 Tagen davor" },
    pg9_ca_jour: { fr: "Chiffre d’affaires de chaque jour", en: "Turnover per day", es: "Ingresos de cada día", it: "Fatturato di ogni giorno", de: "Umsatz pro Tag" },
    pg9_ouvrir_stats: { fr: "Toutes les statistiques dans VRM", en: "All statistics in VRM", es: "Todas las estadísticas en VRM", it: "Tutte le statistiche in VRM", de: "Alle Statistiken in VRM" },
    pg9_declarer: { fr: "Chiffre d’affaires à déclarer", en: "Turnover to declare", es: "Ingresos a declarar", it: "Fatturato da dichiarare", de: "Zu meldender Umsatz" },
    pg9_a_dater: { fr: "Ventes sans date de versement", en: "Sales without a payout date", es: "Ventas sin fecha de pago", it: "Vendite senza data di accredito", de: "Verkäufe ohne Auszahlungsdatum" },
    pg9_a_dater_sous: { fr: "Dans aucun mois pour l’instant", en: "In no month for now", es: "En ningún mes por ahora", it: "In nessun mese per ora", de: "Vorerst in keinem Monat" },
    pg9_mois: { fr: "Mois par mois", en: "Month by month", es: "Mes a mes", it: "Mese per mese", de: "Monat für Monat" },
    pg9_au_moins: { fr: "au moins {v}", en: "at least {v}", es: "al menos {v}", it: "almeno {v}", de: "mindestens {v}" },
    pg9_versement: { fr: "Chaque vente compte au jour de son versement.", en: "Each sale counts on its payout day.", es: "Cada venta cuenta el día de su pago.", it: "Ogni vendita conta nel giorno dell’accredito.", de: "Jeder Verkauf zählt am Tag der Auszahlung." },
    pg9_ouvrir_compta: { fr: "Cotisations et export dans VRM", en: "Contributions and export in VRM", es: "Cotizaciones y exportación en VRM", it: "Contributi ed esportazione in VRM", de: "Beiträge und Export in VRM" },
    pg9_en_vente: { fr: "Articles en vente", en: "Items for sale", es: "Artículos en venta", it: "Articoli in vendita", de: "Artikel im Verkauf" },
    pg9_numerotes: { fr: "Avec un N° VRM", en: "With a VRM no.", es: "Con N.º VRM", it: "Con N. VRM", de: "Mit VRM-Nr." },
    pg9_sans_num: { fr: "Sans N° VRM", en: "Without a VRM no.", es: "Sin N.º VRM", it: "Senza N. VRM", de: "Ohne VRM-Nr." },
    pg9_achete: { fr: "Prix d’achat du stock", en: "Stock purchase cost", es: "Coste de compra del stock", it: "Costo d’acquisto del magazzino", de: "Einkaufswert des Bestands" },
    pg9_prix_connus: { fr: "{n} prix connus sur {m}", en: "{n} known prices out of {m}", es: "{n} precios conocidos de {m}", it: "{n} prezzi noti su {m}", de: "{n} bekannte Preise von {m}" },
    pg9_voir_articles: { fr: "Voir les articles", en: "See the items", es: "Ver los artículos", it: "Vedi gli articoli", de: "Artikel ansehen" },
    pg9_ouvrir_stock: { fr: "Emplacements et cartons dans VRM", en: "Locations and boxes in VRM", es: "Ubicaciones y cajas en VRM", it: "Posizioni e scatole in VRM", de: "Lagerplätze und Kartons in VRM" },
    pg9_ouvrir_messages: { fr: "Ouvrir les messages", en: "Open messages", es: "Abrir los mensajes", it: "Apri i messaggi", de: "Nachrichten öffnen" },
    pg9_compte_vrm: { fr: "Compte VRM", en: "VRM account", es: "Cuenta VRM", it: "Account VRM", de: "VRM-Konto" },
    pg9_connecte: { fr: "Connecté dans ce navigateur", en: "Signed in on this browser", es: "Conectado en este navegador", it: "Connesso in questo browser", de: "In diesem Browser angemeldet" },
    pg9_mdp: { fr: "Mot de passe", en: "Password", es: "Contraseña", it: "Password", de: "Passwort" },
    pg9_changer: { fr: "Changer de compte VRM", en: "Switch VRM account", es: "Cambiar de cuenta VRM", it: "Cambia account VRM", de: "VRM-Konto wechseln" },
    pg9_sortir: { fr: "Se déconnecter", en: "Sign out", es: "Cerrar sesión", it: "Esci", de: "Abmelden" },
    pg9_sortir_q: { fr: "Te déconnecter ? L’extension s’arrête de travailler dans ce navigateur.", en: "Sign out? The extension stops working in this browser.", es: "¿Cerrar sesión? La extensión deja de trabajar en este navegador.", it: "Uscire? L’estensione smette di lavorare in questo browser.", de: "Abmelden? Die Erweiterung arbeitet in diesem Browser nicht weiter." },
    pg9_rester: { fr: "Rester connecté", en: "Stay signed in", es: "Seguir conectado", it: "Resta connesso", de: "Angemeldet bleiben" },
    pg9_se_connecter: { fr: "Se connecter", en: "Sign in", es: "Iniciar sesión", it: "Accedi", de: "Anmelden" },
    pg9_comptes: { fr: "Comptes Vinted", en: "Vinted accounts", es: "Cuentas de Vinted", it: "Account Vinted", de: "Vinted-Konten" },
    pg9_n_sur: { fr: "{n} sur {m}", en: "{n} of {m}", es: "{n} de {m}", it: "{n} su {m}", de: "{n} von {m}" },
    pg9_infos: { fr: "Langue et textes", en: "Language and terms", es: "Idioma y textos", it: "Lingua e testi", de: "Sprache und Texte" },
    pg9_langue: { fr: "Langue", en: "Language", es: "Idioma", it: "Lingua", de: "Sprache" },
    pg9_cgv: { fr: "Conditions de vente", en: "Terms of sale", es: "Condiciones de venta", it: "Condizioni di vendita", de: "Verkaufsbedingungen" },
    pg9_confid: { fr: "Confidentialité", en: "Privacy", es: "Privacidad", it: "Privacy", de: "Datenschutz" },
    pg9_mentions: { fr: "Mentions légales", en: "Legal notice", es: "Aviso legal", it: "Note legali", de: "Impressum" },
    pg9_offre: { fr: "Ton offre", en: "Your plan", es: "Tu oferta", it: "La tua offerta", de: "Dein Angebot" },
    pg9_changer_offre: { fr: "Changer d’offre", en: "Change plan", es: "Cambiar de oferta", it: "Cambia offerta", de: "Angebot wechseln" },
    pg9_utilise: { fr: "Utilisé", en: "Used", es: "Usado", it: "Usato", de: "Verbraucht" },
    pg9_q_ia: { fr: "Annonces IA ce mois", en: "AI listings this month", es: "Anuncios con IA este mes", it: "Annunci IA questo mese", de: "KI-Anzeigen diesen Monat" },
    pg9_q_comptes: { fr: "Comptes Vinted", en: "Vinted accounts", es: "Cuentas de Vinted", it: "Account Vinted", de: "Vinted-Konten" },
    ann9_prix: { fr: "Changer le prix", en: "Change the price", es: "Cambiar el precio", it: "Cambia il prezzo", de: "Preis ändern" },
    // (26 déc.) LA PAGE « OFFRES » (vrm-offres.js) : la règle, les messages, les offres reçues, les prix planchers, ce qui a été fait.
    of9_page: { fr: "Offres", en: "Offers", es: "Ofertas", it: "Offerte", de: "Angebote" },
    of9_titre: { fr: "Répondre aux offres tout seul", en: "Answer offers automatically", es: "Responder a las ofertas solo", it: "Rispondere alle offerte da solo", de: "Angebote automatisch beantworten" },
    of9_on: { fr: "Allumé", en: "On", es: "Activado", it: "Attivo", de: "An" },
    of9_off: { fr: "Éteint", en: "Off", es: "Desactivado", it: "Spento", de: "Aus" },
    of9_accepte: { fr: "J’accepte à partir de", en: "I accept from", es: "Acepto a partir de", it: "Accetto a partire da", de: "Ich nehme an ab" },
    of9_accepte_note: { fr: "du prix. Un prix plancher posé sur un article passe avant.", en: "of the price. A floor price set on an item comes first.", es: "del precio. Un precio mínimo puesto en un artículo va primero.", it: "del prezzo. Un prezzo minimo messo su un articolo viene prima.", de: "des Preises. Ein am Artikel gesetzter Mindestpreis geht vor." },
    of9_accepte_sans: { fr: "Vide : seuls les articles avec un prix plancher.", en: "Empty: only items with a floor price.", es: "Vacío: solo los artículos con precio mínimo.", it: "Vuoto: solo gli articoli con un prezzo minimo.", de: "Leer: nur Artikel mit Mindestpreis." },
    of9_mode: { fr: "Quand l’offre est trop basse", en: "When the offer is too low", es: "Cuando la oferta es demasiado baja", it: "Quando l’offerta è troppo bassa", de: "Wenn das Angebot zu niedrig ist" },
    of9_mode_paliers: { fr: "Négocier par paliers", en: "Negotiate in steps", es: "Negociar por pasos", it: "Trattare a gradini", de: "Schrittweise verhandeln" },
    of9_mode_simple: { fr: "Accepter ou refuser", en: "Accept or decline", es: "Aceptar o rechazar", it: "Accettare o rifiutare", de: "Annehmen oder ablehnen" },
    of9_mode_paliers_note: { fr: "Des prix de plus en plus bas, jamais sous ton plancher.", en: "Lower and lower prices, never below your floor.", es: "Precios cada vez más bajos, nunca bajo tu mínimo.", it: "Prezzi sempre più bassi, mai sotto il tuo minimo.", de: "Immer niedrigere Preise, nie unter deiner Untergrenze." },
    of9_mode_simple_note: { fr: "Aucune contre-offre ne part seule.", en: "No counter-offer is sent on its own.", es: "Ninguna contraoferta sale sola.", it: "Nessuna controfferta parte da sola.", de: "Kein Gegenangebot geht von allein raus." },
    of9_sous: { fr: "En dessous", en: "Below that", es: "Por debajo", it: "Sotto", de: "Darunter" },
    of9_sous_paliers: { fr: "Trop bas pour négocier", en: "Too low to negotiate", es: "Demasiado bajo para negociar", it: "Troppo basso per trattare", de: "Zu niedrig zum Verhandeln" },
    of9_sous_laisser_note: { fr: "L’offre t’attend, rien n’est écrit.", en: "The offer waits for you, nothing is written.", es: "La oferta te espera, no se escribe nada.", it: "L’offerta ti aspetta, non si scrive nulla.", de: "Das Angebot wartet auf dich, nichts wird geschrieben." },
    of9_sous_refuser_note: { fr: "Refusée, avec ton message.", en: "Declined, with your message.", es: "Rechazada, con tu mensaje.", it: "Rifiutata, con il tuo messaggio.", de: "Abgelehnt, mit deiner Nachricht." },
    of9_laisser: { fr: "Laisser", en: "Leave", es: "Dejar", it: "Lasciare", de: "Lassen" },
    of9_bas: { fr: "Je refuse sous", en: "I decline below", es: "Rechazo por debajo de", it: "Rifiuto sotto", de: "Ich lehne ab unter" },
    of9_bas_paliers: { fr: "Je négocie à partir de", en: "I negotiate from", es: "Negocio a partir de", it: "Tratto a partire da", de: "Ich verhandle ab" },
    of9_bas_note: { fr: "du prix.", en: "of the price.", es: "del precio.", it: "del prezzo.", de: "des Preises." },
    of9_bas_sans: { fr: "Vide : tout ce qui est sous ton plancher.", en: "Empty: everything below your floor.", es: "Vacío: todo lo que esté bajo tu mínimo.", it: "Vuoto: tutto ciò che è sotto il tuo minimo.", de: "Leer: alles unter deiner Untergrenze." },
    of9_bas_sans_paliers: { fr: "Vide : toutes les offres.", en: "Empty: every offer.", es: "Vacío: todas las ofertas.", it: "Vuoto: tutte le offerte.", de: "Leer: jedes Angebot." },
    of9_moins: { fr: "Moins 5 %", en: "Minus 5%", es: "Menos 5 %", it: "Meno 5%", de: "Minus 5 %" },
    of9_plus: { fr: "Plus 5 %", en: "Plus 5%", es: "Más 5 %", it: "Più 5%", de: "Plus 5 %" },
    of9_conf: { fr: "Une offre acceptée vend l’article. Vinted peut repérer un automatisme : c’est un risque pour le compte.", en: "An accepted offer sells the item. Vinted may spot automation: it is a risk for the account.", es: "Una oferta aceptada vende el artículo. Vinted puede detectar un automatismo: es un riesgo para la cuenta.", it: "Un’offerta accettata vende l’articolo. Vinted può notare un automatismo: è un rischio per l’account.", de: "Ein angenommenes Angebot verkauft den Artikel. Vinted kann Automatik erkennen: ein Risiko für das Konto." },
    of9_conf_essai: { fr: "Essai : rien ne part. Tu verras ce que VRM aurait répondu.", en: "Trial: nothing is sent. You will see what VRM would have answered.", es: "Prueba: no sale nada. Verás lo que VRM habría respondido.", it: "Prova: non parte nulla. Vedrai cosa avrebbe risposto VRM.", de: "Test: nichts geht raus. Du siehst, was VRM geantwortet hätte." },
    of9_dans_app: { fr: "Réglée dans l’app le {d}", en: "Set in the app on {d}", es: "Ajustada en la app el {d}", it: "Impostata nell’app il {d}", de: "In der App eingestellt am {d}" },
    of9_change_ailleurs: { fr: "Enregistré. La règle venait d’être changée ailleurs : ton dernier choix gagne.", en: "Saved. The rule had just been changed elsewhere: your latest choice wins.", es: "Guardado. La regla acababa de cambiarse en otro sitio: gana tu última elección.", it: "Salvato. La regola era appena stata cambiata altrove: vince la tua ultima scelta.", de: "Gespeichert. Die Regel wurde gerade woanders geändert: deine letzte Wahl gilt." },
    of9_enregistre: { fr: "Enregistré", en: "Saved", es: "Guardado", it: "Salvato", de: "Gespeichert" },
    of9_paliers_stop: { fr: "Négociation par paliers arrêtée", en: "Step negotiation stopped", es: "Negociación por pasos detenida", it: "Trattativa a gradini fermata", de: "Schrittweise Verhandlung gestoppt" },
    of9_paliers_stop_note: { fr: "Avec Pro. Ton réglage est gardé.", en: "With Pro. Your setting is kept.", es: "Con Pro. Tu ajuste se conserva.", it: "Con Pro. La tua impostazione è conservata.", de: "Mit Pro. Deine Einstellung bleibt erhalten." },
    of9_voir_offre: { fr: "Voir l’offre", en: "See the plan", es: "Ver la oferta", it: "Vedi l’offerta", de: "Angebot ansehen" },
    of9_avec_pro_seul: { fr: "Rien n’a changé : c’est avec Pro.", en: "Nothing changed: this is with Pro.", es: "Nada ha cambiado: es con Pro.", it: "Non è cambiato nulla: è con Pro.", de: "Nichts geändert: das gibt es mit Pro." },
    of9_ko_ordre: { fr: "Rien n’a changé : ce seuil doit être sous le seuil d’acceptation.", en: "Nothing changed: this limit must be below the acceptance limit.", es: "Nada ha cambiado: este umbral debe estar bajo el de aceptación.", it: "Non è cambiato nulla: questa soglia deve stare sotto quella di accettazione.", de: "Nichts geändert: diese Grenze muss unter der Annahmegrenze liegen." },
    of9_ko_bornes: { fr: "Rien n’a changé : nombre hors limites.", en: "Nothing changed: number out of range.", es: "Nada ha cambiado: número fuera de los límites.", it: "Non è cambiato nulla: numero fuori dai limiti.", de: "Nichts geändert: Zahl außerhalb der Grenzen." },
    of9_ko_dessus: { fr: "Rien n’a changé : au-dessus du prix de l’annonce.", en: "Nothing changed: above the listing price.", es: "Nada ha cambiado: por encima del precio del anuncio.", it: "Non è cambiato nulla: sopra il prezzo dell’annuncio.", de: "Nichts geändert: über dem Anzeigenpreis." },
    of9_ko_montant: { fr: "Rien n’a changé : écris un montant, par exemple 45.", en: "Nothing changed: type an amount, for example 45.", es: "Nada ha cambiado: escribe un importe, por ejemplo 45.", it: "Non è cambiato nulla: scrivi un importo, per esempio 45.", de: "Nichts geändert: gib einen Betrag ein, zum Beispiel 45." },
    of9_z_refuse: { fr: "Refusée", en: "Declined", es: "Rechazada", it: "Rifiutata", de: "Abgelehnt" },
    of9_z_laisse: { fr: "Laissée", en: "Left to you", es: "Te la deja", it: "Lasciata a te", de: "Dir überlassen" },
    of9_z_negocie: { fr: "Négociée", en: "Negotiated", es: "Negociada", it: "Trattata", de: "Verhandelt" },
    of9_z_accepte: { fr: "Acceptée", en: "Accepted", es: "Aceptada", it: "Accettata", de: "Angenommen" },
    of9_ex_sans: { fr: "Sans pourcentage, seul le prix plancher de chaque article compte.", en: "Without a percentage, only each item’s floor price counts.", es: "Sin porcentaje, solo cuenta el precio mínimo de cada artículo.", it: "Senza percentuale, conta solo il prezzo minimo di ogni articolo.", de: "Ohne Prozentsatz zählt nur der Mindestpreis jedes Artikels." },
    of9_ex_accepte: { fr: "Article à {p} : accepté dès {a}", en: "Item at {p}: accepted from {a}", es: "Artículo a {p}: aceptado desde {a}", it: "Articolo a {p}: accettato da {a}", de: "Artikel zu {p}: angenommen ab {a}" },
    of9_ex_negocie: { fr: "en dessous, négocié jusqu’à {a}", en: "below that, negotiated down to {a}", es: "por debajo, negociado hasta {a}", it: "sotto, trattato fino a {a}", de: "darunter bis {a} verhandelt" },
    of9_ex_negocie_entre: { fr: "négocié entre {b} et {a}", en: "negotiated between {b} and {a}", es: "negociado entre {b} y {a}", it: "trattato tra {b} e {a}", de: "zwischen {b} und {a} verhandelt" },
    of9_ex_refuse: { fr: "refusé sous {b}", en: "declined below {b}", es: "rechazado por debajo de {b}", it: "rifiutato sotto {b}", de: "abgelehnt unter {b}" },
    of9_ex_laisse: { fr: "en dessous, laissé", en: "below that, left to you", es: "por debajo, te lo deja", it: "sotto, lasciato a te", de: "darunter dir überlassen" },
    of9_messages: { fr: "Messages", en: "Messages", es: "Mensajes", it: "Messaggi", de: "Nachrichten" },
    of9_msg_accepte: { fr: "Après une offre acceptée", en: "After an accepted offer", es: "Tras una oferta aceptada", it: "Dopo un’offerta accettata", de: "Nach einem angenommenen Angebot" },
    of9_msg_refus: { fr: "Avec un refus", en: "With a refusal", es: "Con un rechazo", it: "Con un rifiuto", de: "Mit einer Ablehnung" },
    of9_msg_vars: { fr: "Le même pour tous. {pseudo}, {article} et {prix} se remplissent seuls.", en: "The same for everyone. {pseudo}, {article} and {prix} fill in by themselves.", es: "El mismo para todos. {pseudo}, {article} y {prix} se rellenan solos.", it: "Lo stesso per tutti. {pseudo}, {article} e {prix} si compilano da soli.", de: "Für alle gleich. {pseudo}, {article} und {prix} füllen sich selbst." },
    of9_msg_secours: { fr: "Utilisé quand l’IA n’a rien écrit de sûr.", en: "Used when the AI wrote nothing safe.", es: "Se usa cuando la IA no escribió nada seguro.", it: "Usato quando l’IA non ha scritto nulla di sicuro.", de: "Wird genutzt, wenn die KI nichts Sicheres schrieb." },
    of9_msg_refus_note: { fr: "Vide : refusée sans message.", en: "Empty: declined without a message.", es: "Vacío: rechazada sin mensaje.", it: "Vuoto: rifiutata senza messaggio.", de: "Leer: ohne Nachricht abgelehnt." },
    of9_nonengagee: { fr: "Seulement si je n’ai pas encore écrit", en: "Only if I have not written yet", es: "Solo si aún no he escrito", it: "Solo se non ho ancora scritto", de: "Nur wenn ich noch nicht geschrieben habe" },
    of9_ia: { fr: "L’IA écrit les réponses", en: "The AI writes the replies", es: "La IA escribe las respuestas", it: "L’IA scrive le risposte", de: "Die KI schreibt die Antworten" },
    of9_ia_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    of9_ia_essai: { fr: "Essai", en: "Trial", es: "Prueba", it: "Prova", de: "Test" },
    of9_ia_oui: { fr: "Oui", en: "Yes", es: "Sí", it: "Sì", de: "Ja" },
    of9_ia_non_note: { fr: "Tes messages partent, les mêmes pour tous.", en: "Your messages are sent, the same for everyone.", es: "Salen tus mensajes, los mismos para todos.", it: "Partono i tuoi messaggi, uguali per tutti.", de: "Deine Nachrichten gehen raus, für alle gleich." },
    of9_ia_essai_note: { fr: "Rien ne part : tu vois ce qu’elle aurait écrit.", en: "Nothing is sent: you see what it would have written.", es: "No sale nada: ves lo que habría escrito.", it: "Non parte nulla: vedi cosa avrebbe scritto.", de: "Nichts geht raus: du siehst, was sie geschrieben hätte." },
    of9_ia_oui_note: { fr: "Une réponse pour chaque personne et chaque article.", en: "One reply for each person and each item.", es: "Una respuesta para cada persona y cada artículo.", it: "Una risposta per ogni persona e ogni articolo.", de: "Eine Antwort für jede Person und jeden Artikel." },
    of9_ia_epuise: { fr: "Réponses IA du mois utilisées : tes messages partent.", en: "This month’s AI replies are used up: your messages are sent.", es: "Respuestas de IA del mes agotadas: salen tus mensajes.", it: "Risposte IA del mese finite: partono i tuoi messaggi.", de: "KI-Antworten des Monats verbraucht: deine Nachrichten gehen raus." },
    of9_ia_absente: { fr: "L’IA n’est pas prête : tes messages partent.", en: "The AI is not ready: your messages are sent.", es: "La IA no está lista: salen tus mensajes.", it: "L’IA non è pronta: partono i tuoi messaggi.", de: "Die KI ist nicht bereit: deine Nachrichten gehen raus." },
    of9_tours: { fr: "Contre-offres au plus", en: "Counter-offers at most", es: "Contraofertas como máximo", it: "Controfferte al massimo", de: "Höchstens Gegenangebote" },
    of9_tours_note: { fr: "Ensuite, la conversation te revient.", en: "After that, the conversation is yours.", es: "Después, la conversación vuelve a ti.", it: "Poi la conversazione torna a te.", de: "Danach gehört das Gespräch dir." },
    of9_quota: { fr: "Réponses IA ce mois", en: "AI replies this month", es: "Respuestas de IA este mes", it: "Risposte IA questo mese", de: "KI-Antworten diesen Monat" },
    of9_quota_v: { fr: "{n} restantes sur {m}", en: "{n} left of {m}", es: "quedan {n} de {m}", it: "{n} rimaste su {m}", de: "{n} von {m} übrig" },
    of9_pro_verrou: { fr: "Avec Pro, jamais sous ton plancher.", en: "With Pro, never below your floor.", es: "Con Pro, nunca bajo tu mínimo.", it: "Con Pro, mai sotto il tuo minimo.", de: "Mit Pro, nie unter deiner Untergrenze." },
    of9_recues: { fr: "Offres reçues", en: "Offers received", es: "Ofertas recibidas", it: "Offerte ricevute", de: "Erhaltene Angebote" },
    of9_aucune: { fr: "Aucune offre en attente.", en: "No offer waiting.", es: "Ninguna oferta pendiente.", it: "Nessuna offerta in attesa.", de: "Kein offenes Angebot." },
    of9_sur: { fr: "sur {p}", en: "of {p}", es: "de {p}", it: "su {p}", de: "von {p}" },
    of9_fe_accept: { fr: "Essai : serait acceptée", en: "Trial: would be accepted", es: "Prueba: se aceptaría", it: "Prova: sarebbe accettata", de: "Test: würde angenommen" },
    of9_fe_reject: { fr: "Essai : serait refusée", en: "Trial: would be declined", es: "Prueba: se rechazaría", it: "Prova: sarebbe rifiutata", de: "Test: würde abgelehnt" },
    of9_fe_contre: { fr: "Essai : {p} seraient proposés", en: "Trial: {p} would be proposed", es: "Prueba: se propondrían {p}", it: "Prova: sarebbero proposti {p}", de: "Test: {p} würden vorgeschlagen" },
    of9_f_accepte: { fr: "Sera acceptée", en: "Will be accepted", es: "Será aceptada", it: "Sarà accettata", de: "Wird angenommen" },
    of9_f_accepte_a: { fr: "Acceptée vers {h}", en: "Accepted around {h}", es: "Aceptada hacia las {h}", it: "Accettata verso le {h}", de: "Angenommen gegen {h}" },
    of9_f_refuse: { fr: "Sera refusée", en: "Will be declined", es: "Será rechazada", it: "Sarà rifiutata", de: "Wird abgelehnt" },
    of9_f_refuse_a: { fr: "Refusée vers {h}", en: "Declined around {h}", es: "Rechazada hacia las {h}", it: "Rifiutata verso le {h}", de: "Abgelehnt gegen {h}" },
    of9_f_contre: { fr: "Contre-offre à {p}", en: "Counter-offer at {p}", es: "Contraoferta a {p}", it: "Controfferta a {p}", de: "Gegenangebot zu {p}" },
    of9_f_contre_a: { fr: "{p} proposés vers {h}", en: "{p} proposed around {h}", es: "{p} propuestos hacia las {h}", it: "{p} proposti verso le {h}", de: "{p} vorgeschlagen gegen {h}" },
    of9_f_laisse: { fr: "À toi de répondre", en: "Your turn to reply", es: "Te toca responder", it: "Tocca a te rispondere", de: "Du antwortest" },
    of9_f_incertaine: { fr: "Peut-être déjà faite : regarde sur Vinted", en: "Maybe already done: check on Vinted", es: "Quizá ya hecha: míralo en Vinted", it: "Forse già fatta: guarda su Vinted", de: "Vielleicht schon erledigt: sieh auf Vinted nach" },
    of9_r_sans: { fr: "Pas de prix plancher", en: "No floor price", es: "Sin precio mínimo", it: "Nessun prezzo minimo", de: "Kein Mindestpreis" },
    of9_r_eteint: { fr: "Réponses automatiques éteintes", en: "Automatic replies are off", es: "Respuestas automáticas desactivadas", it: "Risposte automatiche spente", de: "Automatische Antworten sind aus" },
    of9_r_traitee: { fr: "Laissée par toi", en: "Left by you", es: "La dejaste tú", it: "Lasciata da te", de: "Von dir gelassen" },
    of9_r_sous: { fr: "Sous ton plancher", en: "Below your floor", es: "Bajo tu mínimo", it: "Sotto il tuo minimo", de: "Unter deiner Untergrenze" },
    of9_pl_mini: { fr: "Plancher {p}, posé par toi", en: "Floor {p}, set by you", es: "Mínimo {p}, puesto por ti", it: "Minimo {p}, messo da te", de: "Untergrenze {p}, von dir gesetzt" },
    of9_pl_regle: { fr: "Plancher {p}, ta règle", en: "Floor {p}, your rule", es: "Mínimo {p}, tu regla", it: "Minimo {p}, la tua regola", de: "Untergrenze {p}, deine Regel" },
    of9_laissee: { fr: "Cette offre t’attend : VRM n’y touche plus.", en: "This offer waits for you: VRM won’t touch it.", es: "Esta oferta te espera: VRM ya no la toca.", it: "Questa offerta ti aspetta: VRM non la tocca più.", de: "Dieses Angebot wartet auf dich: VRM rührt es nicht an." },
    of9_ia_voir: { fr: "Voir le texte", en: "See the text", es: "Ver el texto", it: "Vedi il testo", de: "Text ansehen" },
    of9_ia_ecrit: { fr: "L’IA écrit…", en: "The AI is writing…", es: "La IA escribe…", it: "L’IA scrive…", de: "Die KI schreibt…" },
    of9_ia_apercu: { fr: "Voilà ce que l’IA écrirait. Rien n’est envoyé.", en: "This is what the AI would write. Nothing is sent.", es: "Esto es lo que escribiría la IA. No se envía nada.", it: "Ecco cosa scriverebbe l’IA. Non viene inviato nulla.", de: "Das würde die KI schreiben. Nichts wird gesendet." },
    of9_ia_secours: { fr: "Phrase de secours : l’IA n’a rien donné de sûr.", en: "Fallback sentence: the AI gave nothing safe.", es: "Frase de reserva: la IA no dio nada seguro.", it: "Frase di riserva: l’IA non ha dato nulla di sicuro.", de: "Ersatzsatz: die KI gab nichts Sicheres." },
    of9_ia_msg_pose: { fr: "L’IA n’a rien donné de sûr : ton message partirait.", en: "The AI gave nothing safe: your message would be sent.", es: "La IA no dio nada seguro: saldría tu mensaje.", it: "L’IA non ha dato nulla di sicuro: partirebbe il tuo messaggio.", de: "Die KI gab nichts Sicheres: deine Nachricht ginge raus." },
    of9_ia_rien: { fr: "Rien ne serait écrit : cette offre est à toi.", en: "Nothing would be written: this offer is yours.", es: "No se escribiría nada: esta oferta es tuya.", it: "Non verrebbe scritto nulla: questa offerta è tua.", de: "Nichts würde geschrieben: dieses Angebot gehört dir." },
    of9_planchers: { fr: "Prix planchers", en: "Floor prices", es: "Precios mínimos", it: "Prezzi minimi", de: "Mindestpreise" },
    of9_plancher: { fr: "Prix plancher", en: "Floor price", es: "Precio mínimo", it: "Prezzo minimo", de: "Mindestpreis" },
    of9_plancher_court: { fr: "Plancher", en: "Floor", es: "Mínimo", it: "Minimo", de: "Untergrenze" },
    of9_de_mini: { fr: "posé par toi", en: "set by you", es: "puesto por ti", it: "messo da te", de: "von dir gesetzt" },
    of9_de_regle: { fr: "ta règle", en: "your rule", es: "tu regla", it: "la tua regola", de: "deine Regel" },
    of9_de_aucun: { fr: "aucun", en: "none", es: "ninguno", it: "nessuno", de: "keiner" },
    of9_sans: { fr: "{n} articles sans prix plancher : rien d’automatique sur eux.", en: "{n} items without a floor price: nothing automatic on them.", es: "{n} artículos sin precio mínimo: nada automático en ellos.", it: "{n} articoli senza prezzo minimo: niente di automatico su di loro.", de: "{n} Artikel ohne Mindestpreis: nichts Automatisches dafür." },
    of9_sans_1: { fr: "1 article sans prix plancher : rien d’automatique sur lui.", en: "1 item without a floor price: nothing automatic on it.", es: "1 artículo sin precio mínimo: nada automático en él.", it: "1 articolo senza prezzo minimo: niente di automatico.", de: "1 Artikel ohne Mindestpreis: nichts Automatisches dafür." },
    of9_sans_court: { fr: "Sans ({n})", en: "None ({n})", es: "Sin ({n})", it: "Senza ({n})", de: "Ohne ({n})" },
    of9_tous: { fr: "Tous", en: "All", es: "Todos", it: "Tutti", de: "Alle" },
    of9_aucun_article: { fr: "Aucun article en vente lu.", en: "No item for sale read.", es: "Ningún artículo en venta leído.", it: "Nessun articolo in vendita letto.", de: "Kein Artikel im Verkauf gelesen." },
    of9_voir_plus: { fr: "Voir plus ({n})", en: "See more ({n})", es: "Ver más ({n})", it: "Vedi altri ({n})", de: "Mehr anzeigen ({n})" },
    of9_pas_lu: { fr: "Pas lu : VRM n’a pas répondu.", en: "Not read: VRM did not answer.", es: "No leído: VRM no respondió.", it: "Non letto: VRM non ha risposto.", de: "Nicht gelesen: VRM hat nicht geantwortet." },
    of9_offre_pas_su: { fr: "Ton offre VRM n’a pas pu être lue : aucune négociation ne part seule.", en: "Your VRM plan could not be read: no negotiation is sent on its own.", es: "No se pudo leer tu plan VRM: ninguna negociación sale sola.", it: "Il tuo piano VRM non è stato letto: nessuna trattativa parte da sola.", de: "Dein VRM-Tarif konnte nicht gelesen werden: keine Verhandlung läuft allein." },
    of9_journal: { fr: "Ce qui a été fait", en: "What was done", es: "Lo que se hizo", it: "Cosa è stato fatto", de: "Was gemacht wurde" },
    of9_journal_vide: { fr: "Rien pour l’instant.", en: "Nothing yet.", es: "Nada por ahora.", it: "Niente per ora.", de: "Noch nichts." },
    of9_j_accept: { fr: "Offre de {p} acceptée", en: "Offer of {p} accepted", es: "Oferta de {p} aceptada", it: "Offerta di {p} accettata", de: "Angebot über {p} angenommen" },
    of9_j_reject: { fr: "Offre de {p} refusée", en: "Offer of {p} declined", es: "Oferta de {p} rechazada", it: "Offerta di {p} rifiutata", de: "Angebot über {p} abgelehnt" },
    of9_j_contre: { fr: "{v} proposés pour une offre de {p}", en: "{v} proposed for an offer of {p}", es: "{v} propuestos ante una oferta de {p}", it: "{v} proposti per un’offerta di {p}", de: "{v} vorgeschlagen auf ein Angebot über {p}" },
    of9_j_laisser: { fr: "Offre de {p} laissée", en: "Offer of {p} left to you", es: "Oferta de {p} dejada", it: "Offerta di {p} lasciata", de: "Angebot über {p} dir überlassen" },
    of9_j_main: { fr: "Offre de {p} : à toi de répondre", en: "Offer of {p}: your turn to reply", es: "Oferta de {p}: te toca responder", it: "Offerta di {p}: tocca a te rispondere", de: "Angebot über {p}: du antwortest" },
    of9_je_accept: { fr: "Essai : {p} aurait été acceptée", en: "Trial: {p} would have been accepted", es: "Prueba: {p} se habría aceptado", it: "Prova: {p} sarebbe stata accettata", de: "Test: {p} wäre angenommen worden" },
    of9_je_reject: { fr: "Essai : {p} aurait été refusée", en: "Trial: {p} would have been declined", es: "Prueba: {p} se habría rechazado", it: "Prova: {p} sarebbe stata rifiutata", de: "Test: {p} wäre abgelehnt worden" },
    of9_je_contre: { fr: "Essai : {v} auraient été proposés pour {p}", en: "Trial: {v} would have been proposed for {p}", es: "Prueba: se habrían propuesto {v} ante {p}", it: "Prova: sarebbero stati proposti {v} per {p}", de: "Test: {v} wären auf {p} vorgeschlagen worden" },
    of9_je_laisser: { fr: "Essai : {p} t’aurait été laissée", en: "Trial: {p} would have been left to you", es: "Prueba: {p} se te habría dejado", it: "Prova: {p} sarebbe stata lasciata a te", de: "Test: {p} wäre dir überlassen worden" },
    of9_m_hors_plateforme: { fr: "Demande hors de Vinted", en: "Request outside Vinted", es: "Petición fuera de Vinted", it: "Richiesta fuori da Vinted", de: "Anfrage außerhalb von Vinted" },
    of9_m_colere: { fr: "Le ton monte", en: "The tone is rising", es: "El tono sube", it: "I toni si alzano", de: "Der Ton wird schärfer" },
    of9_m_litige: { fr: "Un problème est signalé", en: "A problem is reported", es: "Se señala un problema", it: "Viene segnalato un problema", de: "Ein Problem wird gemeldet" },
    of9_m_lot: { fr: "Il parle de plusieurs articles", en: "Several items are mentioned", es: "Habla de varios artículos", it: "Si parla di più articoli", de: "Es geht um mehrere Artikel" },
    of9_m_hors_annonce: { fr: "Une question que l’annonce ne couvre pas", en: "A question the listing does not cover", es: "Una pregunta que el anuncio no cubre", it: "Una domanda non coperta dall’annuncio", de: "Eine Frage, die die Anzeige nicht beantwortet" },
    of9_m_tu_as_ecrit: { fr: "Tu as écrit toi-même", en: "You wrote yourself", es: "Escribiste tú", it: "Hai scritto tu", de: "Du hast selbst geschrieben" },
    of9_m_auteur_pas_su: { fr: "Un message sans auteur lu", en: "A message with no author read", es: "Un mensaje sin autor leído", it: "Un messaggio senza autore letto", de: "Eine Nachricht ohne gelesenen Absender" },
    of9_m_deux_refus: { fr: "Le même prix proposé trois fois", en: "The same price offered three times", es: "El mismo precio propuesto tres veces", it: "Lo stesso prezzo proposto tre volte", de: "Dreimal derselbe Preis geboten" },
    of9_m_tours: { fr: "Nombre de contre-offres atteint", en: "Number of counter-offers reached", es: "Número de contraofertas alcanzado", it: "Numero di controfferte raggiunto", de: "Anzahl der Gegenangebote erreicht" },
    v6_parrainage: { fr: "Parrainage", en: "Referrals", es: "Recomendar", it: "Inviti", de: "Empfehlen" },
    fo9_photos: { fr: "Photos", en: "Photos", es: "Fotos", it: "Foto", de: "Fotos" },
    fo9_photo_n: { fr: "Photo {n}", en: "Photo {n}", es: "Foto {n}", it: "Foto {n}", de: "Foto {n}" },
    fo9_couverture: { fr: "Couverture", en: "Cover", es: "Portada", it: "Copertina", de: "Titelbild" },
    fo9_en_couv: { fr: "Mettre en couverture", en: "Set as cover", es: "Poner de portada", it: "Metti in copertina", de: "Als Titelbild" },
    fo9_retirer: { fr: "Retirer la photo {n}", en: "Remove photo {n}", es: "Quitar la foto {n}", it: "Togli la foto {n}", de: "Foto {n} entfernen" },
    fo9_glisser: { fr: "Glisse une photo pour changer l’ordre.", en: "Drag a photo to reorder.", es: "Arrastra una foto para ordenar.", it: "Trascina una foto per ordinare.", de: "Zum Sortieren ein Foto ziehen." },
    fo9_titre: { fr: "Titre", en: "Title", es: "Título", it: "Titolo", de: "Titel" },
    fo9_description: { fr: "Description", en: "Description", es: "Descripción", it: "Descrizione", de: "Beschreibung" },
    fo9_categorie: { fr: "Catégorie", en: "Category", es: "Categoría", it: "Categoria", de: "Kategorie" },
    fo9_marque: { fr: "Marque", en: "Brand", es: "Marca", it: "Marca", de: "Marke" },
    fo9_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    fo9_etat: { fr: "État", en: "Condition", es: "Estado", it: "Condizioni", de: "Zustand" },
    fo9_couleur: { fr: "Couleur", en: "Colour", es: "Color", it: "Colore", de: "Farbe" },
    fo9_couleur2: { fr: "2e couleur", en: "2nd colour", es: "2.º color", it: "2º colore", de: "2. Farbe" },
    fo9_matiere: { fr: "Matière", en: "Material", es: "Material", it: "Materiale", de: "Material" },
    fo9_mesures: { fr: "Mesures", en: "Measurements", es: "Medidas", it: "Misure", de: "Maße" },
    fo9_longueur: { fr: "Longueur", en: "Length", es: "Largo", it: "Lunghezza", de: "Länge" },
    fo9_largeur: { fr: "Largeur", en: "Width", es: "Ancho", it: "Larghezza", de: "Breite" },
    fo9_champ: { fr: "Un champ de Vinted", en: "A Vinted field", es: "Un campo de Vinted", it: "Un campo di Vinted", de: "Ein Vinted-Feld" },
    fo9_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    fo9_colis: { fr: "Colis", en: "Parcel", es: "Paquete", it: "Pacco", de: "Paket" },
    fo9_colis_petit: { fr: "Petit", en: "Small", es: "Pequeño", it: "Piccolo", de: "Klein" },
    fo9_colis_moyen: { fr: "Moyen", en: "Medium", es: "Mediano", it: "Medio", de: "Mittel" },
    fo9_colis_grand: { fr: "Grand", en: "Large", es: "Grande", it: "Grande", de: "Groß" },
    fo9_choisir: { fr: "Choisir", en: "Choose", es: "Elegir", it: "Scegli", de: "Wählen" },
    fo9_aucune: { fr: "Aucune", en: "None", es: "Ninguno", it: "Nessuno", de: "Keine" },
    fo9_verifier: { fr: "À vérifier", en: "To check", es: "Por revisar", it: "Da verificare", de: "Zu prüfen" },
    fo9_chercher: { fr: "Chercher une catégorie", en: "Search a category", es: "Buscar una categoría", it: "Cerca una categoria", de: "Kategorie suchen" },
    fo9_tout: { fr: "Tout", en: "All", es: "Todo", it: "Tutto", de: "Alle" },
    fo9_lecture: { fr: "Lecture…", en: "Reading…", es: "Leyendo…", it: "Lettura…", de: "Wird gelesen…" },
    fo9_cat_absente: { fr: "Ouvre « Vendre » sur vinted.fr une fois : VRM apprend les catégories.", en: "Open “Sell” on Vinted once: VRM learns the categories.", es: "Abre «Vender» en Vinted una vez: VRM aprende las categorías.", it: "Apri «Vendi» su Vinted una volta: VRM impara le categorie.", de: "Öffne einmal „Verkaufen“ auf Vinted: VRM lernt die Kategorien." },
    fo9_cat_rien: { fr: "Aucune catégorie avec ces mots.", en: "No category with these words.", es: "Ninguna categoría con esas palabras.", it: "Nessuna categoria con queste parole.", de: "Keine Kategorie mit diesen Wörtern." },
    fo9_lit: { fr: "VRM lit les champs de cette catégorie.", en: "VRM is reading this category’s fields.", es: "VRM lee los campos de esta categoría.", it: "VRM legge i campi di questa categoria.", de: "VRM liest die Felder dieser Kategorie." },
    fo9_relire: { fr: "Relire", en: "Read again", es: "Volver a leer", it: "Rileggi", de: "Erneut lesen" },
    fo9_sur_vinted: { fr: "À remplir sur Vinted.", en: "To fill in on Vinted.", es: "Por rellenar en Vinted.", it: "Da compilare su Vinted.", de: "Auf Vinted ausfüllen." },
    vc9_titre: { fr: "Publier des photos en vrac", en: "Publish photos in bulk", es: "Publicar fotos en bloque", it: "Pubblica foto in blocco", de: "Fotos gesammelt veröffentlichen" },
    vc9_e1: { fr: "1 · Photos", en: "1 · Photos", es: "1 · Fotos", it: "1 · Foto", de: "1 · Fotos" },
    vc9_e2: { fr: "2 · Articles", en: "2 · Items", es: "2 · Artículos", it: "2 · Articoli", de: "2 · Artikel" },
    vc9_e3: { fr: "3 · Annonces", en: "3 · Listings", es: "3 · Anuncios", it: "3 · Annunci", de: "3 · Anzeigen" },
    vc9_depose: { fr: "Dépose tes photos en vrac", en: "Drop your photos in bulk", es: "Suelta tus fotos", it: "Trascina qui le tue foto", de: "Fotos hier ablegen" },
    vc9_depose_s: { fr: "Jusqu’à {n} photos : VRM les range par article.", en: "Up to {n} photos: VRM sorts them by item.", es: "Hasta {n} fotos: VRM las ordena por artículo.", it: "Fino a {n} foto: VRM le divide per articolo.", de: "Bis zu {n} Fotos: VRM sortiert sie nach Artikel." },
    vc9_choisir: { fr: "Choisir des photos", en: "Choose photos", es: "Elegir fotos", it: "Scegli foto", de: "Fotos wählen" },
    vc9_ajouter: { fr: "Ajouter des photos", en: "Add photos", es: "Añadir fotos", it: "Aggiungi foto", de: "Fotos hinzufügen" },
    vc9_astuce: { fr: "Une feuille blanche photographiée entre deux articles rend le tri plus sûr.", en: "A photo of a blank sheet between two items makes sorting safer.", es: "Una hoja blanca fotografiada entre dos artículos mejora el orden.", it: "Un foglio bianco fotografato tra due articoli rende la divisione più sicura.", de: "Ein weißes Blatt zwischen zwei Artikeln macht das Sortieren sicherer." },
    vc9_lit: { fr: "Je lis tes photos : {a} sur {b}", en: "Reading your photos: {a} of {b}", es: "Leyendo tus fotos: {a} de {b}", it: "Leggo le tue foto: {a} di {b}", de: "Fotos werden gelesen: {a} von {b}" },
    vc9_trop: { fr: "{n} photos au plus par série : les autres n’ont pas été prises.", en: "{n} photos at most per batch: the others were not added.", es: "{n} fotos como máximo por lote: las demás no se añadieron.", it: "Al massimo {n} foto per serie: le altre non sono state aggiunte.", de: "Höchstens {n} Fotos pro Stapel: die übrigen wurden nicht übernommen." },
    vc9_illisible1: { fr: "1 photo illisible ici (HEIC ?) : enregistre-la en JPEG.", en: "1 photo can’t be read here (HEIC?): save it as JPEG.", es: "1 foto ilegible aquí (¿HEIC?): guárdala en JPEG.", it: "1 foto illeggibile qui (HEIC?): salvala in JPEG.", de: "1 Foto hier nicht lesbar (HEIC?): als JPEG speichern." },
    vc9_illisibles: { fr: "{n} photos illisibles ici (HEIC ?) : enregistre-les en JPEG.", en: "{n} photos can’t be read here (HEIC?): save them as JPEG.", es: "{n} fotos ilegibles aquí (¿HEIC?): guárdalas en JPEG.", it: "{n} foto illeggibili qui (HEIC?): salvale in JPEG.", de: "{n} Fotos hier nicht lesbar (HEIC?): als JPEG speichern." },
    vc9_plein: { fr: "Plus de place dans Chrome : la photo n’est pas gardée.", en: "Chrome is out of space: the photo is not kept.", es: "Sin espacio en Chrome: la foto no se guardó.", it: "Spazio esaurito in Chrome: la foto non è salvata.", de: "Kein Platz mehr in Chrome: Foto nicht gespeichert." },
    vc9_pas_garde: { fr: "Pas gardé : Chrome n’a pas répondu. Réessaie.", en: "Not saved: Chrome did not answer. Try again.", es: "No guardado: Chrome no respondió. Reinténtalo.", it: "Non salvato: Chrome non ha risposto. Riprova.", de: "Nicht gespeichert: Chrome hat nicht geantwortet. Erneut versuchen." },
    vc9_connecte: { fr: "Connecte l’extension à ton compte VRM.", en: "Connect the extension to your VRM account.", es: "Conecta la extensión a tu cuenta VRM.", it: "Collega l’estensione al tuo account VRM.", de: "Verbinde die Erweiterung mit deinem VRM-Konto." },
    vc9_pas_su: { fr: "Ta série n’a pas pu être lue.", en: "Your batch could not be read.", es: "No se pudo leer tu lote.", it: "Impossibile leggere la tua serie.", de: "Dein Stapel konnte nicht gelesen werden." },
    vc9_reessayer: { fr: "Réessayer", en: "Try again", es: "Reintentar", it: "Riprova", de: "Erneut versuchen" },
    vc9_n: { fr: "{p} photos · {a} articles", en: "{p} photos · {a} items", es: "{p} fotos · {a} artículos", it: "{p} foto · {a} articoli", de: "{p} Fotos · {a} Artikel" },
    vc9_tri_s: { fr: "Glisse une photo d’un article à l’autre, ou touche-la.", en: "Drag a photo to another item, or tap it.", es: "Arrastra una foto a otro artículo, o tócala.", it: "Trascina una foto in un altro articolo, o toccala.", de: "Foto zu einem anderen Artikel ziehen oder antippen." },
    vc9_ou: { fr: "Où va cette photo ?", en: "Where does this photo go?", es: "¿Dónde va esta foto?", it: "Dove va questa foto?", de: "Wohin gehört dieses Foto?" },
    vc9_doute1: { fr: "1 article à vérifier avant de continuer.", en: "1 item to check before continuing.", es: "1 artículo por revisar antes de seguir.", it: "1 articolo da verificare prima di continuare.", de: "1 Artikel vor dem Fortfahren prüfen." },
    vc9_doutes: { fr: "{n} articles à vérifier avant de continuer.", en: "{n} items to check before continuing.", es: "{n} artículos por revisar antes de seguir.", it: "{n} articoli da verificare prima di continuare.", de: "{n} Artikel vor dem Fortfahren prüfen." },
    vc9_article: { fr: "Article {n}", en: "Item {n}", es: "Artículo {n}", it: "Articolo {n}", de: "Artikel {n}" },
    vc9_photo1: { fr: "1 photo", en: "1 photo", es: "1 foto", it: "1 foto", de: "1 Foto" },
    vc9_photos: { fr: "{n} photos", en: "{n} photos", es: "{n} fotos", it: "{n} foto", de: "{n} Fotos" },
    vc9_max20: { fr: "20 photos au plus par annonce.", en: "20 photos at most per listing.", es: "20 fotos como máximo por anuncio.", it: "Massimo 20 foto per annuncio.", de: "Höchstens 20 Fotos pro Anzeige." },
    vc9_bon: { fr: "C’est bon", en: "That’s right", es: "Está bien", it: "Va bene", de: "Passt" },
    vc9_separer: { fr: "Séparer ici", en: "Split here", es: "Separar aquí", it: "Separa qui", de: "Hier trennen" },
    vc9_retirer: { fr: "Mettre de côté", en: "Set aside", es: "Apartar", it: "Metti da parte", de: "Beiseitelegen" },
    vc9_ici: { fr: "Mettre ici", en: "Put here", es: "Poner aquí", it: "Metti qui", de: "Hierher" },
    vc9_fusionner: { fr: "Fusionner avec le précédent", en: "Merge with the previous one", es: "Unir con el anterior", it: "Unisci al precedente", de: "Mit vorigem verbinden" },
    vc9_nouveau: { fr: "Nouvel article", en: "New item", es: "Artículo nuevo", it: "Nuovo articolo", de: "Neuer Artikel" },
    vc9_nouveau_s: { fr: "Glisse une photo ici.", en: "Drag a photo here.", es: "Arrastra una foto aquí.", it: "Trascina qui una foto.", de: "Foto hierher ziehen." },
    vc9_cote: { fr: "Mises de côté", en: "Set aside", es: "Apartadas", it: "Messe da parte", de: "Beiseitegelegt" },
    vc9_cote_s: { fr: "Jamais publiées.", en: "Never published.", es: "Nunca se publican.", it: "Mai pubblicate.", de: "Werden nie veröffentlicht." },
    vc9_continuer1: { fr: "Continuer avec 1 article", en: "Continue with 1 item", es: "Seguir con 1 artículo", it: "Continua con 1 articolo", de: "Weiter mit 1 Artikel" },
    vc9_continuer: { fr: "Continuer avec {n} articles", en: "Continue with {n} items", es: "Seguir con {n} artículos", it: "Continua con {n} articoli", de: "Weiter mit {n} Artikeln" },
    vc9_recommencer: { fr: "Recommencer", en: "Start over", es: "Empezar de nuevo", it: "Ricomincia", de: "Neu beginnen" },
    vc9_oublier_q: { fr: "Effacer cette série de cet ordinateur ? Tes annonces Vinted ne changent pas.", en: "Delete this batch from this computer? Your Vinted listings don’t change.", es: "¿Borrar este lote de este ordenador? Tus anuncios de Vinted no cambian.", it: "Eliminare questa serie da questo computer? I tuoi annunci Vinted non cambiano.", de: "Diesen Stapel von diesem Computer löschen? Deine Vinted-Anzeigen bleiben." },
    vc9_oublier_oui: { fr: "Effacer", en: "Delete", es: "Borrar", it: "Elimina", de: "Löschen" },
    vc9_cours_oublier: { fr: "Un dépôt est en cours : arrête-le d’abord.", en: "A batch is being posted: stop it first.", es: "Hay una publicación en curso: detenla antes.", it: "Pubblicazione in corso: fermala prima.", de: "Es wird gerade eingestellt: erst stoppen." },
    vc9_fiches1: { fr: "1 annonce à préparer", en: "1 listing to prepare", es: "1 anuncio por preparar", it: "1 annuncio da preparare", de: "1 Anzeige vorzubereiten" },
    vc9_fiches: { fr: "{n} annonces à préparer", en: "{n} listings to prepare", es: "{n} anuncios por preparar", it: "{n} annunci da preparare", de: "{n} Anzeigen vorzubereiten" },
    vc9_fiches_s: { fr: "Rien ne part sans toi.", en: "Nothing is sent without you.", es: "Nada sale sin ti.", it: "Nulla parte senza di te.", de: "Ohne dich geht nichts raus." },
    vc9_ia: { fr: "Remplir avec l’IA", en: "Fill in with AI", es: "Rellenar con IA", it: "Compila con l’IA", de: "Mit KI ausfüllen" },
    vc9_ia_un: { fr: "L’IA regarde tes photos…", en: "The AI is looking at your photos…", es: "La IA mira tus fotos…", it: "L’IA guarda le tue foto…", de: "Die KI sieht deine Fotos an…" },
    vc9_ia_tout: { fr: "Tout remplir avec l’IA", en: "Fill everything in with AI", es: "Rellenar todo con IA", it: "Compila tutto con l’IA", de: "Alles mit KI ausfüllen" },
    vc9_ia_cours: { fr: "L’IA remplit l’article {a} sur {b}", en: "The AI is filling in item {a} of {b}", es: "La IA rellena el artículo {a} de {b}", it: "L’IA compila l’articolo {a} di {b}", de: "Die KI füllt Artikel {a} von {b} aus" },
    vc9_ia_ok: { fr: "Rempli. Vérifie, puis mets ton prix.", en: "Filled in. Check, then set your price.", es: "Rellenado. Revisa y pon tu precio.", it: "Compilato. Verifica e metti il prezzo.", de: "Ausgefüllt. Prüfe und setze deinen Preis." },
    vc9_ia_compte: { fr: "({u} sur {t} ce mois-ci)", en: "({u} of {t} this month)", es: "({u} de {t} este mes)", it: "({u} di {t} questo mese)", de: "({u} von {t} diesen Monat)" },
    vc9_ia_epuise: { fr: "Tes annonces IA du mois sont utilisées. Tu peux remplir à la main.", en: "You’ve used this month’s AI listings. You can fill in by hand.", es: "Has usado tus anuncios IA del mes. Puedes rellenar a mano.", it: "Hai usato gli annunci IA del mese. Puoi compilare a mano.", de: "Deine KI-Anzeigen für diesen Monat sind aufgebraucht. Du kannst von Hand ausfüllen." },
    vc9_ia_hors: { fr: "L’IA n’est pas dans ton offre. Tu peux remplir à la main.", en: "AI is not in your plan. You can fill in by hand.", es: "La IA no está en tu oferta. Puedes rellenar a mano.", it: "L’IA non è nella tua offerta. Puoi compilare a mano.", de: "KI ist nicht in deinem Angebot. Du kannst von Hand ausfüllen." },
    vc9_ia_chrome: { fr: "L’IA de Chrome n’est pas prête ici. Télécharge-la dans VRM, ou remplis à la main.", en: "Chrome’s AI isn’t ready here. Download it in VRM, or fill in by hand.", es: "La IA de Chrome no está lista aquí. Descárgala en VRM o rellena a mano.", it: "L’IA di Chrome non è pronta qui. Scaricala in VRM o compila a mano.", de: "Chromes KI ist hier nicht bereit. Lade sie in VRM oder fülle von Hand aus." },
    vc9_ia_vite: { fr: "Trop de demandes d’un coup. Réessaie dans une minute.", en: "Too many requests at once. Try again in a minute.", es: "Demasiadas peticiones. Reinténtalo en un minuto.", it: "Troppe richieste insieme. Riprova tra un minuto.", de: "Zu viele Anfragen. In einer Minute erneut versuchen." },
    vc9_ia_muette: { fr: "L’IA n’a rien trouvé de sûr. Remplis cet article à la main.", en: "The AI found nothing certain. Fill in this item by hand.", es: "La IA no encontró nada seguro. Rellena este artículo a mano.", it: "L’IA non ha trovato nulla di sicuro. Compila a mano.", de: "Die KI fand nichts Sicheres. Fülle diesen Artikel von Hand aus." },
    vc9_ia_pas_su: { fr: "L’IA n’a pas répondu. Rien n’a changé.", en: "The AI did not answer. Nothing changed.", es: "La IA no respondió. Nada ha cambiado.", it: "L’IA non ha risposto. Nulla è cambiato.", de: "Die KI hat nicht geantwortet. Nichts geändert." },
    vc9_offre: { fr: "Voir l’offre au-dessus", en: "See the next plan", es: "Ver la oferta superior", it: "Vedi l’offerta superiore", de: "Nächstes Angebot ansehen" },
    vc9_manque: { fr: "Il manque : {l}", en: "Missing: {l}", es: "Falta: {l}", it: "Manca: {l}", de: "Fehlt: {l}" },
    vc9_pret: { fr: "Prête", en: "Ready", es: "Lista", it: "Pronto", de: "Bereit" },
    vc9_aucun_pret: { fr: "Complète une annonce pour la publier.", en: "Complete a listing to publish it.", es: "Completa un anuncio para publicarlo.", it: "Completa un annuncio per pubblicarlo.", de: "Vervollständige eine Anzeige zum Veröffentlichen." },
    vc9_reste1: { fr: "1 annonce à compléter.", en: "1 listing to complete.", es: "1 anuncio por completar.", it: "1 annuncio da completare.", de: "1 Anzeige unvollständig." },
    vc9_reste: { fr: "{n} annonces à compléter.", en: "{n} listings to complete.", es: "{n} anuncios por completar.", it: "{n} annunci da completare.", de: "{n} Anzeigen unvollständig." },
    vc9_vingt: { fr: "20 annonces au plus à la fois : les suivantes partent ensuite.", en: "20 listings at most at a time: the rest go next.", es: "20 anuncios como máximo a la vez: los demás van después.", it: "Massimo 20 annunci alla volta: gli altri partono dopo.", de: "Höchstens 20 Anzeigen auf einmal: der Rest folgt danach." },
    vc9_brouillon: { fr: "Garder en brouillon", en: "Save as drafts", es: "Guardar en borrador", it: "Tieni in bozza", de: "Als Entwurf behalten" },
    vc9_publier1: { fr: "Publier cette annonce", en: "Publish this listing", es: "Publicar este anuncio", it: "Pubblica questo annuncio", de: "Diese Anzeige veröffentlichen" },
    vc9_publier: { fr: "Publier ces {n}", en: "Publish these {n}", es: "Publicar estos {n}", it: "Pubblica questi {n}", de: "Diese {n} veröffentlichen" },
    vc9_conf_p1: { fr: "Publier 1 annonce sur {c} ?", en: "Publish 1 listing on {c}?", es: "¿Publicar 1 anuncio en {c}?", it: "Pubblicare 1 annuncio su {c}?", de: "1 Anzeige auf {c} veröffentlichen?" },
    vc9_conf_p: { fr: "Publier {n} annonces sur {c} ?", en: "Publish {n} listings on {c}?", es: "¿Publicar {n} anuncios en {c}?", it: "Pubblicare {n} annunci su {c}?", de: "{n} Anzeigen auf {c} veröffentlichen?" },
    vc9_conf_b1: { fr: "Garder 1 annonce en brouillon sur {c} ?", en: "Save 1 listing as a draft on {c}?", es: "¿Guardar 1 anuncio en borrador en {c}?", it: "Tenere 1 annuncio in bozza su {c}?", de: "1 Anzeige als Entwurf auf {c} behalten?" },
    vc9_conf_b: { fr: "Garder {n} annonces en brouillon sur {c} ?", en: "Save {n} listings as drafts on {c}?", es: "¿Guardar {n} anuncios en borrador en {c}?", it: "Tenere {n} annunci in bozza su {c}?", de: "{n} Anzeigen als Entwurf auf {c} behalten?" },
    vc9_rythme: { fr: "Une toutes les 1 à 3 minutes.", en: "One every 1 to 3 minutes.", es: "Uno cada 1 a 3 minutos.", it: "Uno ogni 1-3 minuti.", de: "Eine alle 1 bis 3 Minuten." },
    vc9_confirmer: { fr: "Confirmer", en: "Confirm", es: "Confirmar", it: "Conferma", de: "Bestätigen" },
    vc9_cours: { fr: "En cours : {a} sur {b}. Garde Chrome ouvert.", en: "In progress: {a} of {b}. Keep Chrome open.", es: "En curso: {a} de {b}. Deja Chrome abierto.", it: "In corso: {a} di {b}. Tieni Chrome aperto.", de: "Läuft: {a} von {b}. Chrome offen lassen." },
    vc9_arreter: { fr: "Arrêter", en: "Stop", es: "Parar", it: "Ferma", de: "Stoppen" },
    vc9_d_cours: { fr: "En cours…", en: "In progress…", es: "En curso…", it: "In corso…", de: "Läuft…" },
    vc9_d_attente: { fr: "En attente", en: "Waiting", es: "En espera", it: "In attesa", de: "Wartet" },
    vc9_d_enligne: { fr: "En ligne", en: "Online", es: "En línea", it: "Online", de: "Online" },
    vc9_d_brouillon: { fr: "En brouillon sur Vinted", en: "Draft on Vinted", es: "En borrador en Vinted", it: "In bozza su Vinted", de: "Entwurf auf Vinted" },
    vc9_d_arret: { fr: "Arrêtée : rien n’est parti", en: "Stopped: nothing was sent", es: "Detenido: no salió nada", it: "Fermato: nulla è partito", de: "Gestoppt: nichts gesendet" },
    vc9_ko: { fr: "Ça n’a pas marché. Réessaie dans un moment.", en: "That didn’t work. Try again shortly.", es: "No ha funcionado. Reinténtalo en un momento.", it: "Non ha funzionato. Riprova tra poco.", de: "Hat nicht geklappt. Gleich noch einmal versuchen." },
    pa9_titre: { fr: "Gagne {p} % chaque mois, par filleul", en: "Earn {p}% every month, per referral", es: "Gana un {p} % cada mes, por recomendado", it: "Guadagna il {p}% ogni mese, per invitato", de: "Verdiene {p} % jeden Monat, pro Empfehlung" },
    pa9_regle: { fr: "Il a −{r} % sur son premier mois payé.", en: "They get {r}% off their first paid month.", es: "Tiene −{r} % en su primer mes pagado.", it: "Ha −{r}% sul primo mese pagato.", de: "Er bekommt {r} % auf den ersten bezahlten Monat." },
    pa9_message: { fr: "Je t’offre −{r} % sur ton premier mois de VRM :", en: "Here’s {r}% off your first month of VRM:", es: "Te regalo −{r} % en tu primer mes de VRM:", it: "Ti offro −{r}% sul primo mese di VRM:", de: "Ich schenke dir {r} % auf deinen ersten Monat VRM:" },
    pa9_partager: { fr: "Partager", en: "Share", es: "Compartir", it: "Condividi", de: "Teilen" },
    pa9_texte_copie: { fr: "Message copié", en: "Message copied", es: "Mensaje copiado", it: "Messaggio copiato", de: "Nachricht kopiert" },
    pa9_ferme: { fr: "Le parrainage n’est pas encore ouvert.", en: "Referrals aren’t open yet.", es: "Las recomendaciones aún no están abiertas.", it: "Gli inviti non sono ancora aperti.", de: "Empfehlungen sind noch nicht geöffnet." },
    pa9_pas_su: { fr: "Pas lu : VRM n’a pas répondu.", en: "Not read: VRM did not answer.", es: "No leído: VRM no respondió.", it: "Non letto: VRM non ha risposto.", de: "Nicht gelesen: VRM hat nicht geantwortet." },
    pa9_total: { fr: "Gagné au total", en: "Earned in total", es: "Ganado en total", it: "Guadagno totale", de: "Insgesamt verdient" },
    pa9_mois: { fr: "Ce mois-ci", en: "This month", es: "Este mes", it: "Questo mese", de: "Diesen Monat" },
    pa9_attente: { fr: "En attente", en: "Pending", es: "Pendiente", it: "In attesa", de: "Ausstehend" },
    pa9_inscrits: { fr: "Filleuls inscrits", en: "Referrals signed up", es: "Recomendados inscritos", it: "Invitati iscritti", de: "Angemeldete Empfehlungen" },
    pa9_payants: { fr: "Qui paient", en: "Paying", es: "Que pagan", it: "Paganti", de: "Zahlend" },
    pa9_toucher: { fr: "Comment toucher tes gains", en: "How to receive your earnings", es: "Cómo cobrar tus ganancias", it: "Come ricevere i guadagni", de: "Wie du dein Geld bekommst" },
    pa9_m_credit: { fr: "Sur mon abonnement", en: "On my subscription", es: "En mi suscripción", it: "Sul mio abbonamento", de: "Auf mein Abo" },
    pa9_m_virement: { fr: "Par virement", en: "By bank transfer", es: "Por transferencia", it: "Con bonifico", de: "Per Überweisung" },
    pa9_credit: { fr: "Tes gains baissent ta prochaine facture.", en: "Your earnings lower your next bill.", es: "Tus ganancias bajan tu próxima factura.", it: "I guadagni riducono la prossima fattura.", de: "Dein Guthaben senkt deine nächste Rechnung." },
    pa9_virement: { fr: "Prêt à retirer : {v}. Retrait dès {s}.", en: "Ready to withdraw: {v}. From {s}.", es: "Listo para retirar: {v}. Desde {s}.", it: "Pronto da prelevare: {v}. Da {s}.", de: "Auszahlbar: {v}. Ab {s}." },
    pa9_retirer: { fr: "Retirer mes gains (dès {s})", en: "Withdraw my earnings (from {s})", es: "Retirar mis ganancias (desde {s})", it: "Preleva i guadagni (da {s})", de: "Guthaben auszahlen (ab {s})" },
    pa9_demande: { fr: "C’est noté : tes gains sont dans la liste à verser. VRM te contacte.", en: "Noted: your earnings are on the payout list. VRM will contact you.", es: "Anotado: tus ganancias están en la lista de pagos. VRM te contactará.", it: "Annotato: i guadagni sono nella lista dei pagamenti. VRM ti contatta.", de: "Notiert: dein Guthaben steht auf der Auszahlungsliste. VRM meldet sich." },
    pa9_sans_abo: { fr: "Sans abonnement en cours, tes gains partent par virement.", en: "Without an active plan, your earnings go by transfer.", es: "Sin suscripción activa, tus ganancias van por transferencia.", it: "Senza abbonamento attivo, i guadagni arrivano con bonifico.", de: "Ohne aktives Abo wird überwiesen." },
    pa9_filleuls: { fr: "Tes filleuls", en: "Your referrals", es: "Tus recomendados", it: "I tuoi invitati", de: "Deine Empfehlungen" },
    pa9_aucun: { fr: "Personne encore. Partage ton lien.", en: "No one yet. Share your link.", es: "Nadie todavía. Comparte tu enlace.", it: "Ancora nessuno. Condividi il link.", de: "Noch niemand. Teile deinen Link." },
    pa9_filleul: { fr: "Filleul {n}", en: "Referral {n}", es: "Recomendado {n}", it: "Invitato {n}", de: "Empfehlung {n}" },
    pa9_le: { fr: "inscrit le {d}", en: "signed up on {d}", es: "inscrito el {d}", it: "iscritto il {d}", de: "angemeldet am {d}" },
    pa9_e_inscrit: { fr: "Inscrit", en: "Signed up", es: "Inscrito", it: "Iscritto", de: "Angemeldet" },
    pa9_e_essai: { fr: "En essai", en: "On trial", es: "En prueba", it: "In prova", de: "In Testphase" },
    pa9_e_paie: { fr: "Paie", en: "Paying", es: "Paga", it: "Paga", de: "Zahlt" },
    pa9_e_arrete: { fr: "Arrêté", en: "Stopped", es: "Terminado", it: "Interrotto", de: "Beendet" },
    pa9_e_rembourse: { fr: "Remboursé", en: "Refunded", es: "Reembolsado", it: "Rimborsato", de: "Erstattet" },
    pa9_e_refuse: { fr: "Pas retenu", en: "Not accepted", es: "No aceptado", it: "Non accettato", de: "Nicht anerkannt" },
    mo_pas_liste: { fr: "{k} : choisis dans la liste de Vinted.", en: "{k}: choose from Vinted’s list.", es: "{k}: elige en la lista de Vinted.", it: "{k}: scegli dalla lista di Vinted.", de: "{k}: aus der Vinted-Liste wählen." },
    rt9_titre: { fr: "Réécrire le texte avec l’IA", en: "Rewrite the text with AI", es: "Reescribir el texto con IA", it: "Riscrivi il testo con l’IA", de: "Text mit KI neu schreiben" },
    rt9_sous: { fr: "Les faits et les défauts restent.", en: "Facts and flaws stay.", es: "Los datos y defectos se mantienen.", it: "Fatti e difetti restano.", de: "Fakten und Mängel bleiben." },
    rt9_cours: { fr: "L’IA réécrit l’article {a} sur {b}…", en: "The AI is rewriting item {a} of {b}…", es: "La IA reescribe el artículo {a} de {b}…", it: "L’IA riscrive l’articolo {a} di {b}…", de: "Die KI schreibt Artikel {a} von {b} neu…" },
    rt9_avant: { fr: "Avant", en: "Before", es: "Antes", it: "Prima", de: "Vorher" },
    rt9_apres: { fr: "Après", en: "After", es: "Después", it: "Dopo", de: "Nachher" },
    rt9_garder: { fr: "Garder l’ancien", en: "Keep the old text", es: "Mantener el antiguo", it: "Tieni il vecchio", de: "Alten Text behalten" },
    rt9_nouveau: { fr: "Prendre le nouveau", en: "Use the new text", es: "Usar el nuevo", it: "Usa il nuovo", de: "Neuen Text nehmen" },
    rt9_ancien_part: { fr: "L’ancien texte partira.", en: "The old text will be used.", es: "Se usará el texto antiguo.", it: "Verrà usato il vecchio testo.", de: "Der alte Text wird verwendet." },
    rt9_epuise: { fr: "Tes textes IA du mois sont utilisés : l’ancien texte partira.", en: "You’ve used this month’s AI texts: the old text will be used.", es: "Has usado tus textos IA del mes: se usará el antiguo.", it: "Hai usato i testi IA del mese: verrà usato il vecchio.", de: "KI-Texte dieses Monats aufgebraucht: der alte Text wird verwendet." },
    rt9_refusee: { fr: "L’IA n’a rien proposé de sûr : l’ancien texte partira.", en: "The AI proposed nothing safe: the old text will be used.", es: "La IA no propuso nada seguro: se usará el antiguo.", it: "L’IA non ha proposto nulla di sicuro: verrà usato il vecchio.", de: "Die KI schlug nichts Sicheres vor: der alte Text wird verwendet." },
    rt9_chrome: { fr: "L’IA de Chrome n’est pas prête ici : l’ancien texte partira.", en: "Chrome’s AI isn’t ready here: the old text will be used.", es: "La IA de Chrome no está lista: se usará el antiguo.", it: "L’IA di Chrome non è pronta: verrà usato il vecchio.", de: "Chromes KI ist nicht bereit: der alte Text wird verwendet." },
    rt9_pas_su: { fr: "Pas lu : l’ancien texte partira.", en: "Not read: the old text will be used.", es: "No leído: se usará el texto antiguo.", it: "Non letto: verrà usato il vecchio testo.", de: "Nicht gelesen: der alte Text wird verwendet." },
    // 5.802 (`parrainlien`, tout-faire 3.1-3.2)
    of8_mon_lien: { fr: "Ton lien de parrain", en: "Your referral link", es: "Tu enlace de padrino", it: "Il tuo link di invito", de: "Dein Empfehlungslink" },
    of8_copier: { fr: "Copier", en: "Copy", es: "Copiar", it: "Copia", de: "Kopieren" },
    of8_copie: { fr: "Copié", en: "Copied", es: "Copiado", it: "Copiato", de: "Kopiert" },
    of8_filleuls: { fr: "Voir mes filleuls", en: "See my referrals", es: "Ver mis ahijados", it: "Vedi i miei invitati", de: "Meine Empfehlungen ansehen" },
    aide6_support: { fr: "Écrire au support", en: "Write to support", es: "Escribir al soporte", it: "Scrivi all’assistenza", de: "Support kontaktieren" },
    cp8_bloque: { fr: "Bloqué par Vinted", en: "Blocked by Vinted", es: "Bloqueada por Vinted", it: "Bloccato da Vinted", de: "Von Vinted gesperrt" },
    sa_r_bloque: { fr: "Vinted a bloqué ce compte.", en: "Vinted blocked this account.", es: "Vinted bloqueó esta cuenta.", it: "Vinted ha bloccato questo account.", de: "Vinted hat dieses Konto gesperrt." },
    sa_r_restreint: { fr: "Vinted a restreint ce compte jusqu’au {d}.", en: "Vinted restricted this account until {d}.", es: "Vinted restringió esta cuenta hasta el {d}.", it: "Vinted ha limitato questo account fino al {d}.", de: "Vinted hat dieses Konto bis {d} eingeschränkt." },
    sa_r_restreint_sans: { fr: "Vinted a restreint ce compte.", en: "Vinted restricted this account.", es: "Vinted restringió esta cuenta.", it: "Vinted ha limitato questo account.", de: "Vinted hat dieses Konto eingeschränkt." },
    sa_r_suspendu: { fr: "Vinted a suspendu ce compte.", en: "Vinted suspended this account.", es: "Vinted suspendió esta cuenta.", it: "Vinted ha sospeso questo account.", de: "Vinted hat dieses Konto gesperrt." },
    sa_r_captcha: { fr: "Vinted a demandé une vérification : VRM s’est arrêté.", en: "Vinted asked for a check: VRM stopped.", es: "Vinted pidió una verificación: VRM se detuvo.", it: "Vinted ha chiesto una verifica: VRM si è fermato.", de: "Vinted hat eine Prüfung verlangt: VRM hat angehalten." },
    sa_r_moderation: { fr: "Vinted a modéré ce compte : VRM s’est arrêté.", en: "Vinted moderated this account: VRM stopped.", es: "Vinted moderó esta cuenta: VRM se detuvo.", it: "Vinted ha moderato questo account: VRM si è fermato.", de: "Vinted hat dieses Konto moderiert: VRM hat angehalten." },
    sa_r_deconnecte: { fr: "Ce compte n’est plus connecté sur vinted.fr.", en: "This account is no longer signed in on vinted.fr.", es: "Esta cuenta ya no está conectada en vinted.fr.", it: "Questo account non è più connesso su vinted.fr.", de: "Dieses Konto ist auf vinted.fr nicht mehr angemeldet." },
    sa_r_pause_vinted: { fr: "Vinted a demandé de ralentir : pause jusqu’à {h}.", en: "Vinted asked to slow down: paused until {h}.", es: "Vinted pidió ir más despacio: pausa hasta las {h}.", it: "Vinted ha chiesto di rallentare: pausa fino alle {h}.", de: "Vinted bat um Verlangsamung: Pause bis {h}." },
    sa_r_plafond_heure: { fr: "Limite de l’heure atteint.", en: "Hourly limit reached.", es: "Límite por hora alcanzado.", it: "Limite orario raggiunto.", de: "Stundenlimit erreicht." },
    sa_r_plafond_jour: { fr: "Limite du jour atteint.", en: "Daily limit reached.", es: "Límite diario alcanzado.", it: "Limite giornaliero raggiunto.", de: "Tageslimit erreicht." },
    sa_r_prudence: { fr: "Prudence après un refus de Vinted, jusqu’à {h}.", en: "Careful mode after a Vinted refusal, until {h}.", es: "Prudencia tras un rechazo de Vinted, hasta las {h}.", it: "Prudenza dopo un rifiuto di Vinted, fino alle {h}.", de: "Vorsicht nach einer Ablehnung von Vinted, bis {h}." },
    sa_r_refus: { fr: "Vinted a refusé une demande ces dernières 24 h.", en: "Vinted refused a request in the last 24 h.", es: "Vinted rechazó una petición en las últimas 24 h.", it: "Vinted ha rifiutato una richiesta nelle ultime 24 h.", de: "Vinted hat in den letzten 24 h eine Anfrage abgelehnt." },
    sa_r_verification_recente: { fr: "Une vérification de Vinted ces dernières 24 h.", en: "A Vinted check in the last 24 h.", es: "Una verificación de Vinted en las últimas 24 h.", it: "Una verifica di Vinted nelle ultime 24 h.", de: "Eine Vinted-Prüfung in den letzten 24 h." },
    sa_r_pas_vu: { fr: "Un geste n’a pas été vu à l’écran ces dernières 24 h.", en: "An action wasn’t seen on screen in the last 24 h.", es: "Un gesto no se vio en pantalla en las últimas 24 h.", it: "Un’azione non è stata vista sullo schermo nelle ultime 24 h.", de: "Eine Aktion war in den letzten 24 h nicht auf dem Bildschirm zu sehen." },
    sa_r_presque_plafond: { fr: "Près de la limite (80 %).", en: "Close to the limit (80%).", es: "Cerca del límite (80 %).", it: "Vicino al limite (80%).", de: "Nahe am Limit (80 %)." },
    sa_g_bloque: { fr: "Regarde la question « compte bloqué » dans VRM.", en: "Check the “blocked account” question in VRM.", es: "Mira la pregunta «cuenta bloqueada» en VRM.", it: "Guarda la domanda «account bloccato» in VRM.", de: "Sieh dir die Frage „Konto gesperrt“ in VRM an." },
    sa_g_restreint: { fr: "Rien d’automatique jusqu’à la levée ; répondre reste possible.", en: "Nothing automatic until it is lifted; replying still works.", es: "Nada automático hasta que se levante; responder sigue siendo posible.", it: "Niente di automatico fino alla revoca; rispondere resta possibile.", de: "Nichts Automatisches bis zur Aufhebung; Antworten bleibt möglich." },
    sa_g_verification: { fr: "Fais la vérification sur vinted.fr, puis touche « Reprendre » dans VRM.", en: "Do the check on vinted.fr, then tap “Resume” in VRM.", es: "Haz la verificación en vinted.fr y pulsa «Reanudar» en VRM.", it: "Fai la verifica su vinted.fr, poi tocca «Riprendi» in VRM.", de: "Mach die Prüfung auf vinted.fr und tippe dann in VRM auf „Fortsetzen“." },
    sa_g_regarder: { fr: "Regarde Ma journée dans VRM, puis touche « Reprendre ».", en: "Check My day in VRM, then tap “Resume”.", es: "Mira Mi día en VRM y pulsa «Reanudar».", it: "Guarda La mia giornata in VRM, poi tocca «Riprendi».", de: "Sieh dir Mein Tag in VRM an und tippe auf „Fortsetzen“." },
    sa_g_reconnecter: { fr: "Reconnecte-toi sur vinted.fr.", en: "Sign in again on vinted.fr.", es: "Vuelve a conectarte en vinted.fr.", it: "Accedi di nuovo su vinted.fr.", de: "Melde dich auf vinted.fr wieder an." },
    sa_g_attendre: { fr: "Rien à faire : VRM reprend seul.", en: "Nothing to do: VRM resumes on its own.", es: "Nada que hacer: VRM se reanuda solo.", it: "Niente da fare: VRM riprende da solo.", de: "Nichts zu tun: VRM macht von selbst weiter." },
    sa_g_demain: { fr: "Rien à faire : VRM reprend demain.", en: "Nothing to do: VRM resumes tomorrow.", es: "Nada que hacer: VRM sigue mañana.", it: "Niente da fare: VRM riprende domani.", de: "Nichts zu tun: VRM macht morgen weiter." },
    sa_g_ralentir: { fr: "Laisse VRM ralentir ; évite les envois en série pour l’instant.", en: "Let VRM slow down; avoid batch sends for now.", es: "Deja que VRM vaya despacio; evita envíos en serie por ahora.", it: "Lascia rallentare VRM; evita invii in serie per ora.", de: "Lass VRM langsamer werden; vermeide vorerst Serienversand." },
    sa_g_regarder_onglet: { fr: "Regarde l’onglet de travail : la page de Vinted a peut-être changé.", en: "Look at the work tab: Vinted’s page may have changed.", es: "Mira la pestaña de trabajo: la página de Vinted quizá cambió.", it: "Guarda la scheda di lavoro: la pagina di Vinted forse è cambiata.", de: "Sieh dir den Arbeits-Tab an: die Vinted-Seite hat sich vielleicht geändert." },
    sa_l_heure: { fr: "Actions cette heure", en: "Actions this hour", es: "Acciones esta hora", it: "Azioni in quest’ora", de: "Aktionen diese Stunde" },
    sa_l_jour: { fr: "Actions aujourd’hui", en: "Actions today", es: "Acciones hoy", it: "Azioni oggi", de: "Aktionen heute" },
    sa_l_favoris: { fr: "Favoris contactés", en: "Favourites contacted", es: "Favoritos contactados", it: "Preferiti contattati", de: "Kontaktierte Favoriten" },
    sa_l_refus: { fr: "Refus de Vinted (24 h)", en: "Vinted refusals (24 h)", es: "Rechazos de Vinted (24 h)", it: "Rifiuti di Vinted (24 h)", de: "Vinted-Ablehnungen (24 h)" },
    sa_l_verifs: { fr: "Vérifications (24 h)", en: "Checks (24 h)", es: "Verificaciones (24 h)", it: "Verifiche (24 h)", de: "Prüfungen (24 h)" },
    sa_l_pasvu: { fr: "Gestes « pas vus » (24 h)", en: "Actions “not seen” (24 h)", es: "Gestos «no vistos» (24 h)", it: "Azioni «non viste» (24 h)", de: "Aktionen „nicht gesehen“ (24 h)" },
    sa_l_derniere: { fr: "Dernière vérification", en: "Last check", es: "Última verificación", it: "Ultima verifica", de: "Letzte Prüfung" },
    sa_l_pause: { fr: "Pause en cours", en: "Current pause", es: "Pausa en curso", it: "Pausa in corso", de: "Laufende Pause" },
    sa_l_bloque: { fr: "Compte bloqué", en: "Account blocked", es: "Cuenta bloqueada", it: "Account bloccato", de: "Konto gesperrt" },
    sa_l_restreint: { fr: "Restriction", en: "Restriction", es: "Restricción", it: "Limitazione", de: "Einschränkung" },
    // ══ 5.438 (`santenote`, `precieux`, `relancesansachat`, `lotauto`, `brouillonsauto`, `demasquee`) ══
    sn_titre: { fr: "Note de santé", en: "Health score", es: "Nota de salud", it: "Punteggio di salute", de: "Gesundheitsnote" },
    sn_sur: { fr: "{n}/100", en: "{n}/100", es: "{n}/100", it: "{n}/100", de: "{n}/100" },
    sn_passu: { fr: "Pas sue : le carnet de ce compte n’a pas pu être lu.", en: "Unknown: this account’s log could not be read.", es: "Desconocida: no se pudo leer el registro de esta cuenta.", it: "Non nota: il registro di questo account non è leggibile.", de: "Unbekannt: Das Protokoll dieses Kontos ist nicht lesbar." },
    sn_ph_normale: { fr: "Rythme normal : {cap}/h", en: "Normal pace: {cap}/h", es: "Ritmo normal: {cap}/h", it: "Ritmo normale: {cap}/h", de: "Normales Tempo: {cap}/h" },
    sn_ph_reduite: { fr: "Rythme réduit à {cap}/h : {raison}", en: "Pace reduced to {cap}/h: {raison}", es: "Ritmo reducido a {cap}/h: {raison}", it: "Ritmo ridotto a {cap}/h: {raison}", de: "Tempo auf {cap}/h gesenkt: {raison}" },
    sn_ph_reduite_precieux: { fr: "Rythme réduit à {cap}/h : {raison} · compte précieux", en: "Pace reduced to {cap}/h: {raison} · precious account", es: "Ritmo reducido a {cap}/h: {raison} · cuenta valiosa", it: "Ritmo ridotto a {cap}/h: {raison} · account prezioso", de: "Tempo auf {cap}/h gesenkt: {raison} · wertvolles Konto" },
    sn_ph_precieux: { fr: "Rythme réduit à {cap}/h : compte précieux", en: "Pace reduced to {cap}/h: precious account", es: "Ritmo reducido a {cap}/h: cuenta valiosa", it: "Ritmo ridotto a {cap}/h: account prezioso", de: "Tempo auf {cap}/h gesenkt: wertvolles Konto" },
    sn_raison: { fr: "{n} {k} en {h} h", en: "{n} {k} in {h} h", es: "{n} {k} en {h} h", it: "{n} {k} in {h} h", de: "{n} {k} in {h} Std." },
    sn_raison_vues: { fr: "vues en baisse de {pct} %", en: "views down {pct}%", es: "visitas en baja un {pct} %", it: "visualizzazioni in calo del {pct}%", de: "Aufrufe {pct} % weniger" },
    sn_k_captcha: { fr: "vérification(s) demandée(s)", en: "check(s) requested", es: "verificación(es) pedida(s)", it: "verifica/e richiesta/e", de: "Prüfung(en) verlangt" },
    sn_k_403: { fr: "refus 403", en: "403 refusal(s)", es: "rechazo(s) 403", it: "rifiuto/i 403", de: "403-Ablehnung(en)" },
    sn_k_429: { fr: "« trop de requêtes » (429)", en: "“too many requests” (429)", es: "«demasiadas solicitudes» (429)", it: "«troppe richieste» (429)", de: "„zu viele Anfragen“ (429)" },
    sn_k_refus: { fr: "geste(s) refusé(s) par Vinted", en: "action(s) refused by Vinted", es: "gesto(s) rechazado(s) por Vinted", it: "azione/i rifiutata/e da Vinted", de: "von Vinted abgelehnte Aktion(en)" },
    sn_k_msgrefus: { fr: "message(s) refusé(s)", en: "message(s) refused", es: "mensaje(s) rechazado(s)", it: "messaggio/i rifiutato/i", de: "abgelehnte Nachricht(en)" },
    sn_k_pasvu: { fr: "geste(s) « pas vu(s) »", en: "action(s) “not seen”", es: "gesto(s) «no visto(s)»", it: "azione/i «non vista/e»", de: "Aktion(en) „nicht gesehen“" },
    sn_k_masquee: { fr: "annonce(s) masquée(s) par Vinted", en: "listing(s) hidden by Vinted", es: "anuncio(s) oculto(s) por Vinted", it: "annuncio/i nascosto/i da Vinted", de: "von Vinted verborgene(s) Angebot(e)" },
    sn_k_vues: { fr: "vues en baisse", en: "falling views", es: "visitas en baja", it: "visualizzazioni in calo", de: "sinkende Aufrufe" },
    sn_point: { fr: "{n24} en 24 h · {n72} en 72 h", en: "{n24} in 24 h · {n72} in 72 h", es: "{n24} en 24 h · {n72} en 72 h", it: "{n24} in 24 h · {n72} in 72 h", de: "{n24} in 24 Std. · {n72} in 72 Std." },
    sn_point_vues: { fr: "{apres} vues ces 3 jours contre {avant} les 3 jours d’avant", en: "{apres} views these 3 days vs {avant} the 3 days before", es: "{apres} visitas estos 3 días frente a {avant} los 3 anteriores", it: "{apres} visualizzazioni in 3 giorni contro {avant} nei 3 precedenti", de: "{apres} Aufrufe in 3 Tagen gegenüber {avant} davor" },
    sn_retire: { fr: "−{r}", en: "−{r}", es: "−{r}", it: "−{r}", de: "−{r}" },
    sn_aucun: { fr: "Rien retiré : aucun refus, aucune vérification, aucune annonce masquée ces 72 h.", en: "Nothing taken off: no refusal, no check, no hidden listing in 72 h.", es: "Nada restado: ningún rechazo, verificación ni anuncio oculto en 72 h.", it: "Niente tolto: nessun rifiuto, verifica o annuncio nascosto in 72 h.", de: "Nichts abgezogen: keine Ablehnung, Prüfung oder verborgenes Angebot in 72 Std." },
    sn_manque_masquees: { fr: "Annonces masquées : pas lues — pas comptées", en: "Hidden listings: not read — not counted", es: "Anuncios ocultos: no leídos — no contados", it: "Annunci nascosti: non letti — non contati", de: "Verborgene Angebote: nicht gelesen — nicht gezählt" },
    sn_manque_vues: { fr: "Vues : pas assez de lectures pour juger — pas comptées", en: "Views: not enough readings to judge — not counted", es: "Visitas: lecturas insuficientes — no contadas", it: "Visualizzazioni: letture insufficienti — non contate", de: "Aufrufe: zu wenige Messungen — nicht gezählt" },
    sn_remonte: { fr: "La note remonte seule : un événement compte en entier 24 h, à moitié jusqu’à 48 h, au quart jusqu’à 72 h. Rythme gardé : 85 et plus toute, 70 à 84 : 60 %, 50 à 69 : 40 %, moins de 50 : 20 %.", en: "The score recovers by itself: an event counts fully for 24 h, half until 48 h, a quarter until 72 h. Pace kept: 85+ all, 70–84: 60%, 50–69: 40%, under 50: 20%.", es: "La nota sube sola: un evento cuenta entero 24 h, la mitad hasta 48 h, un cuarto hasta 72 h. Ritmo: 85 o más todo, 70–84: 60 %, 50–69: 40 %, menos de 50: 20 %.", it: "Il punteggio risale da solo: un evento conta per intero 24 h, a metà fino a 48 h, un quarto fino a 72 h. Ritmo: 85+ tutto, 70–84: 60%, 50–69: 40%, sotto 50: 20%.", de: "Die Note erholt sich selbst: ein Ereignis zählt 24 Std. voll, bis 48 Std. halb, bis 72 Std. ein Viertel. Tempo: ab 85 alles, 70–84: 60 %, 50–69: 40 %, unter 50: 20 %." },
    sn_voir: { fr: "Voir la santé", en: "See health", es: "Ver la salud", it: "Vedi la salute", de: "Zustand ansehen" },
    pr_titre: { fr: "Compte précieux", en: "Precious account", es: "Cuenta valiosa", it: "Account prezioso", de: "Wertvolles Konto" },
    pr_note: { fr: "Rythme divisé par deux, pas de republication en série (un article à la fois), favoris à la main seulement, aucune offre acceptée seule, ni relance, lot ou brouillon automatique.", en: "Pace halved, no batch reposting (one item at a time), favourites by hand only, no automatic offer, follow-up, bundle or draft.", es: "Ritmo a la mitad, sin republicación en serie (de una en una), favoritos solo a mano, ninguna oferta, reactivación, lote ni borrador automático.", it: "Ritmo dimezzato, niente ripubblicazione in serie (uno alla volta), preferiti solo a mano, nessuna offerta, rilancio, lotto o bozza automatici.", de: "Tempo halbiert, kein Serien-Neueinstellen (einzeln), Favoriten nur von Hand, keine automatischen Angebote, Nachfassungen, Bündel oder Entwürfe." },
    pr_note_art: { fr: "Rythme divisé par deux, pas de republication en série (un article à la fois), favoris à la main seulement, aucune offre acceptée seule, ni relance, lot ou brouillon automatique.", en: "Pace halved, no batch reposting (one item at a time), favourites by hand only, no automatic offer, follow-up, bundle or draft.", es: "Ritmo a la mitad, sin republicación en serie (de una en una), favoritos solo a mano, ninguna oferta, reactivación, lote ni borrador automático.", it: "Ritmo dimezzato, niente ripubblicazione in serie (uno alla volta), preferiti solo a mano, nessuna offerta, rilancio, lotto o bozza automatici.", de: "Tempo halbiert, kein Serien-Neueinstellen (einzeln), Favoriten nur von Hand, keine automatischen Angebote, Nachfassungen, Bündel oder Entwürfe." },
    pr_allumer: { fr: "Protéger ce compte", en: "Protect this account", es: "Proteger esta cuenta", it: "Proteggi questo account", de: "Konto schützen" },
    pr_non: { fr: "Pas protégé", en: "Not protected", es: "Sin proteger", it: "Non protetto", de: "Nicht geschützt" },
    pr_eteindre: { fr: "Ne plus le protéger", en: "Stop protecting it", es: "Dejar de protegerla", it: "Non proteggerlo più", de: "Nicht mehr schützen" },
    pr_conf_q: { fr: "Ce compte n’est plus précieux ? Ses automatisations allumées reprendront au rythme normal.", en: "This account is no longer precious? Its switched-on automations will return to normal pace.", es: "¿Ya no es valiosa? Sus automatizaciones activas volverán al ritmo normal.", it: "Non è più prezioso? Le automazioni attive torneranno al ritmo normale.", de: "Nicht mehr wertvoll? Eingeschaltete Automatisierungen laufen wieder im normalen Tempo." },
    pr_oui: { fr: "Oui, ne plus le protéger", en: "Yes, stop protecting", es: "Sí, dejar de proteger", it: "Sì, non proteggere più", de: "Ja, nicht mehr schützen" },
    pr_on: { fr: "Précieux", en: "Precious", es: "Valiosa", it: "Prezioso", de: "Wertvoll" },
    pr_bloque: { fr: "Bloqué sur ce compte : compte précieux.", en: "Blocked on this account: precious account.", es: "Bloqueado en esta cuenta: cuenta valiosa.", it: "Bloccato su questo account: account prezioso.", de: "Auf diesem Konto gesperrt: wertvolles Konto." },
    pr_b_repub: { fr: "Compte précieux : pas de republication en série — un article à la fois, sur ton toucher.", en: "Precious account: no batch reposting — one item at a time, on your tap.", es: "Cuenta valiosa: sin republicación en serie — de una en una, con tu toque.", it: "Account prezioso: niente ripubblicazione in serie — uno alla volta, al tuo tocco.", de: "Wertvolles Konto: kein Serien-Neueinstellen — einzeln, auf deinen Tipp." },
    pr_b_repub_art: { fr: "Compte précieux : pas de republication en série — un article à la fois, sur ton toucher.", en: "Precious account: no batch reposting — one item at a time, on your tap.", es: "Cuenta valiosa: sin republicación en serie — de una en una, con tu toque.", it: "Account prezioso: niente ripubblicazione in serie — uno alla volta, al tuo tocco.", de: "Wertvolles Konto: kein Serien-Neueinstellen — einzeln, auf deinen Tipp." },
    lot_auto_titre: { fr: "Proposer le lot seul", en: "Offer the bundle automatically", es: "Proponer el lote solo", it: "Proporre il lotto da solo", de: "Bündel automatisch anbieten" },
    lot_auto_note: { fr: "À qui aime 2 articles ou plus : une fois par personne et par ensemble, au prix du lot (jamais sous la somme des prix mini), dans les limites. Le lot part en message : la fonction « lot » de Vinted côté vendeur n’est pas connue de VRM, l’acheteur crée le lot.", en: "To anyone liking 2+ items: once per person and set, at the bundle price (never below the sum of minimums), within limits. Sent as a message: Vinted’s seller-side bundle feature is unknown to VRM, the buyer creates the bundle.", es: "A quien guste de 2 artículos o más: una vez por persona y conjunto, al precio del lote (nunca bajo la suma de mínimos), dentro de los límites. Se envía como mensaje: VRM no conoce la función «lote» de Vinted del vendedor, el comprador crea el lote.", it: "A chi ama 2 articoli o più: una volta per persona e insieme, al prezzo del lotto (mai sotto la somma dei minimi), nei limiti. Parte come messaggio: VRM non conosce la funzione «lotto» del venditore, l’acquirente crea il lotto.", de: "An alle mit 2+ Favoriten: einmal pro Person und Zusammenstellung, zum Bündelpreis (nie unter der Summe der Mindestpreise), in den Grenzen. Als Nachricht: die Bündelfunktion für Verkäufer kennt VRM nicht, der Käufer erstellt das Bündel." },
    bm_lot: { fr: "Lot aux favoris", en: "Bundle for favourites", es: "Lote a favoritos", it: "Lotto ai preferiti", de: "Bündel für Favoriten" },
    bm_lot_sous: { fr: "Proposé à qui aime 2 articles ou plus", en: "Offered automatically to anyone liking 2+ items", es: "Propuesto solo a quien guste de 2 o más", it: "Proposto da solo a chi ama 2 o più articoli", de: "Automatisch an alle mit 2+ Favoriten" },
    bm_brouillons: { fr: "Brouillons préparés seuls", en: "Drafts prepared automatically", es: "Borradores preparados solos", it: "Bozze preparate da sole", de: "Automatisch vorbereitete Entwürfe" },
    bm_brouillons_sous: { fr: "Tes fiches prêtes deviennent des brouillons Vinted", en: "Your ready cards become Vinted drafts", es: "Tus fichas listas se vuelven borradores de Vinted", it: "Le schede pronte diventano bozze Vinted", de: "Fertige Karten werden Vinted-Entwürfe" },
    br_note: { fr: "Une fiche prête (photos, N°, marque, taille, état, prix, description) devient un brouillon Vinted, seule, une à la fois, dans les limites, compte de l’onglet. Ce que la fiche ne dit pas reste vide et est nommé. Tu publies d’un toucher, le prix mini demandé avant.", en: "A ready card (photos, No., brand, size, condition, price, description) becomes a Vinted draft on its own, one at a time, within limits, tab account. What the card doesn’t say stays empty and is named. You publish with one tap, minimum price asked first.", es: "Una ficha lista (fotos, N.º, marca, talla, estado, precio, descripción) se vuelve borrador de Vinted sola, de una en una, dentro de los límites. Lo que la ficha no dice queda vacío y se nombra. Publicas con un toque, con el precio mínimo pedido antes.", it: "Una scheda pronta (foto, N., marca, taglia, stato, prezzo, descrizione) diventa da sola una bozza Vinted, una alla volta, nei limiti. Ciò che la scheda non dice resta vuoto ed è indicato. Pubblichi con un tocco, prezzo minimo chiesto prima.", de: "Eine fertige Karte (Fotos, Nr., Marke, Größe, Zustand, Preis, Beschreibung) wird automatisch ein Vinted-Entwurf, einzeln, in den Grenzen. Was die Karte nicht sagt, bleibt leer und wird genannt. Du veröffentlichst mit einem Tipp, Mindestpreis vorher gefragt." },
    br_ou: { fr: "Les brouillons prêts se publient dans « Brouillons préparés », sur Vinted.", en: "Ready drafts are published from “Prepared drafts”, on Vinted.", es: "Los borradores listos se publican en «Borradores preparados», en Vinted.", it: "Le bozze pronte si pubblicano da «Bozze preparate», su Vinted.", de: "Fertige Entwürfe veröffentlichst du unter „Vorbereitete Entwürfe“ auf Vinted." },
    rel_messages: { fr: "Message joint (une version par ligne)", en: "Attached message (one version per line)", es: "Mensaje adjunto (una versión por línea)", it: "Messaggio allegato (una versione per riga)", de: "Beigefügte Nachricht (eine Version pro Zeile)" },
    rel_messages_note: { fr: "{pseudo}, {prix}, {article} — une version au hasard, jamais la même deux fois de suite. Vide : la contre-offre part seule.", en: "{pseudo}, {prix}, {article} — a random version, never the same twice in a row. Empty: the counter-offer goes alone.", es: "{pseudo}, {prix}, {article} — una versión al azar, nunca la misma dos veces seguidas. Vacío: la contraoferta va sola.", it: "{pseudo}, {prix}, {article} — una versione a caso, mai la stessa due volte di fila. Vuoto: la controfferta parte da sola.", de: "{pseudo}, {prix}, {article} — eine zufällige Version, nie zweimal hintereinander dieselbe. Leer: nur das Gegenangebot." },
    rel_sans_achat: { fr: "Aussi : une offre acceptée sans achat après le délai (même prix, l’annonce relue encore en vente). Un acheteur noté 1 étoile n’est jamais relancé.", en: "Also: an accepted offer not bought after the delay (same price, listing re-read still for sale). A 1-star buyer is never followed up.", es: "También: una oferta aceptada sin compra tras el plazo (mismo precio, anuncio releído aún en venta). Un comprador de 1 estrella nunca se reactiva.", it: "Anche: un’offerta accettata senza acquisto dopo il termine (stesso prezzo, annuncio riletto ancora in vendita). Un acquirente a 1 stella non viene mai rilanciato.", de: "Auch: ein angenommenes Angebot ohne Kauf nach der Frist (gleicher Preis, Angebot noch zum Verkauf gelesen). Ein 1-Stern-Käufer wird nie angeschrieben." },
    rel_r_note_basse: { fr: "Acheteur noté 1 étoile : pas de relance", en: "1-star buyer: no follow-up", es: "Comprador de 1 estrella: sin reactivación", it: "Acquirente a 1 stella: nessun rilancio", de: "1-Stern-Käufer: kein Nachfassen" },
    rel_r_relire: { fr: "Offre acceptée : attend la prochaine lecture de ton dressing pour prouver qu’il n’a pas acheté", en: "Accepted offer: waiting for the next wardrobe read to prove no purchase", es: "Oferta aceptada: espera la próxima lectura del armario para probar que no compró", it: "Offerta accettata: attende la prossima lettura del guardaroba per provare il mancato acquisto", de: "Angenommenes Angebot: wartet auf das nächste Lesen des Kleiderschranks als Beweis" },
    rel_acceptee: { fr: "Offre acceptée, pas achetée", en: "Offer accepted, not bought", es: "Oferta aceptada, no comprada", it: "Offerta accettata, non acquistata", de: "Angebot angenommen, nicht gekauft" },
    rel_acceptee_n: { fr: "Offre de {offre} acceptée, pas achetée", en: "Offer of {offre} accepted, not bought", es: "Oferta de {offre} aceptada, no comprada", it: "Offerta di {offre} accettata, non acquistata", de: "Angebot von {offre} angenommen, nicht gekauft" },
    bi_titre: { fr: "Bilan (60 jours)", en: "Results (60 days)", es: "Balance (60 días)", it: "Bilancio (60 giorni)", de: "Bilanz (60 Tage)" },
    bi_relances: { fr: "Relances envoyées : {n} · ventes obtenues : {v}", en: "Follow-ups sent: {n} · sales won: {v}", es: "Reactivaciones enviadas: {n} · ventas obtenidas: {v}", it: "Rilanci inviati: {n} · vendite ottenute: {v}", de: "Nachfassungen: {n} · daraus Verkäufe: {v}" },
    bi_montant: { fr: "{m} vendus par relance", en: "{m} sold by follow-up", es: "{m} vendidos por reactivación", it: "{m} venduti con rilancio", de: "{m} durch Nachfassen verkauft" },
    bi_sans_achat: { fr: "dont {n} après une offre acceptée sans achat", en: "of which {n} after an accepted, unbought offer", es: "de ellas {n} tras una oferta aceptada sin compra", it: "di cui {n} dopo un’offerta accettata senza acquisto", de: "davon {n} nach angenommenem Angebot ohne Kauf" },
    bi_lots: { fr: "Lots proposés : {n} (dont {a} seuls)", en: "Bundles offered: {n} ({a} automatically)", es: "Lotes propuestos: {n} ({a} solos)", it: "Lotti proposti: {n} ({a} da soli)", de: "Angebotene Bündel: {n} ({a} automatisch)" },
    bi_note: { fr: "Une vente compte quand la transaction de la relance est prouvée vendue (par son numéro, jamais à peu près).", en: "A sale counts when the follow-up’s transaction is proven sold (by its number, never roughly).", es: "Una venta cuenta cuando la transacción de la reactivación está probada vendida (por su número).", it: "Una vendita conta quando la transazione del rilancio è provata venduta (dal suo numero).", de: "Ein Verkauf zählt, wenn die Transaktion der Nachfassung als verkauft belegt ist (per Nummer)." },
    md_visible: { fr: "{a} est à nouveau visible", en: "{a} is visible again", es: "{a} vuelve a estar visible", it: "{a} è di nuovo visibile", de: "{a} ist wieder sichtbar" },
    md_visible_note: { fr: "Vinted ne la masque plus (vu à la lecture de ton dressing).", en: "Vinted no longer hides it (seen when reading your wardrobe).", es: "Vinted ya no lo oculta (visto al leer tu armario).", it: "Vinted non lo nasconde più (visto leggendo il guardaroba).", de: "Vinted verbirgt es nicht mehr (beim Lesen gesehen)." },
    md_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    md_contacter: { fr: "Contacter Vinted", en: "Contact Vinted", es: "Contactar con Vinted", it: "Contatta Vinted", de: "Vinted kontaktieren" },
    sa_sur: { fr: "{a} sur {b}", en: "{a} of {b}", es: "{a} de {b}", it: "{a} su {b}", de: "{a} von {b}" },
    sa_au_moins: { fr: "au moins (autres navigateurs pas lus)", en: "at least (other browsers not read)", es: "al menos (otros navegadores sin leer)", it: "almeno (altri browser non letti)", de: "mindestens (andere Browser nicht gelesen)" },
    sa_fav: { fr: "{h} cette heure · {j} aujourd’hui", en: "{h} this hour · {j} today", es: "{h} esta hora · {j} hoy", it: "{h} in quest’ora · {j} oggi", de: "{h} diese Stunde · {j} heute" },
    sa_refus: { fr: "403 : {a} · 429 : {b}", en: "403: {a} · 429: {b}", es: "403: {a} · 429: {b}", it: "403: {a} · 429: {b}", de: "403: {a} · 429: {b}" },
    sa_jusqua: { fr: "jusqu’à {h}", en: "until {h}", es: "hasta las {h}", it: "fino alle {h}", de: "bis {h}" },
    sa_prudence: { fr: "prudence jusqu’à {h}", en: "careful until {h}", es: "prudencia hasta las {h}", it: "prudenza fino alle {h}", de: "Vorsicht bis {h}" },
    sa_oui: { fr: "Oui", en: "Yes", es: "Sí", it: "Sì", de: "Ja" },
    sa_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    sa_note: { fr: "Lu dans ce navigateur, sans rien demander à Vinted. « — » : pas su.", en: "Read in this browser, without asking Vinted anything. “—”: unknown.", es: "Leído en este navegador, sin pedir nada a Vinted. «—»: desconocido.", it: "Letto in questo browser, senza chiedere nulla a Vinted. «—»: non noto.", de: "In diesem Browser gelesen, ohne Vinted etwas zu fragen. „—“: unbekannt." },
    fp_st_rep: { fr: "{r} réponses sur {l} relus ({p} %)", en: "{r} replies of {l} re-read ({p}%)", es: "{r} respuestas de {l} releídos ({p} %)", it: "{r} risposte su {l} riletti ({p}%)", de: "{r} Antworten von {l} erneut gelesen ({p} %)" },
    fp_st_rep_passu: { fr: "réponses : fils pas encore relus", en: "replies: threads not re-read yet", es: "respuestas: hilos aún no releídos", it: "risposte: conversazioni non ancora rilette", de: "Antworten: Verläufe noch nicht erneut gelesen" },
    fp_st_oa: { fr: "{n} offres acceptées", en: "{n} offers accepted", es: "{n} ofertas aceptadas", it: "{n} offerte accettate", de: "{n} Angebote angenommen" },
    e10_etapes: { fr: "Étapes de l’envoi", en: "Sending steps", es: "Pasos del envío", it: "Passaggi dell’invio", de: "Versandschritte" },
    // 10 déc. (Julien : « choisir · message et offre · vérifier · envoyer ») : les quatre étapes dites avec ses mots.
    li_qui: { fr: 'Ceux qui t’ont écrit ou s’intéressent à ton annonce.', en: 'Those who wrote to you or are interested in your listing.', es: 'Quienes te escribieron o se interesan por tu anuncio.', it: 'Chi ti ha scritto o è interessato al tuo annuncio.', de: 'Wer dir schrieb oder sich für deine Anzeige interessiert.' },
    li_defaut: { fr: 'Bonjour, merci pour votre intérêt ! L’article est toujours disponible. N’hésitez pas si vous avez une question.', en: 'Hello, thanks for your interest! The item is still available. Feel free to ask if you have a question.', es: '¡Hola, gracias por tu interés! El artículo sigue disponible. No dudes en preguntar si tienes alguna duda.', it: 'Buongiorno, grazie per l’interesse! L’articolo è ancora disponibile. Non esiti se ha una domanda.', de: 'Hallo, danke für Ihr Interesse! Der Artikel ist noch verfügbar. Fragen Sie gerne, wenn Sie eine Frage haben.' },
    li_interet: { fr: 'S’intéresse à ton annonce', en: 'Interested in your listing', es: 'Se interesa por tu anuncio', it: 'È interessato al tuo annuncio', de: 'Interessiert sich für deine Anzeige' },
    li_relire: { fr: 'Relire mes messages', en: 'Re-read my messages', es: 'Releer mis mensajes', it: 'Rileggi i miei messaggi', de: 'Meine Nachrichten neu lesen' },
    li_relu: { fr: 'Messages relus · {n} intéressé(s)', en: 'Messages re-read · {n} interested', es: 'Mensajes releídos · {n} interesado(s)', it: 'Messaggi riletti · {n} interessato/i', de: 'Nachrichten neu gelesen · {n} Interessent(en)' },
    li_pas_vue: { fr: 'parti, pas vu dans ta liste : regarde la conversation', en: 'sent, not seen in your list: check the conversation', es: 'enviado, no visto en tu lista: mira la conversación', it: 'inviato, non visto nella tua lista: guarda la conversazione', de: 'gesendet, nicht in deiner Liste gesehen: sieh in die Unterhaltung' },
    li_partie: { fr: 'parti, pas encore relu', en: 'sent, not re-read yet', es: 'enviado, aún no releído', it: 'inviato, non ancora riletto', de: 'gesendet, noch nicht neu gelesen' },
    e10_choisir: { fr: "Choisir", en: "Choose", es: "Elegir", it: "Scegli", de: "Auswählen" },
    e10_msgoffre: { fr: "Message et offre", en: "Message and offer", es: "Mensaje y oferta", it: "Messaggio e offerta", de: "Nachricht und Angebot" },
    e10_verifier: { fr: "Vérifier", en: "Review", es: "Revisar", it: "Verifica", de: "Prüfen" },
    e10_envoyer: { fr: "Envoyer", en: "Send", es: "Enviar", it: "Invia", de: "Senden" },
    e10_sous_offre: { fr: "l’offre", en: "the offer", es: "la oferta", it: "l’offerta", de: "das Angebot" },
    e10_sous_message: { fr: "le message", en: "the message", es: "el mensaje", it: "il messaggio", de: "die Nachricht" },
    e10_selection: { fr: "Sélection", en: "Selection", es: "Selección", it: "Selezione", de: "Auswahl" },
    e10_reduction: { fr: "Réduction", en: "Discount", es: "Descuento", it: "Sconto", de: "Rabatt" },
    e10_message: { fr: "Message", en: "Message", es: "Mensaje", it: "Messaggio", de: "Nachricht" },
    e10_lancer: { fr: "Lancer", en: "Send", es: "Lanzar", it: "Avvia", de: "Starten" },
    e10_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    e10_pas: { fr: "Étape {n} sur 4 · {t}", en: "Step {n} of 4 · {t}", es: "Paso {n} de 4 · {t}", it: "Passo {n} di 4 · {t}", de: "Schritt {n} von 4 · {t}" },
    e10_suivant: { fr: "Suivant", en: "Next", es: "Siguiente", it: "Avanti", de: "Weiter" },
    e10_retour: { fr: "Retour", en: "Back", es: "Atrás", it: "Indietro", de: "Zurück" },
    e10_valider_taux: { fr: "Valider l’offre", en: "Confirm the offer", es: "Validar la oferta", it: "Conferma l’offerta", de: "Angebot bestätigen" },
    e10_valider_msg: { fr: "Vérifier", en: "Review", es: "Revisar", it: "Verifica", de: "Prüfen" },
    e10_lancer_n: { fr: "Envoyer à {n} favoris", en: "Send to {n} favourites", es: "Enviar a {n} favoritos", it: "Invia a {n} preferiti", de: "An {n} Favoriten senden" },
    e10_retirer: { fr: "Retirer", en: "Remove", es: "Quitar", it: "Togli", de: "Entfernen" },
    e10_retirer_aria: { fr: "Retirer {qui} de l’envoi", en: "Remove {qui} from the send", es: "Quitar a {qui} del envío", it: "Togli {qui} dall’invio", de: "{qui} aus dem Versand entfernen" },
    e10_compte1: { fr: "1 favori choisi · {max} au plus maintenant", en: "1 favourite chosen · {max} at most now", es: "1 favorito elegido · {max} como máximo ahora", it: "1 preferito scelto · {max} al massimo ora", de: "1 Favorit gewählt · höchstens {max} jetzt" },
    e10_compte: { fr: "{n} favoris choisis · {max} au plus maintenant", en: "{n} favourites chosen · {max} at most now", es: "{n} favoritos elegidos · {max} como máximo ahora", it: "{n} preferiti scelti · {max} al massimo ora", de: "{n} Favoriten gewählt · höchstens {max} jetzt" },
    e10_sautes1: { fr: "1 favori sera sauté", en: "1 favourite will be skipped", es: "1 favorito se saltará", it: "1 preferito sarà saltato", de: "1 Favorit wird übersprungen" },
    e10_sautes: { fr: "{n} favoris seront sautés", en: "{n} favourites will be skipped", es: "{n} favoritos se saltarán", it: "{n} preferiti saranno saltati", de: "{n} Favoriten werden übersprungen" },
    e10_remontees: { fr: "{n} offre(s) remontée(s) à ton plancher (prix mini, sinon ta règle).", en: "{n} offer(s) raised to your floor (minimum price, otherwise your rule).", es: "{n} oferta(s) subida(s) a tu mínimo (precio mínimo, si no, tu regla).", it: "{n} offerta/e alzata/e al tuo minimo (prezzo minimo, altrimenti la tua regola).", de: "{n} Angebot(e) auf deine Untergrenze angehoben (Mindestpreis, sonst deine Regel)." },
    e10_favori_n: { fr: "Favori {i} sur {n} · {qui}", en: "Favourite {i} of {n} · {qui}", es: "Favorito {i} de {n} · {qui}", it: "Preferito {i} di {n} · {qui}", de: "Favorit {i} von {n} · {qui}" },
    e10_prec: { fr: "Favori précédent", en: "Previous favourite", es: "Favorito anterior", it: "Preferito precedente", de: "Vorheriger Favorit" },
    e10_suiv: { fr: "Favori suivant", en: "Next favourite", es: "Favorito siguiente", it: "Preferito successivo", de: "Nächster Favorit" },
    e10_versions: { fr: "Choisir une autre version", en: "Pick another version", es: "Elegir otra versión", it: "Scegli un’altra versione", de: "Andere Version wählen" },
    e10_version_auto: { fr: "Laisser VRM choisir", en: "Let VRM choose", es: "Dejar elegir a VRM", it: "Lascia scegliere a VRM", de: "VRM wählen lassen" },
    e10_versions_gardees: { fr: "Tes versions enregistrées", en: "Your saved versions", es: "Tus versiones guardadas", it: "Le tue versioni salvate", de: "Deine gespeicherten Versionen" },
    e10_r_favoris: { fr: "Favoris", en: "Favourites", es: "Favoritos", it: "Preferiti", de: "Favoriten" },
    e10_r_taux: { fr: "−{t} % (jamais sous ton plancher)", en: "−{t}% (never below your floor)", es: "−{t} % (nunca bajo tu mínimo)", it: "−{t}% (mai sotto il tuo minimo)", de: "−{t} % (nie unter deiner Untergrenze)" },
    // 5.583 (Julien, 8 déc. : « personnaliser après la sélection ») : l'offre en % OU en prix, le texte par personne.
    e11_offre_mode: { fr: 'Offre', en: 'Offer', es: 'Oferta', it: 'Offerta', de: 'Angebot' },
    e11_mode_pct: { fr: '%', en: '%', es: '%', it: '%', de: '%' },
    e11_mode_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    e11_prix_titre: { fr: 'Prix proposé', en: 'Offered price', es: 'Precio ofrecido', it: 'Prezzo offerto', de: 'Angebotspreis' },
    e11_prix: { fr: 'Prix (€)', en: 'Price (€)', es: 'Precio (€)', it: 'Prezzo (€)', de: 'Preis (€)' },
    e11_r_prix: { fr: '{p} (jamais sous ton plancher)', en: '{p} (never below your floor)', es: '{p} (nunca bajo tu mínimo)', it: '{p} (mai sotto il tuo minimo)', de: '{p} (nie unter deiner Untergrenze)' },
    e11_modifier_pour: { fr: 'Modifier pour {qui}', en: 'Edit for {qui}', es: 'Editar para {qui}', it: 'Modifica per {qui}', de: 'Für {qui} ändern' },
    e11_modifie: { fr: 'Modifié', en: 'Edited', es: 'Editado', it: 'Modificato', de: 'Geändert' },
    e11_comme_lot: { fr: 'Comme les autres', en: 'Same as others', es: 'Como los demás', it: 'Come gli altri', de: 'Wie die anderen' },
    e11_par_personne: { fr: 'Par personne', en: 'Per person', es: 'Por persona', it: 'Per persona', de: 'Pro Person' },
    e10_r_rythme: { fr: "Rythme", en: "Pace", es: "Ritmo", it: "Ritmo", de: "Tempo" },
    e10_r_tous: { fr: "{k} maintenant, le 1er tout de suite", en: "{k} now, the 1st right away", es: "{k} ahora, el 1.º enseguida", it: "{k} ora, il 1° subito", de: "{k} jetzt, der 1. sofort" },
    e10_r_plafond: { fr: "{k} maintenant, les {r} autres à {h}", en: "{k} now, the other {r} at {h}", es: "{k} ahora, los otros {r} a las {h}", it: "{k} ora, gli altri {r} alle {h}", de: "{k} jetzt, die anderen {r} um {h}" },
    e10_premier: { fr: "Rien n’est encore parti. « Envoyer » fait partir le 1er message tout de suite, puis un toutes les 20 à 60 secondes, au hasard.", en: "Nothing has gone out yet. “Send” sends the 1st message right away, then one every 20 to 60 seconds, at random.", es: "Aún no ha salido nada. «Enviar» manda el 1.er mensaje enseguida y luego uno cada 20 a 60 segundos, al azar.", it: "Non è ancora partito nulla. «Invia» manda subito il 1º messaggio, poi uno ogni 20–60 secondi, a caso.", de: "Noch ist nichts gesendet. „Senden“ schickt die 1. Nachricht sofort, danach eine alle 20 bis 60 Sekunden, zufällig." },
    e10_plancher: { fr: "Plancher", en: "Floor", es: "Mínimo", it: "Minimo", de: "Untergrenze" },
    e10_exemple: { fr: "Message (exemple)", en: "Message (example)", es: "Mensaje (ejemplo)", it: "Messaggio (esempio)", de: "Nachricht (Beispiel)" },
    e10_auto_on: { fr: "Automatique : allumé", en: "Automatic: on", es: "Automático: activado", it: "Automatico: acceso", de: "Automatisch: an" },
    // 15 déc. (`robotfavoris`, `favorislot`) : ce que dit le robot de l’agent des favoris, et « Proposer un lot ».
    rf_annonce_1: { fr: "Tu as 1 nouveau favori. Il part dans {d} min.", en: "You have 1 new favourite. It goes in {d} min.", es: "Tienes 1 favorito nuevo. Sale en {d} min.", it: "Hai 1 nuovo preferito. Parte tra {d} min.", de: "Du hast 1 neuen Favoriten. Er geht in {d} Min. raus." },
    rf_annonce_1_0: { fr: "Tu as 1 nouveau favori. Heure de l’envoi : —.", en: "You have 1 new favourite. Send time: —.", es: "Tienes 1 favorito nuevo. Hora del envío: —.", it: "Hai 1 nuovo preferito. Ora dell’invio: —.", de: "Du hast 1 neuen Favoriten. Versandzeit: —." },
    rf_annonce: { fr: "Tu as {n} nouveaux favoris. Le premier part dans {d} min, puis un toutes les {a} à {b} min.", en: "You have {n} new favourites. The first goes in {d} min, then one every {a} to {b} min.", es: "Tienes {n} favoritos nuevos. El primero sale en {d} min, luego uno cada {a} a {b} min.", it: "Hai {n} nuovi preferiti. Il primo parte tra {d} min, poi uno ogni {a}–{b} min.", de: "Du hast {n} neue Favoriten. Der erste geht in {d} Min. raus, dann einer alle {a} bis {b} Min." },
    rf_annonce_0: { fr: "Tu as {n} nouveaux favoris. Heure du premier envoi : —. Puis un toutes les {a} à {b} min.", en: "You have {n} new favourites. First send time: —. Then one every {a} to {b} min.", es: "Tienes {n} favoritos nuevos. Hora del primer envío: —. Luego uno cada {a} a {b} min.", it: "Hai {n} nuovi preferiti. Ora del primo invio: —. Poi uno ogni {a}–{b} min.", de: "Du hast {n} neue Favoriten. Zeit des ersten Versands: —. Dann einer alle {a} bis {b} Min." },
    rf_annonce_maintenant: { fr: "Tu as {n} nouveaux favoris. J’envoie le premier maintenant, puis un toutes les {a} à {b} min.", en: "You have {n} new favourites. I’m sending the first now, then one every {a} to {b} min.", es: "Tienes {n} favoritos nuevos. Envío el primero ahora, luego uno cada {a} a {b} min.", it: "Hai {n} nuovi preferiti. Invio il primo adesso, poi uno ogni {a}–{b} min.", de: "Du hast {n} neue Favoriten. Ich sende den ersten jetzt, dann einen alle {a} bis {b} Min." },
    rf_annonce_1_maintenant: { fr: "Tu as 1 nouveau favori. Je l’envoie maintenant.", en: "You have 1 new favourite. I’m sending it now.", es: "Tienes 1 favorito nuevo. Lo envío ahora.", it: "Hai 1 nuovo preferito. Lo invio adesso.", de: "Du hast 1 neuen Favoriten. Ich sende ihn jetzt." },
    rf_cours: { fr: "{f}/{n} envoyés", en: "{f}/{n} sent", es: "{f}/{n} enviados", it: "{f}/{n} inviati", de: "{f}/{n} gesendet" },
    rf_fini: { fr: "Fait : {m} messages envoyés.", en: "Done: {m} messages sent.", es: "Hecho: {m} mensajes enviados.", it: "Fatto: {m} messaggi inviati.", de: "Erledigt: {m} Nachrichten gesendet." },
    rf_fini_1: { fr: "Fait : 1 message envoyé.", en: "Done: 1 message sent.", es: "Hecho: 1 mensaje enviado.", it: "Fatto: 1 messaggio inviato.", de: "Erledigt: 1 Nachricht gesendet." },
    rf_fini_lot: { fr: "Fait : {m} messages, dont 1 lot pour @{p}.", en: "Done: {m} messages, including 1 bundle for @{p}.", es: "Hecho: {m} mensajes, incluido 1 lote para @{p}.", it: "Fatto: {m} messaggi, di cui 1 lotto per @{p}.", de: "Erledigt: {m} Nachrichten, davon 1 Paket für @{p}." },
    rf_fini_lot_seul: { fr: "Fait : 1 lot proposé à @{p}.", en: "Done: 1 bundle offered to @{p}.", es: "Hecho: 1 lote propuesto a @{p}.", it: "Fatto: 1 lotto proposto a @{p}.", de: "Erledigt: 1 Paket an @{p} angeboten." },
    rf_fini_lots: { fr: "Fait : {m} messages, dont {l} lots.", en: "Done: {m} messages, including {l} bundles.", es: "Hecho: {m} mensajes, incluidos {l} lotes.", it: "Fatto: {m} messaggi, di cui {l} lotti.", de: "Erledigt: {m} Nachrichten, davon {l} Pakete." },
    rf_fini_rien: { fr: "Rien envoyé : {s} déjà contactés ou plus en vente.", en: "Nothing sent: {s} already contacted or no longer for sale.", es: "Nada enviado: {s} ya contactados o ya no en venta.", it: "Niente inviato: {s} già contattati o non più in vendita.", de: "Nichts gesendet: {s} schon kontaktiert oder nicht mehr im Verkauf." },
    rf_sautes: { fr: "{s} laissés : déjà contactés ou plus en vente.", en: "{s} skipped: already contacted or no longer for sale.", es: "{s} omitidos: ya contactados o ya no en venta.", it: "{s} saltati: già contattati o non più in vendita.", de: "{s} übersprungen: schon kontaktiert oder nicht mehr im Verkauf." },
    rf_arret_vinted: { fr: "Arrêté : Vinted demande une pause. Je reprends seul à {h}.", en: "Stopped: Vinted asks for a pause. I’ll resume on my own at {h}.", es: "Parado: Vinted pide una pausa. Retomo solo a las {h}.", it: "Fermo: Vinted chiede una pausa. Riprendo da solo alle {h}.", de: "Gestoppt: Vinted verlangt eine Pause. Ich mache um {h} selbst weiter." },
    rf_arret_vinted_0: { fr: "Arrêté : Vinted demande une pause. Je reprends seul dès qu’il répond.", en: "Stopped: Vinted asks for a pause. I’ll resume on my own once it answers.", es: "Parado: Vinted pide una pausa. Retomo solo cuando responda.", it: "Fermo: Vinted chiede una pausa. Riprendo da solo appena risponde.", de: "Gestoppt: Vinted verlangt eine Pause. Ich mache selbst weiter, sobald es antwortet." },
    rf_arret_captcha: { fr: "Arrêté : Vinted demande une vérification. Ouvre vinted.fr, ouvre une annonce, réponds à la vérification : je reprends seul.", en: "Stopped: Vinted asks for a check. Open vinted.fr, open a listing, answer the check: I’ll resume on my own.", es: "Parado: Vinted pide una verificación. Abre vinted.fr, abre un anuncio, responde a la verificación: retomo solo.", it: "Fermo: Vinted chiede una verifica. Apri vinted.fr, apri un annuncio, rispondi alla verifica: riprendo da solo.", de: "Gestoppt: Vinted verlangt eine Prüfung. Öffne vinted.fr, öffne einen Artikel, beantworte die Prüfung: Ich mache selbst weiter." },
    rf_arret_tout: { fr: "Arrêté : tu as touché « Tout arrêter ». Touche « Reprendre » dans le panneau VRM.", en: "Stopped: you tapped “Stop all”. Tap “Resume” in the VRM panel.", es: "Parado: tocaste «Detener todo». Toca «Reanudar» en el panel de VRM.", it: "Fermo: hai toccato «Ferma tutto». Tocca «Riprendi» nel pannello VRM.", de: "Gestoppt: Du hast „Alles stoppen“ getippt. Tippe im VRM-Panel auf „Fortsetzen“." },
    rf_arret_pause: { fr: "En pause (ton choix). Touche « Reprendre » dans le panneau VRM.", en: "Paused (your choice). Tap “Resume” in the VRM panel.", es: "En pausa (tu elección). Toca «Reanudar» en el panel de VRM.", it: "In pausa (tua scelta). Tocca «Riprendi» nel pannello VRM.", de: "Pausiert (deine Wahl). Tippe im VRM-Panel auf „Fortsetzen“." },
    rf_arret_quota: { fr: "Limite de l’heure atteinte. Je reprends seul à {h}.", en: "Hourly limit reached. I’ll resume on my own at {h}.", es: "Límite de la hora alcanzado. Retomo solo a las {h}.", it: "Limite orario raggiunto. Riprendo da solo alle {h}.", de: "Stundenlimit erreicht. Ich mache um {h} selbst weiter." },
    rf_arret_quota_0: { fr: "Limite de l’heure atteinte. Je reprends seul dans moins d’une heure.", en: "Hourly limit reached. I’ll resume on my own within the hour.", es: "Límite de la hora alcanzado. Retomo solo en menos de una hora.", it: "Limite orario raggiunto. Riprendo da solo entro un’ora.", de: "Stundenlimit erreicht. Ich mache in weniger als einer Stunde selbst weiter." },
    rf_arret_jour: { fr: "Limite du jour atteinte. Je reprends seul à {h}.", en: "Daily limit reached. I’ll resume on my own at {h}.", es: "Límite del día alcanzado. Retomo solo a las {h}.", it: "Limite giornaliero raggiunto. Riprendo da solo alle {h}.", de: "Tageslimit erreicht. Ich mache um {h} selbst weiter." },
    rf_arret_jour_0: { fr: "Limite du jour atteinte. Je reprends seul demain.", en: "Daily limit reached. I’ll resume on my own tomorrow.", es: "Límite del día alcanzado. Retomo solo mañana.", it: "Limite giornaliero raggiunto. Riprendo da solo domani.", de: "Tageslimit erreicht. Ich mache morgen selbst weiter." },
    rf_arret_horaires: { fr: "Hors de tes horaires. Je reprends seul à la prochaine plage.", en: "Outside your hours. I’ll resume on my own at the next slot.", es: "Fuera de tu horario. Retomo solo en la próxima franja.", it: "Fuori dai tuoi orari. Riprendo da solo alla prossima fascia.", de: "Außerhalb deiner Zeiten. Ich mache im nächsten Zeitfenster selbst weiter." },
    rf_arret_precieux: { fr: "Arrêté : Vinted restreint ce compte. Rien ne part tant que ça dure.", en: "Stopped: Vinted restricts this account. Nothing goes out meanwhile.", es: "Parado: Vinted restringe esta cuenta. No sale nada mientras dure.", it: "Fermo: Vinted limita questo account. Non parte nulla nel frattempo.", de: "Gestoppt: Vinted schränkt dieses Konto ein. Solange geht nichts raus." },
    rf_arret_onglet: { fr: "En attente : garde un onglet vinted.fr ouvert sur ce compte.", en: "Waiting: keep a vinted.fr tab open on this account.", es: "En espera: deja una pestaña de vinted.fr abierta con esta cuenta.", it: "In attesa: tieni aperta una scheda vinted.fr su questo account.", de: "Wartet: Lass einen vinted.fr-Tab mit diesem Konto offen." },
    rf_arret_geste: { fr: "Arrêté : un geste t’attend dans le panneau VRM → Favoris.", en: "Stopped: an action awaits you in the VRM panel → Favourites.", es: "Parado: te espera una acción en el panel de VRM → Favoritos.", it: "Fermo: ti aspetta un’azione nel pannello VRM → Preferiti.", de: "Gestoppt: Im VRM-Panel → Favoriten wartet ein Schritt auf dich." },
    rf_arret_eteint: { fr: "Arrêté : envoi automatique éteint.", en: "Stopped: automatic sending is off.", es: "Parado: envío automático desactivado.", it: "Fermo: invio automatico spento.", de: "Gestoppt: automatisches Senden ist aus." },
    rf_rien: { fr: "Rien en cours : aucun nouveau favori à écrire.", en: "Nothing going on: no new favourite to message.", es: "Nada en curso: ningún favorito nuevo al que escribir.", it: "Niente in corso: nessun nuovo preferito a cui scrivere.", de: "Nichts läuft: kein neuer Favorit zum Anschreiben." },
    rf_ouvrir: { fr: "Ouvrir", en: "Open", es: "Abrir", it: "Apri", de: "Öffnen" },
    afv_lot: { fr: "Regrouper en un lot", en: "Group into one bundle", es: "Agrupar en un lote", it: "Raggruppare in un lotto", de: "Als ein Paket zusammenfassen" },
    afv_lot_pq: { fr: "« Lot aux favoris » est une automatisation à part : elle propose le lot même sans les messages automatiques. Les deux ne proposent jamais deux lots à la même personne.", en: "“Bundle for favourites” is a separate automation: it offers the bundle even without automatic messages. The two never offer two bundles to the same person.", es: "«Lote a favoritos» es una automatización aparte: propone el lote incluso sin los mensajes automáticos. Las dos nunca proponen dos lotes a la misma persona.", it: "«Lotto ai preferiti» è un’automazione a parte: propone il lotto anche senza i messaggi automatici. Le due non propongono mai due lotti alla stessa persona.", de: "„Bündel für Favoriten“ ist eine eigene Automatisierung: Sie bietet das Paket auch ohne automatische Nachrichten an. Beide bieten derselben Person nie zwei Pakete an." },
    au7_rythme_toi: { fr: "Quand tu lances toi-même", en: "When you start it yourself", es: "Cuando lo lanzas tú", it: "Quando lo avvii tu", de: "Wenn du selbst startest" },
    au7_auto_rythme: { fr: "Envoi automatique", en: "Automatic sending", es: "Envío automático", it: "Invio automatico", de: "Automatischer Versand" },
    au7_auto_rythme_v: { fr: "{a} à {b} min, au hasard", en: "{a}–{b} min, at random", es: "{a} a {b} min, al azar", it: "{a}–{b} min, a caso", de: "{a} bis {b} Min., zufällig" },
    afv_lot_d: { fr: "Plusieurs articles aimés : un seul message.", en: "Several items liked: one message.", es: "Varios artículos marcados: un solo mensaje.", it: "Più articoli piaciuti: un solo messaggio.", de: "Mehrere Artikel gemerkt: eine Nachricht." },
    afv_robot: { fr: "Le robot", en: "The robot", es: "El robot", it: "Il robot", de: "Der Roboter" },
    afv_j_lot: { fr: "lot de {n}", en: "bundle of {n}", es: "lote de {n}", it: "lotto di {n}", de: "Paket aus {n}" },
    afv_titre: { fr: "Envoyer automatiquement aux nouveaux favoris", en: "Automatically message new favourites", es: "Enviar automáticamente a los nuevos favoritos", it: "Invia automaticamente ai nuovi preferiti", de: "Neuen Favoriten automatisch schreiben" },
    afv_message: { fr: "Message : « {t} »", en: "Message: “{t}”", es: "Mensaje: «{t}»", it: "Messaggio: «{t}»", de: "Nachricht: „{t}“" },
    afv_offre: { fr: "offre −{t} %", en: "offer −{t}%", es: "oferta −{t} %", it: "offerta −{t}%", de: "Angebot −{t} %" },
    afv_plancher: { fr: "jamais sous ton prix mini (sinon ta règle)", en: "never below your minimum price (otherwise your rule)", es: "nunca por debajo de tu precio mínimo (si no, tu regla)", it: "mai sotto il tuo prezzo minimo (altrimenti la tua regola)", de: "nie unter deinem Mindestpreis (sonst deine Regel)" },
    afv_conf: { fr: "Allumer l’agent ? Chaque nouveau favori recevra l’offre et le message, seul, dans tes limites (15 favoris par heure, 50 actions) : le premier part tout de suite, puis 1 à 2 min au hasard entre deux. Tu peux le mettre en pause ou l’arrêter ici.", en: "Turn the agent on? Each new favourite will get the offer and the message on its own, within your caps (15 favourites an hour, 50 actions): the first goes right away, then 1 to 2 random minutes between two. You can pause or stop it here.", es: "¿Activar el agente? Cada nuevo favorito recibirá la oferta y el mensaje solo, dentro de tus límites (15 favoritos por hora, 50 acciones): el primero sale enseguida, luego 1 a 2 min al azar entre dos. Puedes pausarlo o pararlo aquí.", it: "Accendere l’agente? Ogni nuovo preferito riceverà offerta e messaggio da solo, nei tuoi limiti (15 preferiti l’ora, 50 azioni): il primo parte subito, poi 1–2 min casuali tra due. Puoi metterlo in pausa o fermarlo qui.", de: "Agent einschalten? Jeder neue Favorit bekommt Angebot und Nachricht von selbst, in deinen Grenzen (15 Favoriten pro Stunde, 50 Aktionen): der erste geht sofort raus, dann 1–2 zufällige Minuten dazwischen. Du kannst ihn hier pausieren oder stoppen." },
    afv_allumer: { fr: "Allumer", en: "Turn on", es: "Activar", it: "Accendi", de: "Einschalten" },
    afv_actif: { fr: "actif", en: "active", es: "activo", it: "attivo", de: "aktiv" },
    afv_en_pause: { fr: "en pause", en: "paused", es: "en pausa", it: "in pausa", de: "pausiert" },
    afv_ligne: { fr: "Agent favoris : {etat} · {n} envoyés aujourd’hui", en: "Favourites agent: {etat} · {n} sent today", es: "Agente de favoritos: {etat} · {n} enviados hoy", it: "Agente preferiti: {etat} · {n} inviati oggi", de: "Favoriten-Agent: {etat} · {n} heute gesendet" },
    afv_prochain: { fr: "prochain dans", en: "next in", es: "siguiente en", it: "prossimo tra", de: "nächster in" },
    afv_pause: { fr: "Pause", en: "Pause", es: "Pausa", it: "Pausa", de: "Pause" },
    afv_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    afv_arreter: { fr: "Arrêter", en: "Stop", es: "Parar", it: "Ferma", de: "Stoppen" },
    afv_journal: { fr: "Journal ({n})", en: "Log ({n})", es: "Registro ({n})", it: "Registro ({n})", de: "Protokoll ({n})" },
    afv_journal_vide: { fr: "Aucun envoi pour l’instant.", en: "No sends yet.", es: "Ningún envío por ahora.", it: "Nessun invio per ora.", de: "Noch nichts gesendet." },
    afv_j_offre: { fr: "offre {p}", en: "offer {p}", es: "oferta {p}", it: "offerta {p}", de: "Angebot {p}" },
    afv_j_saute: { fr: "pas envoyé : {r}", en: "not sent: {r}", es: "no enviado: {r}", it: "non inviato: {r}", de: "nicht gesendet: {r}" },
    e10_auto_off: { fr: "Automatique : éteint", en: "Automatic: off", es: "Automático: apagado", it: "Automatico: spento", de: "Automatisch: aus" },
    e10_auto_note_on: { fr: "Les nouveaux favoris reçoivent le message avec tes réglages enregistrés, sans passer par les étapes.", en: "New favourites get the message with your saved settings, without the steps.", es: "Los nuevos favoritos reciben el mensaje con tus ajustes guardados, sin pasos.", it: "I nuovi preferiti ricevono il messaggio con le impostazioni salvate, senza passaggi.", de: "Neue Favoriten erhalten die Nachricht mit deinen gespeicherten Einstellungen, ohne Schritte." },
    e10_auto_note_off: { fr: "Rien ne part sans « Lancer ».", en: "Nothing is sent without “Send”.", es: "Nada sale sin «Lanzar».", it: "Nulla parte senza «Avvia».", de: "Nichts wird ohne „Starten“ gesendet." },
    e10_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Ändern" },
    e10_n_versions: { fr: "{n} versions", en: "{n} versions", es: "{n} versiones", it: "{n} versioni", de: "{n} Versionen" },
    e10_par_h: { fr: "{n}/h", en: "{n}/h", es: "{n}/h", it: "{n}/h", de: "{n}/h" },
    e10_auto_rien: { fr: "Rien n’est envoyé ici : ces réglages servent aux prochains envois automatiques.", en: "Nothing is sent here: these settings apply to the next automatic sends.", es: "Aquí no se envía nada: estos ajustes sirven para los próximos envíos automáticos.", it: "Qui non si invia nulla: queste impostazioni valgono per i prossimi invii automatici.", de: "Hier wird nichts gesendet: diese Einstellungen gelten für die nächsten automatischen Sendungen." },
    e10_stats: { fr: "Statistiques", en: "Statistics", es: "Estadísticas", it: "Statistiche", de: "Statistik" },
    e10_stats_titre: { fr: "Ventes obtenues par les messages", en: "Sales won by messages", es: "Ventas logradas con mensajes", it: "Vendite ottenute con i messaggi", de: "Durch Nachrichten erzielte Verkäufe" },
    e10_periode: { fr: "Période", en: "Period", es: "Periodo", it: "Periodo", de: "Zeitraum" },
    e10_jours: { fr: "{n} j", en: "{n} d", es: "{n} d", it: "{n} g", de: "{n} T" },
    e10_c_contactes: { fr: "Contactés", en: "Contacted", es: "Contactados", it: "Contattati", de: "Kontaktiert" },
    e10_c_reponses: { fr: "Réponses", en: "Replies", es: "Respuestas", it: "Risposte", de: "Antworten" },
    e10_c_offresAcceptees: { fr: "Offres acceptées", en: "Offers accepted", es: "Ofertas aceptadas", it: "Offerte accettate", de: "Angebote angenommen" },
    e10_c_ventes: { fr: "Ventes", en: "Sales", es: "Ventas", it: "Vendite", de: "Verkäufe" },
    e10_taux_rep: { fr: "Taux de réponse {p} (sur {l} fils relus)", en: "Reply rate {p} (of {l} re-read threads)", es: "Tasa de respuesta {p} (de {l} hilos releídos)", it: "Tasso di risposta {p} (su {l} conversazioni rilette)", de: "Antwortquote {p} (von {l} erneut gelesenen Verläufen)" },
    e10_taux_vente: { fr: "vendus après contact {p}", en: "sold after contact {p}", es: "vendidos tras contacto {p}", it: "venduti dopo il contatto {p}", de: "nach Kontakt verkauft {p}" },
    e10_dont_auto: { fr: "dont {n} automatiques", en: "{n} of them automatic", es: "{n} de ellos automáticos", it: "di cui {n} automatici", de: "davon {n} automatisch" },
    e10_par_compte: { fr: "Par compte", en: "By account", es: "Por cuenta", it: "Per account", de: "Pro Konto" },
    // 5.472 (« messages aux favoris classés par ventes ») : quel message, quelle réduction vend le mieux — compte de l'onglet.
    fcl_titre: { fr: "Quel message vend le mieux", en: "Which message sells best", es: "Qué mensaje vende más", it: "Quale messaggio vende di più", de: "Welche Nachricht am besten verkauft" },
    fcl_offres_titre: { fr: "Quelle réduction vend le mieux", en: "Which discount sells best", es: "Qué descuento vende más", it: "Quale sconto vende di più", de: "Welcher Rabatt am besten verkauft" },
    fcl_gagne: { fr: "« {v} » vend le mieux", en: "“{v}” sells best", es: "«{v}» vende más", it: "«{v}» vende di più", de: "„{v}“ verkauft am besten" },
    fcl_pas_assez: { fr: "Pas assez pour conclure", en: "Not enough to conclude", es: "No basta para concluir", it: "Non basta per concludere", de: "Zu wenig für ein Urteil" },
    fcl_pas_su: { fr: "— ventes pas lues", en: "— sales not read", es: "— ventas no leídas", it: "— vendite non lette", de: "— Verkäufe nicht gelesen" },
    fcl_meilleur: { fr: "Meilleur", en: "Best", es: "Mejor", it: "Migliore", de: "Beste" },
    fcl_ligne: { fr: "{v} ventes sur {n} envoyés", en: "{v} sales of {n} sent", es: "{v} ventas de {n} enviados", it: "{v} vendite su {n} inviati", de: "{v} Verkäufe von {n} gesendet" },
    fcl_ligne_1: { fr: "1 vente sur {n} envoyés", en: "1 sale of {n} sent", es: "1 venta de {n} enviados", it: "1 vendita su {n} inviati", de: "1 Verkauf von {n} gesendet" },
    fcl_peu: { fr: "pas assez", en: "too few", es: "insuficiente", it: "troppo pochi", de: "zu wenig" },
    fcl_taux: { fr: "{p} %", en: "{p}%", es: "{p} %", it: "{p}%", de: "{p} %" },
    fcl_g_un: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    fcl_g_lot: { fr: "Lot", en: "Bundle", es: "Lote", it: "Lotto", de: "Paket" },
    fcl_g_autre: { fr: "Autres textes (jamais classés)", en: "Other texts (never ranked)", es: "Otros textos (nunca clasificados)", it: "Altri testi (mai classificati)", de: "Andere Texte (nie gewertet)" },
    fcl_lot_n: { fr: "Lot {n}", en: "Bundle {n}", es: "Lote {n}", it: "Lotto {n}", de: "Paket {n}" },
    fcl_envoi: { fr: "Texte modifié pour un envoi", en: "Text edited for one send", es: "Texto cambiado para un envío", it: "Testo modificato per un invio", de: "Für einen Versand geänderter Text" },
    fcl_en_reserve: { fr: "En réserve", en: "Set aside", es: "En reserva", it: "In riserva", de: "Zurückgelegt" },
    fcl_sans_offre: { fr: "Sans offre", en: "No offer", es: "Sin oferta", it: "Senza offerta", de: "Ohne Angebot" },
    fcl_pct: { fr: "−{p} %", en: "−{p}%", es: "−{p} %", it: "−{p}%", de: "−{p} %" },
    fcl_pct_inconnu: { fr: "Offre, % pas noté (avant la 5.472)", en: "Offer, % not recorded (before 5.472)", es: "Oferta, % no anotado (antes de 5.472)", it: "Offerta, % non annotata (prima della 5.472)", de: "Angebot, % nicht notiert (vor 5.472)" },
    fcl_garder: { fr: "Garder la meilleure", en: "Keep the best", es: "Quedarme con la mejor", it: "Tieni la migliore", de: "Die beste behalten" },
    fcl_garder_q: { fr: "Garder « {v} » seul ? Les {n} autres passent en réserve (rien n’est effacé).", en: "Keep “{v}” only? The {n} others are set aside (nothing is deleted).", es: "¿Quedarte solo con «{v}»? Los otros {n} pasan a reserva (no se borra nada).", it: "Tenere solo «{v}»? Gli altri {n} vanno in riserva (non si cancella nulla).", de: "Nur „{v}“ behalten? Die {n} anderen werden zurückgelegt (nichts wird gelöscht)." },
    fcl_oui: { fr: "Oui, garder", en: "Yes, keep", es: "Sí, quedármelo", it: "Sì, tieni", de: "Ja, behalten" },
    fcl_garde_ok: { fr: "Gardé. Les autres sont en réserve, dans Réglages.", en: "Kept. The others are set aside, in Settings.", es: "Hecho. Los demás están en reserva, en Ajustes.", it: "Fatto. Gli altri sono in riserva, in Impostazioni.", de: "Behalten. Die anderen sind zurückgelegt, in Einstellungen." },
    fcl_regle: { fr: "Une vente compte pour un message seulement par identité : la même annonce, vendue au plus 14 jours après l’envoi, au même acheteur quand il est lu — jamais par le titre. Classement : ventes pour 100 messages envoyés, à partir de {e} envois par message. Un gagnant seulement s’il a au moins {v} ventes et un écart net sur le 2e (test à 95 %) ; sinon, personne.", en: "A sale counts for a message by identity only: the same listing, sold at most 14 days after sending, to the same buyer when read — never by title. Ranking: sales per 100 messages sent, from {e} sends per message. A winner only with at least {v} sales and a clear gap over the 2nd (95% test); otherwise, none.", es: "Una venta cuenta para un mensaje solo por identidad: el mismo anuncio, vendido como mucho 14 días después del envío, al mismo comprador si se lee — nunca por el título. Clasificación: ventas por cada 100 mensajes enviados, desde {e} envíos por mensaje. Un ganador solo con al menos {v} ventas y una ventaja clara sobre el 2.º (prueba al 95 %); si no, ninguno.", it: "Una vendita conta per un messaggio solo per identità: lo stesso annuncio, venduto al massimo 14 giorni dopo l’invio, allo stesso acquirente se letto — mai dal titolo. Classifica: vendite ogni 100 messaggi inviati, da {e} invii per messaggio. Un vincitore solo con almeno {v} vendite e un distacco netto sul 2° (test al 95%); altrimenti, nessuno.", de: "Ein Verkauf zählt für eine Nachricht nur über die Identität: dieselbe Anzeige, höchstens 14 Tage nach dem Senden verkauft, an denselben Käufer, wenn gelesen — nie über den Titel. Rangfolge: Verkäufe pro 100 gesendete Nachrichten, ab {e} Sendungen pro Nachricht. Ein Sieger nur mit mindestens {v} Verkäufen und klarem Abstand zum 2. (95-%-Test); sonst keiner." },
    fcl_couv: { fr: "Sur {n} messages envoyés par ce compte en {j} jours.", en: "Out of {n} messages sent by this account in {j} days.", es: "De {n} mensajes enviados por esta cuenta en {j} días.", it: "Su {n} messaggi inviati da questo account in {j} giorni.", de: "Von {n} Nachrichten, die dieses Konto in {j} Tagen gesendet hat." },
    fcl_r_aucun: { fr: "Aucun message envoyé sur cette période.", en: "No message sent in this period.", es: "Ningún mensaje enviado en este periodo.", it: "Nessun messaggio inviato in questo periodo.", de: "In diesem Zeitraum keine Nachricht gesendet." },
    fcl_r_une_seule: { fr: "Une seule version a servi : rien à comparer.", en: "Only one version was used: nothing to compare.", es: "Solo se usó una versión: nada que comparar.", it: "È stata usata una sola versione: niente da confrontare.", de: "Nur eine Version wurde genutzt: nichts zu vergleichen." },
    fcl_r_peu_envois: { fr: "Moins de deux versions ont {e} envois.", en: "Fewer than two versions have {e} sends.", es: "Menos de dos versiones tienen {e} envíos.", it: "Meno di due versioni hanno {e} invii.", de: "Weniger als zwei Versionen haben {e} Sendungen." },
    fcl_r_peu_ventes: { fr: "La première a moins de {v} ventes.", en: "The first has fewer than {v} sales.", es: "La primera tiene menos de {v} ventas.", it: "La prima ha meno di {v} vendite.", de: "Die erste hat weniger als {v} Verkäufe." },
    fcl_r_egalite: { fr: "Les deux premières font jeu égal.", en: "The top two are tied.", es: "Las dos primeras están empatadas.", it: "Le prime due sono pari.", de: "Die ersten beiden liegen gleichauf." },
    fcl_r_ecart: { fr: "L’écart est trop petit pour être sûr.", en: "The gap is too small to be sure.", es: "La diferencia es demasiado pequeña para estar seguros.", it: "Il distacco è troppo piccolo per esserne sicuri.", de: "Der Abstand ist zu klein, um sicher zu sein." },
    fcl_r_offre: { fr: "Les offres parties avant la 5.472 n’ont pas leur % noté : montrées, jamais classées. Changer la réduction se fait dans Réglages.", en: "Offers sent before 5.472 have no % recorded: shown, never ranked. Change the discount in Settings.", es: "Las ofertas enviadas antes de la 5.472 no tienen su % anotado: se muestran, nunca se clasifican. El descuento se cambia en Ajustes.", it: "Le offerte partite prima della 5.472 non hanno la % annotata: mostrate, mai classificate. Lo sconto si cambia in Impostazioni.", de: "Vor 5.472 gesendete Angebote haben keinen notierten %-Wert: gezeigt, nie gewertet. Den Rabatt änderst du in den Einstellungen." },
    fcl_reserve_t: { fr: "En réserve", en: "Set aside", es: "En reserva", it: "In riserva", de: "Zurückgelegt" },
    fcl_reserve_note: { fr: "Ne partent plus. « Remettre » les rend actifs.", en: "No longer sent. “Restore” makes them active.", es: "Ya no se envían. «Recuperar» los reactiva.", it: "Non partono più. «Rimetti» li riattiva.", de: "Werden nicht mehr gesendet. „Zurückholen“ aktiviert sie." },
    fcl_remettre: { fr: "Remettre", en: "Restore", es: "Recuperar", it: "Rimetti", de: "Zurückholen" },
    e10_par_version: { fr: "Par version du message", en: "By message version", es: "Por versión del mensaje", it: "Per versione del messaggio", de: "Pro Nachrichtenversion" },
    e10_version_inconnue: { fr: "Version d’avant", en: "Earlier version", es: "Versión anterior", it: "Versione precedente", de: "Frühere Version" },
    e10_ventes_attribuees: { fr: "Les ventes, et ce qui les a amenées", en: "Sales, and what led to them", es: "Las ventas y lo que las trajo", it: "Le vendite e cosa le ha portate", de: "Verkäufe und was dazu führte" },
    e10_cat_message_seul: { fr: "Message seul", en: "Message only", es: "Solo mensaje", it: "Solo messaggio", de: "Nur Nachricht" },
    e10_cat_message_offre: { fr: "Message + ton offre acceptée", en: "Message + your offer accepted", es: "Mensaje + tu oferta aceptada", it: "Messaggio + la tua offerta accettata", de: "Nachricht + dein Angebot angenommen" },
    e10_cat_offre_acheteur: { fr: "Offre de l’acheteur après le message", en: "Buyer’s offer after the message", es: "Oferta del comprador tras el mensaje", it: "Offerta dell’acquirente dopo il messaggio", de: "Angebot des Käufers nach der Nachricht" },
    e10_cat_sans_contact: { fr: "Vente sans contact (pour comparer)", en: "Sale without contact (to compare)", es: "Venta sin contacto (para comparar)", it: "Vendita senza contatto (per confronto)", de: "Verkauf ohne Kontakt (zum Vergleich)" },
    e10_incertaines: { fr: "+ au moins {n} vente(s) d’une annonce contactée, date pas sûre (dans aucune période).", en: "+ at least {n} sale(s) of a contacted listing, date unsure (in no period).", es: "+ al menos {n} venta(s) de un anuncio contactado, fecha no segura (en ningún periodo).", it: "+ almeno {n} vendita/e di un annuncio contattato, data incerta (in nessun periodo).", de: "+ mindestens {n} Verkauf/Verkäufe einer kontaktierten Anzeige, Datum unsicher (in keinem Zeitraum)." },
    e10_delai: { fr: "Délai moyen contact → vente", en: "Average time contact → sale", es: "Plazo medio contacto → venta", it: "Tempo medio contatto → vendita", de: "Durchschnitt Kontakt → Verkauf" },
    e10_j: { fr: "{n} j", en: "{n} d", es: "{n} d", it: "{n} g", de: "{n} T" },
    e10_stats_note: { fr: "Reliées par l’annonce (et l’acheteur quand il est lu), 14 jours au plus. « — » sous 3 cas. Chiffre d’affaires et bénéfice : dans VRM, Statistiques.", en: "Linked by the listing (and the buyer when read), 14 days at most. “—” under 3 cases. Revenue and profit: in VRM, Statistics.", es: "Vinculadas por el anuncio (y el comprador si se lee), 14 días como máximo. «—» con menos de 3 casos. Facturación y beneficio: en VRM, Estadísticas.", it: "Collegate dall’annuncio (e dall’acquirente se letto), al massimo 14 giorni. «—» sotto i 3 casi. Fatturato e utile: in VRM, Statistiche.", de: "Über die Anzeige verknüpft (und den Käufer, wenn gelesen), höchstens 14 Tage. „—“ unter 3 Fällen. Umsatz und Gewinn: in VRM, Statistik." },
    cd_titre: { fr: "Rythme de ce compte", en: "Pace for this account", es: "Ritmo de esta cuenta", it: "Ritmo di questo account", de: "Tempo dieses Kontos" },
    pp_intel: { fr: "Descente", en: "Price steps", es: "Bajada", it: "Discesa", de: "Preisschritte" },
    pp_intel_oui: { fr: "Intelligente", en: "Smart", es: "Inteligente", it: "Intelligente", de: "Intelligent" },
    pp_intel_non: { fr: "Paliers fixes", en: "Fixed steps", es: "Escalones fijos", it: "Gradini fissi", de: "Feste Stufen" },
    pp_intel_note: { fr: "Selon l’écart, les favoris et vues, l’ancienneté, son offre et sa note ; prix ronds (79 €) ; jamais sous le plancher.", en: "Based on the gap, favourites and views, age, their offer and rating; round prices (79 €); never below the floor.", es: "Según la diferencia, favoritos y vistas, antigüedad, su oferta y su nota; precios redondos (79 €); nunca bajo el mínimo.", it: "In base allo scarto, preferiti e visite, anzianità, la sua offerta e il voto; prezzi tondi (79 €); mai sotto il minimo.", de: "Nach Abstand, Favoriten und Aufrufen, Alter, Angebot und Bewertung; runde Preise (79 €); nie unter dem Mindestpreis." },
    pp_fixe_note: { fr: "Les pourcentages ci-dessus, dans l’ordre.", en: "The percentages above, in order.", es: "Los porcentajes de arriba, en orden.", it: "Le percentuali sopra, in ordine.", de: "Die Prozente oben, der Reihe nach." },
    cb_repub: { fr: "Republier", en: "Relist", es: "Republicar", it: "Ripubblica", de: "Neu einstellen" },
    cb_repub_requetes: { fr: "Par la page", en: "Via the page", es: "Por la página", it: "Dalla pagina", de: "Über die Seite" },
    cb_repub_formulaire: { fr: "Formulaire", en: "Form", es: "Formulario", it: "Modulo", de: "Formular" },
    cb_desc: { fr: "Description", en: "Description", es: "Descripción", it: "Descrizione", de: "Beschreibung" },
    cb_desc_coller: { fr: "Coller", en: "Paste", es: "Pegar", it: "Incolla", de: "Einfügen" },
    cb_desc_taper: { fr: "Taper", en: "Type", es: "Escribir", it: "Digita", de: "Tippen" },
    cb_desc_coller_note: { fr: "Collée d’un geste, comme un texte préparé (le plus naturel pour une longue description).", en: "Pasted in one go, like prepared text (most natural for a long description).", es: "Pegada de una vez, como un texto preparado (lo más natural para una descripción larga).", it: "Incollata in un gesto, come un testo preparato (il più naturale per una descrizione lunga).", de: "Auf einmal eingefügt, wie ein vorbereiteter Text (am natürlichsten für lange Beschreibungen)." },
    cb_desc_taper_note: { fr: "Tapée par petites rafales, avec des pauses (plus long).", en: "Typed in short bursts, with pauses (slower).", es: "Escrita en ráfagas cortas, con pausas (más lento).", it: "Digitata a brevi raffiche, con pause (più lento).", de: "In kurzen Schüben getippt, mit Pausen (langsamer)." },
    cb_ordre_note: { fr: "Les champs du formulaire sont remplis dans un ordre qui varie, avec des pauses au hasard. Les valeurs sont toujours exactement celles de la fiche.", en: "Form fields are filled in a varying order, with random pauses. Values are always exactly those of the listing.", es: "Los campos se rellenan en un orden que varía, con pausas al azar. Los valores son siempre exactamente los de la ficha.", it: "I campi sono compilati in un ordine che varia, con pause casuali. I valori sono sempre esattamente quelli della scheda.", de: "Die Felder werden in wechselnder Reihenfolge mit zufälligen Pausen ausgefüllt. Die Werte sind immer genau die der Karte." },
    cb_eveil: { fr: "Ordinateur éveillé pendant les automatisations", en: "Computer awake during automations", es: "Ordenador despierto durante las automatizaciones", it: "Computer sveglio durante le automazioni", de: "Computer wach während Automatisierungen" },
    cb_eveil_note: { fr: "La nuit aussi : mêmes limites et même rythme que le jour. L’écran peut s’éteindre.", en: "At night too: same caps and pace as by day. The screen may turn off.", es: "También de noche: mismos límites y ritmo que de día. La pantalla puede apagarse.", it: "Anche di notte: stessi limiti e ritmo del giorno. Lo schermo può spegnersi.", de: "Auch nachts: gleiche Grenzen und gleiches Tempo wie tagsüber. Der Bildschirm darf ausgehen." },
    rv_pause: { fr: "En pause : Vinted vérifie « {t} » — reprise dès qu’il est démasqué.", en: "Paused: Vinted is reviewing “{t}” — resumes as soon as it is visible again.", es: "En pausa: Vinted revisa «{t}» — se reanuda en cuanto vuelva a ser visible.", it: "In pausa: Vinted sta verificando «{t}» — riprende appena torna visibile.", de: "Pausiert: Vinted prüft „{t}“ — es geht weiter, sobald es wieder sichtbar ist." },
    rv_relu: { fr: "Prochaine vérification vers {h}. L’ordre de la série ne change pas.", en: "Next check around {h}. The order of the series stays the same.", es: "Próxima comprobación hacia las {h}. El orden de la serie no cambia.", it: "Prossimo controllo verso le {h}. L’ordine della serie non cambia.", de: "Nächste Prüfung gegen {h}. Die Reihenfolge bleibt gleich." },
    rv_24h: { fr: "« {t} » est toujours en vérification chez Vinted après 24 h. Regarde-la sur Vinted ; la série attend ton « Reprendre la série ».", en: "“{t}” is still under review at Vinted after 24 h. Check it on Vinted; the series waits for your “Resume the series”.", es: "«{t}» sigue en revisión en Vinted tras 24 h. Mírala en Vinted; la serie espera tu «Reanudar la serie».", it: "«{t}» è ancora in verifica su Vinted dopo 24 h. Guardala su Vinted; la serie aspetta il tuo «Riprendi la serie».", de: "„{t}“ wird nach 24 h noch von Vinted geprüft. Sieh es dir auf Vinted an; die Serie wartet auf dein „Serie fortsetzen“." },
    rv_voir: { fr: "Voir sur Vinted", en: "See on Vinted", es: "Ver en Vinted", it: "Vedi su Vinted", de: "Auf Vinted ansehen" },
    rv_reprendre: { fr: "Reprendre la série", en: "Resume the series", es: "Reanudar la serie", it: "Riprendi la serie", de: "Serie fortsetzen" },
    fa_bilan: { fr: "Aujourd’hui (automatique) : {n} envoyé(s)", en: "Today (automatic): {n} sent", es: "Hoy (automático): {n} enviado(s)", it: "Oggi (automatico): {n} inviato/i", de: "Heute (automatisch): {n} gesendet" },
    fa_bilan_rien: { fr: "Rien d’envoyé automatiquement aujourd’hui pour l’instant.", en: "Nothing sent automatically today yet.", es: "Nada enviado automáticamente hoy por ahora.", it: "Ancora niente inviato automaticamente oggi.", de: "Heute noch nichts automatisch gesendet." },
    fa_sautes: { fr: "sautés : {l}", en: "skipped: {l}", es: "saltados: {l}", it: "saltati: {l}", de: "übersprungen: {l}" },
    fa_r_vendu: { fr: "vendus ou plus en ligne", en: "sold or no longer listed", es: "vendidos o ya no publicados", it: "venduti o non più online", de: "verkauft oder nicht mehr online" },
    fa_r_mini: { fr: "déjà au prix mini", en: "already at minimum price", es: "ya en el precio mínimo", it: "già al prezzo minimo", de: "schon beim Mindestpreis" },
    fa_r_contacte: { fr: "déjà contactés", en: "already contacted", es: "ya contactados", it: "già contattati", de: "schon kontaktiert" },
    fa_r_ancien: { fr: "pas trouvés dans tes notifications", en: "not found in your notifications", es: "no encontrados en tus notificaciones", it: "non trovati nelle tue notifiche", de: "nicht in deinen Benachrichtigungen gefunden" },
    fa_r_autre: { fr: "autres", en: "other", es: "otros", it: "altri", de: "andere" },
    pm_titre: { fr: "Prix minimum", en: "Minimum price", es: "Precio mínimo", it: "Prezzo minimo", de: "Mindestpreis" },
    pm_note: { fr: "En dessous, VRM n’accepte rien et contre-propose (jamais plus bas). Rangé à côté du N°.", en: "Below it, VRM accepts nothing and counter-offers (never lower). Saved next to the No.", es: "Por debajo, VRM no acepta nada y contraoferta (nunca más bajo). Guardado junto al N.º", it: "Sotto, VRM non accetta nulla e controproponi (mai più in basso). Salvato accanto al N.", de: "Darunter nimmt VRM nichts an und macht ein Gegenangebot (nie tiefer). Neben der Nr. gespeichert." },
    pm_champ: { fr: "Prix minimum du N°{n}", en: "Minimum price for No. {n}", es: "Precio mínimo del N.º {n}", it: "Prezzo minimo del N. {n}", de: "Mindestpreis von Nr. {n}" },
    pm_connu: { fr: "Déjà posé pour ce N°", en: "Already set for this No.", es: "Ya fijado para este N.º", it: "Già impostato per questo N.", de: "Für diese Nr. schon gesetzt" },
    pm_sans_base: { fr: "Pas de prix d’achat : à toi de le dire (ou passe)", en: "No purchase price: your call (or skip)", es: "Sin precio de compra: tú decides (o salta)", it: "Nessun prezzo d’acquisto: decidi tu (o salta)", de: "Kein Einkaufspreis: du entscheidest (oder überspringen)" },
    pm_passe: { fr: "Passé : rien n’est rangé", en: "Skipped: nothing saved", es: "Saltado: no se guarda nada", it: "Saltato: nulla salvato", de: "Übersprungen: nichts gespeichert" },
    pm_lecture: { fr: "Je lis ce que VRM sait…", en: "Reading what VRM knows…", es: "Leyendo lo que VRM sabe…", it: "Leggo ciò che VRM sa…", de: "VRM liest, was es weiß…" },
    pm_passer: { fr: "Passer", en: "Skip", es: "Saltar", it: "Salta", de: "Überspringen" },
    pm_reprendre: { fr: "Remplir", en: "Fill in", es: "Rellenar", it: "Compila", de: "Ausfüllen" },
    pm_ko: { fr: "Prix minimum pas rangé : {r} Rien n’est parti.", en: "Minimum price not saved: {r} Nothing was sent.", es: "Precio mínimo no guardado: {r} No se ha enviado nada.", it: "Prezzo minimo non salvato: {r} Non è partito nulla.", de: "Mindestpreis nicht gespeichert: {r} Nichts wurde gesendet." },
    cd_fav_limite: { fr: "15 par heure : la limite de Vinted.", en: "15 per hour: Vinted’s limit.", es: "15 por hora: el límite de Vinted.", it: "15 all’ora: il limite di Vinted.", de: "15 pro Stunde: das Limit von Vinted." },
    cd_fav_h: { fr: "Messages aux favoris par heure", en: "Messages to favourites per hour", es: "Mensajes a favoritos por hora", it: "Messaggi ai preferiti all’ora", de: "Nachrichten an Favoriten pro Stunde" },
    cd_act_h: { fr: "Actions par heure", en: "Actions per hour", es: "Acciones por hora", it: "Azioni all’ora", de: "Aktionen pro Stunde" },
    cd_jour: { fr: "Limite par jour", en: "Daily limit", es: "Límite diario", it: "Limite giornaliero", de: "Tageslimit" },
    cd_pause_min: { fr: "Pause entre deux messages : au moins", en: "Pause between two messages: at least", es: "Pausa entre dos mensajes: como mínimo", it: "Pausa tra due messaggi: almeno", de: "Pause zwischen zwei Nachrichten: mindestens" },
    cd_pause_max: { fr: "Pause entre deux messages : au plus", en: "Pause between two messages: at most", es: "Pausa entre dos mensajes: como máximo", it: "Pausa tra due messaggi: al massimo", de: "Pause zwischen zwei Nachrichten: höchstens" },
    cd_par_heure: { fr: "{n} / h", en: "{n} / h", es: "{n} / h", it: "{n} / h", de: "{n} / Std." },
    cd_repub_jour: { fr: "Republications par jour", en: "Relists per day", es: "Republicaciones al día", it: "Ripubblicazioni al giorno", de: "Neueinstellungen pro Tag" },
    cd_repub_defaut: { fr: "30 par défaut, 50 au plus.", en: "30 by default, 50 at most.", es: "30 por defecto, 50 como máximo.", it: "30 di default, 50 al massimo.", de: "Standard 30, höchstens 50." },
    cd_repub_avert: { fr: "Au-delà de 30, Vinted peut te repérer.", en: "Above 30, Vinted may flag you.", es: "Por encima de 30, Vinted puede detectarte.", it: "Oltre 30, Vinted può segnalarti.", de: "Über 30 kann Vinted dich bemerken." },
    cd_repub_q: { fr: "Plus de 30 republications par jour sur ce compte ?", en: "More than 30 relists per day on this account?", es: "¿Más de 30 republicaciones al día en esta cuenta?", it: "Più di 30 ripubblicazioni al giorno su questo account?", de: "Mehr als 30 Neueinstellungen pro Tag auf diesem Konto?" },
    cd_par_jour: { fr: "{n} / jour", en: "{n} / day", es: "{n} / día", it: "{n} / giorno", de: "{n} / Tag" },
    cd_secondes: { fr: "{n} s", en: "{n} s", es: "{n} s", it: "{n} s", de: "{n} s" },
    cd_risque: { fr: "Plus vite = plus de risque que Vinted restreigne le compte.", en: "Faster = more risk that Vinted restricts the account.", es: "Más rápido = más riesgo de que Vinted restrinja la cuenta.", it: "Più veloce = più rischio che Vinted limiti l’account.", de: "Schneller = mehr Risiko, dass Vinted das Konto einschränkt." },
    cd_risque_c: { fr: "Plus vite = plus de risque.", en: "Faster = more risk.", es: "Más rápido = más riesgo.", it: "Più veloce = più rischio.", de: "Schneller = mehr Risiko." },
    cd_confirme_q: { fr: "Aller plus vite que le réglage par défaut sur ce compte ?", en: "Go faster than the default on this account?", es: "¿Ir más rápido que el ajuste predeterminado en esta cuenta?", it: "Andare più veloce dell’impostazione predefinita su questo account?", de: "Auf diesem Konto schneller als die Standardeinstellung arbeiten?" },
    cd_oui: { fr: "Oui, aller plus vite", en: "Yes, go faster", es: "Sí, ir más rápido", it: "Sì, più veloce", de: "Ja, schneller" },
    cd_defaut: { fr: "Revenir aux valeurs par défaut", en: "Back to defaults", es: "Volver a los valores predeterminados", it: "Torna ai valori predefiniti", de: "Standardwerte wiederherstellen" },
    ra_etat: { fr: "État", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    ra_confirme_note: { fr: "Allumer demande ta confirmation ; éteindre est immédiat.", en: "Turning on asks for your confirmation; turning off is immediate.", es: "Activar pide tu confirmación; desactivar es inmediato.", it: "Attivare chiede la tua conferma; spegnere è immediato.", de: "Einschalten braucht deine Bestätigung; Ausschalten wirkt sofort." },
    ra_allumer: { fr: "Allumer", en: "Turn on", es: "Activar", it: "Attiva", de: "Einschalten" },
    ra_eteindre: { fr: "Éteindre", en: "Turn off", es: "Desactivar", it: "Disattiva", de: "Ausschalten" },
    ra_confirme_q: { fr: "Allumer « {nom} » ? VRM agira seul sur ce compte, dans tes limites.", en: "Turn on “{nom}”? VRM will act on its own on this account, within your limits.", es: "¿Activar «{nom}»? VRM actuará solo en esta cuenta, dentro de tus límites.", it: "Attivare «{nom}»? VRM agirà da solo su questo account, entro i tuoi limiti.", de: "„{nom}“ einschalten? VRM handelt auf diesem Konto selbst, innerhalb deiner Grenzen." },
    // (20 nov., intégration 5.410) Allumer l'acceptation automatique AVERTIT : VRM accepte à ta place, une offre acceptée vend la paire, risque nommé (audit-offres-auto).
    ra_confirme_offres: { fr: "Allumer les offres automatiques ? VRM accepte à ta place les offres au-dessus de ton prix mini : une offre acceptée vend l’article, et Vinted peut voir un robot — un risque pour le compte.", en: "Turn on automatic offers? VRM accepts offers above your minimum price on your behalf: an accepted offer sells the item, and Vinted may spot a robot — a risk for the account.", es: "¿Activar las ofertas automáticas? VRM acepta en tu lugar las ofertas por encima de tu precio mínimo: una oferta aceptada vende el artículo, y Vinted puede detectar un robot: un riesgo para la cuenta.", it: "Attivare le offerte automatiche? VRM accetta al posto tuo le offerte sopra il tuo prezzo minimo: un'offerta accettata vende l'articolo, e Vinted può accorgersi di un robot — un rischio per l'account.", de: "Automatische Angebote einschalten? VRM nimmt an deiner Stelle Angebote über deinem Mindestpreis an: Ein angenommenes Angebot verkauft den Artikel, und Vinted kann einen Roboter erkennen — ein Risiko für das Konto." },
    ra_confirme_offres_art: { fr: "Allumer les offres automatiques ? VRM accepte à ta place les offres au-dessus de ton prix mini : une offre acceptée vend l’article, et Vinted peut voir un robot — un risque pour le compte.", en: "Turn on automatic offers? VRM accepts offers above your minimum price on your behalf: an accepted offer sells the item, and Vinted may spot a robot — a risk for the account.", es: "¿Activar las ofertas automáticas? VRM acepta en tu lugar las ofertas por encima de tu precio mínimo: una oferta aceptada vende el artículo, y Vinted puede detectar un robot: un riesgo para la cuenta.", it: "Attivare le offerte automatiche? VRM accetta al posto tuo le offerte sopra il tuo prezzo minimo: un'offerta accettata vende l'articolo, e Vinted può accorgersi di un robot — un rischio per l'account.", de: "Automatische Angebote einschalten? VRM nimmt an deiner Stelle Angebote über deinem Mindestpreis an: Ein angenommenes Angebot verkauft den Artikel, und Vinted kann einen Roboter erkennen — ein Risiko für das Konto." },
    ra_oui: { fr: "Oui, allumer", en: "Yes, turn on", es: "Sí, activar", it: "Sì, attiva", de: "Ja, einschalten" },
    ra_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    ra_ok: { fr: "Enregistré : les moteurs liront ce réglage.", en: "Saved: the engines will read this setting.", es: "Guardado: los motores leerán este ajuste.", it: "Salvato: i motori leggeranno questa impostazione.", de: "Gespeichert: die Automatik liest diese Einstellung." },
    ra_ko: { fr: "Rien n’a changé : réessaie.", en: "Nothing changed: try again.", es: "Nada ha cambiado: inténtalo de nuevo.", it: "Non è cambiato nulla: riprova.", de: "Nichts geändert: versuche es erneut." },
    ra_rien: { fr: "Rien à enregistrer.", en: "Nothing to save.", es: "Nada que guardar.", it: "Niente da salvare.", de: "Nichts zu speichern." },
    oa_acc_msg: { fr: "Message après acceptation", en: "Message after accepting", es: "Mensaje tras aceptar", it: "Messaggio dopo l’accettazione", de: "Nachricht nach Annahme" },
    oa_acc_note: { fr: "Envoyé juste après l’offre acceptée ; vide = aucun message. {price} = le prix.", en: "Sent right after the accepted offer; empty = no message. {price} = the price.", es: "Se envía justo tras aceptar; vacío = ningún mensaje. {price} = el precio.", it: "Inviato subito dopo l’accettazione; vuoto = nessun messaggio. {price} = il prezzo.", de: "Direkt nach der Annahme gesendet; leer = keine Nachricht. {price} = der Preis." },
    oa_non_engagee: { fr: "Seulement si tu n’as pas encore écrit", en: "Only if you haven’t written yet", es: "Solo si aún no has escrito", it: "Solo se non hai ancora scritto", de: "Nur wenn du noch nicht geschrieben hast" },
    oa_non_engagee_note: { fr: "Conversation déjà engagée ou pas lue : rien n’est envoyé.", en: "Conversation already started or not read: nothing is sent.", es: "Conversación ya iniciada o no leída: no se envía nada.", it: "Conversazione già avviata o non letta: non si invia nulla.", de: "Unterhaltung schon begonnen oder nicht gelesen: nichts wird gesendet." },
    oa_mini_titre: { fr: "Prix plancher", en: "Floor price", es: "Precio mínimo", it: "Prezzo minimo", de: "Mindestpreis" },
    oa_mini_explique: { fr: "Une offre à ce prix ou plus est acceptée seule.", en: "An offer at this price or more is accepted automatically.", es: "Una oferta a este precio o más se acepta sola.", it: "Un’offerta a questo prezzo o più viene accettata da sola.", de: "Ein Angebot ab diesem Preis wird automatisch angenommen." },
    oa_mini_poser: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    oa_moteur_on: { fr: "Acceptation auto : allumée", en: "Auto-accept: on", es: "Aceptación auto: activada", it: "Accettazione auto: attiva", de: "Auto-Annahme: an" },
    oa_moteur_off: { fr: "Acceptation auto : éteinte", en: "Auto-accept: off", es: "Aceptación auto: desactivada", it: "Accettazione auto: spenta", de: "Auto-Annahme: aus" },
    oa_moteur_regler: { fr: "Régler", en: "Settings", es: "Ajustar", it: "Imposta", de: "Einstellen" },
    ra_refus_msg: { fr: "Message de refus", en: "Decline message", es: "Mensaje de rechazo", it: "Messaggio di rifiuto", de: "Ablehnungsnachricht" },
    ra_refus_note: { fr: "Envoyé avec un refus automatique ; vide = aucun message.", en: "Sent with an automatic decline; empty = no message.", es: "Se envía con un rechazo automático; vacío = ningún mensaje.", it: "Inviato con un rifiuto automatico; vuoto = nessun messaggio.", de: "Wird bei automatischer Ablehnung gesendet; leer = keine Nachricht." },
    ra_paliers_pcts: { fr: "Paliers (% vers le plancher)", en: "Steps (% toward the floor)", es: "Escalones (% hacia el mínimo)", it: "Scaglioni (% verso la soglia)", de: "Stufen (% zur Untergrenze)" },
    ra_paliers_note: { fr: "Par exemple 50, 80, 100 — six au plus.", en: "For example 50, 80, 100 — six at most.", es: "Por ejemplo 50, 80, 100 — seis como máximo.", it: "Per esempio 50, 80, 100 — sei al massimo.", de: "Zum Beispiel 50, 80, 100 — höchstens sechs." },
    ra_remise: { fr: "Remise maximale (%)", en: "Maximum discount (%)", es: "Descuento máximo (%)", it: "Sconto massimo (%)", de: "Maximaler Rabatt (%)" },
    ra_remise_note: { fr: "Vide : le prix mini posé à côté du N° sert de plancher.", en: "Empty: the minimum price next to the number is the floor.", es: "Vacío: el precio mínimo junto al N.º es el mínimo.", it: "Vuoto: il prezzo minimo accanto al N° fa da soglia.", de: "Leer: der Mindestpreis neben der Nr. ist die Untergrenze." },
    ra_pct: { fr: "Baisse", en: "Reduction", es: "Bajada", it: "Ribasso", de: "Senkung" },
    ra_jours: { fr: "Après, sans vente", en: "After, without a sale", es: "Después, sin venta", it: "Dopo, senza vendita", de: "Danach, ohne Verkauf" },
    ra_reinit: { fr: "Réinitialiser", en: "Reset", es: "Restablecer", it: "Reimposta", de: "Zurücksetzen" },
    ra_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    v6_accueil: { fr: "Accueil", en: "Home", es: "Inicio", it: "Home", de: "Start" },
    // 10 déc. (Julien : le même vocabulaire que l'app) : Annonces, Ventes, Messages.
    v6_articles: { fr: "Annonces", en: "Listings", es: "Anuncios", it: "Annunci", de: "Anzeigen" },
    v6_commandes: { fr: "Ventes", en: "Sales", es: "Ventas", it: "Vendite", de: "Verkäufe" },
    v6_messagerie: { fr: "Messages", en: "Messages", es: "Mensajes", it: "Messaggi", de: "Nachrichten" },
    // 5.744 (`ongletachats`, 21 déc.) : l'onglet Achats du panneau — tous ses comptes Vinted, Kops à 20 €.
    v6_achats: { fr: "Achats", en: "Purchases", es: "Compras", it: "Acquisti", de: "Käufe" },
    ac9_o_retirer: { fr: "À retirer", en: "To pick up", es: "Por recoger", it: "Da ritirare", de: "Abzuholen" },
    ac9_o_route: { fr: "En livraison", en: "In delivery", es: "En camino", it: "In consegna", de: "Unterwegs" },
    ac9_o_tous: { fr: "Tous", en: "All", es: "Todos", it: "Tutti", de: "Alle" },
    ac9_o_relier: { fr: "À relier", en: "To link", es: "Por vincular", it: "Da collegare", de: "Zu verknüpfen" },
    ac9_rien_retirer: { fr: "Rien à retirer", en: "Nothing to pick up", es: "Nada que recoger", it: "Niente da ritirare", de: "Nichts abzuholen" },
    ac9_rien_route: { fr: "Aucun colis en route", en: "No parcel on the way", es: "Ningún paquete en camino", it: "Nessun pacco in viaggio", de: "Kein Paket unterwegs" },
    ac9_rien_relier: { fr: "Tout est relié", en: "Everything is linked", es: "Todo está vinculado", it: "Tutto è collegato", de: "Alles ist verknüpft" },
    ac9_point_vide: { fr: "Point relais inconnu", en: "Unknown pick-up point", es: "Punto de recogida desconocido", it: "Punto di ritiro sconosciuto", de: "Abholstelle unbekannt" },
    ac9_code_t: { fr: "Code de retrait", en: "Pick-up code", es: "Código de recogida", it: "Codice di ritiro", de: "Abholcode" },
    ac9_code_vide: { fr: "Code pas encore lu", en: "Code not read yet", es: "Código aún no leído", it: "Codice non ancora letto", de: "Code noch nicht gelesen" },
    ac9_voir: { fr: "Voir sur Vinted", en: "Open on Vinted", es: "Ver en Vinted", it: "Vedi su Vinted", de: "Auf Vinted ansehen" },
    ac9_colis_1: { fr: "1 colis", en: "1 parcel", es: "1 paquete", it: "1 pacco", de: "1 Paket" },
    ac9_colis: { fr: "{n} colis", en: "{n} parcels", es: "{n} paquetes", it: "{n} pacchi", de: "{n} Pakete" },
    ac9_c_article: { fr: "Article", en: "Item", es: "Artículo", it: "Articolo", de: "Artikel" },
    ac9_c_point: { fr: "Livraison", en: "Delivery", es: "Entrega", it: "Consegna", de: "Lieferung" },
    ac9_c_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    ac9_c_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    ac9_c_est: { fr: "C’est celui-ci ?", en: "Is it this one?", es: "¿Es este?", it: "È questo?", de: "Ist es dieser?" },
    ac9_ce_compte: { fr: "Ce compte", en: "This account", es: "Esta cuenta", it: "Questo account", de: "Dieses Konto" },
    ac9_n: { fr: "{n} achats", en: "{n} purchases", es: "{n} compras", it: "{n} acquisti", de: "{n} Käufe" },
    ac9_n_1: { fr: "1 achat", en: "1 purchase", es: "1 compra", it: "1 acquisto", de: "1 Kauf" },
    ac9_n_sur: { fr: "{n} sur {t}", en: "{n} of {t}", es: "{n} de {t}", it: "{n} su {t}", de: "{n} von {t}" },
    ac9_lu: { fr: "Lu {quand}", en: "Read {quand}", es: "Leído {quand}", it: "Letto {quand}", de: "Gelesen {quand}" },
    ac9_lu_sans_heure: { fr: "Lu, heure pas sue", en: "Read, time unknown", es: "Leído, hora desconocida", it: "Letto, ora sconosciuta", de: "Gelesen, Uhrzeit unbekannt" },
    ac9_en_cours: { fr: "Lecture en cours…", en: "Reading…", es: "Leyendo…", it: "Lettura in corso…", de: "Wird gelesen…" },
    ac9_jamais: { fr: "Jamais lu", en: "Never read", es: "Nunca leído", it: "Mai letto", de: "Nie gelesen" },
    ac9_pas_su: { fr: "Pas su : {raison}", en: "Unknown: {raison}", es: "No se sabe: {raison}", it: "Non si sa: {raison}", de: "Unbekannt: {raison}" },
    ac9_r_base: { fr: "VRM n’a pas répondu", en: "VRM did not answer", es: "VRM no respondió", it: "VRM non ha risposto", de: "VRM hat nicht geantwortet" },
    ac9_r_inconnue: { fr: "lecture impossible", en: "could not read", es: "lectura imposible", it: "lettura impossibile", de: "Lesen unmöglich" },
    ac9_r_stockage: { fr: "le navigateur n’a pas répondu", en: "the browser did not answer", es: "el navegador no respondió", it: "il browser non ha risposto", de: "der Browser hat nicht geantwortet" },
    ac9_ouvrir: { fr: "Ouvre vinted.fr sur ce compte pour le lire", en: "Open vinted.fr on this account to read it", es: "Abre vinted.fr con esta cuenta para leerla", it: "Apri vinted.fr con questo account per leggerlo", de: "Öffne vinted.fr mit diesem Konto, um es zu lesen" },
    ac9_ouvrir_b: { fr: "Ouvrir", en: "Open", es: "Abrir", it: "Apri", de: "Öffnen" },
    ac9_aucun: { fr: "Aucun achat lu sur ce compte", en: "No purchase read on this account", es: "Ninguna compra leída en esta cuenta", it: "Nessun acquisto letto su questo account", de: "Kein Kauf auf diesem Konto gelesen" },
    ac9_aucun_compte: { fr: "Aucun compte Vinted relié", en: "No linked Vinted account", es: "Ninguna cuenta de Vinted vinculada", it: "Nessun account Vinted collegato", de: "Kein verknüpftes Vinted-Konto" },
    ac9_s_paye: { fr: "Payé", en: "Paid", es: "Pagado", it: "Pagato", de: "Bezahlt" },
    ac9_s_expedie: { fr: "Expédié", en: "Shipped", es: "Enviado", it: "Spedito", de: "Versendet" },
    ac9_s_relais: { fr: "Au point relais", en: "At the pickup point", es: "En el punto de recogida", it: "Al punto di ritiro", de: "Am Abholpunkt" },
    ac9_s_recu: { fr: "Reçu", en: "Received", es: "Recibido", it: "Ricevuto", de: "Erhalten" },
    ac9_s_annule: { fr: "Annulé", en: "Cancelled", es: "Cancelado", it: "Annullato", de: "Storniert" },
    ac9_s_retour: { fr: "Retour", en: "Return", es: "Devolución", it: "Reso", de: "Rücksendung" },
    ac9_s_litige: { fr: "Litige", en: "Dispute", es: "Disputa", it: "Controversia", de: "Streitfall" },
    ac9_statut_inconnu: { fr: "statut pas reconnu", en: "status not recognised", es: "estado no reconocido", it: "stato non riconosciuto", de: "Status nicht erkannt" },
    ac9_domicile: { fr: "à domicile", en: "home delivery", es: "a domicilio", it: "a domicilio", de: "nach Hause" },
    ac9_code: { fr: "code", en: "code", es: "código", it: "codice", de: "Code" },
    ac9_suivi: { fr: "suivi", en: "tracking", es: "seguimiento", it: "tracciamento", de: "Sendung" },
    ac9_sans_suivi: { fr: "Pas encore de suivi", en: "No tracking yet", es: "Aún sin seguimiento", it: "Ancora nessun tracciamento", de: "Noch keine Sendungsverfolgung" },
    ac9_kops_dit: { fr: "Kops : {s}", en: "Kops: {s}", es: "Kops: {s}", it: "Kops: {s}", de: "Kops: {s}" },
    ac9_via_kops: { fr: "via Kops", en: "via Kops", es: "vía Kops", it: "tramite Kops", de: "über Kops" },
    ac9_kops_seuls: { fr: "Dans Kops, pas encore relié", en: "In Kops, not linked yet", es: "En Kops, aún sin vincular", it: "In Kops, non ancora collegato", de: "In Kops, noch nicht verknüpft" },
    ac9_meme: { fr: "Même achat que celui au-dessus ?", en: "Same purchase as the one above?", es: "¿La misma compra que la de arriba?", it: "Stesso acquisto di quello sopra?", de: "Derselbe Kauf wie oben?" },
    ac9_relier: { fr: "Relier", en: "Link", es: "Vincular", it: "Collega", de: "Verknüpfen" },
    ac9_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    ac9_possibles: { fr: "{n} achats possibles : choisis le bon", en: "{n} possible purchases: pick the right one", es: "{n} compras posibles: elige la correcta", it: "{n} acquisti possibili: scegli quello giusto", de: "{n} mögliche Käufe: wähle den richtigen" },
    ac9_relie_toi: { fr: "relié par toi", en: "linked by you", es: "vinculado por ti", it: "collegato da te", de: "von dir verknüpft" },
    ac9_ambigu: { fr: "pas relié : plusieurs achats possibles", en: "not linked: several purchases match", es: "no vinculado: varias compras posibles", it: "non collegato: più acquisti possibili", de: "nicht verknüpft: mehrere Käufe möglich" },
    ac9_kops_pas_su: { fr: "Kops masqué : ton offre n’a pas pu être lue", en: "Kops hidden: your plan could not be read", es: "Kops oculto: no se pudo leer tu plan", it: "Kops nascosto: impossibile leggere il tuo piano", de: "Kops ausgeblendet: dein Tarif konnte nicht gelesen werden" },
    ac9_kops_offre: { fr: "Kops est dans l’offre Pro", en: "Kops is in the Pro plan", es: "Kops está en la oferta Pro", it: "Kops è nell’offerta Pro", de: "Kops ist im Angebot Pro" },
    ac9_kops_droit: { fr: "Kops : autorise la lecture une fois", en: "Kops: allow reading once", es: "Kops: permite la lectura una vez", it: "Kops: consenti la lettura una volta", de: "Kops: Lesen einmal erlauben" },
    ac9_kops_jamais: { fr: "Kops pas encore lu : ouvre kops.gg une fois", en: "Kops not read yet: open kops.gg once", es: "Kops aún no leído: abre kops.gg una vez", it: "Kops non ancora letto: apri kops.gg una volta", de: "Kops noch nicht gelesen: öffne kops.gg einmal" },
    ac9_kops_lu: { fr: "Kops lu {quand}", en: "Kops read {quand}", es: "Kops leído {quand}", it: "Kops letto {quand}", de: "Kops gelesen {quand}" },
    ac9_kops_lu_sans_heure: { fr: "Kops lu, heure pas sue", en: "Kops read, time unknown", es: "Kops leído, hora desconocida", it: "Kops letto, ora sconosciuta", de: "Kops gelesen, Uhrzeit unbekannt" },
    ac9_kops_sans_compte: { fr: "Compte pas dit", en: "Account not given", es: "Cuenta no indicada", it: "Account non indicato", de: "Konto nicht angegeben" },
    ac9_pas_connecte: { fr: "Connecte l’extension à VRM pour voir tes achats", en: "Connect the extension to VRM to see your purchases", es: "Conecta la extensión a VRM para ver tus compras", it: "Collega l’estensione a VRM per vedere i tuoi acquisti", de: "Verbinde die Erweiterung mit VRM, um deine Käufe zu sehen" },
    ac9_erreur: { fr: "L’extension n’a pas répondu. Réessaie.", en: "The extension did not answer. Try again.", es: "La extensión no respondió. Inténtalo de nuevo.", it: "L’estensione non ha risposto. Riprova.", de: "Die Erweiterung hat nicht geantwortet. Versuch es erneut." },
    ac9_charge: { fr: "Je lis tes achats…", en: "Reading your purchases…", es: "Leyendo tus compras…", it: "Leggo i tuoi acquisti…", de: "Ich lese deine Käufe…" },
    // 10 déc. soir (Julien : « sur l'iPhone, comme d'hab ») : au téléphone, les noms d'origine de la barre (5.592).
    v6t_articles: { fr: "Articles", en: "Items", es: "Artículos", it: "Articoli", de: "Artikel" },
    v6t_commandes: { fr: "Commandes", en: "Orders", es: "Pedidos", it: "Ordini", de: "Bestellungen" },
    v6t_messagerie: { fr: "Messagerie", en: "Inbox", es: "Mensajes", it: "Messaggi", de: "Postfach" },
    // L'iPhone LIT ; les séries longues partent de l'ordinateur.
    t10_ordi: { fr: "L’envoi se fait depuis ton ordinateur", en: "Sending happens on your computer", es: "El envío se hace desde tu ordenador", it: "L’invio parte dal tuo computer", de: "Gesendet wird vom Computer" },
    t10_ordi_b: { fr: "Envoyer depuis l’ordinateur", en: "Send from the computer", es: "Enviar desde el ordenador", it: "Invia dal computer", de: "Vom Computer senden" },
    t10_charge: { fr: "Lecture des favoris…", en: "Reading favourites…", es: "Leyendo favoritos…", it: "Lettura dei preferiti…", de: "Favoriten werden gelesen…" },
    t10_pas_lu: { fr: "Favoris pas lus", en: "Favourites not read", es: "Favoritos no leídos", it: "Preferiti non letti", de: "Favoriten nicht gelesen" },
    t10_n: { fr: "{n} favoris", en: "{n} favourites", es: "{n} favoritos", it: "{n} preferiti", de: "{n} Favoriten" },
    t10_n1: { fr: "1 favori", en: "1 favourite", es: "1 favorito", it: "1 preferito", de: "1 Favorit" },
    // 5.655 (15 déc., `minitel`) : le tout petit panneau de l'iPhone (l'heure de la dernière écriture acceptée, ses nombres).
    mi_maj: { fr: "Mis à jour à {h}", en: "Updated at {h}", es: "Actualizado a las {h}", it: "Aggiornato alle {h}", de: "Aktualisiert um {h}" },
    mi_maj_j: { fr: "Mis à jour le {j}, {h}", en: "Updated {j}, {h}", es: "Actualizado el {j}, {h}", it: "Aggiornato il {j}, {h}", de: "Aktualisiert am {j}, {h}" },
    mi_maj_pas: { fr: "Ouvre tes annonces", en: "Open your listings", es: "Abre tus anuncios", it: "Apri i tuoi annunci", de: "Öffne deine Anzeigen" },
    mi_lecture: { fr: "Lecture en cours", en: "Reading now", es: "Leyendo", it: "Lettura in corso", de: "Wird gelesen" },
    mi_lecture_pause: { fr: "Vinted en pause · reprise seule", en: "Vinted paused · resumes itself", es: "Vinted en pausa · se reanuda solo", it: "Vinted in pausa · riprende da sé", de: "Vinted pausiert · geht selbst weiter" },
    mi_lecture_attente: { fr: "Lu en passant sur la page", en: "Read as pages load", es: "Se lee al abrir las páginas", it: "Letto aprendo le pagine", de: "Wird beim Öffnen gelesen" },
    mi_ko_reseau: { fr: "Réseau coupé · réessai seul", en: "Offline · retries itself", es: "Sin red · reintenta solo", it: "Rete assente · riprova", de: "Offline · neuer Versuch" },
    mi_ko_session: { fr: "Connecte-toi dans VRM", en: "Sign in to VRM", es: "Inicia sesión en VRM", it: "Accedi a VRM", de: "In VRM anmelden" },
    mi_ko_jeton: { fr: "Reconnecte-toi dans VRM", en: "Sign in again", es: "Vuelve a entrar", it: "Riaccedi a VRM", de: "Neu anmelden" },
    mi_ko_refus: { fr: "Mets l’extension à jour", en: "Update the extension", es: "Actualiza la extensión", it: "Aggiorna l’estensione", de: "Erweiterung aktualisieren" },
    mi_ko_base: { fr: "VRM muet · réessai seul", en: "VRM silent · retries itself", es: "VRM no responde · reintenta", it: "VRM muto · riprova", de: "VRM stumm · neuer Versuch" },
    mi_annonces: { fr: "{n} annonces", en: "{n} listings", es: "{n} anuncios", it: "{n} annunci", de: "{n} Anzeigen" },
    mi_annonces1: { fr: "1 annonce", en: "1 listing", es: "1 anuncio", it: "1 annuncio", de: "1 Anzeige" },
    mi_ventes: { fr: "{n} ventes", en: "{n} sales", es: "{n} ventas", it: "{n} vendite", de: "{n} Verkäufe" },
    mi_ventes1: { fr: "1 vente", en: "1 sale", es: "1 venta", it: "1 vendita", de: "1 Verkauf" },
    mi_bordereaux: { fr: "{n} bordereaux", en: "{n} labels", es: "{n} etiquetas", it: "{n} etichette", de: "{n} Etiketten" },
    mi_bordereaux1: { fr: "1 bordereau", en: "1 label", es: "1 etiqueta", it: "1 etichetta", de: "1 Etikett" },
    mi_aimes: { fr: "{n} personnes intéressées", en: "{n} interested people", es: "{n} personas interesadas", it: "{n} persone interessate", de: "{n} interessierte Personen" },
    mi_aimes1: { fr: "1 personne intéressée", en: "1 interested person", es: "1 persona interesada", it: "1 persona interessata", de: "1 interessierte Person" },
    mi_connecte: { fr: "Connecté à VRM ✓", en: "Connected to VRM ✓", es: "Conectado a VRM ✓", it: "Connesso a VRM ✓", de: "Mit VRM verbunden ✓" },
    mi_replier: { fr: "VRM — replier le résumé", en: "VRM — fold the summary", es: "VRM — plegar el resumen", it: "VRM — chiudi il riepilogo", de: "VRM — Übersicht einklappen" },
    mi_deplier: { fr: "VRM — afficher le résumé", en: "VRM — show the summary", es: "VRM — mostrar el resumen", it: "VRM — mostra il riepilogo", de: "VRM — Übersicht zeigen" },
    t10_vide: { fr: "Aucun favori pour l’instant", en: "No favourites yet", es: "Ningún favorito por ahora", it: "Nessun preferito per ora", de: "Noch keine Favoriten" },
    t10_autres: { fr: "{n} autres dans VRM", en: "{n} more in VRM", es: "{n} más en VRM", it: "Altri {n} in VRM", de: "{n} weitere in VRM" },
    v6_general: { fr: "Général", en: "General", es: "General", it: "Generale", de: "Allgemein" },
    v6_plateforme: { fr: "Plateforme", en: "Platform", es: "Plataforma", it: "Piattaforma", de: "Plattform" },
    v6_reduire: { fr: "Réduire la barre latérale", en: "Collapse the sidebar", es: "Contraer la barra lateral", it: "Comprimi la barra laterale", de: "Seitenleiste einklappen" },
    v6_plus: { fr: "Plus", en: "More", es: "Más", it: "Altro", de: "Mehr" },
    v6_plus_titre: { fr: "Autres pages", en: "Other pages", es: "Otras páginas", it: "Altre pagine", de: "Weitere Seiten" },
    v6_mis_a_jour: { fr: "Mis à jour {quand}", en: "Updated {quand}", es: "Actualizado {quand}", it: "Aggiornato {quand}", de: "Aktualisiert {quand}" },
    v6_mettre_a_jour: { fr: "Mettre à jour", en: "Update", es: "Actualizar", it: "Aggiorna", de: "Aktualisieren" },
    v6_comptes: { fr: "Comptes détectés", en: "Accounts detected", es: "Cuentas detectadas", it: "Account rilevati", de: "Erkannte Konten" },
    v6_compte_onglet: { fr: "Compte de cet onglet", en: "Account in this tab", es: "Cuenta de esta pestaña", it: "Account di questa scheda", de: "Konto in diesem Tab" },
    v6_lie: { fr: "Lié à VRM", en: "Linked to VRM", es: "Vinculada a VRM", it: "Collegato a VRM", de: "Mit VRM verbunden" },
    v6_pas_lie: { fr: "Pas encore lu par VRM", en: "Not read by VRM yet", es: "Aún no leída por VRM", it: "Non ancora letto da VRM", de: "Noch nicht von VRM gelesen" },
    v6_compte_vrm: { fr: "Compte VRM", en: "VRM account", es: "Cuenta VRM", it: "Account VRM", de: "VRM-Konto" },
    v6_aujourdhui: { fr: "Aujourd’hui", en: "Today", es: "Hoy", it: "Oggi", de: "Heute" },
    v6_ventes_jour: { fr: "Ventes du jour", en: "Sales today", es: "Ventas de hoy", it: "Vendite di oggi", de: "Verkäufe heute" },
    v6_a_expedier: { fr: "À expédier", en: "To ship", es: "Por enviar", it: "Da spedire", de: "Zu versenden" },
    v6_non_lus: { fr: "Messages non lus", en: "Unread messages", es: "Mensajes no leídos", it: "Messaggi non letti", de: "Ungelesene Nachrichten" },
    v6_en_vente: { fr: "En vente", en: "For sale", es: "En venta", it: "In vendita", de: "Im Verkauf" },
    v6_capte: { fr: "Capté depuis ta dernière visite", en: "Picked up since your last visit", es: "Captado desde tu última visita", it: "Rilevato dalla tua ultima visita", de: "Seit deinem letzten Besuch erfasst" },
    v6_rien_capte: { fr: "Rien de nouveau depuis ta dernière visite.", en: "Nothing new since your last visit.", es: "Nada nuevo desde tu última visita.", it: "Niente di nuovo dalla tua ultima visita.", de: "Nichts Neues seit deinem letzten Besuch." },
    a_n_articles: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    a_n_articles_1: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    a_plus: { fr: "Plus d’options", en: "More options", es: "Más opciones", it: "Altre opzioni", de: "Weitere Optionen" },
    v_chercher: { fr: "Rechercher une commande…", en: "Search an order…", es: "Buscar un pedido…", it: "Cerca un ordine…", de: "Bestellung suchen…" },
    v_n_commandes: { fr: "{n} commande(s)", en: "{n} order(s)", es: "{n} pedido(s)", it: "{n} ordine/i", de: "{n} Bestellung(en)" },
    c6_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    c6_date: { fr: "Date", en: "Date", es: "Fecha", it: "Data", de: "Datum" },
    c6_transporteur: { fr: "Transporteur", en: "Carrier", es: "Transportista", it: "Corriere", de: "Versanddienst" },
    c6_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    v_action: { fr: "À envoyer", en: "To ship", es: "Por enviar", it: "Da spedire", de: "Zu versenden" },
    v_rien: { fr: "En route", en: "On the way", es: "En camino", it: "In viaggio", de: "Unterwegs" },
    v_livree: { fr: "Livrée", en: "Delivered", es: "Entregada", it: "Consegnata", de: "Zugestellt" },
    v_a_verifier: { fr: "À vérifier · date limite passée", en: "To check · deadline passed", es: "Por comprobar · plazo vencido", it: "Da verificare · scadenza superata", de: "Zu prüfen · Frist abgelaufen" },
    v_terminee: { fr: "Terminée", en: "Completed", es: "Terminada", it: "Completata", de: "Abgeschlossen" },
    v_annulee: { fr: "Annulée", en: "Cancelled", es: "Cancelada", it: "Annullata", de: "Storniert" },
    v_pas_su: { fr: "Pas su", en: "Unknown", es: "Sin saber", it: "Non noto", de: "Unbekannt" },
    au6_messages: { fr: "Messages", en: "Messages", es: "Mensajes", it: "Messaggi", de: "Nachrichten" },
    au6_messages_note: { fr: "Un texte est tiré au hasard ; jamais deux fois de suite le même.", en: "One text is picked at random; never the same one twice in a row.", es: "Se elige un texto al azar; nunca dos veces seguidas el mismo.", it: "Un testo viene scelto a caso; mai lo stesso due volte di fila.", de: "Ein Text wird zufällig gewählt; nie zweimal hintereinander derselbe." },
    au6_ciblage: { fr: "Ciblage", en: "Targeting", es: "Segmentación", it: "Destinatari", de: "Zielgruppe" },
    au6_rythme_note: { fr: "Temps au hasard entre deux messages.", en: "Random time between two messages.", es: "Tiempo aleatorio entre dos mensajes.", it: "Tempo casuale tra due messaggi.", de: "Zufällige Zeit zwischen zwei Nachrichten." },
    au6_delais: { fr: "Délais", en: "Timing", es: "Plazos", it: "Tempi", de: "Zeiten" },
    au6_attente_note: { fr: "Attente au hasard avant le premier envoi.", en: "Random wait before the first send.", es: "Espera aleatoria antes del primer envío.", it: "Attesa casuale prima del primo invio.", de: "Zufällige Wartezeit vor dem ersten Versand." },
    au6_regle: { fr: "Règle", en: "Rule", es: "Regla", it: "Regola", de: "Regel" },
    au6_minis_note: { fr: "Seules les annonces avec un prix mini sont concernées.", en: "Only listings with a minimum price are affected.", es: "Solo los anuncios con precio mínimo.", it: "Solo gli annunci con un prezzo minimo.", de: "Nur Anzeigen mit Mindestpreis." },
    au6_offres_delai: { fr: "3 à 20 min, au hasard", en: "3 to 20 min, at random", es: "De 3 a 20 min, al azar", it: "Da 3 a 20 min, a caso", de: "3 bis 20 Min., zufällig" },
    au6_apercu: { fr: "Aperçu", en: "Preview", es: "Vista previa", it: "Anteprima", de: "Vorschau" },
    au6_plancher: { fr: "exemple sur 100 €, prix mini {p} €", en: "example on €100, minimum price €{p}", es: "ejemplo con 100 €, precio mínimo {p} €", it: "esempio su 100 €, prezzo minimo {p} €", de: "Beispiel bei 100 €, Mindestpreis {p} €" },
    au6_demarrer: { fr: "Démarrer", en: "Start", es: "Iniciar", it: "Avvia", de: "Starten" },
    // 5.410.4 — « comme Bleam », la suite (panneau, écran d’action, dressing amélioré).
    a_apresvente: { fr: "Après-vente", en: "After-sale", es: "Posventa", it: "Post-vendita", de: "Nach dem Verkauf" },
    a_deposer: { fr: 'Dépôt de brouillons préparés', en: 'Posting prepared drafts', es: 'Publicación de borradores preparados', it: 'Deposito di bozze preparate', de: 'Vorbereitete Entwürfe einstellen' },
    a_supprimer: { fr: "Suppression d’annonces", en: "Deleting listings", es: "Eliminación de anuncios", it: "Eliminazione di annunci", de: "Anzeigen löschen" },
    bm_apresvente: { fr: "Après-vente", en: "After-sale", es: "Posventa", it: "Post-vendita", de: "Nach dem Verkauf" },
    bm_apresvente_sous: { fr: "Bordereau, messages à l’acheteur, évaluation", en: "Label, buyer messages, review", es: "Etiqueta, mensajes al comprador, valoración", it: "Etichetta, messaggi all’acquirente, recensione", de: "Etikett, Käufernachrichten, Bewertung" },
    bm_stockauto: { fr: "Stock auto", en: "Auto stock", es: "Stock automático", it: "Stock automatico", de: "Auto-Bestand" },
    bm_stockauto_sous: { fr: "Remet en ligne quand il en reste plusieurs", en: "Relists when several are left", es: "Vuelve a publicar si quedan varios", it: "Ripubblica se ne restano diversi", de: "Stellt neu ein, wenn mehrere übrig sind" },
    bm_cycle: { fr: "Cycle de vie", en: "Life cycle", es: "Ciclo de vida", it: "Ciclo di vita", de: "Lebenszyklus" },
    bm_cycle_sous: { fr: "Baisses et republications selon l’âge", en: "Price drops and relisting by age", es: "Bajadas y republicaciones según la antigüedad", it: "Ribassi e ripubblicazioni in base all’età", de: "Preissenkungen und Neueinstellen nach Alter" },
    bm_favfiltres: { fr: "Favoris · filtres et analyse", en: "Favourites · filters and analysis", es: "Favoritos · filtros y análisis", it: "Preferiti · filtri e analisi", de: "Favoriten · Filter und Analyse" },
    bm_favfiltres_sous: { fr: "Qui reçoit un message, et qui répond", en: "Who gets a message, and who replies", es: "Quién recibe un mensaje y quién responde", it: "Chi riceve un messaggio e chi risponde", de: "Wer eine Nachricht bekommt und wer antwortet" },
    bm_sauvegarde: { fr: "Sauvegarde automatique", en: "Automatic backup", es: "Copia automática", it: "Backup automatico", de: "Automatische Sicherung" },
    bm_sauvegarde_sous: { fr: "Tes annonces gardées chaque heure", en: "Your listings saved every hour", es: "Tus anuncios guardados cada hora", it: "I tuoi annunci salvati ogni ora", de: "Deine Anzeigen stündlich gesichert" },
    bm_dressing: { fr: "Dressing amélioré", en: "Enhanced wardrobe", es: "Armario mejorado", it: "Guardaroba migliorato", de: "Erweiterter Kleiderschrank" },
    bm_dressing_sous: { fr: "N° et barre d’actions sur ton profil Vinted", en: "Number and action bar on your Vinted profile", es: "N.º y barra de acciones en tu perfil de Vinted", it: "N° e barra delle azioni sul tuo profilo Vinted", de: "Nr. und Aktionsleiste auf deinem Vinted-Profil" },
    bm_s_bordereau: { fr: "Commander le bordereau dès la vente", en: "Order the label as soon as it sells", es: "Pedir la etiqueta al vender", it: "Ordinare l’etichetta alla vendita", de: "Etikett direkt beim Verkauf bestellen" },
    bm_s_msgVente: { fr: "Message après la vente", en: "Message after the sale", es: "Mensaje tras la venta", it: "Messaggio dopo la vendita", de: "Nachricht nach dem Verkauf" },
    bm_s_msgFinalise: { fr: "Message après la finalisation", en: "Message once completed", es: "Mensaje tras la finalización", it: "Messaggio dopo la conclusione", de: "Nachricht nach Abschluss" },
    bm_s_msgRelais: { fr: "Rappel : colis au point relais", en: "Reminder: parcel at the pick-up point", es: "Recordatorio: paquete en el punto de recogida", it: "Promemoria: pacco al punto di ritiro", de: "Erinnerung: Paket im Paketshop" },
    bm_s_msgEvaluation: { fr: "Demande d’évaluation", en: "Review request", es: "Solicitud de valoración", it: "Richiesta di recensione", de: "Bitte um Bewertung" },
    bm_s_eval5: { fr: "Évaluation 5 étoiles à l’acheteur", en: "5-star review for the buyer", es: "Valoración de 5 estrellas al comprador", it: "Recensione a 5 stelle all’acquirente", de: "5-Sterne-Bewertung für den Käufer" },
    bm_s_stockAuto: { fr: "Stock auto", en: "Auto stock", es: "Stock automático", it: "Stock automatico", de: "Auto-Bestand" },
    bm_s_cycle: { fr: "Cycle de vie", en: "Life cycle", es: "Ciclo de vida", it: "Ciclo di vita", de: "Lebenszyklus" },
    bm_s_favoris: { fr: "Filtres des favoris", en: "Favourite filters", es: "Filtros de favoritos", it: "Filtri dei preferiti", de: "Favoritenfilter" },
    bm_s_sauvegarde: { fr: "Sauvegarde automatique", en: "Automatic backup", es: "Copia automática", it: "Backup automatico", de: "Automatische Sicherung" },
    bm_s_dressing: { fr: "Dressing amélioré", en: "Enhanced wardrobe", es: "Armario mejorado", it: "Guardaroba migliorato", de: "Erweiterter Kleiderschrank" },
    bm_colissimo: { fr: "Colissimo", en: "Colissimo", es: "Colissimo", it: "Colissimo", de: "Colissimo" },
    bm_colissimo_note: { fr: "Où tu déposes le colis", en: "Where you drop off the parcel", es: "Dónde dejas el paquete", it: "Dove lasci il pacco", de: "Wo du das Paket abgibst" },
    bm_relais: { fr: "Point relais", en: "Pick-up point", es: "Punto de recogida", it: "Punto di ritiro", de: "Paketshop" },
    bm_boite: { fr: "Boîte aux lettres", en: "Letterbox", es: "Buzón", it: "Cassetta postale", de: "Briefkasten" },
    bm_vinted_seul: { fr: "Vinted seulement.", en: "Vinted only.", es: "Solo Vinted.", it: "Solo Vinted.", de: "Nur Vinted." },
    bm_bordereau_note: { fr: "Boîte aux lettres : commande-en un à la main une fois, VRM retient ton choix.", en: "Letterbox: order one by hand once, VRM remembers your choice.", es: "Buzón: pide una a mano una vez, VRM recuerda tu elección.", it: "Cassetta postale: ordinane una a mano una volta, VRM ricorda la tua scelta.", de: "Briefkasten: einmal von Hand bestellen, VRM merkt sich deine Wahl." },
    bm_versions: { fr: "Tes versions", en: "Your versions", es: "Tus versiones", it: "Le tue versioni", de: "Deine Versionen" },
    bm_versions_note: { fr: "Une version par ligne, tirée au hasard (5 au plus).", en: "One version per line, picked at random (5 max).", es: "Una versión por línea, elegida al azar (5 como máximo).", it: "Una versione per riga, scelta a caso (massimo 5).", de: "Eine Version pro Zeile, zufällig gewählt (höchstens 5)." },
    bm_heures: { fr: "Après (heures)", en: "After (hours)", es: "Después de (horas)", it: "Dopo (ore)", de: "Nach (Stunden)" },
    bm_relais_note: { fr: "Envoyé une fois, 24 h après l’arrivée au point relais.", en: "Sent once, 24 h after it reaches the pick-up point.", es: "Se envía una vez, 24 h después de llegar al punto.", it: "Inviato una volta, 24 h dopo l’arrivo al punto.", de: "Einmal gesendet, 24 Std. nach Ankunft im Paketshop." },
    bm_litige_note: { fr: "Rien n’est envoyé si la vente est en litige.", en: "Nothing is sent if the sale is disputed.", es: "No se envía nada si la venta está en disputa.", it: "Non viene inviato nulla se la vendita è contestata.", de: "Bei einem Streitfall wird nichts gesendet." },
    bm_eval_appris: { fr: "VRM reprend la forme de ta propre évaluation : laisse-en une à la main une fois.", en: "VRM reuses the format of your own review: leave one by hand once.", es: "VRM reutiliza el formato de tu propia valoración: deja una a mano una vez.", it: "VRM riprende il formato della tua recensione: lasciane una a mano una volta.", de: "VRM übernimmt das Format deiner eigenen Bewertung: gib einmal eine von Hand ab." },
    bm_quantites: { fr: "Quantités par N°", en: "Quantities by number", es: "Cantidades por N.º", it: "Quantità per N°", de: "Mengen pro Nr." },
    bm_quantites_note: { fr: "Une ligne par N° : « 12 = 3 » (3 exemplaires identiques).", en: "One line per number: “12 = 3” (3 identical items).", es: "Una línea por N.º: «12 = 3» (3 artículos idénticos).", it: "Una riga per N°: «12 = 3» (3 articoli identici).", de: "Eine Zeile pro Nr.: „12 = 3“ (3 identische Artikel)." },
    bm_stock_identite: { fr: "Par N° seulement, jamais par ressemblance. L’annonce vendue n’est jamais supprimée.", en: "By number only, never by resemblance. The sold listing is never deleted.", es: "Solo por N.º, nunca por parecido. El anuncio vendido nunca se elimina.", it: "Solo per N°, mai per somiglianza. L’annuncio venduto non viene mai eliminato.", de: "Nur per Nr., nie nach Ähnlichkeit. Die verkaufte Anzeige wird nie gelöscht." },
    bm_strategie: { fr: "Stratégie", en: "Strategy", es: "Estrategia", it: "Strategia", de: "Strategie" },
    bm_anti: { fr: "Anti-stagnation", en: "Anti-stagnation", es: "Antiestancamiento", it: "Anti-stagnazione", de: "Gegen Stillstand" },
    bm_destock: { fr: "Déstockage", en: "Clearance", es: "Liquidación", it: "Svuota magazzino", de: "Abverkauf" },
    bm_vierge: { fr: "Vierge", en: "Blank", es: "En blanco", it: "Vuota", de: "Leer" },
    bm_anti_note: { fr: "Après 7 j sans vente −10 %, republie 3 j plus tard, recommence tous les 7 j jusqu’à −20 % au total.", en: "After 7 days unsold −10%, relist 3 days later, repeat every 7 days up to −20% in total.", es: "Tras 7 días sin venta −10 %, republica 3 días después, repite cada 7 días hasta −20 % en total.", it: "Dopo 7 giorni senza vendita −10%, ripubblica 3 giorni dopo, ripeti ogni 7 giorni fino a −20% in totale.", de: "Nach 7 Tagen ohne Verkauf −10 %, 3 Tage später neu einstellen, alle 7 Tage wiederholen bis insgesamt −20 %." },
    bm_destock_note: { fr: "Après 3 j −10 %, encore −10 % tous les 3 j, republie, recommence tous les 12 j jusqu’à −20 %, puis republie tous les 7 j.", en: "After 3 days −10%, again −10% every 3 days, relist, repeat every 12 days up to −20%, then relist every 7 days.", es: "Tras 3 días −10 %, otra vez −10 % cada 3 días, republica, repite cada 12 días hasta −20 %, luego republica cada 7 días.", it: "Dopo 3 giorni −10%, ancora −10% ogni 3 giorni, ripubblica, ripeti ogni 12 giorni fino a −20%, poi ripubblica ogni 7 giorni.", de: "Nach 3 Tagen −10 %, alle 3 Tage weitere −10 %, neu einstellen, alle 12 Tage bis −20 %, danach alle 7 Tage neu einstellen." },
    bm_vierge_note: { fr: "Tes propres étapes.", en: "Your own steps.", es: "Tus propios pasos.", it: "I tuoi passaggi.", de: "Deine eigenen Schritte." },
    bm_etapes: { fr: "Étapes", en: "Steps", es: "Pasos", it: "Passaggi", de: "Schritte" },
    bm_etapes_note: { fr: "Une par ligne : « 7 baisse 10 » ou « 10 republier » (jours depuis la mise en ligne).", en: "One per line: “7 baisse 10” or “10 republier” (days since listing).", es: "Una por línea: «7 baisse 10» o «10 republier» (días desde la publicación).", it: "Una per riga: «7 baisse 10» o «10 republier» (giorni dalla pubblicazione).", de: "Eine pro Zeile: „7 baisse 10“ oder „10 republier“ (Tage seit dem Einstellen)." },
    bm_repeter: { fr: "Recommencer après (jours)", en: "Repeat after (days)", es: "Repetir después de (días)", it: "Ripeti dopo (giorni)", de: "Wiederholen nach (Tagen)" },
    bm_plafond: { fr: "Baisse totale au plus (%)", en: "Maximum total drop (%)", es: "Bajada total máxima (%)", it: "Ribasso totale massimo (%)", de: "Höchste Gesamtsenkung (%)" },
    bm_rythme: { fr: "Rythme", en: "Pace", es: "Ritmo", it: "Ritmo", de: "Tempo" },
    bm_repub_jour: { fr: "Republications par jour (min – max)", en: "Relists per day (min – max)", es: "Republicaciones al día (mín – máx)", it: "Ripubblicazioni al giorno (min – max)", de: "Neueinstellungen pro Tag (min – max)" },
    bm_prix_jour: { fr: "Changements de prix par jour (min – max)", en: "Price changes per day (min – max)", es: "Cambios de precio al día (mín – máx)", it: "Cambi di prezzo al giorno (min – max)", de: "Preisänderungen pro Tag (min – max)" },
    bm_jours: { fr: "Jours", en: "Days", es: "Días", it: "Giorni", de: "Tage" },
    bm_j0: { fr: "D", en: "Su", es: "D", it: "D", de: "So" },
    bm_j1: { fr: "L", en: "Mo", es: "L", it: "L", de: "Mo" },
    bm_j2: { fr: "M", en: "Tu", es: "M", it: "M", de: "Di" },
    bm_j3: { fr: "M", en: "We", es: "X", it: "M", de: "Mi" },
    bm_j4: { fr: "J", en: "Th", es: "J", it: "G", de: "Do" },
    bm_j5: { fr: "V", en: "Fr", es: "V", it: "V", de: "Fr" },
    bm_j6: { fr: "S", en: "Sa", es: "S", it: "S", de: "Sa" },
    bm_heures_plage: { fr: "Plage horaire (heure de Paris)", en: "Time window (Paris time)", es: "Franja horaria (hora de París)", it: "Fascia oraria (ora di Parigi)", de: "Zeitfenster (Pariser Zeit)" },
    bm_cycle_plancher: { fr: "Jamais sous ton prix mini, sinon ta règle. Sans l’un ni l’autre : aucune baisse.", en: "Never below your minimum price, otherwise your rule. Without either: no drop.", es: "Nunca por debajo de tu precio mínimo, si no, tu regla. Sin ninguno: ninguna bajada.", it: "Mai sotto il tuo prezzo minimo, altrimenti la tua regola. Senza nessuno dei due: nessun ribasso.", de: "Nie unter deinem Mindestpreis, sonst deine Regel. Ohne beides: keine Senkung." },
    bm_note_min: { fr: "Note de l’acheteur au moins (0 = tous)", en: "Buyer rating at least (0 = all)", es: "Valoración del comprador mínima (0 = todos)", it: "Valutazione dell’acquirente almeno (0 = tutti)", de: "Käuferbewertung mindestens (0 = alle)" },
    bm_par_article: { fr: "Messages par article au plus (0 = sans limite)", en: "Messages per item at most (0 = no limit)", es: "Mensajes por artículo como máximo (0 = sin límite)", it: "Messaggi per articolo al massimo (0 = nessun limite)", de: "Nachrichten pro Artikel höchstens (0 = ohne Limit)" },
    bm_periode: { fr: "Favoris des N derniers jours (0 = tous)", en: "Favourites from the last N days (0 = all)", es: "Favoritos de los últimos N días (0 = todos)", it: "Preferiti degli ultimi N giorni (0 = tutti)", de: "Favoriten der letzten N Tage (0 = alle)" },
    bm_apres_min: { fr: "Attendre après le favori (minutes)", en: "Wait after the favourite (minutes)", es: "Esperar tras el favorito (minutos)", it: "Attendi dopo il preferito (minuti)", de: "Nach dem Favorisieren warten (Minuten)" },
    bm_reecrire: { fr: "Réécrire au même acheteur après (jours)", en: "Write to the same buyer again after (days)", es: "Volver a escribir al mismo comprador tras (días)", it: "Riscrivere allo stesso acquirente dopo (giorni)", de: "Demselben Käufer erneut schreiben nach (Tagen)" },
    bm_filtres_note: { fr: "Un acheteur sans note est écarté si une note minimale est posée.", en: "A buyer without a rating is skipped if a minimum is set.", es: "Un comprador sin valoración se descarta si hay un mínimo.", it: "Un acquirente senza valutazione viene escluso se è impostato un minimo.", de: "Ein Käufer ohne Bewertung wird übersprungen, wenn ein Minimum gesetzt ist." },
    bm_analyse: { fr: "Réponses à tes messages", en: "Replies to your messages", es: "Respuestas a tus mensajes", it: "Risposte ai tuoi messaggi", de: "Antworten auf deine Nachrichten" },
    bm_analyse_note: { fr: "Par version : envoyés, réponses sur les conversations relues. Une conversation pas relue n’est pas « sans réponse ».", en: "Per version: sent, replies among conversations read. An unread conversation is not “no reply”.", es: "Por versión: enviados, respuestas en las conversaciones leídas. Una conversación no leída no es «sin respuesta».", it: "Per versione: inviati, risposte nelle conversazioni lette. Una conversazione non letta non è «senza risposta».", de: "Pro Version: gesendet, Antworten in gelesenen Unterhaltungen. Eine ungelesene Unterhaltung ist nicht „ohne Antwort“." },
    bm_version: { fr: "Version", en: "Version", es: "Versión", it: "Versione", de: "Version" },
    bm_envoyes: { fr: "Envoyés", en: "Sent", es: "Enviados", it: "Inviati", de: "Gesendet" },
    bm_reponses: { fr: "Réponses / relues", en: "Replies / read", es: "Respuestas / leídas", it: "Risposte / lette", de: "Antworten / gelesen" },
    bm_taux: { fr: "Taux", en: "Rate", es: "Tasa", it: "Tasso", de: "Quote" },
    bm_analyse_vide: { fr: "Aucun message envoyé depuis cette version de l’extension.", en: "No message sent since this extension version.", es: "Ningún mensaje enviado desde esta versión de la extensión.", it: "Nessun messaggio inviato da questa versione dell’estensione.", de: "Seit dieser Erweiterungsversion keine Nachricht gesendet." },
    bm_analyser: { fr: "Analyser", en: "Analyse", es: "Analizar", it: "Analizza", de: "Analysieren" },
    bm_sauve_derniere: { fr: "Dernière sauvegarde {quand} · {n} annonces", en: "Last backup {quand} · {n} listings", es: "Última copia {quand} · {n} anuncios", it: "Ultimo backup {quand} · {n} annunci", de: "Letzte Sicherung {quand} · {n} Anzeigen" },
    bm_sauve_jamais: { fr: "Pas encore de sauvegarde automatique.", en: "No automatic backup yet.", es: "Aún no hay copia automática.", it: "Ancora nessun backup automatico.", de: "Noch keine automatische Sicherung." },
    bm_sauve_note: { fr: "Depuis la dernière lecture de ton dressing ; rien n’est demandé à Vinted.", en: "From the last read of your wardrobe; nothing is asked of Vinted.", es: "Desde la última lectura de tu armario; no se pide nada a Vinted.", it: "Dall’ultima lettura del tuo guardaroba; nulla viene chiesto a Vinted.", de: "Aus dem letzten Lesen deines Kleiderschranks; Vinted wird nichts gefragt." },
    bm_tri: { fr: "Trier", en: "Sort", es: "Ordenar", it: "Ordina", de: "Sortieren" },
    bm_tri_recentes: { fr: "Plus récentes", en: "Newest", es: "Más recientes", it: "Più recenti", de: "Neueste" },
    bm_tri_anciennes: { fr: "Plus anciennes", en: "Oldest", es: "Más antiguas", it: "Più vecchi", de: "Älteste" },
    bm_tri_vues_plus: { fr: "Plus vues", en: "Most viewed", es: "Más vistas", it: "Più visti", de: "Meistgesehen" },
    bm_tri_vues_moins: { fr: "Moins vues", en: "Least viewed", es: "Menos vistas", it: "Meno visti", de: "Am wenigsten gesehen" },
    bm_tri_favoris: { fr: "Plus de favoris", en: "Most favourites", es: "Más favoritos", it: "Più preferiti", de: "Meiste Favoriten" },
    bm_tri_prix_bas: { fr: "Prix croissant", en: "Price ascending", es: "Precio ascendente", it: "Prezzo crescente", de: "Preis aufsteigend" },
    bm_tri_prix_haut: { fr: "Prix décroissant", en: "Price descending", es: "Precio descendente", it: "Prezzo decrescente", de: "Preis absteigend" },
    bm_tri_republiees: { fr: "Plus republiées", en: "Most relisted", es: "Más republicadas", it: "Più ripubblicati", de: "Am häufigsten neu eingestellt" },
    bm_filtre: { fr: "Afficher", en: "Show", es: "Mostrar", it: "Mostra", de: "Anzeigen" },
    bm_f_toutes: { fr: "Toutes", en: "All", es: "Todas", it: "Tutti", de: "Alle" },
    bm_f_sauve: { fr: "Sauvegardées", en: "Saved", es: "Guardadas", it: "Salvati", de: "Gesichert" },
    bm_f_non: { fr: "Pas sauvegardées", en: "Not saved", es: "No guardadas", it: "Non salvati", de: "Nicht gesichert" },
    bm_dressing_note: { fr: "Sur ton profil seulement (le compte connecté). Chaque action demande ta confirmation.", en: "On your profile only (the signed-in account). Each action asks for your confirmation.", es: "Solo en tu perfil (la cuenta conectada). Cada acción pide tu confirmación.", it: "Solo sul tuo profilo (l’account connesso). Ogni azione chiede la tua conferma.", de: "Nur auf deinem Profil (das angemeldete Konto). Jede Aktion fragt nach deiner Bestätigung." },
    pp_exemple: { fr: "Article à {p} € : {b} € au plus bas", en: "Item at €{p}: €{b} at the lowest", es: "Artículo a {p} €: {b} € como mínimo", it: "Articolo a {p} €: {b} € al minimo", de: "Artikel zu {p} €: {b} € am niedrigsten" },
    pp_exemple_vide: { fr: "Ajoute une tranche pour voir l’exemple.", en: "Add a range to see the example.", es: "Añade un tramo para ver el ejemplo.", it: "Aggiungi una fascia per vedere l’esempio.", de: "Füge einen Bereich hinzu, um das Beispiel zu sehen." },
    pp_tranches: { fr: "Par tranche de prix", en: "By price range", es: "Por tramo de precio", it: "Per fascia di prezzo", de: "Nach Preisbereich" },
    pp_tranches_l: { fr: "Tranches", en: "Ranges", es: "Tramos", it: "Fasce", de: "Bereiche" },
    pp_tranches_note: { fr: "Une par ligne : « 30-45:6 » = de 30 € à 45 €, baisse max 6 €.", en: "One per line: “30-45:6” = from €30 to €45, max drop €6.", es: "Una por línea: «30-45:6» = de 30 € a 45 €, bajada máx. 6 €.", it: "Una per riga: «30-45:6» = da 30 € a 45 €, ribasso max 6 €.", de: "Eine pro Zeile: „30-45:6“ = von 30 € bis 45 €, max. 6 € Senkung." },
    pp_flexible: { fr: "Rester flexible", en: "Stay flexible", es: "Ser flexible", it: "Restare flessibile", de: "Flexibel bleiben" },
    pp_flexible_note: { fr: "Accepter si l’offre est à peine sous ton prochain prix.", en: "Accept if the offer is just below your next price.", es: "Aceptar si la oferta está justo por debajo de tu próximo precio.", it: "Accetta se l’offerta è appena sotto il tuo prossimo prezzo.", de: "Annehmen, wenn das Angebot knapp unter deinem nächsten Preis liegt." },
    pp_oui: { fr: "Oui", en: "Yes", es: "Sí", it: "Sì", de: "Ja" },
    pp_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    pp_ecart: { fr: "Écart accepté (€)", en: "Accepted gap (€)", es: "Diferencia aceptada (€)", it: "Scarto accettato (€)", de: "Akzeptierte Abweichung (€)" },
    pp_arrondi: { fr: "Arrondi du contre-prix", en: "Counter-price rounding", es: "Redondeo de la contraoferta", it: "Arrotondamento della controfferta", de: "Rundung des Gegenpreises" },
    pp_bonus: { fr: "Bonus de lot (%)", en: "Bundle bonus (%)", es: "Bonificación por lote (%)", it: "Bonus lotto (%)", de: "Paketbonus (%)" },
    pp_bonus_note: { fr: "Baisse élargie si l’acheteur prend plusieurs articles.", en: "Wider drop if the buyer takes several items.", es: "Bajada mayor si el comprador lleva varios artículos.", it: "Ribasso maggiore se l’acquirente prende più articoli.", de: "Größere Senkung, wenn der Käufer mehrere Artikel nimmt." },
    pp_messages: { fr: "Messages par étape", en: "Messages per step", es: "Mensajes por etapa", it: "Messaggi per fase", de: "Nachrichten pro Schritt" },
    pp_messages_note: { fr: "Une version par ligne, tirée au hasard ; {price} = le prix.", en: "One version per line, picked at random; {price} = the price.", es: "Una versión por línea, al azar; {price} = el precio.", it: "Una versione per riga, a caso; {price} = il prezzo.", de: "Eine Version pro Zeile, zufällig; {price} = der Preis." },
    pp_msgAccepte: { fr: "Offre acceptée", en: "Offer accepted", es: "Oferta aceptada", it: "Offerta accettata", de: "Angebot angenommen" },
    pp_msgContre: { fr: "Contre-offre", en: "Counter-offer", es: "Contraoferta", it: "Controfferta", de: "Gegenangebot" },
    pp_msgFinale: { fr: "Offre finale", en: "Final offer", es: "Oferta final", it: "Offerta finale", de: "Letztes Angebot" },
    pp_delais: { fr: "Délai avant de répondre (minutes, au hasard)", en: "Delay before replying (minutes, random)", es: "Espera antes de responder (minutos, al azar)", it: "Attesa prima di rispondere (minuti, a caso)", de: "Wartezeit vor der Antwort (Minuten, zufällig)" },
    pp_plancher_absolu: { fr: "Plancher absolu : ton prix mini, sinon ta règle. Jamais en dessous.", en: "Absolute floor: your minimum price, otherwise your rule. Never below.", es: "Mínimo absoluto: tu precio mínimo, si no, tu regla. Nunca por debajo.", it: "Soglia assoluta: il tuo prezzo minimo, altrimenti la tua regola. Mai sotto.", de: "Absolute Untergrenze: dein Mindestpreis, sonst deine Regel. Nie darunter." },
    dp_sauvegardes: { fr: "Sauvegardes", en: "Backups", es: "Copias", it: "Backup", de: "Sicherungen" },
    dp_planifications: { fr: "Planifications", en: "Schedules", es: "Planificaciones", it: "Pianificazioni", de: "Planungen" },
    dp_stock: { fr: "Stock auto", en: "Auto stock", es: "Stock automático", it: "Stock automatico", de: "Auto-Bestand" },
    dp_planifier: { fr: "Planifier", en: "Schedule", es: "Planificar", it: "Pianifica", de: "Planen" },
    dp_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    dp_republier: { fr: "Republier", en: "Relist", es: "Republicar", it: "Ripubblica", de: "Neu einstellen" },
    dp_supprimer: { fr: "Supprimer", en: "Delete", es: "Eliminar", it: "Elimina", de: "Löschen" },
    dp_choisies: { fr: "{n} choisie(s)", en: "{n} selected", es: "{n} elegida(s)", it: "{n} selezionato/i", de: "{n} ausgewählt" },
    dp_confirme_sup: { fr: "Supprimer {n} annonce(s) sur Vinted ? C’est définitif.", en: "Delete {n} listing(s) on Vinted? This is permanent.", es: "¿Eliminar {n} anuncio(s) en Vinted? Es definitivo.", it: "Eliminare {n} annuncio/i su Vinted? È definitivo.", de: "{n} Anzeige(n) auf Vinted löschen? Das ist endgültig." },
    dp_confirme_rep: { fr: "Republier {n} annonce(s) (coffre, brouillon, suppression, mise en ligne) ?", en: "Relist {n} listing(s) (vault, draft, deletion, publishing)?", es: "¿Republicar {n} anuncio(s) (copia, borrador, eliminación, publicación)?", it: "Ripubblicare {n} annuncio/i (copia, bozza, eliminazione, pubblicazione)?", de: "{n} Anzeige(n) neu einstellen (Sicherung, Entwurf, Löschen, Veröffentlichen)?" },
    dp_quantite: { fr: "Quantité (exemplaires identiques)", en: "Quantity (identical items)", es: "Cantidad (artículos idénticos)", it: "Quantità (articoli identici)", de: "Menge (identische Artikel)" },
    dp_confirmer: { fr: "Confirmer", en: "Confirm", es: "Confirmar", it: "Conferma", de: "Bestätigen" },
    dp_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    dp_choisir: { fr: "Choisir", en: "Select", es: "Elegir", it: "Seleziona", de: "Auswählen" },
    // 5.610 (`vcnumpage`) : la plaque N° posée sur les articles de SON compte Vestiaire (vc-infos.js).
    vcn_num: { fr: "N° de rangement VRM", en: "VRM storage no.", es: "N.º de almacén VRM", it: "N. di magazzino VRM", de: "VRM-Lagernr." },
    vcn_mini: { fr: "mini {p}", en: "min {p}", es: "mín. {p}", it: "min {p}", de: "min. {p}" },
    dp_ok: { fr: "C’est fait.", en: "Done.", es: "Hecho.", it: "Fatto.", de: "Erledigt." },
    dp_ko: { fr: "Rien n’est parti : {r}", en: "Nothing was sent: {r}", es: "No se envió nada: {r}", it: "Non è partito nulla: {r}", de: "Nichts wurde gesendet: {r}" },
    dp_sauve_oui: { fr: "Sauvegardée", en: "Saved", es: "Guardada", it: "Salvato", de: "Gesichert" },
    au6_favoris_sous: { fr: "Offre et message à qui met en favori", en: "An offer then a message to whoever favourites", es: "Una oferta y un mensaje a quien marca como favorito", it: "Un’offerta e poi un messaggio a chi mette nei preferiti", de: "Ein Angebot, dann eine Nachricht an alle, die favorisieren" },
    au6_offres_sous: { fr: "Accepte les offres au-dessus de ton prix mini", en: "Accepts offers above your minimum price", es: "Acepta ofertas por encima de tu precio mínimo", it: "Accetta le offerte sopra il tuo prezzo minimo", de: "Nimmt Angebote über deinem Mindestpreis an" },
    au6_paliers_sous: { fr: "Contre-offres par paliers, jamais sous le plancher", en: "Tiered counter-offers, never below the floor", es: "Contraofertas por escalones, nunca bajo el mínimo", it: "Controfferte a scaglioni, mai sotto la soglia", de: "Gegenangebote in Stufen, nie unter der Untergrenze" },
    au6_baisse_sous: { fr: "Baisse le prix après quelques jours sans vente", en: "Lowers the price after a few days without a sale", es: "Baja el precio tras unos días sin venta", it: "Abbassa il prezzo dopo alcuni giorni senza vendita", de: "Senkt den Preis nach einigen Tagen ohne Verkauf" },
    // ── la carte ──
    c_notifications: { fr: "Notifications", en: "Notifications", es: "Notificaciones", it: "Notifiche", de: "Benachrichtigungen" },
    c_automatisations: { fr: "Automatisations", en: "Automations", es: "Automatizaciones", it: "Automazioni", de: "Automatisierungen" },
    // 12 déc. — panneau simple : les quatre groupes d'automatisations et le menu de Paramètres.
    ag6_favoris: { fr: 'Messages aux favoris', en: 'Messages to favourites', es: 'Mensajes a favoritos', it: 'Messaggi ai preferiti', de: 'Nachrichten an Favoriten' },
    ag6_offres: { fr: 'Offres et paliers', en: 'Offers and steps', es: 'Ofertas y escalones', it: 'Offerte e scaglioni', de: 'Angebote und Stufen' },
    ag6_baisse: { fr: 'Baisse de prix', en: 'Price drops', es: 'Bajada de precio', it: 'Ribasso del prezzo', de: 'Preissenkung' },
    ag6_apresvente: { fr: 'Après-vente', en: 'After the sale', es: 'Posventa', it: 'Dopo la vendita', de: 'Nach dem Verkauf' },
    ag6_on_1: { fr: '1 allumée', en: '1 on', es: '1 activada', it: '1 attiva', de: '1 an' },
    ag6_on_n: { fr: '{n} allumées', en: '{n} on', es: '{n} activadas', it: '{n} attive', de: '{n} an' },
    ag6_off: { fr: 'Tout est éteint', en: 'All off', es: 'Todo apagado', it: 'Tutto spento', de: 'Alles aus' },
    // 23 déc. (ext-design, Julien : « que visuellement on comprenne tout ») — LES CARTES D'AUTOMATISATION : les MÊMES mots que
    //    l'écran Automatisations de l'app (src/i18n/langues/<l>/automatismesClairs.js : ac.a.<cle>.t / .court, ac.g.ailleurs,
    //    acc.regler, acc.faitJour), recopiés tels quels ; un nom, une phrase, un état vivant, « Régler ».
    ag6_ailleurs: { fr: 'Vendu ailleurs', en: 'Sold elsewhere', es: 'Vendido en otro sitio', it: 'Venduto altrove', de: 'Woanders verkauft' },
    acx_t_favoris: { fr: 'Messages auto aux favoris', en: 'Auto messages to favourites', es: 'Mensajes automáticos a favoritos', it: 'Messaggi automatici ai preferiti', de: 'Automatische Nachrichten an Favoriten' },
    acx_c_favoris: { fr: 'Un message à chaque nouveau favori', en: 'A message for each new favourite', es: 'Un mensaje por cada nuevo favorito', it: 'Un messaggio per ogni nuovo preferito', de: 'Eine Nachricht für jeden neuen Favoriten' },
    acx_t_lot: { fr: 'Offre groupée aux favoris', en: 'Bundle offer to favourites', es: 'Oferta agrupada a favoritos', it: 'Offerta di gruppo ai preferiti', de: 'Bündelangebot an Favoriten' },
    acx_c_lot: { fr: 'Un lot à qui aime plusieurs articles', en: 'A bundle for people who like several items', es: 'Un lote a quien le gustan varios artículos', it: 'Un lotto a chi ama più articoli', de: 'Ein Bündel für alle, die mehrere Artikel mögen' },
    acx_t_offres: { fr: 'Accepter les offres', en: 'Accept offers', es: 'Aceptar ofertas', it: 'Accettare le offerte', de: 'Angebote annehmen' },
    acx_c_offres: { fr: 'Offre ≥ prix mini ou règle : acceptée', en: 'Offer ≥ min. price or rule: accepted', es: 'Oferta ≥ precio mín. o regla: aceptada', it: 'Offerta ≥ prezzo min. o regola: accettata', de: 'Angebot ≥ Mindestpreis oder Regel: angenommen' },
    acx_t_paliers: { fr: 'Négocier par paliers', en: 'Negotiate in steps', es: 'Negociar por tramos', it: 'Negoziare a scaglioni', de: 'In Stufen verhandeln' },
    acx_c_paliers: { fr: 'Contre-offres par étapes', en: 'Counter-offers in steps', es: 'Contraofertas por etapas', it: 'Controfferte a tappe', de: 'Gegenangebote in Stufen' },
    acx_t_relance: { fr: 'Relancer les offres ratées', en: 'Follow up on missed offers', es: 'Recordar ofertas perdidas', it: 'Sollecitare le offerte perse', de: 'Verpasste Angebote nachfassen' },
    acx_c_relance: { fr: 'Une contre-offre aux offres refusées', en: 'A counter-offer to declined offers', es: 'Una contraoferta a las ofertas rechazadas', it: 'Una controfferta alle offerte rifiutate', de: 'Ein Gegenangebot auf abgelehnte Angebote' },
    acx_t_baisse: { fr: 'Baisser le prix par règle', en: 'Lower the price by rule', es: 'Bajar el precio por regla', it: 'Ribassare il prezzo per regola', de: 'Preis per Regel senken' },
    acx_c_baisse: { fr: '−5, −10 ou −15 % sans vente', en: '−5, −10 or −15% without a sale', es: '−5, −10 o −15 % sin venta', it: '−5, −10 o −15 % senza vendita', de: '−5, −10 oder −15 % ohne Verkauf' },
    acx_t_bordereau: { fr: 'Bordereau tout seul', en: 'Label on its own', es: 'Etiqueta sola', it: 'Etichetta da sola', de: 'Versandetikett automatisch' },
    acx_c_bordereau: { fr: 'Le bordereau prêt dès la vente', en: 'The label ready as soon as it sells', es: 'La etiqueta lista al vender', it: 'L’etichetta pronta alla vendita', de: 'Das Etikett bereit beim Verkauf' },
    acx_t_msgVente: { fr: 'Message après la vente', en: 'Message after the sale', es: 'Mensaje tras la venta', it: 'Messaggio dopo la vendita', de: 'Nachricht nach dem Verkauf' },
    acx_c_msgVente: { fr: 'Un merci à l’acheteur', en: 'A thank-you to the buyer', es: 'Un gracias al comprador', it: 'Un grazie all’acquirente', de: 'Ein Dankeschön an den Käufer' },
    acx_t_msgEvaluation: { fr: 'Demander une évaluation', en: 'Ask for a review', es: 'Pedir una valoración', it: 'Chiedere una valutazione', de: 'Um eine Bewertung bitten' },
    acx_c_msgEvaluation: { fr: 'Un petit mot après la livraison', en: 'A short note after delivery', es: 'Una nota tras la entrega', it: 'Due parole dopo la consegna', de: 'Ein kurzer Gruß nach der Lieferung' },
    acx_t_eval5: { fr: 'Évaluer l’acheteur', en: 'Review the buyer', es: 'Valorar al comprador', it: 'Valutare l’acquirente', de: 'Käufer bewerten' },
    acx_c_eval5: { fr: '5 étoiles quand tout s’est bien passé', en: '5 stars when all went well', es: '5 estrellas si todo fue bien', it: '5 stelle quando è andato tutto bene', de: '5 Sterne, wenn alles gut lief' },
    acx_regler: { fr: 'Régler', en: 'Adjust', es: 'Ajustar', it: 'Regola', de: 'Einstellen' },
    acx_fait_jour: { fr: 'Fait aujourd’hui : {n}', en: 'Done today: {n}', es: 'Hecho hoy: {n}', it: 'Fatto oggi: {n}', de: 'Heute erledigt: {n}' },
    acx_on: { fr: 'Allumé', en: 'On', es: 'Activado', it: 'Acceso', de: 'An' },
    acx_off: { fr: 'Éteint', en: 'Off', es: 'Apagado', it: 'Spento', de: 'Aus' },
    acx_pause_precieux: { fr: 'Arrêté · compte protégé', en: 'Stopped · protected account', es: 'Detenido · cuenta protegida', it: 'Fermato · account protetto', de: 'Gestoppt · geschütztes Konto' },
    acx_toujours: { fr: 'Toujours', en: 'Always', es: 'Siempre', it: 'Sempre', de: 'Immer' },
    acx_rr_une: { fr: '1 réponse prête', en: '1 reply ready', es: '1 respuesta lista', it: '1 risposta pronta', de: '1 Antwort bereit' },
    acx_rr_n: { fr: '{n} réponses prêtes', en: '{n} replies ready', es: '{n} respuestas listas', it: '{n} risposte pronte', de: '{n} Antworten bereit' },
    acx_rr_aucune: { fr: 'Aucune réponse', en: 'No replies yet', es: 'Ninguna respuesta', it: 'Nessuna risposta', de: 'Noch keine Antwort' },
    par6_compte: { fr: 'Ce compte', en: 'This account', es: 'Esta cuenta', it: 'Questo account', de: 'Dieses Konto' },
    par6_extension: { fr: "L'extension", en: 'The extension', es: 'La extensión', it: "L'estensione", de: 'Die Erweiterung' },
    par6_affichage: { fr: 'Affichage', en: 'Display', es: 'Visualización', it: 'Visualizzazione', de: 'Anzeige' },
    s_tous: { fr: "Toutes", en: "All", es: "Todos", it: "Tutti", de: "Alle" },
    s_en_vente: { fr: "En vente", en: "For sale", es: "En venta", it: "In vendita", de: "Zum Verkauf" },
    s_brouillon: { fr: "Brouillon", en: "Draft", es: "Borrador", it: "Bozza", de: "Entwurf" },
    s_masque: { fr: "Masqué", en: "Hidden", es: "Oculto", it: "Nascosto", de: "Ausgeblendet" },
    s_verification: { fr: "En vérification", en: "Under review", es: "En revisión", it: "In verifica", de: "In Prüfung" },
    ev_pourquoi: { fr: "Vinted vérifie cette annonce avant de la montrer ; elle apparaîtra seule si elle est acceptée.", en: "Vinted is reviewing this listing before showing it; it will appear by itself if accepted.", es: "Vinted revisa este anuncio antes de mostrarlo; aparecerá solo si se acepta.", it: "Vinted verifica questo annuncio prima di mostrarlo; apparirà da solo se accettato.", de: "Vinted prüft diese Anzeige, bevor sie angezeigt wird; sie erscheint von selbst, wenn sie angenommen wird." },
    ev_publiee_verif: { fr: "{n} publiée(s) — en vérification par Vinted", en: "{n} published — under review by Vinted", es: "{n} publicado(s) — en revisión por Vinted", it: "{n} pubblicato/i — in verifica da Vinted", de: "{n} veröffentlicht — in Prüfung bei Vinted" },
    s_reserve: { fr: "Réservé", en: "Reserved", es: "Reservado", it: "Riservato", de: "Reserviert" },
    s_vendu: { fr: "Vendu", en: "Sold", es: "Vendido", it: "Venduto", de: "Verkauft" },
    s_ferme: { fr: "Fermée", en: "Closed", es: "Cerrado", it: "Chiuso", de: "Geschlossen" },
    s_a_confirmer: { fr: "Pas revue récemment", en: "Not checked recently", es: "Sin revisar hace tiempo", it: "Non ricontrollato di recente", de: "Länger nicht geprüft" },
    s_pas_revue: { fr: "Pas revue récemment", en: "Not checked recently", es: "Sin revisar hace tiempo", it: "Non ricontrollato di recente", de: "Länger nicht geprüft" },
    s_pas_revues: { fr: "Pas revues récemment", en: "Not checked recently", es: "Sin revisar hace tiempo", it: "Non ricontrollati di recente", de: "Länger nicht geprüft" },
    s_pas_revue_j: { fr: "Pas revue depuis {n} j", en: "Not checked for {n} d", es: "Sin revisar desde hace {n} d", it: "Non ricontrollato da {n} g", de: "Seit {n} T. nicht geprüft" },
    s_pas_revue_lu: { fr: "Pas revues depuis la lecture {d}", en: "Not checked since the reading {d}", es: "Sin revisar desde la lectura {d}", it: "Non ricontrollati dalla lettura {d}", de: "Seit dem Lesen {d} nicht geprüft" },
    s_longtemps: { fr: "il y a longtemps", en: "a long time ago", es: "hace tiempo", it: "tempo fa", de: "vor langer Zeit" },
    s_ouvre_compte: { fr: "Ouvre ce compte sur Vinted pour mettre à jour.", en: "Open this account on Vinted to update.", es: "Abre esta cuenta en Vinted para actualizar.", it: "Apri questo account su Vinted per aggiornare.", de: "Öffne dieses Konto auf Vinted, um zu aktualisieren." },
    s_relecture: { fr: "VRM relit ton dressing en ce moment : la liste se met à jour seule.", en: "VRM is re-reading your wardrobe now: the list updates by itself.", es: "VRM está releyendo tu armario: la lista se actualiza sola.", it: "VRM sta rileggendo il tuo armadio: l’elenco si aggiorna da solo.", de: "VRM liest deinen Kleiderschrank gerade neu: die Liste aktualisiert sich selbst." },
    c6_limite: { fr: "Date limite", en: "Deadline", es: "Fecha límite", it: "Scadenza", de: "Frist" },
    c6_bordereau: { fr: "Bordereau", en: "Label", es: "Etiqueta", it: "Etichetta", de: "Etikett" },
    p_suivi: { fr: "N° de suivi", en: "Tracking no.", es: "N.º de seguimiento", it: "N. di tracciamento", de: "Sendungsnr." },
    v_avant: { fr: "Avant le {d}", en: "Before {d}", es: "Antes del {d}", it: "Entro il {d}", de: "Bis {d}" },
    imp_un: { fr: "Imprimer le bordereau", en: "Print the label", es: "Imprimir la etiqueta", it: "Stampa l’etichetta", de: "Etikett drucken" },
    imp_n: { fr: "Imprimer les {n} bordereaux", en: "Print the {n} labels", es: "Imprimir las {n} etiquetas", it: "Stampa le {n} etichette", de: "Die {n} Etiketten drucken" },
    imp_court: { fr: "Imprimer", en: "Print", es: "Imprimir", it: "Stampa", de: "Drucken" },
    imp_pas_note: { fr: "Vinted ne l’a pas encore fourni : VRM le récupère seul à ta prochaine visite sur Vinted.", en: "Vinted hasn’t provided it yet: VRM fetches it by itself on your next visit to Vinted.", es: "Vinted aún no la ha dado: VRM la recupera sola en tu próxima visita a Vinted.", it: "Vinted non l’ha ancora fornita: VRM la recupera da solo alla tua prossima visita su Vinted.", de: "Vinted hat es noch nicht geliefert: VRM holt es beim nächsten Besuch auf Vinted selbst." },
    imp_pas: { fr: "Pas encore de bordereau", en: "No label yet", es: "Aún sin etiqueta", it: "Ancora nessuna etichetta", de: "Noch kein Etikett" },
    imp_en_cours: { fr: "Ouverture du bordereau…", en: "Opening the label…", es: "Abriendo la etiqueta…", it: "Apertura dell’etichetta…", de: "Etikett wird geöffnet…" },
    imp_ouvert: { fr: "Bordereau ouvert dans un onglet : imprime-le de là.", en: "Label opened in a tab: print it from there.", es: "Etiqueta abierta en una pestaña: imprímela desde allí.", it: "Etichetta aperta in una scheda: stampala da lì.", de: "Etikett in einem Tab geöffnet: von dort drucken." },
    imp_telecharges: { fr: "{n} bordereau(x) téléchargé(s) : ouvre-les pour les imprimer.", en: "{n} label(s) downloaded: open them to print.", es: "{n} etiqueta(s) descargada(s): ábrelas para imprimir.", it: "{n} etichetta/e scaricata/e: aprile per stampare.", de: "{n} Etikett(en) heruntergeladen: zum Drucken öffnen." },
    imp_manque: { fr: "{n} sans bordereau : Vinted ne l’a pas encore fourni, VRM le récupère seul.", en: "{n} without a label: Vinted hasn’t provided it yet, VRM fetches it by itself.", es: "{n} sin etiqueta: Vinted aún no la ha dado, VRM la recupera sola.", it: "{n} senza etichetta: Vinted non l’ha ancora fornita, VRM la recupera da solo.", de: "{n} ohne Etikett: Vinted hat es noch nicht geliefert, VRM holt es selbst." },
    imp_passu: { fr: "La base VRM n’a pas répondu : réessaie dans un moment.", en: "The VRM database didn’t answer: try again in a moment.", es: "La base de VRM no respondió: inténtalo en un momento.", it: "Il database VRM non ha risposto: riprova tra poco.", de: "Die VRM-Datenbank hat nicht geantwortet: gleich noch einmal versuchen." },
    a_choisir: { fr: "Choisir une action", en: "Choose an action", es: "Elegir una acción", it: "Scegli un’azione", de: "Aktion wählen" },
    a_choisir_n: { fr: "Choisir une action ({n})", en: "Choose an action ({n})", es: "Elegir una acción ({n})", it: "Scegli un’azione ({n})", de: "Aktion wählen ({n})" },
    ac_republier_direct: { fr: 'Republier maintenant', en: 'Relist now', es: 'Volver a publicar ahora', it: 'Ripubblica ora', de: 'Jetzt neu einstellen' },
    rd_bouton: { fr: 'Republier', en: 'Relist', es: 'Volver a publicar', it: 'Ripubblica', de: 'Neu einstellen' },
    rd_maintenant: { fr: 'Republier maintenant', en: 'Relist now', es: 'Volver a publicar ahora', it: 'Ripubblica ora', de: 'Jetzt neu einstellen' },
    // 5.621 (`repubclair`) : l'atelier Republier en un écran (titre, avant → après, réglages, UN bouton, « Pourquoi ? »).
    rq8_titre_num: { fr: "Republier N° {n}", en: "Relist No. {n}", es: "Republicar N.º {n}", it: "Ripubblica N. {n}", de: "Nr. {n} neu einstellen" },
    rq8_titre_un: { fr: "Republier cet article", en: "Relist this item", es: "Republicar este artículo", it: "Ripubblica questo articolo", de: "Diesen Artikel neu einstellen" },
    rq8_titre_n: { fr: "Republier {n} articles", en: "Relist {n} items", es: "Republicar {n} artículos", it: "Ripubblica {n} articoli", de: "{n} Artikel neu einstellen" },
    rq8_verif_cours: { fr: "Vérification chez Vinted…", en: "Checking on Vinted…", es: "Comprobando en Vinted…", it: "Verifica su Vinted…", de: "Prüfung bei Vinted…" },
    rq8_verif_ok: { fr: "Vérifié chez Vinted : prêt.", en: "Checked on Vinted: ready.", es: "Comprobado en Vinted: listo.", it: "Verificato su Vinted: pronto.", de: "Bei Vinted geprüft: bereit." },
    rq8_verif_pas_su: { fr: "Pas vérifié : il le sera au départ.", en: "Not checked: it will be at start.", es: "Sin comprobar: se hará al empezar.", it: "Non verificato: lo sarà alla partenza.", de: "Nicht geprüft: wird beim Start geprüft." },
    rq8_verif_partiel: { fr: "Vérifié en partie : le reste au départ.", en: "Partly checked: the rest at start.", es: "Comprobado en parte: el resto al empezar.", it: "Verificato in parte: il resto alla partenza.", de: "Teilweise geprüft: der Rest beim Start." },
    rq8_verif_muet: { fr: "pas vérifiée : l'extension n'a pas répondu à temps — elle sera vérifiée à son départ", en: "not checked: the extension did not answer in time — it will be checked when it starts", es: "sin comprobar: la extensión no respondió a tiempo — se comprobará al empezar", it: "non verificato: l'estensione non ha risposto in tempo — sarà verificato alla partenza", de: "nicht geprüft: die Erweiterung hat nicht rechtzeitig geantwortet — wird beim Start geprüft" },
    rq8_compte: { fr: "Ouvre l'onglet du compte {c}, puis Revérifier.", en: "Open the {c} account tab, then Check again.", es: "Abre la pestaña de la cuenta {c} y vuelve a comprobar.", it: "Apri la scheda dell'account {c}, poi Ricontrolla.", de: "Öffne den Tab des Kontos {c}, dann erneut prüfen." },
    rq8_onglet: { fr: "Ouvre vinted.fr dans cet onglet, puis Revérifier.", en: "Open vinted.fr in this tab, then Check again.", es: "Abre vinted.fr en esta pestaña y vuelve a comprobar.", it: "Apri vinted.fr in questa scheda, poi Ricontrolla.", de: "Öffne vinted.fr in diesem Tab, dann erneut prüfen." },
    rq8_corriger: { fr: "Republier fermé : {n} annonce(s) à corriger.", en: "Relist closed: {n} listing(s) to fix.", es: "Republicar cerrado: {n} anuncio(s) por corregir.", it: "Ripubblica chiuso: {n} annuncio/i da correggere.", de: "Gesperrt: {n} Anzeige(n) zu korrigieren." },
    rq8_reverifier: { fr: "Revérifier", en: "Check again", es: "Volver a comprobar", it: "Ricontrolla", de: "Erneut prüfen" },
    rq8_envoi: { fr: "Envoi en cours…", en: "Sending…", es: "Enviando…", it: "Invio in corso…", de: "Wird gesendet…" },
    rq8_reglages: { fr: "Réglages", en: "Settings", es: "Ajustes", it: "Impostazioni", de: "Einstellungen" },
    rq8_pourquoi: { fr: "Pourquoi ?", en: "Why?", es: "¿Por qué?", it: "Perché?", de: "Warum?" },
    rq8_photo_cours: { fr: "Rendu de la photo…", en: "Rendering photo…", es: "Preparando la foto…", it: "Preparazione foto…", de: "Foto wird berechnet…" },
    rq8_photo_origine: { fr: "Photo d'origine", en: "Original photo", es: "Foto original", it: "Foto originale", de: "Originalfoto" },
    rq8_photo_modifiee: { fr: "Photo envoyée", en: "Photo sent", es: "Foto enviada", it: "Foto inviata", de: "Gesendetes Foto" },
    rq8_photo_pas_su: { fr: "Rendu pas su", en: "Render unknown", es: "Vista no disponible", it: "Anteprima non disponibile", de: "Vorschau unbekannt" },
    rq8_r_alea: { fr: "Au hasard {a}–{b} min", en: "Random {a}–{b} min", es: "Al azar {a}–{b} min", it: "A caso {a}–{b} min", de: "Zufällig {a}–{b} Min." },
    rq8_r_fixe: { fr: "Toutes les {a} min", en: "Every {a} min", es: "Cada {a} min", it: "Ogni {a} min", de: "Alle {a} Min." },
    rq8_r_photos: { fr: "photos modifiées", en: "photos edited", es: "fotos editadas", it: "foto modificate", de: "Fotos bearbeitet" },
    rq8_r_delai: { fr: "en ligne après {n} min", en: "online after {n} min", es: "en línea tras {n} min", it: "online dopo {n} min", de: "online nach {n} Min." },
    rq8_r_brouillon: { fr: "reste en brouillon", en: "stays a draft", es: "queda en borrador", it: "resta in bozza", de: "bleibt Entwurf" },
    rq8_pq_photos: { fr: "L'après est la photo envoyée : même réglage, même calcul, pour toutes les photos de chaque article.", en: "“After” is the photo that is sent: same setting, same rendering, for every photo of each item.", es: "«Después» es la foto enviada: mismo ajuste, mismo cálculo, para todas las fotos de cada artículo.", it: "«Dopo» è la foto inviata: stessa impostazione, stesso calcolo, per tutte le foto di ogni articolo.", de: "„Nachher“ ist das gesendete Foto: gleiche Einstellung, gleiche Berechnung, für alle Fotos jedes Artikels." },
    rq9_hors_ici: { fr: "Hors ligne · republication pas finie", en: "Offline · relist not finished", es: "Fuera de línea · republicación sin terminar", it: "Offline · ripubblicazione non finita", de: "Offline · Neueinstellung nicht fertig" },
    rq9_sur: { fr: "Republier", en: "Relist", es: "Republicar", it: "Ripubblica", de: "Neu einstellen" },
    rq9_pret: { fr: "Prêt · vérifié chez Vinted", en: "Ready · checked on Vinted", es: "Listo · comprobado en Vinted", it: "Pronto · verificato su Vinted", de: "Bereit · bei Vinted geprüft" },
    rq9_inchangee: { fr: "Photo inchangée", en: "Photo unchanged", es: "Foto sin cambios", it: "Foto invariata", de: "Foto unverändert" },
    rq9_aujourdhui: { fr: "Aujourd'hui", en: "Today", es: "Hoy", it: "Oggi", de: "Heute" },
    rq9_publiee: { fr: "Ce qui sera publié", en: "What will be posted", es: "Lo que se publicará", it: "Ciò che sarà pubblicato", de: "Was veröffentlicht wird" },
    rq9_ordre: { fr: "Republiés dans cet ordre, un à la fois.", en: "Relisted in this order, one at a time.", es: "Republicados en este orden, uno a uno.", it: "Ripubblicati in quest'ordine, uno alla volta.", de: "In dieser Reihenfolge, einzeln." },
    rq9_photo: { fr: "Photos", en: "Photos", es: "Fotos", it: "Foto", de: "Fotos" },
    rq9_apres: { fr: "Mise en ligne", en: "Going live", es: "Publicación", it: "Pubblicazione", de: "Veröffentlichung" },
    rq9_c_vite: { fr: "Tout de suite", en: "Right away", es: "Ahora mismo", it: "Subito", de: "Sofort" },
    rq9_c_delai: { fr: "Brouillon, puis en ligne", en: "Draft, then live", es: "Borrador, luego en línea", it: "Bozza, poi online", de: "Entwurf, dann online" },
    rq9_c_brouillon: { fr: "Laisser en brouillon", en: "Keep as draft", es: "Dejar en borrador", it: "Lascia in bozza", de: "Als Entwurf lassen" },
    rq9_c_brouillon_note: { fr: "Hors ligne jusqu’à ce que tu publies.", en: "Offline until you publish it.", es: "Sin publicar hasta que la publiques.", it: "Offline finché non la pubblichi.", de: "Offline, bis du sie veröffentlichst." },
    rq9_entiere: { fr: "Entière", en: "Full", es: "Entera", it: "Intera", de: "Ganz" },
    rq9_dans: { fr: "dans {n} min", en: "in {n} min", es: "en {n} min", it: "tra {n} min", de: "in {n} Min." },
    rq9_en_cours: { fr: "en cours…", en: "in progress…", es: "en curso…", it: "in corso…", de: "läuft…" },
    rq9_republication: { fr: "Republication en cours", en: "Relisting", es: "Republicando", it: "Ripubblicazione in corso", de: "Wird neu eingestellt" },
    rq9_en_ligne: { fr: "En ligne", en: "Online", es: "En línea", it: "Online", de: "Online" },
    rq9_il_y_a_1: { fr: "il y a 1 min", en: "1 min ago", es: "hace 1 min", it: "1 min fa", de: "vor 1 Min." },
    rq9_il_y_a: { fr: "il y a {n} min", en: "{n} min ago", es: "hace {n} min", it: "{n} min fa", de: "vor {n} Min." },
    rq9_n_en_ligne: { fr: "{n} articles republiés", en: "{n} items relisted", es: "{n} artículos republicados", it: "{n} articoli ripubblicati", de: "{n} Artikel neu eingestellt" },
    rd_reglages: { fr: 'Réglages', en: 'Settings', es: 'Ajustes', it: 'Impostazioni', de: 'Einstellungen' },
    rd_titre_un: { fr: 'Republier cette annonce', en: 'Relist this listing', es: 'Volver a publicar este anuncio', it: 'Ripubblica questo annuncio', de: 'Diese Anzeige neu einstellen' },
    rd_titre: { fr: 'Republier ces {n} annonces', en: 'Relist these {n} listings', es: 'Volver a publicar estos {n} anuncios', it: 'Ripubblica questi {n} annunci', de: 'Diese {n} Anzeigen neu einstellen' },
    ac_republier: { fr: "Republier dans VRM", en: "Relist in VRM", es: "Volver a publicar en VRM", it: "Ripubblica in VRM", de: "In VRM neu einstellen" },
    ac_baisser: { fr: "Baisser le prix dans VRM", en: "Lower the price in VRM", es: "Bajar el precio en VRM", it: "Abbassa il prezzo in VRM", de: "Preis in VRM senken" },
    // 12 déc. — panneau simple : la barre de la sélection des annonces.
    ann6_republier: { fr: 'Republier', en: 'Relist', es: 'Volver a publicar', it: 'Ripubblica', de: 'Neu einstellen' },
    f6_phrase_aime: { fr: "{qui} a ajouté ton article {a} à ses favoris", en: "{qui} added your item {a} to their favourites", es: "{qui} ha añadido tu artículo {a} a sus favoritos", it: "{qui} ha aggiunto il tuo articolo {a} ai preferiti", de: "{qui} hat deinen Artikel {a} zu den Favoriten hinzugefügt" },
    f6_plus: { fr: "Actions pour {qui}", en: "Actions for {qui}", es: "Acciones para {qui}", it: "Azioni per {qui}", de: "Aktionen für {qui}" },
    f6_voir: { fr: "Voir l’annonce", en: "View listing", es: "Ver el anuncio", it: "Vedi l’annuncio", de: "Anzeige ansehen" },
    f6_h_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    f6_h_recue: { fr: "Reçue le", en: "Received", es: "Recibida el", it: "Ricevuta il", de: "Erhalten am" },
    f6_sel: { fr: "{n} sélectionnés", en: "{n} selected", es: "{n} seleccionados", it: "{n} selezionati", de: "{n} ausgewählt" },
    f6_sel1: { fr: "1 sélectionné", en: "1 selected", es: "1 seleccionado", it: "1 selezionato", de: "1 ausgewählt" },
    f6_periode: { fr: "Reçus", en: "Received", es: "Recibidos", it: "Ricevuti", de: "Erhalten" },
    f6_p_tout: { fr: "Toujours", en: "Any time", es: "Siempre", it: "Sempre", de: "Immer" },
    f6_p_24h: { fr: "24 heures", en: "24 hours", es: "24 horas", it: "24 ore", de: "24 Stunden" },
    f6_p_3j: { fr: "3 jours", en: "3 days", es: "3 días", it: "3 giorni", de: "3 Tage" },
    f6_p_7j: { fr: "7 jours", en: "7 days", es: "7 días", it: "7 giorni", de: "7 Tage" },
    f6_p_30j: { fr: "30 jours", en: "30 days", es: "30 días", it: "30 giorni", de: "30 Tage" },
    f6_desel: { fr: "Désélectionner", en: "Deselect", es: "Deseleccionar", it: "Deseleziona", de: "Abwählen" },
    f6_q_titre: { fr: "Il te reste moins de messages", en: "You have fewer messages left", es: "Te quedan menos mensajes", it: "Ti restano meno messaggi", de: "Du hast weniger Nachrichten übrig" },
    f6_q_texte: { fr: "Ton offre couvre {n} des {sur} personnes choisies. Continuer avec {n} ?", en: "Your plan covers {n} of the {sur} people selected. Continue with {n}?", es: "Tu plan cubre {n} de las {sur} personas elegidas. ¿Continuar con {n}?", it: "Il tuo piano copre {n} delle {sur} persone scelte. Continuare con {n}?", de: "Dein Tarif deckt {n} von {sur} ausgewählten Personen ab. Mit {n} fortfahren?" },
    f6_q_oui: { fr: "Continuer avec {n}", en: "Continue with {n}", es: "Continuar con {n}", it: "Continua con {n}", de: "Mit {n} fortfahren" },
    ann6_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    mo_feuille: { fr: "Modifier l’annonce", en: "Edit listing", es: "Editar anuncio", it: "Modifica annuncio", de: "Anzeige bearbeiten" },
    mo_charge: { fr: "Lecture de l’annonce…", en: "Reading the listing…", es: "Leyendo el anuncio…", it: "Lettura dell’annuncio…", de: "Anzeige wird gelesen…" },
    mo_ko: { fr: "L’annonce n’a pas pu être lue. Réessaie.", en: "The listing could not be read. Try again.", es: "No se pudo leer el anuncio. Inténtalo de nuevo.", it: "Impossibile leggere l’annuncio. Riprova.", de: "Die Anzeige konnte nicht gelesen werden. Versuche es erneut." },
    mo_photos: { fr: "Photos", en: "Photos", es: "Fotos", it: "Foto", de: "Fotos" },
    mo_photo_retirer: { fr: "Retirer la photo {n}", en: "Remove photo {n}", es: "Quitar la foto {n}", it: "Rimuovi foto {n}", de: "Foto {n} entfernen" },
    mo_photo_garder: { fr: "Garder la photo {n}", en: "Keep photo {n}", es: "Conservar la foto {n}", it: "Tieni la foto {n}", de: "Foto {n} behalten" },
    mo_photo_une: { fr: "Une photo retirée par enregistrement", en: "One photo removed per save", es: "Una foto quitada por cada guardado", it: "Una foto rimossa per salvataggio", de: "Pro Speichern wird ein Foto entfernt" },
    mo_titre: { fr: "Titre", en: "Title", es: "Título", it: "Titolo", de: "Titel" },
    mo_desc: { fr: "Description", en: "Description", es: "Descripción", it: "Descrizione", de: "Beschreibung" },
    mo_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    mo_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    mo_couleur: { fr: "Couleur", en: "Colour", es: "Color", it: "Colore", de: "Farbe" },
    mo_couleur2: { fr: "Deuxième couleur", en: "Second colour", es: "Segundo color", it: "Secondo colore", de: "Zweite Farbe" },
    mo_aucune: { fr: "Aucune", en: "None", es: "Ninguna", it: "Nessuna", de: "Keine" },
    mo_sur_vinted: { fr: "À changer sur Vinted", en: "To change on Vinted", es: "Se cambia en Vinted", it: "Da cambiare su Vinted", de: "Auf Vinted zu ändern" },
    mo_ouvrir: { fr: "Ouvrir sur Vinted", en: "Open on Vinted", es: "Abrir en Vinted", it: "Apri su Vinted", de: "Auf Vinted öffnen" },
    mo_categorie: { fr: "Catégorie", en: "Category", es: "Categoría", it: "Categoria", de: "Kategorie" },
    mo_marque: { fr: "Marque", en: "Brand", es: "Marca", it: "Marca", de: "Marke" },
    mo_etat: { fr: "État", en: "Condition", es: "Estado", it: "Condizioni", de: "Zustand" },
    mo_pas_lu: { fr: "Pas lu", en: "Not read", es: "No leído", it: "Non letto", de: "Nicht gelesen" },
    mo_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    mo_envoi: { fr: "Enregistrement sur Vinted…", en: "Saving on Vinted…", es: "Guardando en Vinted…", it: "Salvataggio su Vinted…", de: "Wird auf Vinted gespeichert…" },
    mo_fait: { fr: "Enregistré, relu sur Vinted", en: "Saved, checked on Vinted", es: "Guardado y comprobado en Vinted", it: "Salvato e verificato su Vinted", de: "Gespeichert und auf Vinted geprüft" },
    mo_faute_prix: { fr: "Prix illisible (au moins 1 €)", en: "Unreadable price (at least €1)", es: "Precio ilegible (al menos 1 €)", it: "Prezzo illeggibile (almeno 1 €)", de: "Preis nicht lesbar (mindestens 1 €)" },
    ann6_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    ann6_masquer: { fr: 'Masquer', en: 'Hide', es: 'Ocultar', it: 'Nascondi', de: 'Ausblenden' },
    ann6_afficher: { fr: 'Afficher', en: 'Show', es: 'Mostrar', it: 'Mostra', de: 'Einblenden' },
    ann6_cloud: { fr: 'Cloud', en: 'Cloud', es: 'Nube', it: 'Cloud', de: 'Cloud' },
    ann6_supprimer: { fr: 'Supprimer', en: 'Delete', es: 'Eliminar', it: 'Elimina', de: 'Löschen' },
    ann6_plus: { fr: 'Plus', en: 'More', es: 'Más', it: 'Altro', de: 'Mehr' },
    ann6_voir_favoris: { fr: 'Voir ses favoris', en: 'See its favourites', es: 'Ver sus favoritos', it: 'Vedi i suoi preferiti', de: 'Seine Favoriten sehen' },
    ann6_une: { fr: 'Une annonce à la fois', en: 'One listing at a time', es: 'Un anuncio a la vez', it: 'Un annuncio alla volta', de: 'Eine Anzeige auf einmal' },
    ann6_dix: { fr: '10 annonces au plus', en: '10 listings at most', es: '10 anuncios como máximo', it: '10 annunci al massimo', de: 'Höchstens 10 Anzeigen' },
    ann6_pas_appris: { fr: 'Geste pas encore appris', en: 'Not learned yet', es: 'Gesto aún no aprendido', it: 'Gesto non ancora appreso', de: 'Noch nicht gelernt' },
    ann6_sel1: { fr: '1 annonce choisie', en: '1 listing chosen', es: '1 anuncio elegido', it: '1 annuncio scelto', de: '1 Anzeige gewählt' },
    ann6_sel: { fr: '{n} annonces choisies', en: '{n} listings chosen', es: '{n} anuncios elegidos', it: '{n} annunci scelti', de: '{n} Anzeigen gewählt' },
    a_affiche_ko: { fr: 'Arrêté après {n} : rien d’autre n’est parti.', en: 'Stopped after {n}: nothing else was sent.', es: 'Detenido tras {n}: no salió nada más.', it: 'Fermato dopo {n}: non è partito altro.', de: 'Nach {n} gestoppt: sonst wurde nichts gesendet.' },
    ac_masquer: { fr: 'Masquer sur Vinted', en: 'Hide on Vinted', es: 'Ocultar en Vinted', it: 'Nascondi su Vinted', de: 'Auf Vinted ausblenden' },
    ac_afficher: { fr: 'Afficher sur Vinted', en: 'Show on Vinted', es: 'Mostrar en Vinted', it: 'Mostra su Vinted', de: 'Auf Vinted einblenden' },
    a_conf_masquer: { fr: 'Masquer {n} annonce(s) sur Vinted ? Elles restent à toi, invisibles des acheteurs.', en: 'Hide {n} listing(s) on Vinted? They stay yours, invisible to buyers.', es: '¿Ocultar {n} anuncio(s) en Vinted? Siguen siendo tuyos, invisibles para los compradores.', it: 'Nascondere {n} annuncio/i su Vinted? Restano tuoi, invisibili agli acquirenti.', de: '{n} Anzeige(n) auf Vinted ausblenden? Sie bleiben deine, unsichtbar für Käufer.' },
    a_conf_afficher: { fr: 'Remettre {n} annonce(s) en vue sur Vinted ?', en: 'Show {n} listing(s) again on Vinted?', es: '¿Volver a mostrar {n} anuncio(s) en Vinted?', it: 'Mostrare di nuovo {n} annuncio/i su Vinted?', de: '{n} Anzeige(n) auf Vinted wieder einblenden?' },
    a_annuler: { fr: 'Annuler', en: 'Cancel', es: 'Cancelar', it: 'Annulla', de: 'Abbrechen' },
    a_masque_ok: { fr: '{n} masquée(s) : Vinted l’a accepté.', en: '{n} hidden: Vinted accepted.', es: '{n} oculto(s): Vinted lo ha aceptado.', it: '{n} nascosto/i: Vinted l’ha accettato.', de: '{n} ausgeblendet: Vinted hat es angenommen.' },
    a_affiche_ok: { fr: '{n} remise(s) en vue : Vinted l’a accepté.', en: '{n} shown again: Vinted accepted.', es: '{n} visible(s) de nuevo: Vinted lo ha aceptado.', it: '{n} di nuovo visibile/i: Vinted l’ha accettato.', de: '{n} wieder eingeblendet: Vinted hat es angenommen.' },
    a_masque_ko: { fr: 'Arrêté après {n} : rien d’autre n’est parti.', en: 'Stopped after {n}: nothing else was sent.', es: 'Detenido tras {n}: no salió nada más.', it: 'Fermato dopo {n}: non è partito altro.', de: 'Nach {n} gestoppt: sonst wurde nichts gesendet.' },
    ac_favoris: { fr: "Offre à leurs favoris", en: "Offer to their favourites", es: "Oferta a sus favoritos", it: "Offerta ai loro preferiti", de: "Angebot an ihre Favoriten" },
    ac_ouvrir: { fr: "Ouvrir sur Vinted", en: "Open on Vinted", es: "Abrir en Vinted", it: "Apri su Vinted", de: "Auf Vinted öffnen" },
    a_chercher: { fr: "Rechercher un article ou un N°", en: "Search an item or a number", es: "Buscar un artículo o un n.º", it: "Cerca un articolo o un n.", de: "Artikel oder Nr. suchen" },
    a_vue: { fr: "Affichage", en: "View", es: "Vista", it: "Vista", de: "Ansicht" },
    a_liste: { fr: "Liste", en: "List", es: "Lista", it: "Elenco", de: "Liste" },
    a_grille: { fr: "Grille", en: "Grid", es: "Cuadrícula", it: "Griglia", de: "Raster" },
    a_colonnes: { fr: "Colonnes", en: "Columns", es: "Columnas", it: "Colonne", de: "Spalten" },
    a_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    // 5.691 (`filtrestatut`) : le filtre de statut — rien de coché = tout montré ; « Tout » remet à zéro.
    fs_tout: { fr: "Tout", en: "All", es: "Todo", it: "Tutto", de: "Alle" },
    a_statuts_pas_su: { fr: "Les statuts (brouillon, masqué, réservé, vendu) arrivent avec la prochaine lecture de ton dressing.", en: "Statuses (draft, hidden, reserved, sold) arrive with the next read of your wardrobe.", es: "Los estados (borrador, oculto, reservado, vendido) llegan con la próxima lectura de tu armario.", it: "Gli stati (bozza, nascosto, riservato, venduto) arrivano con la prossima lettura del tuo guardaroba.", de: "Die Status (Entwurf, ausgeblendet, reserviert, verkauft) kommen mit dem nächsten Lesen deines Kleiderschranks." },
    a_tout: { fr: "Tout cocher", en: "Tick all", es: "Marcar todo", it: "Seleziona tutto", de: "Alle auswählen" },
    a_lues: { fr: "Dressing lu {quand}", en: "Wardrobe read {quand}", es: "Armario leído {quand}", it: "Guardaroba letto {quand}", de: "Kleiderschrank gelesen {quand}" },
    a_relecture: { fr: "relecture en cours", en: "reading again", es: "releyendo", it: "rilettura in corso", de: "wird neu gelesen" },
    a_aucune: { fr: "Aucune annonce pour ce filtre.", en: "No listing for this filter.", es: "Ningún anuncio para este filtro.", it: "Nessun annuncio per questo filtro.", de: "Keine Anzeige für diesen Filter." },
    c5_article: { fr: "Article", en: "Item", es: "Artículo", it: "Articolo", de: "Artikel" },
    c5_num: { fr: "N°", en: "No.", es: "N.º", it: "N.", de: "Nr." },
    c5_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    c5_mini: { fr: "Prix plancher", en: "Floor price", es: "Precio mínimo", it: "Prezzo minimo", de: "Mindestpreis" },
    c5_achat: { fr: "Acheté", en: "Bought", es: "Comprado", it: "Acquistato", de: "Gekauft" },
    c5_date: { fr: "En ligne", en: "Listed", es: "En línea", it: "Online", de: "Online" },
    c5_vues: { fr: "Vues", en: "Views", es: "Visitas", it: "Visualizzazioni", de: "Aufrufe" },
    c5_favoris: { fr: "Favoris", en: "Favourites", es: "Favoritos", it: "Preferiti", de: "Favoriten" },
    c5_place: { fr: 'Place', en: 'Spot', es: 'Ubicación', it: 'Posto', de: 'Platz' },
    p_place: { fr: 'Place au stock (rangée-colonne)', en: 'Stock spot (row-column)', es: 'Ubicación en stock (fila-columna)', it: 'Posto in magazzino (riga-colonna)', de: 'Lagerplatz (Reihe-Spalte)' },
    c5_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    au_active: { fr: "Activé", en: "On", es: "Activado", it: "Attivo", de: "Aktiv" },
    au_desactive: { fr: "Désactivé", en: "Off", es: "Desactivado", it: "Disattivato", de: "Aus" },
    // 5.426 (`retirerpartout`) — une paire vendue est retirée partout.
    rp_titre: { fr: "Retirer partout quand c’est vendu", en: "Remove everywhere once sold", es: "Retirar en todas partes al vender", it: "Ritira ovunque quando è venduto", de: "Überall entfernen, wenn verkauft" },
    rp_sous: { fr: "Vendue sur un site ⇒ retirée des autres (réversible)", en: "Sold on one site ⇒ removed from the others (reversible)", es: "Vendido en un sitio ⇒ retirado de los demás (reversible)", it: "Venduto su un sito ⇒ ritirato dagli altri (reversibile)", de: "Auf einer Seite verkauft ⇒ von den anderen entfernt (umkehrbar)" },
    rp_tableau: { fr: "Vendue → retirée sur", en: "Sold → removed from", es: "Vendido → retirado de", it: "Venduto → ritirato da", de: "Verkauft → entfernt von" },
    rp_vendue_sur: { fr: "Vendue sur {site}", en: "Sold on {site}", es: "Vendido en {site}", it: "Venduto su {site}", de: "Verkauft auf {site}" },
    rp_rien: { fr: "Aucun article vendu encore en ligne ailleurs.", en: "No sold item still online elsewhere.", es: "Ningún artículo vendido sigue en línea en otro sitio.", it: "Nessun articolo venduto ancora online altrove.", de: "Kein verkaufter Artikel ist anderswo noch online." },
    rp_rien_art: { fr: "Aucun article vendu encore en ligne ailleurs.", en: "No sold item still online elsewhere.", es: "Ningún artículo vendido sigue en línea en otro sitio.", it: "Nessun articolo venduto ancora online altrove.", de: "Kein verkaufter Artikel ist anderswo noch online." },
    rp_attente: { fr: "{n} retrait(s) en attente : ouvre {site}", en: "{n} removal(s) waiting: open {site}", es: "{n} retirada(s) pendiente(s): abre {site}", it: "{n} ritiro/i in attesa: apri {site}", de: "{n} Entfernung(en) offen: öffne {site}" },
    rp_retard: { fr: "{n} pas retirée(s) depuis plus de 30 min — risque de double vente", en: "{n} not removed for over 30 min — risk of selling twice", es: "{n} sin retirar desde hace más de 30 min — riesgo de doble venta", it: "{n} non ritirato/i da oltre 30 min — rischio di doppia vendita", de: "{n} seit über 30 Min. nicht entfernt — Gefahr eines Doppelverkaufs" },
    rp_e_retiree: { fr: "retirée", en: "removed", es: "retirado", it: "ritirato", de: "entfernt" },
    rp_e_horsligne: { fr: "plus en vente", en: "no longer for sale", es: "ya no está a la venta", it: "non più in vendita", de: "nicht mehr im Verkauf" },
    rp_e_attente: { fr: "en attente", en: "waiting", es: "pendiente", it: "in attesa", de: "wartet" },
    rp_e_envoye: { fr: "à vérifier", en: "to check", es: "por verificar", it: "da verificare", de: "zu prüfen" },
    rp_e_incertain: { fr: "à vérifier sur le site", en: "check it on the site", es: "verifícalo en el sitio", it: "verificalo sul sito", de: "auf der Seite prüfen" },
    rp_e_refuse: { fr: "refusé par le site", en: "refused by the site", es: "rechazado por el sitio", it: "rifiutato dal sito", de: "von der Seite abgelehnt" },
    rp_e_pasappris: { fr: "fais-le une fois à la main", en: "do it once by hand", es: "hazlo una vez a mano", it: "fallo una volta a mano", de: "einmal von Hand machen" },
    rp_e_eteint: { fr: "retrait auto éteint", en: "auto removal off", es: "retirada auto apagada", it: "ritiro auto spento", de: "Auto-Entfernung aus" },
    rp_e_afaire: { fr: "à retirer toi-même", en: "remove it yourself", es: "retíralo tú", it: "ritiralo tu", de: "selbst entfernen" },
    rp_vinted_note: { fr: "Masquée sur le compte de l’onglet, démasquée si la vente est annulée. Toujours allumé.", en: "Hidden on the tab’s account, unhidden if the sale is cancelled. Always on.", es: "Oculto en la cuenta de la pestaña, visible de nuevo si se anula la venta. Siempre activo.", it: "Nascosto sull’account della scheda, di nuovo visibile se la vendita è annullata. Sempre attivo.", de: "Auf dem Konto des Tabs verborgen, wieder sichtbar bei Stornierung. Immer an." },
    rp_lbc_note: { fr: "Mise en pause par la page Leboncoin (le geste appris de ta pause faite à la main), réactivée si la vente est annulée. Onglet leboncoin.fr ouvert sur le bon compte.", en: "Paused through the Leboncoin page (the gesture learnt from your own pause), reactivated if the sale is cancelled. A leboncoin.fr tab open on the right account.", es: "Pausado desde la página de Leboncoin (el gesto aprendido de tu pausa a mano), reactivado si se anula la venta. Pestaña leboncoin.fr abierta en la cuenta correcta.", it: "Messo in pausa dalla pagina Leboncoin (il gesto imparato dalla tua pausa a mano), riattivato se la vendita è annullata. Scheda leboncoin.fr aperta sull’account giusto.", de: "Über die Leboncoin-Seite pausiert (die Geste aus deiner eigenen Pause gelernt), reaktiviert bei Stornierung. Ein leboncoin.fr-Tab mit dem richtigen Konto offen." },
    rp_vc_note: { fr: "Vestiaire ne permet pas de mettre UNE annonce en pause : VRM ne clique rien, il te dit laquelle retirer et te prévient après 30 min.", en: "Vestiaire cannot pause ONE listing: VRM clicks nothing, it tells you which one to remove and alerts you after 30 min.", es: "Vestiaire no permite pausar UN anuncio: VRM no pulsa nada, te dice cuál retirar y te avisa a los 30 min.", it: "Vestiaire non permette di mettere in pausa UN annuncio: VRM non clicca nulla, ti dice quale ritirare e ti avvisa dopo 30 min.", de: "Vestiaire kann nicht EINE Anzeige pausieren: VRM klickt nichts, sagt dir welche und warnt nach 30 Min." },
    rp_confirme: { fr: "Allumer le retrait automatique sur {site} ? Un article vendu ailleurs y sera retiré seul (réversible, jamais supprimé).", en: "Turn on automatic removal on {site}? An item sold elsewhere will be removed there on its own (reversible, never deleted).", es: "¿Activar la retirada automática en {site}? Un artículo vendido en otro sitio se retirará solo (reversible, nunca borrado).", it: "Attivare il ritiro automatico su {site}? Un articolo venduto altrove sarà ritirato da solo (reversibile, mai eliminato).", de: "Automatische Entfernung auf {site} einschalten? Ein anderswo verkaufter Artikel wird dort selbst entfernt (umkehrbar, nie gelöscht)." },
    rp_confirme_art: { fr: "Allumer le retrait automatique sur {site} ? Un article vendu ailleurs y sera retiré seul (réversible, jamais supprimé).", en: "Turn on automatic removal on {site}? An item sold elsewhere will be removed there on its own (reversible, never deleted).", es: "¿Activar la retirada automática en {site}? Un artículo vendido en otro sitio se retirará solo (reversible, nunca borrado).", it: "Attivare il ritiro automatico su {site}? Un articolo venduto altrove sarà ritirato da solo (reversibile, mai eliminato).", de: "Automatische Entfernung auf {site} einschalten? Ein anderswo verkaufter Artikel wird dort selbst entfernt (umkehrbar, nie gelöscht)." },
    au_bientot: { fr: 'Bientôt', en: 'Coming soon', es: 'Próximamente', it: 'In arrivo', de: 'Demnächst' },
    au_paliers: { fr: 'Négocier par paliers', en: 'Negotiate in steps', es: 'Negociar por escalones', it: 'Negoziare a gradini', de: 'Stufenweise verhandeln' },
    au_paliers_pcts: { fr: 'Paliers vers le plancher', en: 'Steps to the floor', es: 'Escalones hacia el suelo', it: 'Gradini verso la soglia', de: 'Stufen zum Boden' },
    au_paliers_plancher: { fr: 'Plancher', en: 'Floor', es: 'Suelo', it: 'Soglia', de: 'Boden' },
    au_plancher_mini: { fr: 'Le prix mini du N°', en: 'The item’s lowest price', es: 'El precio mínimo del n.º', it: 'Il prezzo minimo del n.', de: 'Der Mindestpreis der Nr.' },
    au_plancher_remise: { fr: 'Prix mini, sinon −{r} %', en: 'Lowest price, otherwise −{r}%', es: 'Precio mínimo o, si no, −{r} %', it: 'Prezzo minimo, altrimenti −{r} %', de: 'Mindestpreis, sonst −{r} %' },
    au_site_lbc: { fr: 'Leboncoin ne dit pas qui a mis une annonce en favori et n’a pas d’offres : pas de messages aux favoris ni de négociation ici. Tes intéressés sont dans Articles ; la baisse par règle de ce compte se règle ci-dessous, jamais sous le plancher.', en: 'Leboncoin does not say who saved a listing and has no offers: no messages to favourites or negotiation here. Your interested buyers are in Items; this account’s rule-based price drop is set below, never under the floor.', es: 'Leboncoin no dice quién guardó un anuncio y no tiene ofertas: aquí no hay mensajes a favoritos ni negociación. Tus interesados están en Artículos; la bajada por regla de esta cuenta se ajusta abajo, nunca bajo el mínimo.', it: 'Leboncoin non dice chi ha salvato un annuncio e non ha offerte: qui niente messaggi ai preferiti né negoziazione. I tuoi interessati sono in Articoli; il ribasso a regola di questo account si imposta qui sotto, mai sotto la soglia.', de: 'Leboncoin sagt nicht, wer eine Anzeige gemerkt hat, und hat keine Angebote: hier keine Nachrichten an Favoriten und keine Verhandlung. Deine Interessenten stehen unter Artikel; die Preissenkung nach Regel für dieses Konto stellst du unten ein, nie unter der Untergrenze.' },
    au_site_vc: { fr: 'Vestiaire : les offres à ceux qui ont « aimé » tes articles partent du parcours Favoris. La baisse par règle de ce compte se règle ci-dessous ; pas encore de négociation par paliers ici.', en: 'Vestiaire: offers to people who “liked” your items start from the Favourites flow. This account’s rule-based price drop is set below; no tiered negotiation here yet.', es: 'Vestiaire: las ofertas a quienes «les gusta» tus artículos salen del recorrido Favoritos. La bajada por regla de esta cuenta se ajusta abajo; aún no hay negociación por escalones aquí.', it: 'Vestiaire: le offerte a chi ha messo «mi piace» partono dal percorso Preferiti. Il ribasso a regola di questo account si imposta qui sotto; qui ancora nessuna negoziazione a scaglioni.', de: 'Vestiaire: Angebote an alle, die deine Artikel „geliked“ haben, starten im Favoriten-Ablauf. Die Preissenkung nach Regel für dieses Konto stellst du unten ein; hier noch keine Verhandlung in Stufen.' },
    f_vc_aimes: { fr: 'Les personnes qui ont aimé tes articles se voient dans le panneau ouvert sur l’onglet vestiairecollective.com (Favoris).', en: 'People who liked your items are shown in the panel opened on the vestiairecollective.com tab (Favourites).', es: 'Las personas a las que les gustaron tus artículos se ven en el panel abierto en la pestaña vestiairecollective.com (Favoritos).', it: 'Le persone a cui sono piaciuti i tuoi articoli si vedono nel pannello aperto sulla scheda vestiairecollective.com (Preferiti).', de: 'Personen, denen deine Artikel gefallen, siehst du im Panel auf dem Tab vestiairecollective.com (Favoriten).' },
    a_sans_compte: { fr: '{n} annonce(s) lue(s) sans compte : pas montrées ici (jamais attribuées au hasard).', en: '{n} listing(s) read without an account: not shown here (never guessed).', es: '{n} anuncio(s) leído(s) sin cuenta: no se muestran aquí (nunca se adivina).', it: '{n} annuncio/i letto/i senza account: non mostrati qui (mai attribuiti a caso).', de: '{n} Anzeige(n) ohne Konto gelesen: hier nicht gezeigt (nie geraten).' },
    au_baisse_regle: { fr: 'Règle', en: 'Rule', es: 'Regla', it: 'Regola', de: 'Regel' },
    au_baisse_pct: { fr: '−{p} % tous les {j} jours sans vente', en: '−{p}% every {j} days without a sale', es: '−{p} % cada {j} días sin venta', it: '−{p} % ogni {j} giorni senza vendita', de: '−{p} % alle {j} Tage ohne Verkauf' },
    au_baisse_plancher: { fr: 'Jamais sous le prix mini (sinon ta règle) ; sans l’un ni l’autre, pas de baisse.', en: 'Never below the lowest price (otherwise your rule); with neither, no drop.', es: 'Nunca por debajo del precio mínimo (si no, tu regla); sin ninguno, no hay bajada.', it: 'Mai sotto il prezzo minimo (altrimenti la tua regola); senza nessuno dei due, nessun ribasso.', de: 'Nie unter dem Mindestpreis (sonst deine Regel); ohne beides keine Senkung.' },
    au_pas_su: { fr: "Pas encore lu", en: "Not read yet", es: "Aún no leído", it: "Non ancora letto", de: "Noch nicht gelesen" },
    au_pas_su_tout: { fr: "Tes réglages n’ont pas pu être lus pour l’instant.", en: "Your settings could not be read for now.", es: "Tus ajustes no se han podido leer por ahora.", it: "Per ora le tue impostazioni non sono state lette.", de: "Deine Einstellungen konnten noch nicht gelesen werden." },
    au_modifier: { fr: "Modifier dans VRM", en: "Change in VRM", es: "Cambiar en VRM", it: "Modifica in VRM", de: "In VRM ändern" },
    au_rythme_perso: { fr: "Tes minutes", en: "Your minutes", es: "Tus minutos", it: "I tuoi minuti", de: "Deine Minuten" },
    au_favoris: { fr: "Messages aux favoris", en: "Messages to favourites", es: "Mensajes a favoritos", it: "Messaggi ai preferiti", de: "Nachrichten an Favoriten" },
    au_messages: { fr: "Messages", en: "Messages", es: "Mensajes", it: "Messaggi", de: "Nachrichten" },
    au_versions: { fr: "{n} versions, une tirée au hasard", en: "{n} versions, one picked at random", es: "{n} versiones, una al azar", it: "{n} versioni, una a caso", de: "{n} Versionen, eine zufällig" },
    au_version_une: { fr: "1 version", en: "1 version", es: "1 versión", it: "1 versione", de: "1 Version" },
    au_pas_de_message: { fr: "Aucun message enregistré", en: "No message saved", es: "Ningún mensaje guardado", it: "Nessun messaggio salvato", de: "Keine Nachricht gespeichert" },
    au_attente: { fr: "Traiter un favori après", en: "Handle a favourite after", es: "Tratar un favorito tras", it: "Gestire un preferito dopo", de: "Favorit bearbeiten nach" },
    au_minutes: { fr: "{a} à {b} min", en: "{a} to {b} min", es: "{a} a {b} min", it: "da {a} a {b} min", de: "{a} bis {b} Min." },
    au_premier: { fr: "Premier message", en: "First message", es: "Primer mensaje", it: "Primo messaggio", de: "Erste Nachricht" },
    au_premier_v: { fr: "{a} à {b} s après le favori", en: "{a}–{b} s after the favourite", es: "{a} a {b} s tras el favorito", it: "{a}–{b} s dopo il preferito", de: "{a}–{b} s nach dem Favoriten" },
    au_plafonds: { fr: "Au plus", en: "At most", es: "Como máximo", it: "Al massimo", de: "Höchstens" },
    au_par: { fr: "{h} par heure · {j} par jour", en: "{h} per hour · {j} per day", es: "{h} por hora · {j} por día", it: "{h} all’ora · {j} al giorno", de: "{h} pro Stunde · {j} pro Tag" },
    au_horaires: { fr: "Horaires", en: "Hours", es: "Horario", it: "Orari", de: "Uhrzeiten" },
    au_guide: { fr: "Envoyer pas à pas", en: "Send step by step", es: "Enviar paso a paso", it: "Invia passo passo", de: "Schritt für Schritt senden" },
    au_offres: { fr: "Offres automatiques", en: "Automatic offers", es: "Ofertas automáticas", it: "Offerte automatiche", de: "Automatische Angebote" },
    au_minis: { fr: "Prix mini posés", en: "Lowest prices set", es: "Precios mínimos puestos", it: "Prezzi minimi impostati", de: "Mindestpreise gesetzt" },
    au_minis_n: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    au_minis_n_1: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    au_refus: { fr: "Message de refus", en: "Decline message", es: "Mensaje de rechazo", it: "Messaggio di rifiuto", de: "Ablehnungsnachricht" },
    au_oui: { fr: "Oui", en: "Yes", es: "Sí", it: "Sì", de: "Ja" },
    au_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    au_baisse: { fr: "Baisse de prix automatique", en: "Automatic price drop", es: "Bajada de precio automática", it: "Ribasso automatico", de: "Automatische Preissenkung" },
    au_baisse_pas_livree: { fr: "Pas encore disponible : la règle (« −5 % tous les 14 jours sans vente, jamais sous le prix mini ») arrive dans VRM.", en: "Not available yet: the rule (“−5% every 14 days without a sale, never below the lowest price”) is coming to VRM.", es: "Aún no disponible: la regla («−5 % cada 14 días sin venta, nunca por debajo del precio mínimo») llega a VRM.", it: "Non ancora disponibile: la regola («−5 % ogni 14 giorni senza vendita, mai sotto il prezzo minimo») arriva in VRM.", de: "Noch nicht verfügbar: die Regel („−5 % alle 14 Tage ohne Verkauf, nie unter dem Mindestpreis“) kommt in VRM." },
    no_pas_su: { fr: "Le journal n’a pas pu être lu pour l’instant.", en: "The log could not be read for now.", es: "El registro no se ha podido leer por ahora.", it: "Per ora il registro non è stato letto.", de: "Das Protokoll konnte noch nicht gelesen werden." },
    no_type: { fr: "Type", en: "Type", es: "Tipo", it: "Tipo", de: "Typ" },
    no_tous_types: { fr: "Tous les types", en: "All types", es: "Todos los tipos", it: "Tutti i tipi", de: "Alle Typen" },
    no_statut: { fr: "Statut", en: "Status", es: "Estado", it: "Stato", de: "Status" },
    no_quand: { fr: "Quand", en: "When", es: "Cuándo", it: "Quando", de: "Wann" },
    no_7j: { fr: "{n} sur 7 jours", en: "{n} over 7 days", es: "{n} en 7 días", it: "{n} in 7 giorni", de: "{n} in 7 Tagen" },
    no_aucune: { fr: "Rien pour ce filtre.", en: "Nothing for this filter.", es: "Nada para este filtro.", it: "Niente per questo filtro.", de: "Nichts für diesen Filter." },
    nt_tous: { fr: "Tous", en: "All", es: "Todos", it: "Tutti", de: "Alle" },
    nt_nouveau: { fr: "Nouveau", en: "New", es: "Nuevo", it: "Nuovo", de: "Neu" },
    nt_vu: { fr: "Vu", en: "Seen", es: "Visto", it: "Visto", de: "Gesehen" },
    ns_refus: { fr: "Vinted a freiné", en: "Vinted slowed down", es: "Vinted ha frenado", it: "Vinted ha rallentato", de: "Vinted hat gebremst" },
    ns_ventes: { fr: "Nouvelle vente", en: "New sale", es: "Venta nueva", it: "Nuova vendita", de: "Neuer Verkauf" },
    ns_codes: { fr: "Code de retrait", en: "Pickup code", es: "Código de recogida", it: "Codice di ritiro", de: "Abholcode" },
    ns_bordereaux: { fr: "Bordereau prêt", en: "Label ready", es: "Etiqueta lista", it: "Etichetta pronta", de: "Etikett bereit" },
    ns_achats: { fr: "Nouvel achat", en: "New purchase", es: "Compra nueva", it: "Nuovo acquisto", de: "Neuer Kauf" },
    ns_offres: { fr: "Offre reçue", en: "Offer received", es: "Oferta recibida", it: "Offerta ricevuta", de: "Angebot erhalten" },
    ns_messages: { fr: "Nouveau message", en: "New message", es: "Mensaje nuevo", it: "Nuovo messaggio", de: "Neue Nachricht" },
    ns_versements: { fr: "Date de versement", en: "Payout date", es: "Fecha de pago", it: "Data di pagamento", de: "Auszahlungsdatum" },
    ns_numerotes: { fr: "Annonce numérotée", en: "Listing numbered", es: "Anuncio numerado", it: "Annuncio numerato", de: "Anzeige nummeriert" },
    ns_annonces: { fr: "Nouvelle annonce", en: "New listing", es: "Anuncio nuevo", it: "Nuovo annuncio", de: "Neue Anzeige" },
    m_ecrire: { fr: "Écrire une réponse…", en: "Write a reply…", es: "Escribe una respuesta…", it: "Scrivi una risposta…", de: "Antwort schreiben…" },
    m_conv_ouverte: { fr: "Conversation ouverte", en: "Open conversation", es: "Conversación abierta", it: "Conversazione aperta", de: "Geöffnete Unterhaltung" },
    m_envoyer: { fr: "Envoyer", en: "Send", es: "Enviar", it: "Invia", de: "Senden" },
    m_envoi: { fr: "Envoi…", en: "Sending…", es: "Enviando…", it: "Invio…", de: "Senden…" },
    m_ouvrir_vinted: { fr: "Ouvrir sur Vinted", en: "Open on Vinted", es: "Abrir en Vinted", it: "Apri su Vinted", de: "Auf Vinted öffnen" },
    m_parti: { fr: "Envoyé : Vinted l’a accepté.", en: "Sent: Vinted accepted it.", es: "Enviado: Vinted lo ha aceptado.", it: "Inviato: Vinted l’ha accettato.", de: "Gesendet: Vinted hat es angenommen." },
    m_pas_parti: { fr: "Rien n’est parti : réessaie dans un instant.", en: "Nothing was sent: try again in a moment.", es: "No se ha enviado nada: vuelve a intentarlo.", it: "Non è partito nulla: riprova tra poco.", de: "Nichts wurde gesendet: versuch es gleich noch einmal." },
    p_transporteur: { fr: "Transporteur", en: "Carrier", es: "Transportista", it: "Corriere", de: "Versanddienst" },
    m_site_nonlus: { fr: '{n} message(s) non lu(s) sur ce compte : les conversations s’affichent ici une fois ouvertes sur le site.', en: '{n} unread message(s) on this account: conversations appear here once opened on the site.', es: '{n} mensaje(s) sin leer en esta cuenta: las conversaciones aparecen aquí una vez abiertas en el sitio.', it: '{n} messaggio/i non letto/i su questo account: le conversazioni compaiono qui dopo averle aperte sul sito.', de: '{n} ungelesene Nachricht(en) auf diesem Konto: Unterhaltungen erscheinen hier, sobald du sie auf der Website geöffnet hast.' },
    m_site_rien: { fr: 'Aucune conversation lue sur ce compte : ouvre ta messagerie sur le site une fois.', en: 'No conversation read on this account: open your inbox on the site once.', es: 'Ninguna conversación leída en esta cuenta: abre tu mensajería en el sitio una vez.', it: 'Nessuna conversazione letta su questo account: apri una volta i messaggi sul sito.', de: 'Keine Unterhaltung auf diesem Konto gelesen: öffne einmal dein Postfach auf der Website.' },
    // 5.412 — Vestiaire : le fil, l'envoi par l'interface de la page, les personnes qui ont aimé.
    vc_parti: { fr: 'Envoyé : le message est apparu dans la conversation sur Vestiaire.', en: 'Sent: the message appeared in the conversation on Vestiaire.', es: 'Enviado: el mensaje apareció en la conversación de Vestiaire.', it: 'Inviato: il messaggio è comparso nella conversazione su Vestiaire.', de: 'Gesendet: Die Nachricht ist in der Unterhaltung auf Vestiaire erschienen.' },
    vc_fil_pas_su: { fr: 'Lecture impossible pour l’instant — rien n’est perdu, réessaie dans un moment.', en: 'Could not read it for now — nothing is lost, try again in a moment.', es: 'No se puede leer por ahora — no se pierde nada, vuelve a intentarlo.', it: 'Lettura impossibile per ora — non si perde nulla, riprova tra poco.', de: 'Gerade nicht lesbar — nichts geht verloren, versuch es gleich noch einmal.' },
    vc_fil_jamais: { fr: 'Pas encore lue : ouvre cette conversation une fois sur Vestiaire.', en: 'Not read yet: open this conversation once on Vestiaire.', es: 'Aún no leída: abre esta conversación una vez en Vestiaire.', it: 'Non ancora letta: apri questa conversazione una volta su Vestiaire.', de: 'Noch nicht gelesen: öffne diese Unterhaltung einmal auf Vestiaire.' },
    vc_ouvrir_conv: { fr: 'Ouvrir la conversation', en: 'Open the conversation', es: 'Abrir la conversación', it: 'Apri la conversazione', de: 'Unterhaltung öffnen' },
    vc_pas_ouverte: { fr: 'Pour envoyer, ouvre d’abord cette conversation dans l’onglet : VRM tape ton message dans le champ de Vestiaire puis touche « Envoyer », et vérifie qu’il apparaît.', en: 'To send, first open this conversation in the tab: VRM types your message in Vestiaire’s box, taps “Send”, and checks it appears.', es: 'Para enviar, abre primero esta conversación en la pestaña: VRM escribe tu mensaje en el campo de Vestiaire, pulsa «Enviar» y comprueba que aparece.', it: 'Per inviare, apri prima questa conversazione nella scheda: VRM scrive il messaggio nel campo di Vestiaire, tocca «Invia» e verifica che compaia.', de: 'Zum Senden öffne zuerst diese Unterhaltung im Tab: VRM tippt deine Nachricht in das Feld von Vestiaire, tippt auf „Senden“ und prüft, dass sie erscheint.' },
    vc_toi: { fr: 'Toi', en: 'You', es: 'Tú', it: 'Tu', de: 'Du' },
    vc_lui: { fr: 'L’autre personne', en: 'The other person', es: 'La otra persona', it: 'L’altra persona', de: 'Die andere Person' },
    vc_auteur_passu: { fr: 'Auteur non dit par Vestiaire', en: 'Author not given by Vestiaire', es: 'Autor no indicado por Vestiaire', it: 'Autore non indicato da Vestiaire', de: 'Absender von Vestiaire nicht angegeben' },
    vc_depuis_vrm: { fr: 'envoyé depuis VRM', en: 'sent from VRM', es: 'enviado desde VRM', it: 'inviato da VRM', de: 'aus VRM gesendet' },
    // ── 5.459 (28 nov.) : VESTIAIRE · J'AIME — le tableau des messages aux personnes qui ont aimé (vc-favoris-panneau.js).
    vf_titre: { fr: "Vestiaire · Personnes intéressées", en: "Vestiaire · Interested people", es: "Vestiaire · Personas interesadas", it: "Vestiaire · Persone interessate", de: "Vestiaire · Interessierte" },
    // 20 déc. (Julien : « ça s’appelle pas des favoris, c’est des personnes intéressées, dans la cloche ») : la page Favoris sur Vestiaire.
    p_interesses: { fr: "Intéressés", en: "Interested", es: "Interesados", it: "Interessati", de: "Interessierte" },
    vf_charge: { fr: "Je lis les personnes qui ont aimé tes articles…", en: "Reading the people who liked your items…", es: "Leyendo a las personas a las que les gustaron tus artículos…", it: "Leggo le persone a cui sono piaciuti i tuoi articoli…", de: "Ich lese, wem deine Artikel gefallen…" },
    vf_pas_su: { fr: "Pas su pour l’instant : rien n’est parti.", en: "Not known yet: nothing was sent.", es: "Aún no se sabe: no se ha enviado nada.", it: "Non si sa ancora: non è partito nulla.", de: "Noch nicht bekannt: nichts wurde gesendet." },
    vf_relire: { fr: "Relire", en: "Re-read", es: "Releer", it: "Rileggi", de: "Neu lesen" },
    vf_relu: { fr: "Cloche relue : {n} j’aime trouvés.", en: "Notifications re-read: {n} likes found.", es: "Notificaciones releídas: {n} me gusta encontrados.", it: "Notifiche rilette: {n} mi piace trovati.", de: "Mitteilungen neu gelesen: {n} Likes gefunden." },
    vf_seg_ignores: { fr: "Écartés", en: "Set aside", es: "Descartados", it: "Esclusi", de: "Ausgelassen" },
    vf_c_date: { fr: "Aimé le", en: "Liked on", es: "Le gustó el", it: "Piaciuto il", de: "Gefällt seit" },
    vf_note: { fr: "Un message au hasard parmi tes {v} versions, une personne à la fois ({r}), depuis cet onglet et ce compte. Rien ne part sans ton clic et ta confirmation ; déjà contactés, bloqués, exclus et articles vendus sont sautés.", en: "One message picked at random from your {v} versions, one person at a time ({r}), from this tab and this account. Nothing is sent without your click and your confirmation; people already contacted, blocked, excluded and sold items are skipped.", es: "Un mensaje al azar entre tus {v} versiones, una persona cada vez ({r}), desde esta pestaña y esta cuenta. Nada se envía sin tu clic y tu confirmación; se omiten los ya contactados, bloqueados, excluidos y los artículos vendidos.", it: "Un messaggio a caso tra le tue {v} versioni, una persona alla volta ({r}), da questa scheda e questo account. Nulla parte senza il tuo clic e la tua conferma; già contattati, bloccati, esclusi e articoli venduti vengono saltati.", de: "Eine zufällige Nachricht aus deinen {v} Versionen, eine Person nach der anderen ({r}), aus diesem Tab und diesem Konto. Nichts geht ohne deinen Klick und deine Bestätigung raus; bereits Kontaktierte, Gesperrte, Ausgeschlossene und verkaufte Artikel werden übersprungen." },
    vf_offre_dite: { fr: "Offre : −{pct} % du prix, remontée à ton prix mini (sinon ta règle), bornée par Vestiaire ; jamais si une négociation existe.", en: "Offer: −{pct}% of the price, raised to your minimum price (otherwise your rule), within Vestiaire’s limits; never if a negotiation exists.", es: "Oferta: −{pct} % del precio, subida a tu precio mínimo (si no, tu regla), dentro de los límites de Vestiaire; nunca si ya hay una negociación.", it: "Offerta: −{pct}% del prezzo, alzata al tuo prezzo minimo (altrimenti la tua regola), entro i limiti di Vestiaire; mai se esiste una trattativa.", de: "Angebot: −{pct} % vom Preis, auf deinen Mindestpreis angehoben (sonst deine Regel), in den Grenzen von Vestiaire; nie, wenn eine Verhandlung läuft." },
    vf_exclus_pas_su: { fr: 'Exclusions pas lues : rien à cocher', en: 'Exclusions not read: nothing to tick', es: 'Exclusiones no leídas: nada que marcar', it: 'Esclusioni non lette: niente da spuntare', de: 'Ausschlüsse nicht gelesen: nichts anhakbar' },
    vf_sans_article: { fr: "{n} j’aime portent sur des articles pas encore lus : ouvre « Mes articles » sur Vestiaire.", en: "{n} likes are on items not read yet: open “My items” on Vestiaire.", es: "{n} me gusta son de artículos aún no leídos: abre «Mis artículos» en Vestiaire.", it: "{n} mi piace riguardano articoli non ancora letti: apri «I miei articoli» su Vestiaire.", de: "{n} Likes betreffen noch nicht gelesene Artikel: öffne „Meine Artikel“ auf Vestiaire." },
    vf_vide: { fr: "Personne n’a encore aimé tes articles (ou la cloche n’a pas été lue) : touche « Relire la cloche ».", en: "Nobody has liked your items yet (or notifications were not read): tap “Re-read notifications”.", es: "Nadie ha dado me gusta a tus artículos todavía (o no se leyeron las notificaciones): toca «Releer notificaciones».", it: "Nessuno ha ancora messo mi piace ai tuoi articoli (o le notifiche non sono state lette): tocca «Rileggi le notifiche».", de: "Noch niemand mag deine Artikel (oder die Mitteilungen wurden nicht gelesen): tippe auf „Mitteilungen neu lesen“." },
    vf_defaut: { fr: 'Bonjour {pseudo}, merci d’avoir aimé {article} ! Il est toujours disponible, je reste là si tu as une question.', en: 'Hi {pseudo}, thanks for liking {article}! It is still available, let me know if you have any question.', es: '¡Hola {pseudo}, gracias por tu me gusta en {article}! Sigue disponible, aquí estoy si tienes alguna pregunta.', it: 'Ciao {pseudo}, grazie per il mi piace su {article}! È ancora disponibile, sono qui se hai domande.', de: 'Hallo {pseudo}, danke für dein Like bei {article}! Es ist noch verfügbar, melde dich gern bei Fragen.' },
    vf_msg_titre: { fr: 'Message proposé', en: 'Suggested message', es: 'Mensaje propuesto', it: 'Messaggio proposto', de: 'Vorgeschlagene Nachricht' },
    vf_msg_autres: { fr: '+ {n} autres versions dans Réglages', en: '+ {n} other versions in Settings', es: '+ {n} versiones más en Ajustes', it: '+ altre {n} versioni in Impostazioni', de: '+ {n} weitere Versionen in Einstellungen' },
    vf_msg_autre_une: { fr: '+ 1 autre version dans Réglages', en: '+ 1 other version in Settings', es: '+ 1 versión más en Ajustes', it: '+ 1 altra versione in Impostazioni', de: '+ 1 weitere Version in Einstellungen' },
    vf_apercu: { fr: 'Pour {qui} :', en: 'To {qui}:', es: 'Para {qui}:', it: 'Per {qui}:', de: 'An {qui}:' },
    vf_relire_articles: { fr: 'Relire mes articles', en: 'Re-read my items', es: 'Releer mis artículos', it: 'Rileggi i miei articoli', de: 'Meine Artikel neu lesen' },
    vf_articles_relus: { fr: '{n} articles relus', en: '{n} items re-read', es: '{n} artículos releídos', it: '{n} articoli riletti', de: '{n} Artikel neu gelesen' },
    vf_vide_articles: { fr: 'Des j’aime attendent : relis tes articles.', en: 'Likes are waiting: re-read your items.', es: 'Hay me gusta esperando: relee tus artículos.', it: 'Ci sono mi piace in attesa: rileggi i tuoi articoli.', de: 'Likes warten: lies deine Artikel neu.' },
    vf_vide_filtre: { fr: "Personne dans ce filtre.", en: "Nobody in this filter.", es: "Nadie en este filtro.", it: "Nessuno in questo filtro.", de: "Niemand in diesem Filter." },
    vf_e_nouveau: { fr: "À contacter", en: "To contact", es: "Por contactar", it: "Da contattare", de: "Zu kontaktieren" },
    vf_e_envoye: { fr: "Message envoyé", en: "Message sent", es: "Mensaje enviado", it: "Messaggio inviato", de: "Nachricht gesendet" },
    vf_e_deja: { fr: "Déjà contacté", en: "Already contacted", es: "Ya contactado", it: "Già contattato", de: "Bereits kontaktiert" },
    vf_e_bloque: { fr: "Conversation bloquée", en: "Conversation blocked", es: "Conversación bloqueada", it: "Conversazione bloccata", de: "Unterhaltung gesperrt" },
    vf_e_incertain: { fr: "À vérifier sur Vestiaire", en: "Check on Vestiaire", es: "Comprobar en Vestiaire", it: "Da verificare su Vestiaire", de: "Auf Vestiaire prüfen" },
    vf_e_pas_en_vente: { fr: "Plus en vente", en: "No longer for sale", es: "Ya no está a la venta", it: "Non più in vendita", de: "Nicht mehr im Verkauf" },
    vf_e_exclu: { fr: "Exclu", en: "Excluded", es: "Excluido", it: "Escluso", de: "Ausgeschlossen" },
    vf_e_exclus_pas_su: { fr: "Exclusions pas lues", en: "Exclusions not read", es: "Exclusiones no leídas", it: "Esclusioni non lette", de: "Ausschlüsse nicht gelesen" },
    vf_e_prix_pas_lu: { fr: "Prix pas lu", en: "Price not read", es: "Precio no leído", it: "Prezzo non letto", de: "Preis nicht gelesen" },
    vf_e_sans_offre: { fr: "Offre impossible", en: "Offer not possible", es: "Oferta imposible", it: "Offerta impossibile", de: "Angebot nicht möglich" },
    vf_e_arret: { fr: "Pas parti", en: "Not sent", es: "No enviado", it: "Non partito", de: "Nicht gesendet" },
    vf_e_encours: { fr: "En cours…", en: "Sending…", es: "Enviando…", it: "In corso…", de: "Wird gesendet…" },
    vf_reg_titre: { fr: "Tes messages aux j’aime", en: "Your messages to likes", es: "Tus mensajes a los me gusta", it: "I tuoi messaggi ai mi piace", de: "Deine Nachrichten an Likes" },
    vf_reg_note: { fr: "Une version est tirée au hasard à chaque envoi. Variables : {pseudo}, {article}, {prix}, {prix_offre}.", en: "A version is picked at random for each message. Variables: {pseudo}, {article}, {prix}, {prix_offre}.", es: "Se elige una versión al azar en cada envío. Variables: {pseudo}, {article}, {prix}, {prix_offre}.", it: "A ogni invio si sceglie una versione a caso. Variabili: {pseudo}, {article}, {prix}, {prix_offre}.", de: "Bei jedem Versand wird zufällig eine Version gewählt. Variablen: {pseudo}, {article}, {prix}, {prix_offre}." },
    vf_version_n: { fr: "Message {n}", en: "Message {n}", es: "Mensaje {n}", it: "Messaggio {n}", de: "Nachricht {n}" },
    vf_retirer: { fr: "Retirer le message {n}", en: "Remove message {n}", es: "Quitar el mensaje {n}", it: "Rimuovi il messaggio {n}", de: "Nachricht {n} entfernen" },
    vf_ajouter: { fr: "Ajouter une version", en: "Add a version", es: "Añadir una versión", it: "Aggiungi una versione", de: "Version hinzufügen" },
    vf_offre: { fr: "Offre (facultative)", en: "Offer (optional)", es: "Oferta (opcional)", it: "Offerta (facoltativa)", de: "Angebot (optional)" },
    vf_offre_note: { fr: "Vide = pas d’offre. En % du prix, remontée au plancher.", en: "Empty = no offer. In % of the price, raised to the floor.", es: "Vacío = sin oferta. En % del precio, subida al mínimo.", it: "Vuoto = nessuna offerta. In % del prezzo, alzata alla soglia.", de: "Leer = kein Angebot. In % vom Preis, auf die Untergrenze angehoben." },
    vf_rythme: { fr: "Rythme", en: "Pace", es: "Ritmo", it: "Ritmo", de: "Tempo" },
    vf_rythme_normal: { fr: "20 à 60 s au hasard", en: "20 to 60 s at random", es: "20 a 60 s al azar", it: "da 20 a 60 s a caso", de: "20 bis 60 s zufällig" },
    vf_rythme_prudent: { fr: "Plus prudent : 2 à 4 min", en: "More careful: 2 to 4 min", es: "Más prudente: 2 a 4 min", it: "Più prudente: da 2 a 4 min", de: "Vorsichtiger: 2 bis 4 min" },
    vf_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    vf_enregistre: { fr: "Réglages enregistrés.", en: "Settings saved.", es: "Ajustes guardados.", it: "Impostazioni salvate.", de: "Einstellungen gespeichert." },
    vf_err_vide: { fr: "Un message est vide.", en: "A message is empty.", es: "Un mensaje está vacío.", it: "Un messaggio è vuoto.", de: "Eine Nachricht ist leer." },
    vf_err_long: { fr: "Un message dépasse 1 000 caractères.", en: "A message is over 1,000 characters.", es: "Un mensaje supera los 1000 caracteres.", it: "Un messaggio supera i 1000 caratteri.", de: "Eine Nachricht hat mehr als 1.000 Zeichen." },
    vf_err_variable: { fr: "Une variable n’est pas connue (permises : {pseudo}, {article}, {prix}, {prix_offre}).", en: "A variable is unknown (allowed: {pseudo}, {article}, {prix}, {prix_offre}).", es: "Una variable no es conocida (permitidas: {pseudo}, {article}, {prix}, {prix_offre}).", it: "Una variabile non è conosciuta (consentite: {pseudo}, {article}, {prix}, {prix_offre}).", de: "Eine Variable ist unbekannt (erlaubt: {pseudo}, {article}, {prix}, {prix_offre})." },
    vf_err_accolade: { fr: "Une accolade est seule : écris la variable en entier.", en: "A brace is on its own: write the whole variable.", es: "Hay una llave suelta: escribe la variable completa.", it: "C’è una graffa sola: scrivi la variabile per intero.", de: "Eine Klammer steht allein: schreib die ganze Variable." },
    vf_err_offre: { fr: "Un message annonce une offre : règle le % de l’offre, ou retire l’annonce.", en: "A message announces an offer: set the offer %, or remove the mention.", es: "Un mensaje anuncia una oferta: ajusta el % de la oferta o quita la mención.", it: "Un messaggio annuncia un’offerta: imposta la % dell’offerta o togli l’annuncio.", de: "Eine Nachricht kündigt ein Angebot an: stell den Angebots-% ein oder entferne den Hinweis." },
    vf_coche1: { fr: "1 personne choisie", en: "1 person selected", es: "1 persona elegida", it: "1 persona scelta", de: "1 Person ausgewählt" },
    vf_coches: { fr: "{n} personnes choisies", en: "{n} people selected", es: "{n} personas elegidas", it: "{n} persone scelte", de: "{n} Personen ausgewählt" },
    vf_bas_note: { fr: "15 par heure au plus sur ce compte ; la suite attend.", en: "15 per hour at most on this account; the rest waits.", es: "15 por hora como máximo en esta cuenta; el resto espera.", it: "Al massimo 15 all’ora su questo account; il resto attende.", de: "Höchstens 15 pro Stunde auf diesem Konto; der Rest wartet." },
    vf_envoyer1: { fr: "Envoyer à 1 personne", en: "Send to 1 person", es: "Enviar a 1 persona", it: "Invia a 1 persona", de: "An 1 Person senden" },
    vf_envoyer: { fr: "Envoyer à {n} personnes", en: "Send to {n} people", es: "Enviar a {n} personas", it: "Invia a {n} persone", de: "An {n} Personen senden" },
    vf_conf_q1: { fr: "Écrire à 1 personne qui a aimé ton article ?", en: "Write to 1 person who liked your item?", es: "¿Escribir a 1 persona a la que le gustó tu artículo?", it: "Scrivere a 1 persona a cui è piaciuto il tuo articolo?", de: "1 Person schreiben, der dein Artikel gefällt?" },
    vf_conf_q: { fr: "Écrire à {n} personnes qui ont aimé tes articles ?", en: "Write to {n} people who liked your items?", es: "¿Escribir a {n} personas a las que les gustaron tus artículos?", it: "Scrivere a {n} persone a cui sono piaciuti i tuoi articoli?", de: "{n} Personen schreiben, denen deine Artikel gefallen?" },
    vf_conf_detail: { fr: "Un message au hasard parmi tes {v} versions, une personne à la fois ({r}). Tu peux tout arrêter à tout moment.", en: "One message at random from your {v} versions, one person at a time ({r}). You can stop everything at any time.", es: "Un mensaje al azar entre tus {v} versiones, una persona cada vez ({r}). Puedes detener todo en cualquier momento.", it: "Un messaggio a caso tra le tue {v} versioni, una persona alla volta ({r}). Puoi fermare tutto in qualsiasi momento.", de: "Eine zufällige Nachricht aus deinen {v} Versionen, eine Person nach der anderen ({r}). Du kannst jederzeit alles stoppen." },
    vf_confirmer: { fr: "Confirmer l’envoi", en: "Confirm sending", es: "Confirmar el envío", it: "Conferma l’invio", de: "Versand bestätigen" },
    vf_env_encours: { fr: "Envoi en cours : {f} envoyés, {s} sautés, sur {n}.", en: "Sending: {f} sent, {s} skipped, out of {n}.", es: "Enviando: {f} enviados, {s} omitidos, de {n}.", it: "Invio in corso: {f} inviati, {s} saltati, su {n}.", de: "Versand läuft: {f} gesendet, {s} übersprungen, von {n}." },
    vf_env_fini: { fr: "Envoi terminé : {f} envoyés, {s} sautés, sur {n}.", en: "Sending finished: {f} sent, {s} skipped, out of {n}.", es: "Envío terminado: {f} enviados, {s} omitidos, de {n}.", it: "Invio terminato: {f} inviati, {s} saltati, su {n}.", de: "Versand beendet: {f} gesendet, {s} übersprungen, von {n}." },
    vf_env_arrete: { fr: "Envoi arrêté : {f} envoyés, {s} sautés, sur {n}.", en: "Sending stopped: {f} sent, {s} skipped, out of {n}.", es: "Envío detenido: {f} enviados, {s} omitidos, de {n}.", it: "Invio fermato: {f} inviati, {s} saltati, su {n}.", de: "Versand gestoppt: {f} gesendet, {s} übersprungen, von {n}." },
    vf_env_arrete_court: { fr: "Envoi arrêté · {f} envoyé sur {n}", en: "Sending stopped · {f} sent of {n}", es: "Envío detenido · {f} enviado de {n}", it: "Invio fermato · {f} inviato su {n}", de: "Versand gestoppt · {f} von {n} gesendet" },
    vf_env_arrete_courts: { fr: "Envoi arrêté · {f} envoyés sur {n}", en: "Sending stopped · {f} sent of {n}", es: "Envío detenido · {f} enviados de {n}", it: "Invio fermato · {f} inviati su {n}", de: "Versand gestoppt · {f} von {n} gesendet" },
    vf_recharger: { fr: "Recharger la page", en: "Reload the page", es: "Recargar la página", it: "Ricarica la pagina", de: "Seite neu laden" },
    vf_court_refus: { fr: "Vestiaire a refusé", en: "Vestiaire refused", es: "Vestiaire lo rechazó", it: "Vestiaire ha rifiutato", de: "Vestiaire hat abgelehnt" },
    vf_court_canal: { fr: "Conversation refusée · ouvre ce j’aime dans la cloche", en: "Chat refused · open this like in the bell", es: "Chat rechazado · abre este me gusta en la campana", it: "Chat rifiutata · apri questo mi piace nella campanella", de: "Chat abgelehnt · öffne dieses Like in der Glocke" },
    vf_court_jeton: { fr: "Clé refusée · recharge la page Vestiaire", en: "Key refused · reload the Vestiaire page", es: "Clave rechazada · recarga la página de Vestiaire", it: "Chiave rifiutata · ricarica la pagina Vestiaire", de: "Schlüssel abgelehnt · lade die Vestiaire-Seite neu" },
    vf_court_messagerie: { fr: "Messagerie refusée · ouvre tes messages Vestiaire", en: "Inbox refused · open your Vestiaire messages", es: "Mensajería rechazada · abre tus mensajes de Vestiaire", it: "Messaggi rifiutati · apri i tuoi messaggi Vestiaire", de: "Postfach abgelehnt · öffne deine Vestiaire-Nachrichten" },
    vf_court_message: { fr: "Message refusé · regarde la conversation", en: "Message refused · check the chat", es: "Mensaje rechazado · mira la conversación", it: "Messaggio rifiutato · guarda la chat", de: "Nachricht abgelehnt · sieh dir den Chat an" },
    vf_court_offre: { fr: "Offre refusée · regarde la conversation", en: "Offer refused · check the chat", es: "Oferta rechazada · mira la conversación", it: "Offerta rifiutata · guarda la chat", de: "Angebot abgelehnt · sieh dir den Chat an" },
    vf_pseudo_non_lu: { fr: "Pseudo non lu", en: "Username not read", es: "Alias no leído", it: "Nome utente non letto", de: "Name nicht gelesen" },
    sa_vcf_titre: { fr: "Vestiaire · dernier refus (j’aime)", en: "Vestiaire · last refusal (likes)", es: "Vestiaire · último rechazo (me gusta)", it: "Vestiaire · ultimo rifiuto (mi piace)", de: "Vestiaire · letzte Ablehnung (Likes)" },
    sa_vcf_etape: { fr: "Étape", en: "Step", es: "Paso", it: "Passaggio", de: "Schritt" },
    sa_vcf_adresse: { fr: "Adresse", en: "Endpoint", es: "Dirección", it: "Indirizzo", de: "Adresse" },
    sa_vcf_http: { fr: "Code HTTP", en: "HTTP code", es: "Código HTTP", it: "Codice HTTP", de: "HTTP-Code" },
    sa_vcf_code: { fr: "Code d’erreur", en: "Error code", es: "Código de error", it: "Codice di errore", de: "Fehlercode" },
    sa_vcf_motif: { fr: "Motif", en: "Reason", es: "Motivo", it: "Motivo", de: "Grund" },
    sa_vcf_suite: { fr: "Étapes faites", en: "Steps done", es: "Pasos hechos", it: "Passaggi fatti", de: "Erledigte Schritte" },
    sa_vcf_quand: { fr: "Quand", en: "When", es: "Cuándo", it: "Quando", de: "Wann" },
    sa_vcf_note: { fr: "Aucune donnée personnelle : à envoyer tel quel si l’envoi échoue encore.", en: "No personal data: send it as is if sending fails again.", es: "Ningún dato personal: envíalo tal cual si el envío vuelve a fallar.", it: "Nessun dato personale: invialo così se l’invio fallisce di nuovo.", de: "Keine persönlichen Daten: so weitergeben, falls das Senden erneut scheitert." },
    vf_env_prochain: { fr: "Prochain dans {s} s.", en: "Next in {s} s.", es: "Siguiente en {s} s.", it: "Prossimo tra {s} s.", de: "Nächste in {s} s." },
    li_exclu: { fr: 'dans ta liste d’exclusion : jamais écrit', en: 'in your exclusion list: never written to', es: 'en tu lista de exclusión: nunca se le escribe', it: 'nella tua lista di esclusione: mai scritto', de: 'auf deiner Ausschlussliste: nie angeschrieben' },
    li_exclu_pas_su: { fr: 'pas identifié : ta liste d’exclusion ne peut pas être vérifiée', en: 'not identified: your exclusion list cannot be checked', es: 'no identificado: no se puede comprobar tu lista de exclusión', it: 'non identificato: la tua lista di esclusione non può essere verificata', de: 'nicht erkannt: deine Ausschlussliste kann nicht geprüft werden' },
    vc_aimes_note: { fr: 'Les personnes qui ont aimé tes articles (Vestiaire les annonce dans ses notifications). Pour leur écrire : ouvre SA conversation, puis écris-lui dans Messages — une personne à la fois, rien ne part tout seul.', en: 'People who liked your items (Vestiaire shows them in its notifications). To write to them: open THEIR conversation, then write in Messages — one person at a time, nothing is sent on its own.', es: 'Las personas a las que les gustaron tus artículos (Vestiaire las anuncia en sus notificaciones). Para escribirles: abre SU conversación y luego escribe en Mensajes — una persona cada vez, nada se envía solo.', it: 'Le persone a cui sono piaciuti i tuoi articoli (Vestiaire le annuncia nelle notifiche). Per scrivere: apri la SUA conversazione, poi scrivi in Messaggi — una persona alla volta, nulla parte da solo.', de: 'Personen, denen deine Artikel gefallen (Vestiaire zeigt sie in seinen Mitteilungen). Zum Schreiben: öffne IHRE Unterhaltung und schreib dann in Nachrichten — eine Person nach der anderen, nichts geht von allein raus.' },
    vc_pas_appris: { fr: 'Avant le premier envoi depuis VRM : réponds UNE fois toi-même à un message sur Vestiaire, dans ce Chrome (VRM retient le champ et le bouton, jamais ton texte).', en: 'Before the first send from VRM: reply ONCE yourself to a message on Vestiaire, in this Chrome (VRM remembers the box and the button, never your text).', es: 'Antes del primer envío desde VRM: responde UNA vez tú mismo a un mensaje en Vestiaire, en este Chrome (VRM recuerda el campo y el botón, nunca tu texto).', it: 'Prima del primo invio da VRM: rispondi UNA volta tu stesso a un messaggio su Vestiaire, in questo Chrome (VRM ricorda il campo e il pulsante, mai il tuo testo).', de: 'Vor dem ersten Senden aus VRM: antworte EINMAL selbst auf eine Nachricht auf Vestiaire, in diesem Chrome (VRM merkt sich Feld und Knopf, nie deinen Text).' },
    vc_aimes_aucun: { fr: 'Personne n’a encore été vu : ouvre tes notifications sur Vestiaire dans ce Chrome.', en: 'Nobody seen yet: open your notifications on Vestiaire in this Chrome.', es: 'Aún no se ha visto a nadie: abre tus notificaciones en Vestiaire en este Chrome.', it: 'Nessuno visto finora: apri le notifiche su Vestiaire in questo Chrome.', de: 'Noch niemand gesehen: öffne deine Mitteilungen auf Vestiaire in diesem Chrome.' },
    vc_aimes_sans_article: { fr: 'Des personnes ont aimé des articles pas encore lus : ouvre « Mes articles » sur Vestiaire (VRM doit savoir à quel compte ils sont).', en: 'People liked items not read yet: open “My items” on Vestiaire (VRM must know which account they belong to).', es: 'Hay personas a las que les gustaron artículos aún no leídos: abre «Mis artículos» en Vestiaire (VRM debe saber de qué cuenta son).', it: 'Ad alcune persone sono piaciuti articoli non ancora letti: apri «I miei articoli» su Vestiaire (VRM deve sapere di quale account sono).', de: 'Personen mögen Artikel, die noch nicht gelesen wurden: öffne „Meine Artikel“ auf Vestiaire (VRM muss wissen, zu welchem Konto sie gehören).' },
    vc_aimes_n: { fr: '{n} personne(s) · {e} déjà écrite(s) depuis VRM', en: '{n} person(s) · {e} already written to from VRM', es: '{n} persona(s) · {e} ya escrita(s) desde VRM', it: '{n} persona/e · {e} già contattata/e da VRM', de: '{n} Person(en) · {e} schon aus VRM angeschrieben' },
    vc_aime_ecrire: { fr: 'Personne {n} : ouvrir', en: 'Person {n}: open', es: 'Persona {n}: abrir', it: 'Persona {n}: apri', de: 'Person {n}: öffnen' },
    vc_aime_ecrit: { fr: 'Personne {n} : déjà écrit', en: 'Person {n}: already written', es: 'Persona {n}: ya escrito', it: 'Persona {n}: già scritto', de: 'Person {n}: schon geschrieben' },
    m_ouvrir_site: { fr: 'Ouvrir sur le site', en: 'Open on the site', es: 'Abrir en el sitio', it: 'Apri sul sito', de: 'Auf der Website öffnen' },
    m_repondre: { fr: 'Répondre sur Vinted', en: 'Reply on Vinted', es: 'Responder en Vinted', it: 'Rispondi su Vinted', de: 'Auf Vinted antworten' },
    m8_ton_offre: { fr: 'Ton offre', en: 'Your offer', es: 'Tu oferta', it: 'La tua offerta', de: 'Dein Angebot' },
    m8_son_offre: { fr: 'Offre reçue', en: 'Offer received', es: 'Oferta recibida', it: 'Offerta ricevuta', de: 'Angebot erhalten' },
    m_non_lu: { fr: 'non lu', en: 'unread', es: 'no leído', it: 'non letto', de: 'ungelesen' },
    m_chercher: { fr: 'Rechercher une conversation', en: 'Search a conversation', es: 'Buscar una conversación', it: 'Cerca una conversazione', de: 'Unterhaltung suchen' },
    m_filtre_nonlus: { fr: 'Non lus · {n}', en: 'Unread · {n}', es: 'Sin leer · {n}', it: 'Non letti · {n}', de: 'Ungelesen · {n}' },
    m_choisir: { fr: 'Choisis une conversation', en: 'Choose a conversation', es: 'Elige una conversación', it: 'Scegli una conversazione', de: 'Wähle eine Unterhaltung' },
    m_choisir_note: { fr: 'Touche une conversation pour la lire ici.', en: 'Tap a conversation to read it here.', es: 'Toca una conversación para leerla aquí.', it: 'Tocca una conversazione per leggerla qui.', de: 'Tippe auf eine Unterhaltung, um sie zu lesen.' },
    m_aucun_filtre: { fr: 'Aucune conversation ne correspond.', en: 'No conversation matches.', es: 'Ninguna conversación coincide.', it: 'Nessuna conversazione corrisponde.', de: 'Keine Unterhaltung passt.' },
    e9_taux: { fr: "Réduction sur chaque article", en: "Discount on each item", es: "Descuento en cada artículo", it: "Sconto su ogni articolo", de: "Rabatt auf jeden Artikel" },
    e9_autre: { fr: "Autre", en: "Other", es: "Otro", it: "Altro", de: "Andere" },
    e9_autre_aria: { fr: "Autre taux de réduction, en %", en: "Other discount rate, in %", es: "Otro porcentaje de descuento", it: "Altra percentuale di sconto", de: "Anderer Rabatt in %" },
    e9_autre_mode: { fr: "Ton offre est réglée en euros : choisis un taux pour la remplacer, ou laisse-la.", en: "Your offer is set in euros: pick a rate to replace it, or keep it.", es: "Tu oferta está en euros: elige un porcentaje para cambiarla o déjala.", it: "La tua offerta è in euro: scegli una percentuale per sostituirla o lasciala.", de: "Dein Angebot ist in Euro: wähle einen Satz, um es zu ersetzen, oder lass es." },
    e9_sans_taux: { fr: "Aucune offre réglée : choisis un taux pour faire une offre à chacun.", en: "No offer set: pick a rate to make each person an offer.", es: "Sin oferta: elige un porcentaje para hacer una oferta a cada uno.", it: "Nessuna offerta: scegli una percentuale per fare un'offerta a ciascuno.", de: "Kein Angebot: wähle einen Satz, um jedem ein Angebot zu machen." },
    e9_plancher: { fr: "Jamais sous ton prix mini (sinon ta règle) : l’offre est remontée et c’est dit. Ce taux est gardé pour ce compte.", en: "Never below your minimum price (otherwise your rule): the offer is raised and it says so. This rate is kept for this account.", es: "Nunca por debajo de tu precio mínimo (si no, tu regla): la oferta se sube y se indica. Este porcentaje se guarda para esta cuenta.", it: "Mai sotto il tuo prezzo minimo (altrimenti la tua regola): l'offerta viene alzata e viene detto. Questa percentuale resta per questo account.", de: "Nie unter deinem Mindestpreis (sonst deine Regel): das Angebot wird angehoben und es wird gesagt. Dieser Satz bleibt für dieses Konto." },
    e9_message: { fr: "Message · ce que recevra {qui}", en: "Message · what {qui} will receive", es: "Mensaje · lo que recibirá {qui}", it: "Messaggio · cosa riceverà {qui}", de: "Nachricht · was {qui} erhält" },
    e9_modifie: { fr: "modifié pour cet envoi", en: "changed for this send", es: "cambiado para este envío", it: "modificato per questo invio", de: "für diesen Versand geändert" },
    e9_charge: { fr: "Préparation du message…", en: "Preparing the message…", es: "Preparando el mensaje…", it: "Preparazione del messaggio…", de: "Nachricht wird vorbereitet…" },
    e9_msg_variable: { fr: "Ton message demande une information que VRM ne connaît pas pour ce favori : modifie-le pour cet envoi.", en: "Your message needs information VRM doesn't have for this favourite: change it for this send.", es: "Tu mensaje pide un dato que VRM no conoce para este favorito: cámbialo para este envío.", it: "Il tuo messaggio chiede un'informazione che VRM non conosce per questo preferito: modificalo per questo invio.", de: "Deine Nachricht braucht eine Angabe, die VRM für diesen Favoriten nicht kennt: ändere sie für diesen Versand." },
    e9_msg_aucun: { fr: "Aucun message écrit pour ce compte : écris-en un (« Modifier pour cet envoi »).", en: "No message written for this account: write one (“Change for this send”).", es: "Ningún mensaje para esta cuenta: escribe uno («Cambiar para este envío»).", it: "Nessun messaggio per questo account: scrivine uno («Modifica per questo invio»).", de: "Keine Nachricht für dieses Konto: schreib eine („Für diesen Versand ändern“)." },
    e9_msg_refuse: { fr: "Ce message serait refusé par Vinted : modifie-le pour cet envoi.", en: "Vinted would refuse this message: change it for this send.", es: "Vinted rechazaría este mensaje: cámbialo para este envío.", it: "Vinted rifiuterebbe questo messaggio: modificalo per questo invio.", de: "Vinted würde diese Nachricht ablehnen: ändere sie für diesen Versand." },
    e9_modele: { fr: "Le message de cet envoi", en: "The message for this send", es: "El mensaje de este envío", it: "Il messaggio di questo invio", de: "Die Nachricht für diesen Versand" },
    e9_vars: { fr: "{prénom}, {article} et {prix} sont remplacés pour chaque personne.", en: "{prénom}, {article} and {prix} are filled in for each person.", es: "{prénom}, {article} y {prix} se rellenan para cada persona.", it: "{prénom}, {article} e {prix} vengono compilati per ogni persona.", de: "{prénom}, {article} und {prix} werden für jede Person ausgefüllt." },
    e9_garder: { fr: "Enregistrer comme modèle", en: "Save as template", es: "Guardar como plantilla", it: "Salva come modello", de: "Als Vorlage speichern" },
    e9_mes_messages: { fr: "Revenir à mes messages", en: "Back to my messages", es: "Volver a mis mensajes", it: "Torna ai miei messaggi", de: "Zurück zu meinen Nachrichten" },
    e9_modifier: { fr: "Modifier pour cet envoi", en: "Change for this send", es: "Cambiar para este envío", it: "Modifica per questo invio", de: "Für diesen Versand ändern" },
    e9_garde_ok: { fr: "Enregistré dans tes messages.", en: "Saved to your messages.", es: "Guardado en tus mensajes.", it: "Salvato nei tuoi messaggi.", de: "In deinen Nachrichten gespeichert." },
    e9_a_lenvoi: { fr: "Offre calculée à l’envoi (jamais sous ton plancher)", en: "Offer worked out when sending (never below your floor)", es: "Oferta calculada al enviar (nunca bajo tu mínimo)", it: "Offerta calcolata all'invio (mai sotto il tuo minimo)", de: "Angebot wird beim Senden berechnet (nie unter deiner Untergrenze)" },
    e9_calcul: { fr: "Calcul de l’offre…", en: "Working out the offer…", es: "Calculando la oferta…", it: "Calcolo dell'offerta…", de: "Angebot wird berechnet…" },
    e9_sans_plancher: { fr: "Pas d’offre : ton plancher atteint le prix.", en: "No offer: your floor reaches the price.", es: "Sin oferta: tu mínimo alcanza el precio.", it: "Nessuna offerta: il tuo minimo raggiunge il prezzo.", de: "Kein Angebot: deine Untergrenze erreicht den Preis." },
    e9_sans_prix: { fr: "Pas d’offre : prix de l’annonce pas lu.", en: "No offer: listing price not read.", es: "Sin oferta: precio del anuncio no leído.", it: "Nessuna offerta: prezzo dell'annuncio non letto.", de: "Kein Angebot: Preis der Anzeige nicht gelesen." },
    e9_remontee_mini: { fr: "Remontée à ton prix mini : {p} (au lieu de {b})", en: "Raised to your minimum price: {p} (instead of {b})", es: "Subida a tu precio mínimo: {p} (en vez de {b})", it: "Alzata al tuo prezzo minimo: {p} (invece di {b})", de: "Auf deinen Mindestpreis angehoben: {p} (statt {b})" },
    e9_remontee_achat: { fr: "Remontée à ta règle : {p} (au lieu de {b})", en: "Raised to your rule: {p} (instead of {b})", es: "Subida a tu regla: {p} (en vez de {b})", it: "Alzata alla tua regola: {p} (invece di {b})", de: "Auf deine Regel angehoben: {p} (statt {b})" },
    v9_filtres: { fr: "Filtrer les commandes", en: "Filter orders", es: "Filtrar pedidos", it: "Filtra gli ordini", de: "Bestellungen filtern" },
    v9_f_tous: { fr: "Toutes", en: "All", es: "Todos", it: "Tutti", de: "Alle" },
    v9_f_sans_bord: { fr: "Sans bordereau", en: "No label", es: "Sin etiqueta", it: "Senza etichetta", de: "Ohne Etikett" },
    v9_f_bord_pret: { fr: "Bordereau prêt", en: "Label ready", es: "Etiqueta lista", it: "Etichetta pronta", de: "Etikett bereit" },
    v9_f_en_route: { fr: "En route", en: "On the way", es: "En camino", it: "In viaggio", de: "Unterwegs" },
    cmd_payee: { fr: "Payée", en: "Paid", es: "Pagado", it: "Pagato", de: "Bezahlt" },
    cmd_bordereau_a_creer: { fr: "Bordereau à créer", en: "Label to create", es: "Etiqueta por crear", it: "Etichetta da creare", de: "Etikett erstellen" },
    cmd_bordereau_pret: { fr: "Bordereau prêt", en: "Label ready", es: "Etiqueta lista", it: "Etichetta pronta", de: "Etikett bereit" },
    cmd_deposee: { fr: "Déposée", en: "Dropped off", es: "Entregado", it: "Consegnato", de: "Abgegeben" },
    cmd_en_route: { fr: "En route", en: "On the way", es: "En camino", it: "In viaggio", de: "Unterwegs" },
    cmd_point_relais: { fr: "Au point relais", en: "At pickup point", es: "En punto de recogida", it: "Al punto di ritiro", de: "Am Abholpunkt" },
    cmd_livree: { fr: "Livrée", en: "Delivered", es: "Entregado", it: "Consegnata", de: "Zugestellt" },
    cmd_finalisee: { fr: "Finalisée", en: "Completed", es: "Finalizado", it: "Completata", de: "Abgeschlossen" },
    cmd_annulee: { fr: "Annulée", en: "Cancelled", es: "Cancelado", it: "Annullata", de: "Storniert" },
    cmd_retour: { fr: "Retour", en: "Return", es: "Devolución", it: "Reso", de: "Rücksendung" },
    cmd_litige: { fr: "Litige", en: "Dispute", es: "Disputa", it: "Controversia", de: "Streitfall" },
    cmd_a_verifier: { fr: "À vérifier", en: "To check", es: "Por verificar", it: "Da verificare", de: "Zu prüfen" },
    cmd_pq_paiement: { fr: "Bordereau pas prêt", en: "Label not ready", es: "Etiqueta no lista", it: "Etichetta non pronta", de: "Etikett fehlt noch" },
    cmd_pq_terminee: { fr: "Commande finie", en: "Order done", es: "Pedido terminado", it: "Ordine concluso", de: "Bestellung fertig" },
    cmd_pq_annulee: { fr: "Annulée", en: "Cancelled", es: "Cancelado", it: "Annullato", de: "Storniert" },
    cmd_pq_retour: { fr: "En retour", en: "Returning", es: "En devolución", it: "In reso", de: "Rücksendung" },
    cmd_pq_litige: { fr: "Litige ouvert", en: "Open dispute", es: "Disputa abierta", it: "Controversia aperta", de: "Streitfall offen" },
    cmd_pq_a_verifier: { fr: "État inconnu", en: "Unknown status", es: "Estado desconocido", it: "Stato ignoto", de: "Status unbekannt" },
    cmd_pq_deja_parti: { fr: "Déjà parti", en: "Already sent", es: "Ya enviado", it: "Già partito", de: "Schon unterwegs" },
    cmd_pq_pas_de_bordereau: { fr: "Pas de bordereau", en: "No label", es: "Sin etiqueta", it: "Nessuna etichetta", de: "Kein Etikett" },
    cmd_pq_deja_pret: { fr: "Déjà prêt", en: "Already ready", es: "Ya listo", it: "Già pronto", de: "Schon bereit" },
    v9_f_problemes: { fr: "À vérifier", en: "To check", es: "Por verificar", it: "Da verificare", de: "Zu prüfen" },
    v9_f_terminees: { fr: "Terminées", en: "Finished", es: "Terminados", it: "Concluse", de: "Abgeschlossen" },
    v9_tout: { fr: "Tout sélectionner (commandes montrées)", en: "Select all (orders shown)", es: "Seleccionar todo (pedidos mostrados)", it: "Seleziona tutto (ordini mostrati)", de: "Alle auswählen (angezeigte Bestellungen)" },
    v9_choisir: { fr: "Choisir la commande {t}", en: "Select order {t}", es: "Elegir el pedido {t}", it: "Scegli l'ordine {t}", de: "Bestellung {t} wählen" },
    v9_sel1: { fr: "1 commande choisie", en: "1 order selected", es: "1 pedido elegido", it: "1 ordine scelto", de: "1 Bestellung gewählt" },
    v9_sel: { fr: "{n} commandes choisies", en: "{n} orders selected", es: "{n} pedidos elegidos", it: "{n} ordini scelti", de: "{n} Bestellungen gewählt" },
    v9_sans1: { fr: "1 sans bordereau : elle ne sera pas imprimée", en: "1 without a label: it won't be printed", es: "1 sin etiqueta: no se imprimirá", it: "1 senza etichetta: non verrà stampata", de: "1 ohne Etikett: wird nicht gedruckt" },
    v9_sans: { fr: "{n} sans bordereau : elles ne seront pas imprimées", en: "{n} without a label: they won't be printed", es: "{n} sin etiqueta: no se imprimirán", it: "{n} senza etichetta: non verranno stampate", de: "{n} ohne Etikett: werden nicht gedruckt" },
    v9_imp: { fr: "Imprimer {n} bordereaux", en: "Print {n} labels", es: "Imprimir {n} etiquetas", it: "Stampa {n} etichette", de: "{n} Etiketten drucken" },
    v9_copier: { fr: "Copier {n} n° de suivi", en: "Copy {n} tracking no.", es: "Copiar {n} n.º de seguimiento", it: "Copia {n} n. di tracciamento", de: "{n} Sendungsnr. kopieren" },
    v9_ouvrir: { fr: "Ouvrir sur Vinted", en: "Open on Vinted", es: "Abrir en Vinted", it: "Apri su Vinted", de: "Auf Vinted öffnen" },
    v9_cmd1: { fr: "Commander le bordereau", en: "Order the label", es: "Pedir la etiqueta", it: "Richiedi l'etichetta", de: "Etikett anfordern" },
    v9_cmd: { fr: "Commander {n} bordereaux", en: "Order {n} labels", es: "Pedir {n} etiquetas", it: "Richiedi {n} etichette", de: "{n} Etiketten anfordern" },
    v9_cmd_conf: { fr: "Demander {n} bordereau(x) à Vinted pour ces ventes ? Vinted les prépare ; VRM ne paie rien.", en: "Ask Vinted for {n} label(s) for these sales? Vinted prepares them; VRM pays nothing.", es: "¿Pedir {n} etiqueta(s) a Vinted para estas ventas? Vinted las prepara; VRM no paga nada.", it: "Chiedere a Vinted {n} etichetta/e per queste vendite? Vinted le prepara; VRM non paga nulla.", de: "{n} Etikett(en) bei Vinted für diese Verkäufe anfordern? Vinted bereitet sie vor; VRM zahlt nichts." },
    v9_cmd_oui: { fr: "Commander", en: "Order", es: "Pedir", it: "Richiedi", de: "Anfordern" },
    v9_non: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    v9_cmd_en_cours: { fr: "Demande des bordereaux à Vinted…", en: "Asking Vinted for the labels…", es: "Pidiendo las etiquetas a Vinted…", it: "Richiesta delle etichette a Vinted…", de: "Etiketten werden bei Vinted angefordert…" },
    v9_cmd_ok: { fr: "{n} demandé(s) : le PDF arrive dans un instant", en: "{n} requested: the PDF arrives shortly", es: "{n} pedida(s): el PDF llega en un momento", it: "{n} richiesta/e: il PDF arriva a breve", de: "{n} angefordert: das PDF kommt gleich" },
    v9_cmd_ko: { fr: "{n} pas demandé(s) : {r}", en: "{n} not requested: {r}", es: "{n} no pedida(s): {r}", it: "{n} non richiesta/e: {r}", de: "{n} nicht angefordert: {r}" },
    v9_copies: { fr: "{n} n° de suivi copiés", en: "{n} tracking no. copied", es: "{n} n.º de seguimiento copiados", it: "{n} n. di tracciamento copiati", de: "{n} Sendungsnr. kopiert" },
    v9_sans_suivi: { fr: "{n} sans n° de suivi", en: "{n} without tracking no.", es: "{n} sin n.º de seguimiento", it: "{n} senza n. di tracciamento", de: "{n} ohne Sendungsnr." },
    v9_copie_ko: { fr: "Copie refusée par le navigateur", en: "The browser refused to copy", es: "El navegador rechazó copiar", it: "Il browser ha rifiutato la copia", de: "Der Browser hat das Kopieren verweigert" },
    v9_ouverts: { fr: "{n} ouverte(s) dans un onglet", en: "{n} opened in a tab", es: "{n} abierta(s) en una pestaña", it: "{n} aperta/e in una scheda", de: "{n} in einem Tab geöffnet" },
    v9_bloques: { fr: "{n} bloquée(s) par le navigateur : autorise les fenêtres pour vinted.fr", en: "{n} blocked by the browser: allow pop-ups for vinted.fr", es: "{n} bloqueada(s) por el navegador: permite ventanas para vinted.fr", it: "{n} bloccata/e dal browser: consenti le finestre per vinted.fr", de: "{n} vom Browser blockiert: erlaube Pop-ups für vinted.fr" },
    // 5.425 — relancer les acheteurs, trier les conversations.
    rr2_ouvrir: { fr: "Règles", en: "Rules", es: "Reglas", it: "Regole", de: "Regeln" },
    rr2_titre: { fr: "Règles des relances", en: "Follow-up rules", es: "Reglas de seguimiento", it: "Regole dei solleciti", de: "Nachfass-Regeln" },
    rr2_note: { fr: "Chaque règle : proposée sur ton toucher, ou automatique si tu l’allumes. Une fois, jamais plus.", en: "Each rule: suggested for your tap, or automatic if you turn it on. Once, never more.", es: "Cada regla: propuesta para tu toque, o automática si la activas. Una vez, nunca más.", it: "Ogni regola: proposta al tuo tocco, o automatica se la attivi. Una volta, mai di più.", de: "Jede Regel: auf deinen Tipp vorgeschlagen oder automatisch, wenn du sie einschaltest. Einmal, nie öfter." },
    rr2_t_offre: { fr: "Offre sans achat", en: "Offer not bought", es: "Oferta sin compra", it: "Offerta senza acquisto", de: "Angebot ohne Kauf" },
    rr2_t_livre: { fr: "Livrée, pas confirmée", en: "Delivered, not confirmed", es: "Entregado, sin confirmar", it: "Consegnato, non confermato", de: "Zugestellt, nicht bestätigt" },
    rr2_t_relais: { fr: "Au point relais, pas retirée", en: "At the pick-up point, not collected", es: "En el punto de recogida, sin recoger", it: "Al punto di ritiro, non ritirato", de: "Im Paketshop, nicht abgeholt" },
    rr2_t_merci: { fr: "Merci après l’argent reçu", en: "Thanks once paid", es: "Gracias tras el pago", it: "Grazie dopo il pagamento", de: "Danke nach Zahlungseingang" },
    rr2_t_avis: { fr: "Évaluer l’acheteur", en: "Review the buyer", es: "Valorar al comprador", it: "Valutare l’acquirente", de: "Käufer bewerten" },
    rr2_t_dispo: { fr: "« Toujours disponible ? »", en: "“Still available?”", es: "«¿Sigue disponible?»", it: "«Ancora disponibile?»", de: "„Noch verfügbar?“" },
    rr2_t_contre: { fr: "Contre-offre aux offres refusées", en: "Counter-offer to declined offers", es: "Contraoferta a ofertas rechazadas", it: "Controfferta alle offerte rifiutate", de: "Gegenangebot auf abgelehnte Angebote" },
    rr2_t_lot: { fr: "Offre lot aux favoris multiples", en: "Bundle offer to multi-favourites", es: "Oferta lote a favoritos múltiples", it: "Offerta lotto ai preferiti multipli", de: "Bündelangebot an Mehrfach-Favoriten" },
    rr2_t_reponses: { fr: "Réponses rapides", en: "Quick replies", es: "Respuestas rápidas", it: "Risposte rapide", de: "Schnellantworten" },
    rr2_t_rappel: { fr: "Rappel avant la date limite d’envoi", en: "Reminder before the shipping deadline", es: "Aviso antes del plazo de envío", it: "Promemoria prima della scadenza di spedizione", de: "Erinnerung vor der Versandfrist" },
    rr2_d_offre: { fr: "Ton offre, ou son offre acceptée, sans achat après le délai.", en: "Your offer, or their accepted offer, not bought after the delay.", es: "Tu oferta, o su oferta aceptada, sin compra tras el plazo.", it: "La tua offerta, o la sua accettata, senza acquisto dopo il ritardo.", de: "Dein Angebot oder sein angenommenes, nach der Frist nicht gekauft." },
    rr2_d_livre: { fr: "Colis livré, commande pas confirmée.", en: "Parcel delivered, order not confirmed.", es: "Paquete entregado, pedido sin confirmar.", it: "Pacco consegnato, ordine non confermato.", de: "Paket zugestellt, Bestellung nicht bestätigt." },
    rr2_d_relais: { fr: "Colis au point relais, pas retiré.", en: "Parcel at the pick-up point, not collected.", es: "Paquete en el punto, sin recoger.", it: "Pacco al punto di ritiro, non ritirato.", de: "Paket im Paketshop, nicht abgeholt." },
    rr2_d_merci: { fr: "Commande finalisée (argent reçu) : un merci poli.", en: "Order completed (money received): a polite thank-you.", es: "Pedido finalizado (dinero recibido): un gracias cortés.", it: "Ordine finalizzato (soldi ricevuti): un grazie cortese.", de: "Bestellung abgeschlossen (Geld erhalten): ein höfliches Danke." },
    rr2_d_avis: { fr: "Commande finalisée : 5 étoiles et ton commentaire.", en: "Order completed: 5 stars and your comment.", es: "Pedido finalizado: 5 estrellas y tu comentario.", it: "Ordine finalizzato: 5 stelle e il tuo commento.", de: "Bestellung abgeschlossen: 5 Sterne und dein Kommentar." },
    rr2_d_dispo: { fr: "Sa question seule, article prouvé en ligne.", en: "Their question alone, item proven online.", es: "Su pregunta sola, artículo comprobado en línea.", it: "Solo la sua domanda, articolo verificato online.", de: "Nur seine Frage, Artikel nachweislich online." },
    rr2_offre_note: { fr: "Relue après le délai : transaction pas payée, article ni vendu ni réservé.", en: "Re-read after the delay: not paid, item neither sold nor reserved.", es: "Releída tras el plazo: sin pagar, artículo ni vendido ni reservado.", it: "Riletta dopo il ritardo: non pagata, articolo né venduto né riservato.", de: "Nach der Frist neu gelesen: nicht bezahlt, Artikel weder verkauft noch reserviert." },
    rr2_merci_facture: { fr: "Si ta facture automatique est partie pour une vente, pas de 2e merci.", en: "If your automatic invoice went out for a sale, no second thank-you.", es: "Si tu factura automática salió para una venta, ningún 2.º gracias.", it: "Se la tua fattura automatica è partita per una vendita, nessun 2° grazie.", de: "Ging deine automatische Rechnung für einen Verkauf raus, kein zweites Danke." },
    rr2_pro_oui: { fr: "Compte pro : automatique pas choisi d’office.", en: "Business account: automatic not pre-selected.", es: "Cuenta pro: automático no preseleccionado.", it: "Account pro: automatico non preselezionato.", de: "Profi-Konto: Automatik nicht vorausgewählt." },
    rr2_pro_non: { fr: "Compte particulier : automatique proposé.", en: "Private account: automatic suggested.", es: "Cuenta particular: automático propuesto.", it: "Account privato: automatico proposto.", de: "Privatkonto: Automatik vorgeschlagen." },
    rr2_pro_passu: { fr: "Pro ou particulier pas su : traité en particulier.", en: "Business or private unknown: treated as private.", es: "Pro o particular desconocido: tratado como particular.", it: "Pro o privato sconosciuto: trattato come privato.", de: "Profi oder privat unbekannt: als privat behandelt." },
    rr2_avis_note: { fr: "Forme apprise de ta propre évaluation, une fois à la main.", en: "Shape learned from your own review, once by hand.", es: "Forma aprendida de tu propia valoración, una vez a mano.", it: "Forma appresa dalla tua valutazione, una volta a mano.", de: "Form aus deiner eigenen Bewertung gelernt, einmal von Hand." },
    rr2_dispo_note: { fr: "Liste fermée de tournures, 5 langues, sans IA.", en: "Closed list of phrasings, 5 languages, no AI.", es: "Lista cerrada de frases, 5 idiomas, sin IA.", it: "Elenco chiuso di frasi, 5 lingue, senza IA.", de: "Geschlossene Liste von Formulierungen, 5 Sprachen, ohne KI." },
    rr2_auto_q: { fr: "Allumer l’automatique pour « {r} » ?", en: "Turn on automatic for “{r}”?", es: "¿Activar el automático para «{r}»?", it: "Attivare l’automatico per «{r}»?", de: "Automatik für „{r}“ einschalten?" },
    rr3_deuxieme: { fr: "Autoriser une 2e relance", en: "Allow a 2nd follow-up", es: "Permitir un 2.º recordatorio", it: "Consenti un 2° sollecito", de: "Zweite Erinnerung erlauben" },
    rr3_auto_sous: { fr: "Sans ton toucher, un à la fois, dans tes limites.", en: "Without your tap, one at a time, within your limits.", es: "Sin tu toque, de uno en uno, dentro de tus límites.", it: "Senza il tuo tocco, uno alla volta, nei tuoi limiti.", de: "Ohne deinen Tipp, einzeln, in deinen Grenzen." },
    rr2_u_j: { fr: "jours", en: "days", es: "días", it: "giorni", de: "Tagen" },
    rr2_u_h: { fr: "heures", en: "hours", es: "horas", it: "ore", de: "Stunden" },
    rr2_u_min: { fr: "minutes", en: "minutes", es: "minutos", it: "minuti", de: "Minuten" },
    rr2_ailleurs: { fr: "Réglées ailleurs", en: "Set elsewhere", es: "Ajustadas en otro lugar", it: "Regolate altrove", de: "Anderswo eingestellt" },
    rr2_a_auto: { fr: "Automatique allumé", en: "Automatic on", es: "Automático activado", it: "Automatico attivo", de: "Automatik an" },
    rr2_a_clic: { fr: "Sur ton toucher", en: "On your tap", es: "Con tu toque", it: "Al tuo tocco", de: "Auf deinen Tipp" },
    rr2_a_rappel: { fr: "Avant la limite lue, une fois · VRM, Réglages, Notifications", en: "Before the read deadline, once · VRM, Settings, Notifications", es: "Antes del plazo leído, una vez · VRM, Ajustes, Notificaciones", it: "Prima della scadenza letta, una volta · VRM, Impostazioni, Notifiche", de: "Vor der gelesenen Frist, einmal · VRM, Einstellungen, Benachrichtigungen" },
    rr2_g_offre: { fr: "Offres sans achat", en: "Offers not bought", es: "Ofertas sin compra", it: "Offerte senza acquisto", de: "Angebote ohne Kauf" },
    rr2_g_merci: { fr: "Merci à envoyer", en: "Thank-yous to send", es: "Gracias por enviar", it: "Grazie da inviare", de: "Dankesnachrichten" },
    rr2_g_avis: { fr: "Évaluations à laisser", en: "Reviews to leave", es: "Valoraciones por dejar", it: "Valutazioni da lasciare", de: "Zu hinterlassende Bewertungen" },
    rr2_g_dispo: { fr: "« Toujours disponible ? »", en: "“Still available?”", es: "«¿Sigue disponible?»", it: "«Ancora disponibile?»", de: "„Noch verfügbar?“" },
    rr2_il_y_a_h: { fr: "il y a {n} h", en: "{n} h ago", es: "hace {n} h", it: "{n} h fa", de: "vor {n} Std." },
    rr2_il_y_a_j: { fr: "il y a {n} j", en: "{n} d ago", es: "hace {n} d", it: "{n} g fa", de: "vor {n} T." },
    rr2_p_offre_vendeur: { fr: "Ton offre à {p}, {a}", en: "Your offer at {p}, {a}", es: "Tu oferta a {p}, {a}", it: "La tua offerta a {p}, {a}", de: "Dein Angebot zu {p}, {a}" },
    rr2_p_offre_acceptee: { fr: "Son offre à {p} acceptée, {a}", en: "Their offer at {p} accepted, {a}", es: "Su oferta a {p} aceptada, {a}", it: "La sua offerta a {p} accettata, {a}", de: "Sein Angebot zu {p} angenommen, {a}" },
    rr2_p_pas_achete: { fr: "pas acheté", en: "not bought", es: "sin comprar", it: "non acquistato", de: "nicht gekauft" },
    rr2_p_finalisee: { fr: "Finalisée {a}", en: "Completed {a}", es: "Finalizado {a}", it: "Finalizzato {a}", de: "Abgeschlossen {a}" },
    rr2_p_facture: { fr: "facture déjà envoyée", en: "invoice already sent", es: "factura ya enviada", it: "fattura già inviata", de: "Rechnung schon gesendet" },
    rr2_p_dispo: { fr: "Sa question, {a}", en: "Their question, {a}", es: "Su pregunta, {a}", it: "La sua domanda, {a}", de: "Seine Frage, {a}" },
    rr2_e_facture: { fr: "Facture partie", en: "Invoice sent", es: "Factura enviada", it: "Fattura inviata", de: "Rechnung gesendet" },
    rr2_e_a: { fr: "À {h}", en: "At {h}", es: "A las {h}", it: "Alle {h}", de: "Um {h}" },
    rr2_e_relire: { fr: "À relire", en: "To re-read", es: "Por releer", it: "Da rileggere", de: "Neu lesen" },
    rr2_e_merci: { fr: "Merci prêt", en: "Thanks ready", es: "Gracias listo", it: "Grazie pronto", de: "Danke bereit" },
    rr2_e_avis: { fr: "Évaluation prête", en: "Review ready", es: "Valoración lista", it: "Valutazione pronta", de: "Bewertung bereit" },
    rr2_e_dispo: { fr: "Réponse prête", en: "Reply ready", es: "Respuesta lista", it: "Risposta pronta", de: "Antwort bereit" },
    rr3_a_relancer: { fr: "{n} à relancer", en: "{n} to follow up", es: "{n} por recordar", it: "{n} da sollecitare", de: "{n} nachzufassen" },
    rr3_e_off: { fr: "Éteinte", en: "Off", es: "Apagada", it: "Spenta", de: "Aus" },
    rr3_e_clic: { fr: "Sur ton toucher · après {d}", en: "On your tap · after {d}", es: "Con tu toque · tras {d}", it: "Al tuo tocco · dopo {d}", de: "Auf deinen Tipp · nach {d}" },
    rr3_e_auto: { fr: "Automatique · après {d}", en: "Automatic · after {d}", es: "Automática · tras {d}", it: "Automatica · dopo {d}", de: "Automatisch · nach {d}" },
    rr3_u_h: { fr: "{n} h", en: "{n} h", es: "{n} h", it: "{n} h", de: "{n} Std." },
    rr3_u_j: { fr: "{n} j", en: "{n} d", es: "{n} d", it: "{n} g", de: "{n} T." },
    rr3_u_min: { fr: "{n} min", en: "{n} min", es: "{n} min", it: "{n} min", de: "{n} Min." },
    rr3_m_off: { fr: "Éteinte", en: "Off", es: "Apagada", it: "Spenta", de: "Aus" },
    rr3_m_clic: { fr: "Sur mon toucher", en: "On my tap", es: "Con mi toque", it: "Al mio tocco", de: "Auf meinen Tipp" },
    rr3_m_auto: { fr: "Automatique", en: "Automatic", es: "Automática", it: "Automatica", de: "Automatisch" },
    rr3_mode: { fr: "Mode", en: "Mode", es: "Modo", it: "Modalità", de: "Modus" },
    rr3_delai: { fr: "Après", en: "After", es: "Tras", it: "Dopo", de: "Nach" },
    rr3_moins: { fr: "Moins", en: "Less", es: "Menos", it: "Meno", de: "Weniger" },
    rr3_plus: { fr: "Plus", en: "More", es: "Más", it: "Più", de: "Mehr" },
    rr3_message: { fr: "Message", en: "Message", es: "Mensaje", it: "Messaggio", de: "Nachricht" },
    rr3_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    rr3_inserer: { fr: "Insérer", en: "Insert", es: "Insertar", it: "Inserisci", de: "Einfügen" },
    rr3_langue: { fr: "Langue", en: "Language", es: "Idioma", it: "Lingua", de: "Sprache" },
    rr3_v_pseudo: { fr: "pseudo", en: "username", es: "usuario", it: "nome utente", de: "Name" },
    rr3_v_article: { fr: "article", en: "item", es: "artículo", it: "articolo", de: "Artikel" },
    rr3_v_point: { fr: "point relais", en: "pick-up point", es: "punto de recogida", it: "punto di ritiro", de: "Abholstelle" },
    rr3_v_date_limite: { fr: "date limite", en: "deadline", es: "fecha límite", it: "scadenza", de: "Frist" },
    rl_filtre: { fr: "À relancer", en: "To follow up", es: "Por recordar", it: "Da sollecitare", de: "Nachfassen" },
    rl_titre_livre: { fr: "Livrées, pas encore confirmées", en: "Delivered, not yet confirmed", es: "Entregados, aún sin confirmar", it: "Consegnati, non ancora confermati", de: "Zugestellt, noch nicht bestätigt" },
    rl_titre_relais: { fr: "Au point relais, pas retirées", en: "At the pick-up point, not collected", es: "En el punto de recogida, sin recoger", it: "Al punto di ritiro, non ritirati", de: "Im Paketshop, nicht abgeholt" },
    rl_note: { fr: "Une relance par commande et par motif, sur ton toucher. Jamais en cas de litige ou de retour.", en: "One reminder per order and reason, when you tap. Never during a dispute or a return.", es: "Un recordatorio por pedido y motivo, cuando tocas. Nunca en caso de disputa o devolución.", it: "Un sollecito per ordine e motivo, al tuo tocco. Mai in caso di controversia o reso.", de: "Eine Erinnerung pro Bestellung und Grund, auf deinen Tipp. Nie bei Streitfall oder Rücksendung." },
    rl_livre_depuis: { fr: "Livrée il y a {n} j · pas encore confirmée", en: "Delivered {n} d ago · not confirmed yet", es: "Entregado hace {n} d · aún sin confirmar", it: "Consegnato {n} g fa · non ancora confermato", de: "Vor {n} T zugestellt · noch nicht bestätigt" },
    rl_livre_depuis_vu: { fr: "Livrée depuis au moins {n} j · pas encore confirmée", en: "Delivered at least {n} d ago · not confirmed yet", es: "Entregado hace al menos {n} d · aún sin confirmar", it: "Consegnato da almeno {n} g · non ancora confermato", de: "Seit mindestens {n} T zugestellt · noch nicht bestätigt" },
    rl_relais_depuis: { fr: "Au point relais depuis {n} j", en: "At the pick-up point for {n} d", es: "En el punto de recogida desde hace {n} d", it: "Al punto di ritiro da {n} g", de: "Seit {n} T im Paketshop" },
    rl_relais_depuis_vu: { fr: "Au point relais depuis au moins {n} j", en: "At the pick-up point for at least {n} d", es: "En el punto de recogida desde hace al menos {n} d", it: "Al punto di ritiro da almeno {n} g", de: "Seit mindestens {n} T im Paketshop" },
    rl_reste: { fr: "il reste {n} j avant le retour", en: "{n} d left before it is sent back", es: "quedan {n} d antes de la devolución", it: "restano {n} g prima del reso", de: "noch {n} T bis zur Rücksendung" },
    rl_reste_estime: { fr: "il reste environ {n} j avant le retour (garde habituelle de {t}, estimée)", en: "about {n} d left before it is sent back ({t}'s usual hold, estimated)", es: "quedan unos {n} d antes de la devolución (plazo habitual de {t}, estimado)", it: "restano circa {n} g prima del reso (giacenza abituale di {t}, stimata)", de: "noch etwa {n} T bis zur Rücksendung (übliche Lagerzeit von {t}, geschätzt)" },
    rl_reste_passe: { fr: "garde sans doute dépassée (estimée)", en: "hold probably over (estimated)", es: "plazo probablemente superado (estimado)", it: "giacenza probabilmente scaduta (stimata)", de: "Lagerzeit wohl abgelaufen (geschätzt)" },
    rl_limite_passu: { fr: "date limite pas sue", en: "deadline not known", es: "fecha límite desconocida", it: "scadenza non nota", de: "Frist nicht bekannt" },
    rl_rang1: { fr: "À relancer", en: "To remind", es: "Por recordar", it: "Da sollecitare", de: "Zu erinnern" },
    rl_rang2: { fr: "2e relance", en: "2nd reminder", es: "2.º recordatorio", it: "2° sollecito", de: "2. Erinnerung" },
    rl_deja: { fr: "Relancée le {d}", en: "Reminded on {d}", es: "Recordado el {d}", it: "Sollecitato il {d}", de: "Erinnert am {d}" },
    rl_deja_deux: { fr: "Relancée 2 fois", en: "Reminded twice", es: "Recordado 2 veces", it: "Sollecitato 2 volte", de: "2-mal erinnert" },
    rl_trop_tot_2: { fr: "Relancée le {d} · 2e possible dans {n} j", en: "Reminded on {d} · 2nd possible in {n} d", es: "Recordado el {d} · 2.º posible en {n} d", it: "Sollecitato il {d} · 2° possibile tra {n} g", de: "Erinnert am {d} · 2. möglich in {n} T" },
    rl_message: { fr: "Message · ce que recevra {qui}", en: "Message · what {qui} will receive", es: "Mensaje · lo que recibirá {qui}", it: "Messaggio · ciò che riceverà {qui}", de: "Nachricht · was {qui} erhält" },
    rl_l_acheteur: { fr: "l’acheteur", en: "the buyer", es: "el comprador", it: "l’acquirente", de: "der Käufer" },
    rl_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    rl_envoyer_un: { fr: "Envoyer la relance", en: "Send the reminder", es: "Enviar el recordatorio", it: "Invia il sollecito", de: "Erinnerung senden" },
    rl_envoyer_n: { fr: "Envoyer {n} relances", en: "Send {n} reminders", es: "Enviar {n} recordatorios", it: "Invia {n} solleciti", de: "{n} Erinnerungen senden" },
    rl_conf: { fr: "{n} message(s) partiront au nom de {compte}, par la page de Vinted, un toutes les {a} à {b} s (au hasard). Une seule relance par commande.", en: "{n} message(s) will be sent as {compte}, through the Vinted page, one every {a} to {b} s (random). One reminder per order.", es: "Se enviarán {n} mensaje(s) como {compte}, desde la página de Vinted, uno cada {a} a {b} s (al azar). Un solo recordatorio por pedido.", it: "Partiranno {n} messaggio/i a nome di {compte}, dalla pagina di Vinted, uno ogni {a}–{b} s (a caso). Un solo sollecito per ordine.", de: "{n} Nachricht(en) gehen als {compte} über die Vinted-Seite raus, eine alle {a} bis {b} s (zufällig). Eine Erinnerung pro Bestellung." },
    rl_oui: { fr: "Oui, envoyer", en: "Yes, send", es: "Sí, enviar", it: "Sì, invia", de: "Ja, senden" },
    rl_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    rl_envoyee: { fr: "Relance envoyée", en: "Reminder sent", es: "Recordatorio enviado", it: "Sollecito inviato", de: "Erinnerung gesendet" },
    rl_en_cours: { fr: "Envoi des relances : {i} sur {n}", en: "Sending reminders: {i} of {n}", es: "Enviando recordatorios: {i} de {n}", it: "Invio dei solleciti: {i} di {n}", de: "Erinnerungen werden gesendet: {i} von {n}" },
    rl_prochain: { fr: "prochaine à {h}", en: "next at {h}", es: "siguiente a las {h}", it: "prossimo alle {h}", de: "nächste um {h}" },
    rl_arrete: { fr: "Envoi arrêté ({r}) : le reste n’est pas parti.", en: "Sending stopped ({r}): the rest was not sent.", es: "Envío detenido ({r}): el resto no se envió.", it: "Invio interrotto ({r}): il resto non è partito.", de: "Senden gestoppt ({r}): der Rest ging nicht raus." },
    rl_fini: { fr: "Envoi terminé : {ok} envoyée(s), {ko} pas partie(s)", en: "Done: {ok} sent, {ko} not sent", es: "Terminado: {ok} enviado(s), {ko} sin enviar", it: "Finito: {ok} inviato/i, {ko} non partito/i", de: "Fertig: {ok} gesendet, {ko} nicht gesendet" },
    rl_litiges: { fr: "{n} commande(s) en litige ou en retour : jamais relancées.", en: "{n} order(s) in dispute or return: never reminded.", es: "{n} pedido(s) en disputa o devolución: nunca se recuerdan.", it: "{n} ordine/i in controversia o reso: mai sollecitati.", de: "{n} Bestellung(en) im Streitfall oder in Rücksendung: nie erinnert." },
    rl_autres: { fr: "{n} autre(s) pas encore à relancer (trop tôt, ou date pas sue).", en: "{n} other(s) not to remind yet (too early, or date not known).", es: "{n} otro(s) aún sin recordar (demasiado pronto o fecha desconocida).", it: "{n} altro/i non ancora da sollecitare (troppo presto o data non nota).", de: "{n} weitere noch nicht zu erinnern (zu früh oder Datum unbekannt)." },
    rl_vide: { fr: "Personne à relancer : tes acheteurs ont confirmé ou retiré leurs colis.", en: "Nobody to remind: your buyers have confirmed or collected their parcels.", es: "Nadie a quien recordar: tus compradores confirmaron o recogieron sus paquetes.", it: "Nessuno da sollecitare: i tuoi acquirenti hanno confermato o ritirato i pacchi.", de: "Niemand zu erinnern: deine Käufer haben bestätigt oder abgeholt." },
    rl_charge: { fr: "Je relis tes commandes…", en: "Reading your orders…", es: "Leyendo tus pedidos…", it: "Rileggo i tuoi ordini…", de: "Ich lese deine Bestellungen…" },
    rl_reglages: { fr: "Réglages des relances", en: "Reminder settings", es: "Ajustes de recordatorios", it: "Impostazioni dei solleciti", de: "Einstellungen der Erinnerungen" },
    rl_seuil_livre: { fr: "Livrée sans confirmation depuis (jours)", en: "Delivered without confirmation for (days)", es: "Entregado sin confirmar desde hace (días)", it: "Consegnato senza conferma da (giorni)", de: "Zugestellt ohne Bestätigung seit (Tagen)" },
    rl_seuil_relais: { fr: "Au point relais sans retrait depuis (jours)", en: "At the pick-up point, not collected for (days)", es: "En el punto de recogida sin recoger desde hace (días)", it: "Al punto di ritiro senza ritiro da (giorni)", de: "Im Paketshop nicht abgeholt seit (Tagen)" },
    rl_deuxieme: { fr: "Autoriser une 2e relance (jamais plus)", en: "Allow a 2nd reminder (never more)", es: "Permitir un 2.º recordatorio (nunca más)", it: "Consenti un 2° sollecito (mai di più)", de: "Eine 2. Erinnerung erlauben (nie mehr)" },
    rl_auto: { fr: "Automatique", en: "Automatic", es: "Automático", it: "Automatico", de: "Automatisch" },
    rl_auto_note: { fr: "Envoie seul les relances dues, une à la fois, au nom du compte de l’onglet, dans tes limites. Éteint par défaut.", en: "Sends due reminders on its own, one at a time, as the tab’s account, within your limits. Off by default.", es: "Envía solo los recordatorios pendientes, de uno en uno, con la cuenta de la pestaña, dentro de tus límites. Apagado por defecto.", it: "Invia da solo i solleciti dovuti, uno alla volta, con l’account della scheda, nei tuoi limiti. Spento di default.", de: "Sendet fällige Erinnerungen selbst, eine nach der anderen, als Konto des Tabs, in deinen Grenzen. Standardmäßig aus." },
    rl_auto_q: { fr: "Allumer les relances automatiques ? Elles partiront sans ton toucher, une à la fois, dans tes limites.", en: "Turn on automatic reminders? They will be sent without your tap, one at a time, within your limits.", es: "¿Activar los recordatorios automáticos? Se enviarán sin que toques, de uno en uno, dentro de tus límites.", it: "Attivare i solleciti automatici? Partiranno senza il tuo tocco, uno alla volta, nei tuoi limiti.", de: "Automatische Erinnerungen einschalten? Sie gehen ohne deinen Tipp raus, eine nach der anderen, in deinen Grenzen." },
    rl_allumer: { fr: "Oui, allumer", en: "Yes, turn on", es: "Sí, activar", it: "Sì, attiva", de: "Ja, einschalten" },
    rl_modeles: { fr: "Tes messages", en: "Your messages", es: "Tus mensajes", it: "I tuoi messaggi", de: "Deine Nachrichten" },
    rl_modeles_note: { fr: "Une version par ligne, tirée au hasard. Variables : {pseudo} {article} {point} {date_limite}. Vide = les messages proposés.", en: "One version per line, picked at random. Variables: {pseudo} {article} {point} {date_limite}. Empty = suggested messages.", es: "Una versión por línea, elegida al azar. Variables: {pseudo} {article} {point} {date_limite}. Vacío = mensajes propuestos.", it: "Una versione per riga, scelta a caso. Variabili: {pseudo} {article} {point} {date_limite}. Vuoto = messaggi proposti.", de: "Eine Version pro Zeile, zufällig gewählt. Variablen: {pseudo} {article} {point} {date_limite}. Leer = vorgeschlagene Nachrichten." },
    rl_m_livre: { fr: "Livrée, pas confirmée", en: "Delivered, not confirmed", es: "Entregado, sin confirmar", it: "Consegnato, non confermato", de: "Zugestellt, nicht bestätigt" },
    rl_m_relais: { fr: "Au point relais", en: "At the pick-up point", es: "En el punto de recogida", it: "Al punto di ritiro", de: "Im Paketshop" },
    rl_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    rl_enregistre: { fr: "Réglages enregistrés", en: "Settings saved", es: "Ajustes guardados", it: "Impostazioni salvate", de: "Einstellungen gespeichert" },
    rl_fermer: { fr: "Fermer", en: "Close", es: "Cerrar", it: "Chiudi", de: "Schließen" },
    rl_langue_conv: { fr: "Langue de la conversation : {l}", en: "Conversation language: {l}", es: "Idioma de la conversación: {l}", it: "Lingua della conversazione: {l}", de: "Sprache der Unterhaltung: {l}" },
    rl_choisir: { fr: "Choisir {t}", en: "Select {t}", es: "Elegir {t}", it: "Scegli {t}", de: "{t} wählen" },
    rl_sel: { fr: "{n} choisie(s)", en: "{n} selected", es: "{n} elegido(s)", it: "{n} scelto/i", de: "{n} gewählt" },
    rl_lg_fr: { fr: "Français", en: "French", es: "Francés", it: "Francese", de: "Französisch" },
    rl_lg_en: { fr: "Anglais", en: "English", es: "Inglés", it: "Inglese", de: "Englisch" },
    rl_lg_es: { fr: "Espagnol", en: "Spanish", es: "Español", it: "Spagnolo", de: "Spanisch" },
    rl_lg_it: { fr: "Italien", en: "Italian", es: "Italiano", it: "Italiano", de: "Italienisch" },
    rl_lg_de: { fr: "Allemand", en: "German", es: "Alemán", it: "Tedesco", de: "Deutsch" },
    tc_groupes: { fr: "Trier les conversations", en: "Sort conversations", es: "Ordenar conversaciones", it: "Ordina le conversazioni", de: "Unterhaltungen sortieren" },
    tc_tout: { fr: "Toutes", en: "All", es: "Todas", it: "Tutte", de: "Alle" },
    tc_g_repondre: { fr: "À répondre", en: "To answer", es: "Por responder", it: "Da rispondere", de: "Zu beantworten" },
    msg6_offres: { fr: 'Offres', en: 'Offers', es: 'Ofertas', it: 'Offerte', de: 'Angebote' },
    tc_g_offre: { fr: "Offre en attente", en: "Pending offer", es: "Oferta pendiente", it: "Offerta in attesa", de: "Offenes Angebot" },
    tc_g_litige: { fr: "Litige / retour", en: "Dispute / return", es: "Disputa / devolución", it: "Controversia / reso", de: "Streitfall / Rücksendung" },
    tc_g_attente: { fr: "En attente de l’acheteur", en: "Waiting for the buyer", es: "Esperando al comprador", it: "In attesa dell’acquirente", de: "Wartet auf den Käufer" },
    tc_g_traite: { fr: "Traité", en: "Done", es: "Resuelto", it: "Gestito", de: "Erledigt" },
    tc_g_passu: { fr: "Pas encore lu", en: "Not read yet", es: "Aún sin leer", it: "Non ancora letto", de: "Noch nicht gelesen" },
    tc_r_message: { fr: "Dernier message de l’acheteur", en: "Last message from the buyer", es: "Último mensaje del comprador", it: "Ultimo messaggio dell’acquirente", de: "Letzte Nachricht vom Käufer" },
    tc_r_non_lu: { fr: "Message non lu", en: "Unread message", es: "Mensaje sin leer", it: "Messaggio non letto", de: "Ungelesene Nachricht" },
    tc_r_colis_point: { fr: "Colis au point relais", en: "Parcel at the pick-up point", es: "Paquete en el punto de recogida", it: "Pacco al punto di ritiro", de: "Paket im Paketshop" },
    tc_r_offre: { fr: "Offre de {p} en attente depuis {h} h", en: "Offer of {p} pending for {h} h", es: "Oferta de {p} pendiente desde hace {h} h", it: "Offerta di {p} in attesa da {h} h", de: "Angebot über {p} offen seit {h} Std." },
    tc_r_offre_sans: { fr: "Offre en attente de ta réponse", en: "Offer waiting for your answer", es: "Oferta esperando tu respuesta", it: "Offerta in attesa della tua risposta", de: "Angebot wartet auf deine Antwort" },
    tc_r_litige: { fr: "Litige ou retour signalé par Vinted", en: "Dispute or return reported by Vinted", es: "Disputa o devolución indicada por Vinted", it: "Controversia o reso segnalato da Vinted", de: "Streitfall oder Rücksendung von Vinted gemeldet" },
    tc_r_litige_mots: { fr: "L’acheteur parle d’un problème", en: "The buyer mentions a problem", es: "El comprador habla de un problema", it: "L’acquirente parla di un problema", de: "Der Käufer spricht von einem Problem" },
    tc_r_ta_reponse: { fr: "Tu as répondu en dernier", en: "You answered last", es: "Respondiste tú el último", it: "Hai risposto per ultimo", de: "Du hast zuletzt geantwortet" },
    tc_r_finie: { fr: "Vente terminée", en: "Sale completed", es: "Venta terminada", it: "Vendita conclusa", de: "Verkauf abgeschlossen" },
    tc_r_rien: { fr: "Rien à faire", en: "Nothing to do", es: "Nada que hacer", it: "Niente da fare", de: "Nichts zu tun" },
    // 14 déc. (extension sobre) : la raison est courte sur chaque rangée ; le geste (« ouvre-la une fois ») est dit UNE fois en tête.
    tc_r_pas_lu: { fr: "Pas encore lu par VRM", en: "Not read by VRM yet", es: "Aún no leído por VRM", it: "Non ancora letto da VRM", de: "Noch nicht von VRM gelesen" },
    tc_pas_lu_note: { fr: "VRM lit les fils non lus tout seul.", en: "VRM reads unread threads by itself.", es: "VRM lee solo los hilos sin leer.", it: "VRM legge da solo le conversazioni non lette.", de: "VRM liest ungelesene Verläufe von allein." },
    tc_r_fil_ancien: { fr: "Fil relu avant le dernier message", en: "Thread read before the last message", es: "Hilo leído antes del último mensaje", it: "Conversazione letta prima dell’ultimo messaggio", de: "Verlauf vor der letzten Nachricht gelesen" },
    fr_rythme_normal: { fr: 'Au hasard · 20 à 60 s', en: 'Random · 20 to 60 s', es: 'Al azar · 20 a 60 s', it: 'A caso · da 20 a 60 s', de: 'Zufällig · 20 bis 60 s' },
    fr_rythme_prudent: { fr: 'Plus prudent · 2 à 4 min', en: 'More careful · 2 to 4 min', es: 'Más prudente · 2 a 4 min', it: 'Più prudente · da 2 a 4 min', de: 'Vorsichtiger · 2 bis 4 Min.' },
    // 5.409 — le grand panneau (Messages · Annonces · Favoris · Ventes · Paramètres), la fiche dépliée, le parcours des favoris
    c_messages: { fr: 'Messages', en: 'Messages', es: 'Mensajes', it: 'Messaggi', de: 'Nachrichten' },
    c_parametres: { fr: 'Paramètres', en: 'Settings', es: 'Ajustes', it: 'Impostazioni', de: 'Einstellungen' },
    p_num: { fr: 'N°', en: 'No.', es: 'N.º', it: 'N.', de: 'Nr.' },
    p_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    p_mini: { fr: 'Prix mini accepté', en: 'Lowest accepted price', es: 'Precio mínimo aceptado', it: 'Prezzo minimo accettato', de: 'Niedrigster akzeptierter Preis' },
    p_achat: { fr: 'Acheté', en: 'Bought for', es: 'Comprado por', it: 'Acquistato a', de: 'Gekauft für' },
    p_ecart: { fr: 'Prix − achat', en: 'Price − cost', es: 'Precio − compra', it: 'Prezzo − acquisto', de: 'Preis − Einkauf' },
    p_taille: { fr: 'Taille', en: 'Size', es: 'Talla', it: 'Taglia', de: 'Größe' },
    p_marque: { fr: 'Marque', en: 'Brand', es: 'Marca', it: 'Marca', de: 'Marke' },
    p_etat: { fr: 'État', en: 'Condition', es: 'Estado', it: 'Condizioni', de: 'Zustand' },
    p_depuis: { fr: 'En ligne depuis', en: 'Listed for', es: 'En línea desde hace', it: 'Online da', de: 'Online seit' },
    p_jours: { fr: '{n} j', en: '{n} d', es: '{n} d', it: '{n} g', de: '{n} T.' },
    p_favoris: { fr: 'Favoris', en: 'Favourites', es: 'Favoritos', it: 'Preferiti', de: 'Favoriten' },
    p_vues: { fr: 'Vues', en: 'Views', es: 'Visitas', it: 'Visualizzazioni', de: 'Aufrufe' },
    p_ouvrir_vinted: { fr: 'Ouvrir sur Vinted', en: 'Open on Vinted', es: 'Abrir en Vinted', it: 'Apri su Vinted', de: 'Auf Vinted öffnen' },
    p_gerer_vrm: { fr: 'Gérer dans VRM', en: 'Manage in VRM', es: 'Gestionar en VRM', it: 'Gestisci in VRM', de: 'In VRM verwalten' },
    p_etat_vente: { fr: 'État de la vente', en: 'Sale status', es: 'Estado de la venta', it: 'Stato della vendita', de: 'Verkaufsstatus' },
    p_bordereau: { fr: 'Bordereau', en: 'Label', es: 'Etiqueta', it: 'Etichetta', de: 'Etikett' },
    p_pret: { fr: 'prêt', en: 'ready', es: 'lista', it: 'pronta', de: 'bereit' },
    p_pas_la: { fr: 'pas encore là', en: 'not there yet', es: 'aún no está', it: 'non ancora arrivata', de: 'noch nicht da' },
    p_date: { fr: 'Vendue', en: 'Sold', es: 'Vendida', it: 'Venduta', de: 'Verkauft' },
    p_ouvrir_conv: { fr: 'Ouvrir la conversation', en: 'Open the conversation', es: 'Abrir la conversación', it: 'Apri la conversazione', de: 'Unterhaltung öffnen' },
    m_charge: { fr: 'Je lis tes messages…', en: 'Reading your messages…', es: 'Leyendo tus mensajes…', it: 'Leggo i tuoi messaggi…', de: 'Ich lese deine Nachrichten…' },
    m_pas_su: { fr: 'Tes messages n’ont pas pu être lus pour l’instant : rien n’est affiché plutôt qu’une liste fausse.', en: 'Your messages could not be read for now: nothing is shown rather than a wrong list.', es: 'Tus mensajes no se han podido leer por ahora: no se muestra nada antes que una lista falsa.', it: 'Per ora i tuoi messaggi non sono stati letti: meglio niente che un elenco sbagliato.', de: 'Deine Nachrichten konnten noch nicht gelesen werden: lieber nichts als eine falsche Liste.' },
    m_aucun: { fr: "Pas encore de conversation lue : VRM lit ta boîte seul, quelques minutes.", en: "No conversation read yet: VRM reads your inbox by itself, a few minutes.", es: "Aún no hay conversaciones leídas: VRM lee tu buzón solo, unos minutos.", it: "Nessuna conversazione ancora letta: VRM legge la tua casella da solo, pochi minuti.", de: "Noch keine Unterhaltung gelesen: VRM liest dein Postfach allein, wenige Minuten." },
    nv8_1: { fr: '1 nouveau', en: '1 new', es: '1 nuevo', it: '1 nuovo', de: '1 neu' },
    nv8_n: { fr: '{n} nouveaux', en: '{n} new', es: '{n} nuevos', it: '{n} nuovi', de: '{n} neu' },   // 5.579 (`nouveauxpanneau`)
    m_nonlus: { fr: '{n} non lus', en: '{n} unread', es: '{n} sin leer', it: '{n} non letti', de: '{n} ungelesen' },
    m_tous_lus: { fr: 'Tout est lu', en: 'All read', es: 'Todo leído', it: 'Tutto letto', de: 'Alles gelesen' },
    m_site: { fr: 'Sur {site}, tes messages sont dans les pages du site.', en: 'On {site}, your messages are in the site’s pages.', es: 'En {site}, tus mensajes están en las páginas del sitio.', it: 'Su {site}, i tuoi messaggi sono nelle pagine del sito.', de: 'Auf {site} sind deine Nachrichten auf den Seiten der Website.' },
    r_rien: { fr: 'Rien à régler ici.', en: 'Nothing to set here.', es: 'Nada que ajustar aquí.', it: 'Niente da regolare qui.', de: 'Hier gibt es nichts einzustellen.' },
    r_remettre: { fr: 'Remettre le logo en place', en: 'Put the logo back', es: 'Volver a colocar el logo', it: 'Rimetti il logo al suo posto', de: 'Logo zurücksetzen' },
    r_logo: { fr: 'Le logo VRM sur ce site', en: 'The VRM logo on this site', es: 'El logo VRM en este sitio', it: 'Il logo VRM su questo sito', de: 'Das VRM-Logo auf dieser Website' },
    r_logo_note: { fr: 'Glisse le logo où tu veux : sa place est gardée pour ce site. Il ne se pose jamais sur les boutons du site.', en: 'Drag the logo wherever you like: its spot is kept for this site. It never sits on the site’s buttons.', es: 'Arrastra el logo donde quieras: su sitio se guarda para esta web. Nunca tapa los botones del sitio.', it: 'Trascina il logo dove vuoi: la posizione resta per questo sito. Non copre mai i pulsanti del sito.', de: 'Zieh das Logo, wohin du willst: sein Platz bleibt für diese Website. Es liegt nie auf den Schaltflächen der Website.' },
    // 5.594 (`captevol`) : le robot des pages — « Le robot parle : oui · seulement les ventes · non ».
    rp10_titre: { fr: 'Page à recharger', en: 'Page to reload', es: 'Página por recargar', it: 'Pagina da ricaricare', de: 'Seite neu laden' },
    rp10_session: { fr: 'Connexion à VRM expirée.', en: 'VRM connection expired.', es: 'Conexión con VRM caducada.', it: 'Connessione VRM scaduta.', de: 'VRM-Verbindung abgelaufen.' },
    rp10_file: { fr: 'Une action de VRM bloquée.', en: 'A VRM action is stuck.', es: 'Una acción de VRM bloqueada.', it: 'Un’azione VRM bloccata.', de: 'Eine VRM-Aktion hängt.' },
    rp10_canal: { fr: 'Ouverte avant l’extension.', en: 'Opened before the extension.', es: 'Abierta antes de la extensión.', it: 'Aperta prima dell’estensione.', de: 'Vor der Erweiterung geöffnet.' },
    rp10_quoi: { fr: 'Réparer relance l’extension sur cette page. Rien n’est perdu.', en: 'Repair restarts the extension on this page. Nothing is lost.', es: 'Reparar reinicia la extensión en esta página. No se pierde nada.', it: 'Ripara riavvia l’estensione su questa pagina. Non si perde nulla.', de: 'Reparieren startet die Erweiterung auf dieser Seite neu. Nichts geht verloren.' },
    rp10_bouton: { fr: 'Recharger', en: 'Reload', es: 'Recargar', it: 'Ricarica', de: 'Neu laden' },
    ro_titre: { fr: 'Le robot parle', en: 'The robot speaks', es: 'El robot habla', it: 'Il robot parla', de: 'Der Roboter spricht' },
    ro_tout: { fr: 'Tout', en: 'Everything', es: 'Todo', it: 'Tutto', de: 'Alles' },
    ro_essentiel: { fr: 'Ventes, achats, messages', en: 'Sales, purchases, messages', es: 'Ventas, compras, mensajes', it: 'Vendite, acquisti, messaggi', de: 'Verkäufe, Käufe, Nachrichten' },
    ro_ventes: { fr: 'Seulement les ventes', en: 'Sales only', es: 'Solo ventas', it: 'Solo vendite', de: 'Nur Verkäufe' },
    ro_non: { fr: 'Non', en: 'No', es: 'No', it: 'No', de: 'Nein' },
    ro_note: { fr: 'En bas à gauche des pages.', en: 'Bottom left of the pages.', es: 'Abajo a la izquierda.', it: 'In basso a sinistra.', de: 'Unten links auf den Seiten.' },
    r_arrivee: { fr: 'Ce qui s’affiche', en: 'What is shown', es: 'Lo que se muestra', it: 'Cosa viene mostrato', de: 'Was angezeigt wird' },
    r_vrm: { fr: 'Réglé dans VRM', en: 'Set in VRM', es: 'Se ajusta en VRM', it: 'Si regola in VRM', de: 'In VRM eingestellt' },
    r_rythme: { fr: 'Rythme des messages aux favoris', en: 'Pace of messages to favourites', es: 'Ritmo de los mensajes a favoritos', it: 'Ritmo dei messaggi ai preferiti', de: 'Tempo der Nachrichten an Favoriten' },
    r_notifs: { fr: 'Notifications', en: 'Notifications', es: 'Notificaciones', it: 'Notifiche', de: 'Benachrichtigungen' },
    r_langue: { fr: 'Langue', en: 'Language', es: 'Idioma', it: 'Lingua', de: 'Sprache' },
    f5_choisir: { fr: 'Choisir', en: 'Choose', es: 'Elegir', it: 'Scegli', de: 'Auswählen' },
    f5_offre: { fr: 'Offre et message', en: 'Offer and message', es: 'Oferta y mensaje', it: 'Offerta e messaggio', de: 'Angebot und Nachricht' },
    f5_rythme: { fr: 'Rythme', en: 'Pace', es: 'Ritmo', it: 'Ritmo', de: 'Tempo' },
    f5_confirmer: { fr: 'Confirmer', en: 'Confirm', es: 'Confirmar', it: 'Conferma', de: 'Bestätigen' },
    f5_suivi: { fr: 'Suivi', en: 'Progress', es: 'Seguimiento', it: 'Avanzamento', de: 'Verlauf' },
    f5_guide_1: { fr: 'Coche les favoris à qui écrire, puis touche le bouton du bas.', en: 'Tick the favourites to write to, then tap the button below.', es: 'Marca los favoritos a los que escribir y toca el botón de abajo.', it: 'Spunta i preferiti a cui scrivere, poi tocca il pulsante in basso.', de: 'Hake die Favoriten an, denen du schreiben willst, und tippe unten auf die Schaltfläche.' },
    f5_guide_2: { fr: 'Vérifie l’offre et le message que l’acheteur verra.', en: 'Check the offer and the message the buyer will see.', es: 'Revisa la oferta y el mensaje que verá el comprador.', it: 'Controlla l’offerta e il messaggio che vedrà l’acquirente.', de: 'Prüfe das Angebot und die Nachricht, die der Käufer sieht.' },
    f5_guide_3: { fr: 'Le rythme est celui de tes réglages : la durée totale est dite.', en: 'The pace is your settings’: the total time is shown.', es: 'El ritmo es el de tus ajustes: se indica la duración total.', it: 'Il ritmo è quello delle tue impostazioni: la durata totale è indicata.', de: 'Das Tempo folgt deinen Einstellungen: die Gesamtdauer wird angezeigt.' },
    f5_guide_4: { fr: 'Relis l’offre, le message et la durée, puis confirme l’envoi.', en: 'Read the offer, message and time again, then confirm sending.', es: 'Relee la oferta, el mensaje y la duración, y confirma el envío.', it: 'Rileggi offerta, messaggio e durata, poi conferma l’invio.', de: 'Lies Angebot, Nachricht und Dauer noch einmal und bestätige dann den Versand.' },
    f5_guide_5: { fr: 'Les messages partent un par un : tu peux arrêter l’envoi en haut.', en: 'Messages go one by one: you can stop sending at the top.', es: 'Los mensajes salen uno a uno: puedes detener el envío arriba.', it: 'I messaggi partono uno alla volta: puoi fermare l’invio in alto.', de: 'Die Nachrichten gehen einzeln raus: oben kannst du den Versand stoppen.' },
    // 5.564 (revue, défaut 11) : l'état de la carte et « il y a … » dans la langue du panneau (plus aucun texte en dur).
    d_instant: { fr: 'à l’instant', en: 'just now', es: 'ahora mismo', it: 'proprio ora', de: 'gerade eben' },
    d_min: { fr: 'il y a {n} min', en: '{n} min ago', es: 'hace {n} min', it: '{n} min fa', de: 'vor {n} Min.' },
    d_h: { fr: 'il y a {n} h', en: '{n} h ago', es: 'hace {n} h', it: '{n} h fa', de: 'vor {n} Std.' },
    d_j: { fr: 'il y a {n} j', en: '{n} d ago', es: 'hace {n} d', it: '{n} g fa', de: 'vor {n} T.' },
    d_a_heure: { fr: 'à {h}', en: 'at {h}', es: 'a las {h}', it: 'alle {h}', de: 'um {h}' },
    e_tout_arrete: { fr: 'Tout arrêté', en: 'All stopped', es: 'Todo detenido', it: 'Tutto fermo', de: 'Alles gestoppt' },
    // 5.794 (`arretvisible`) : « Tout arrêter » dit d'où il vient (ici, VRM, un autre navigateur) et depuis quand ; « Reprendre » le lève partout.
    ta_titre: { fr: 'Gestes automatiques arrêtés', en: 'Automatic actions stopped', es: 'Acciones automáticas detenidas', it: 'Azioni automatiche ferme', de: 'Automatische Aktionen gestoppt' },
    ta_ici: { fr: 'Touché le {d}, sur ce navigateur.', en: 'Tapped on {d}, in this browser.', es: 'Pulsado el {d}, en este navegador.', it: 'Toccato il {d}, in questo browser.', de: 'Am {d} getippt, in diesem Browser.' },
    ta_app: { fr: 'Touché le {d}, dans VRM.', en: 'Tapped on {d}, in VRM.', es: 'Pulsado el {d}, en VRM.', it: 'Toccato il {d}, in VRM.', de: 'Am {d} getippt, in VRM.' },
    ta_autre: { fr: 'Touché le {d}, sur {ap}.', en: 'Tapped on {d}, on {ap}.', es: 'Pulsado el {d}, en {ap}.', it: 'Toccato il {d}, su {ap}.', de: 'Am {d} getippt, auf {ap}.' },
    ta_autre_nav: { fr: 'un autre navigateur', en: 'another browser', es: 'otro navegador', it: 'un altro browser', de: 'einem anderen Browser' },
    ta_muet: { fr: 'Dernières nouvelles de ce navigateur : {r}.', en: 'Last heard from that browser: {r}.', es: 'Últimas noticias de ese navegador: {r}.', it: 'Ultime notizie da quel browser: {r}.', de: 'Zuletzt von diesem Browser gehört: {r}.' },
    ta_depasse: { fr: 'Son extension est ancienne ({v}).', en: 'Its extension is old ({v}).', es: 'Su extensión es antigua ({v}).', it: 'La sua estensione è vecchia ({v}).', de: 'Seine Erweiterung ist alt ({v}).' },
    ta_lectures: { fr: 'VRM lit toujours ; rien ne part.', en: 'VRM still reads; nothing is sent.', es: 'VRM sigue leyendo; no se envía nada.', it: 'VRM legge ancora; non parte nulla.', de: 'VRM liest weiter; nichts wird gesendet.' },
    ta_reprendre: { fr: 'Reprendre partout', en: 'Resume everywhere', es: 'Reanudar en todas partes', it: 'Riprendi ovunque', de: 'Überall fortsetzen' },
    e_arret_moderation: { fr: 'Arrêté : message de Vinted à lire', en: 'Stopped: Vinted message to read', es: 'Detenido: mensaje de Vinted por leer', it: 'Fermo: messaggio di Vinted da leggere', de: 'Gestoppt: Vinted-Nachricht lesen' },
    e_arret_deconnecte: { fr: 'VRM attend : recharge ta page vinted.fr', en: 'VRM is waiting: reload your vinted.fr page', es: 'VRM espera: recarga tu página vinted.fr', it: 'VRM attende: ricarica la pagina vinted.fr', de: 'VRM wartet: lade deine vinted.fr-Seite neu' },
    e_arret_verif: { fr: 'Arrêté : Vinted demande une vérification', en: 'Stopped: Vinted asks for a check', es: 'Detenido: Vinted pide una verificación', it: 'Fermo: Vinted chiede una verifica', de: 'Gestoppt: Vinted verlangt eine Prüfung' },
    e_prudence: { fr: 'Prudence jusqu’à {h}', en: 'Careful until {h}', es: 'Prudencia hasta las {h}', it: 'Prudenza fino alle {h}', de: 'Vorsicht bis {h}' },
    e_reseau_1: { fr: '1 geste en attente de réseau', en: '1 action waiting for network', es: '1 acción esperando red', it: '1 azione in attesa di rete', de: '1 Aktion wartet auf Netz' },
    e_reseau_n: { fr: '{n} gestes en attente de réseau', en: '{n} actions waiting for network', es: '{n} acciones esperando red', it: '{n} azioni in attesa di rete', de: '{n} Aktionen warten auf Netz' },
    r_redemarrer: { fr: 'Extension à redémarrer — voir ci-dessous', en: 'Restart the extension — see below', es: 'Reinicia la extensión — ver abajo', it: 'Riavvia l’estensione — vedi sotto', de: 'Erweiterung neu starten — siehe unten' },
    r_muette: { fr: 'L’extension ne répond pas', en: 'The extension is not responding', es: 'La extensión no responde', it: 'L’estensione non risponde', de: 'Die Erweiterung antwortet nicht' },
    r_verification: { fr: 'Vérification…', en: 'Checking…', es: 'Comprobando…', it: 'Verifica…', de: 'Prüfung…' },
    r_vrm_pas_su: { fr: 'Connexion à VRM pas sue pour l’instant', en: 'VRM connection not known yet', es: 'Conexión a VRM aún desconocida', it: 'Connessione a VRM non ancora nota', de: 'VRM-Verbindung noch unbekannt' },
    r_session_expiree: { fr: 'Session VRM expirée : reconnecte-toi', en: 'VRM session expired: log in again', es: 'Sesión de VRM caducada: vuelve a conectarte', it: 'Sessione VRM scaduta: riconnettiti', de: 'VRM-Sitzung abgelaufen: neu anmelden' },
    r_a_connecter: { fr: 'À connecter à VRM', en: 'Connect to VRM', es: 'Conectar a VRM', it: 'Da collegare a VRM', de: 'Mit VRM verbinden' },
    r_bascule: { fr: 'Compte VRM changé : vérifie ci-dessous', en: 'VRM account changed: check below', es: 'Cuenta de VRM cambiada: revisa abajo', it: 'Account VRM cambiato: controlla sotto', de: 'VRM-Konto geändert: unten prüfen' },
    r_aucun_vinted: { fr: 'Aucun compte Vinted connecté ici', en: 'No Vinted account logged in here', es: 'Ninguna cuenta de Vinted conectada aquí', it: 'Nessun account Vinted connesso qui', de: 'Hier ist kein Vinted-Konto angemeldet' },
    r_ce_compte: { fr: 'Ce compte', en: 'This account', es: 'Esta cuenta', it: 'Questo account', de: 'Dieses Konto' },
    r_ignore: { fr: '{nom} ignoré : ton choix', en: '{nom} ignored: your choice', es: '{nom} ignorada: tu elección', it: '{nom} ignorato: tua scelta', de: '{nom} ignoriert: deine Wahl' },
    r_pause_vinted: { fr: 'Pause : Vinted freine · reprise à {h}', en: 'Paused: Vinted is slowing down · resumes at {h}', es: 'Pausa: Vinted frena · se reanuda a las {h}', it: 'Pausa: Vinted rallenta · ripresa alle {h}', de: 'Pause: Vinted bremst · weiter um {h}' },
    r_frein_bloque: { fr: 'Mises en ligne bloquées 24 h · reprise à {h}', en: 'Listings blocked 24 h · resumes at {h}', es: 'Publicaciones bloqueadas 24 h · se reanuda a las {h}', it: 'Pubblicazioni bloccate 24 h · ripresa alle {h}', de: 'Einstellen 24 h gesperrt · weiter um {h}' },
    r_frein_pause: { fr: 'Mises en ligne en pause · reprise à {h}', en: 'Listings paused · resumes at {h}', es: 'Publicaciones en pausa · se reanuda a las {h}', it: 'Pubblicazioni in pausa · ripresa alle {h}', de: 'Einstellen pausiert · weiter um {h}' },
    r_envoi_refuse: { fr: 'Dernier envoi refusé : voir ci-dessous', en: 'Last upload refused: see below', es: 'Último envío rechazado: ver abajo', it: 'Ultimo invio rifiutato: vedi sotto', de: 'Letzte Übertragung abgelehnt: siehe unten' },
    r_lbc_retirer_1: { fr: '1 {nom} à retirer de Leboncoin', en: '1 {nom} to remove from Leboncoin', es: '1 {nom} que retirar de Leboncoin', it: '1 {nom} da togliere da Leboncoin', de: '1 {nom} von Leboncoin entfernen' },
    r_lbc_retirer_n: { fr: '{n} {noms} à retirer de Leboncoin', en: '{n} {noms} to remove from Leboncoin', es: '{n} {noms} que retirar de Leboncoin', it: '{n} {noms} da togliere da Leboncoin', de: '{n} {noms} von Leboncoin entfernen' },
    r_lbc_geste: { fr: 'Leboncoin attend un geste : voir ci-dessous', en: 'Leboncoin needs an action: see below', es: 'Leboncoin espera una acción: ver abajo', it: 'Leboncoin attende un’azione: vedi sotto', de: 'Leboncoin wartet auf eine Aktion: siehe unten' },
    r_lbc_pas_reconnu: { fr: 'Compte Leboncoin pas encore reconnu', en: 'Leboncoin account not recognised yet', es: 'Cuenta de Leboncoin aún no reconocida', it: 'Account Leboncoin non ancora riconosciuto', de: 'Leboncoin-Konto noch nicht erkannt' },
    r_lbc_lues: { fr: '{nom} · annonces lues', en: '{nom} · listings read', es: '{nom} · anuncios leídos', it: '{nom} · annunci letti', de: '{nom} · Anzeigen gelesen' },
    r_lbc_pas_lues: { fr: '{nom} · annonces pas encore lues', en: '{nom} · listings not read yet', es: '{nom} · anuncios aún no leídos', it: '{nom} · annunci non ancora letti', de: '{nom} · Anzeigen noch nicht gelesen' },
    r_vc_page: { fr: 'Vestiaire : une page pas encore lue', en: 'Vestiaire: a page not read yet', es: 'Vestiaire: una página aún no leída', it: 'Vestiaire: una pagina non ancora letta', de: 'Vestiaire: eine Seite noch nicht gelesen' },
    r_vc_lu: { fr: 'Vestiaire lu {quand}', en: 'Vestiaire read {quand}', es: 'Vestiaire leído {quand}', it: 'Vestiaire letto {quand}', de: 'Vestiaire gelesen {quand}' },
    r_vc_pas_lu: { fr: 'Vestiaire pas encore lu', en: 'Vestiaire not read yet', es: 'Vestiaire aún no leído', it: 'Vestiaire non ancora letto', de: 'Vestiaire noch nicht gelesen' },
    r_ne_lit_pas: { fr: 'VRM ne lit pas encore {site}', en: 'VRM does not read {site} yet', es: 'VRM aún no lee {site}', it: 'VRM non legge ancora {site}', de: 'VRM liest {site} noch nicht' },
    r_ce_site: { fr: 'ce site', en: 'this site', es: 'este sitio', it: 'questo sito', de: 'diese Seite' },
    r_a_jour: { fr: '{nom} · à jour {quand}', en: '{nom} · up to date {quand}', es: '{nom} · al día {quand}', it: '{nom} · aggiornato {quand}', de: '{nom} · aktuell {quand}' },
    r_compte_site: { fr: 'Compte {site}', en: '{site} account', es: 'Cuenta {site}', it: 'Account {site}', de: '{site}-Konto' },
    r_rien_envoye: { fr: '{nom} · rien envoyé pour l’instant', en: '{nom} · nothing sent yet', es: '{nom} · nada enviado por ahora', it: '{nom} · niente inviato per ora', de: '{nom} · noch nichts gesendet' },
    c_normal: { fr: 'Normal', en: 'Normal', es: 'Normal', it: 'Normale', de: 'Normal' },
    c_aucun_compte: { fr: 'Aucun compte connecté', en: 'No account signed in', es: 'Ninguna cuenta conectada', it: 'Nessun account collegato', de: 'Kein Konto angemeldet' },
    c_lu: { fr: 'lu {quand}', en: 'read {quand}', es: 'leído {quand}', it: 'letto {quand}', de: 'gelesen {quand}' },
    c_reste: { fr: 'Encore {n} actions cette heure', en: '{n} more actions this hour', es: '{n} acciones más esta hora', it: 'Ancora {n} azioni quest’ora', de: 'Noch {n} Aktionen in dieser Stunde' },
    c_reste_passu: { fr: 'Encore — actions cette heure', en: '— more actions this hour', es: '— acciones más esta hora', it: 'Ancora — azioni quest’ora', de: 'Noch — Aktionen in dieser Stunde' },
    c_file: { fr: '{m} en file', en: '{m} queued', es: '{m} en cola', it: '{m} in coda', de: '{m} in der Warteschlange' },
    c_file_passu: { fr: '— en file', en: '— queued', es: '— en cola', it: '— in coda', de: '— in der Warteschlange' },
    c_prochaine: { fr: 'prochaine vers {h}', en: 'next around {h}', es: 'la próxima hacia las {h}', it: 'prossima verso le {h}', de: 'nächste gegen {h}' },
    c_jour_plein: { fr: 'Plafond du jour atteint · VRM reprend demain', en: 'Daily cap reached · VRM resumes tomorrow', es: 'Límite diario alcanzado · VRM retoma mañana', it: 'Limite giornaliero raggiunto · VRM riprende domani', de: 'Tageslimit erreicht · VRM macht morgen weiter' },
    // 5.779 (`bilansemaine`) — le bilan de la semaine (une ligne de l'Accueil ; « — » = pas su).
    ex_exclure: { fr: 'Exclure', en: 'Exclude', es: 'Excluir', it: 'Escludi', de: 'Ausschließen' },
    ex_exclure_l: { fr: 'Exclure {qui} de tout automatisme', en: 'Exclude {qui} from all automations', es: 'Excluir a {qui} de toda automatización', it: 'Escludi {qui} da ogni automatismo', de: '{qui} von allen Automatiken ausschließen' },
    ex_question: { fr: 'Plus aucun automatisme vers ce membre ?', en: 'No more automations towards this member?', es: '¿Ninguna automatización más hacia este miembro?', it: 'Nessun automatismo verso questo membro?', de: 'Keine Automatik mehr für dieses Mitglied?' },
    ex_tous: { fr: 'Sur tous mes comptes', en: 'On all my accounts', es: 'En todas mis cuentas', it: 'Su tutti i miei account', de: 'Auf allen meinen Konten' },
    ex_compte: { fr: 'Sur ce compte', en: 'On this account', es: 'En esta cuenta', it: 'Su questo account', de: 'Auf diesem Konto' },
    ex_annuler: { fr: 'Annuler', en: 'Cancel', es: 'Cancelar', it: 'Annulla', de: 'Abbrechen' },
    ex_fait: { fr: 'Exclu : plus aucun automatisme vers ce membre.', en: 'Excluded: no more automations towards this member.', es: 'Excluido: ninguna automatización más hacia este miembro.', it: 'Escluso: nessun automatismo verso questo membro.', de: 'Ausgeschlossen: keine Automatik mehr für dieses Mitglied.' },
    ex_voir: { fr: 'Voir', en: 'View', es: 'Ver', it: 'Vedi', de: 'Ansehen' },
    ex_titre: { fr: 'Membres exclus', en: 'Excluded members', es: 'Miembros excluidos', it: 'Membri esclusi', de: 'Ausgeschlossene Mitglieder' },
    ex_membre: { fr: 'Membre n° {id}', en: 'Member no. {id}', es: 'Miembro n.º {id}', it: 'Membro n. {id}', de: 'Mitglied Nr. {id}' },
    ex_portee_tous: { fr: 'Tous les comptes', en: 'All accounts', es: 'Todas las cuentas', it: 'Tutti gli account', de: 'Alle Konten' },
    ex_portee_compte: { fr: 'Compte {nom}', en: 'Account {nom}', es: 'Cuenta {nom}', it: 'Account {nom}', de: 'Konto {nom}' },
    ex_reintegrer: { fr: 'Réintégrer', en: 'Reinstate', es: 'Readmitir', it: 'Reintegra', de: 'Wieder aufnehmen' },
    ex_charge: { fr: 'Je relis ta liste…', en: 'Reading your list…', es: 'Leyendo tu lista…', it: 'Rileggo la tua lista…', de: 'Ich lese deine Liste…' },
    ex_vide: { fr: 'Aucun membre exclu.', en: 'No excluded members.', es: 'Ningún miembro excluido.', it: 'Nessun membro escluso.', de: 'Keine ausgeschlossenen Mitglieder.' },
    ex_pas_su: { fr: '— : ta liste n’a pas pu être relue.', en: '— : your list could not be read.', es: '— : no se pudo leer tu lista.', it: '— : non è stato possibile rileggere la lista.', de: '— : deine Liste konnte nicht gelesen werden.' },
    ex_pq: { fr: 'Un membre exclu ne reçoit plus rien d’automatique : ni offre acceptée, refusée ou contre-offre, ni relance, ni réponse, ni message aux favoris. Par son numéro de membre, jamais son pseudo. Tes gestes à la main restent possibles.', en: 'An excluded member gets nothing automatic any more: no accepted, declined or counter offer, no reminder, no reply, no message to favourites. By member number, never the username. Your manual actions stay possible.', es: 'Un miembro excluido ya no recibe nada automático: ni oferta aceptada, rechazada o contraoferta, ni recordatorio, ni respuesta, ni mensaje a favoritos. Por su número de miembro, nunca su seudónimo. Tus gestos manuales siguen siendo posibles.', it: 'Un membro escluso non riceve più nulla di automatico: né offerte accettate, rifiutate o controproposte, né solleciti, né risposte, né messaggi ai preferiti. Per numero di membro, mai lo pseudonimo. I tuoi gesti manuali restano possibili.', de: 'Ein ausgeschlossenes Mitglied erhält nichts Automatisches mehr: kein angenommenes, abgelehntes oder Gegenangebot, keine Erinnerung, keine Antwort, keine Nachricht an Favoriten. Per Mitgliedsnummer, nie per Pseudonym. Deine Handgriffe bleiben möglich.' },
    c_semaine: { fr: 'Cette semaine : {r} republications, {m} messages aux favoris, {v} ventes, dont {x} après un message ou une republication', en: 'This week: {r} relists, {m} messages to favourites, {v} sales, {x} of them after a message or a relist', es: 'Esta semana: {r} republicaciones, {m} mensajes a favoritos, {v} ventas, {x} tras un mensaje o una republicación', it: 'Questa settimana: {r} ripubblicazioni, {m} messaggi ai preferiti, {v} vendite, di cui {x} dopo un messaggio o una ripubblicazione', de: 'Diese Woche: {r} Neueinstellungen, {m} Nachrichten an Favoriten, {v} Verkäufe, davon {x} nach einer Nachricht oder Neueinstellung' },
    c_semaine_pq: { fr: 'Même annonce, vendue au membre qui a reçu le message, ou nouvelle annonce d’une republication, dans les {j} jours avant la vente. Jamais par ressemblance.', en: 'Same listing, sold to the member who got the message, or the new listing of a relist, within {j} days before the sale. Never by resemblance.', es: 'Mismo anuncio, vendido al miembro que recibió el mensaje, o el anuncio nuevo de una republicación, en los {j} días antes de la venta. Nunca por parecido.', it: 'Stesso annuncio, venduto al membro che ha ricevuto il messaggio, o il nuovo annuncio di una ripubblicazione, nei {j} giorni prima della vendita. Mai per somiglianza.', de: 'Gleiche Anzeige, verkauft an das Mitglied mit der Nachricht, oder die neue Anzeige einer Neueinstellung, in den {j} Tagen vor dem Verkauf. Nie nach Ähnlichkeit.' },
    c_au_moins: { fr: 'au moins {n}', en: 'at least {n}', es: 'al menos {n}', it: 'almeno {n}', de: 'mindestens {n}' },
    // 5.791 (`bilanplus`, `bravovente`) — la carte du lundi et la bulle « Bravo pour ta vente ».
    ls_titre: { fr: 'Ta semaine avec VRM', en: 'Your week with VRM', es: 'Tu semana con VRM', it: 'La tua settimana con VRM', de: 'Deine Woche mit VRM' },
    ls_du: { fr: 'Du {de} au {a}', en: '{de} to {a}', es: 'Del {de} al {a}', it: 'Dal {de} al {a}', de: '{de} bis {a}' },
    ls_temps: { fr: 'gagnées grâce à VRM', en: 'saved by VRM', es: 'ahorradas gracias a VRM', it: 'risparmiate grazie a VRM', de: 'durch VRM gespart' },
    ls_temps_passu: { fr: 'Temps gagné : —', en: 'Time saved: —', es: 'Tiempo ahorrado: —', it: 'Tempo risparmiato: —', de: 'Gesparte Zeit: —' },
    ls_h: { fr: '~{n} h', en: '~{n} h', es: '~{n} h', it: '~{n} h', de: '~{n} Std.' },
    ls_min: { fr: '~{n} min', en: '~{n} min', es: '~{n} min', it: '~{n} min', de: '~{n} Min.' },
    ls_repub: { fr: 'republiés', en: 'relisted', es: 'republicados', it: 'ripubblicati', de: 'neu eingestellt' },
    ls_msg: { fr: 'messages aux favoris', en: 'messages to favourites', es: 'mensajes a favoritos', it: 'messaggi ai preferiti', de: 'Nachrichten an Favoriten' },
    ls_offres: { fr: 'offres acceptées', en: 'offers accepted', es: 'ofertas aceptadas', it: 'offerte accettate', de: 'Angebote angenommen' },
    ls_ventes: { fr: 'ventes', en: 'sales', es: 'ventas', it: 'vendite', de: 'Verkäufe' },
    ls_ca: { fr: 'Chiffre d’affaires', en: 'Sales', es: 'Facturación', it: 'Fatturato', de: 'Umsatz' },
    ls_benef: { fr: 'Bénéfice', en: 'Profit', es: 'Beneficio', it: 'Utile', de: 'Gewinn' },
    ls_plus: { fr: 'Pour en savoir plus (bénéfice, détail, compta), passe à {prix}', en: 'To see more (profit, details, accounts), upgrade to {prix}', es: 'Para saber más (beneficio, detalle, contabilidad), pasa a {prix}', it: 'Per saperne di più (utile, dettaglio, contabilità), passa a {prix}', de: 'Mehr sehen (Gewinn, Details, Buchhaltung): wechsle zu {prix}' },
    ls_au_moins: { fr: 'au moins {v}', en: 'at least {v}', es: 'al menos {v}', it: 'almeno {v}', de: 'mindestens {v}' },
    ls_pq_temps: { fr: 'Temps gagné = {r} republications × {mr} min + {m} messages × {mm} min + {o} offres × {mo} min = {t} : le temps de ces gestes faits à la main.', en: 'Time saved = {r} relists × {mr} min + {m} messages × {mm} min + {o} offers × {mo} min = {t}: the time these actions take by hand.', es: 'Tiempo ahorrado = {r} republicaciones × {mr} min + {m} mensajes × {mm} min + {o} ofertas × {mo} min = {t}: el tiempo de estos gestos hechos a mano.', it: 'Tempo risparmiato = {r} ripubblicazioni × {mr} min + {m} messaggi × {mm} min + {o} offerte × {mo} min = {t}: il tempo di questi gesti fatti a mano.', de: 'Gesparte Zeit = {r} Neueinstellungen × {mr} Min. + {m} Nachrichten × {mm} Min. + {o} Angebote × {mo} Min. = {t}: die Zeit dieser Handgriffe von Hand.' },
    ls_pq_ca: { fr: 'Chiffre d’affaires = les ventes prouvées de la semaine passée (date de vente), en euros, calculé dans ton navigateur : il n’est envoyé nulle part.', en: 'Sales = last week’s proven sales (sale date), in euros, worked out in your browser: it is sent nowhere.', es: 'Facturación = las ventas probadas de la semana pasada (fecha de venta), en euros, calculada en tu navegador: no se envía a ningún sitio.', it: 'Fatturato = le vendite provate della settimana scorsa (data di vendita), in euro, calcolato nel tuo browser: non viene inviato da nessuna parte.', de: 'Umsatz = die belegten Verkäufe der letzten Woche (Verkaufsdatum), in Euro, in deinem Browser berechnet: er wird nirgendwohin gesendet.' },
    ls_manque: { fr: '{n} prix pas lus : le total est « au moins ».', en: '{n} prices not read: the total is “at least”.', es: '{n} precios no leídos: el total es «al menos».', it: '{n} prezzi non letti: il totale è «almeno».', de: '{n} Preise nicht gelesen: die Summe ist „mindestens“.' },
    ls_autres: { fr: '{n} ventes dans une autre devise : pas comptées, jamais converties.', en: '{n} sales in another currency: not counted, never converted.', es: '{n} ventas en otra moneda: no contadas, nunca convertidas.', it: '{n} vendite in un’altra valuta: non contate, mai convertite.', de: '{n} Verkäufe in anderer Währung: nicht gezählt, nie umgerechnet.' },
    ls_ok: { fr: 'OK', en: 'OK', es: 'OK', it: 'OK', de: 'OK' },
    bv_bravo: { fr: 'Bravo pour ta vente !', en: 'Well done on your sale!', es: '¡Enhorabuena por tu venta!', it: 'Complimenti per la vendita!', de: 'Glückwunsch zum Verkauf!' },
    bv_vendu: { fr: 'Vendu : {titre}', en: 'Sold: {titre}', es: 'Vendido: {titre}', it: 'Venduto: {titre}', de: 'Verkauft: {titre}' },
    bv_pro_t: { fr: 'Vois ton bénéfice sur cette vente', en: 'See your profit on this sale', es: 'Mira tu beneficio en esta venta', it: 'Vedi il tuo utile su questa vendita', de: 'Sieh deinen Gewinn bei diesem Verkauf' },
    bv_pro_d: { fr: 'Avec {offre}, VRM calcule ce qu’elle te rapporte, achat et frais compris.', en: 'With {offre}, VRM works out what it earns you, purchase and fees included.', es: 'Con {offre}, VRM calcula lo que te deja, compra y gastos incluidos.', it: 'Con {offre}, VRM calcola quanto ti rende, acquisto e spese compresi.', de: 'Mit {offre} berechnet VRM, was er dir bringt, Einkauf und Gebühren inklusive.' },
    bv_ext_t: { fr: 'Laisse VRM travailler pour toi', en: 'Let VRM work for you', es: 'Deja que VRM trabaje por ti', it: 'Lascia lavorare VRM per te', de: 'Lass VRM für dich arbeiten' },
    bv_ext_d: { fr: 'Avec {offre} : republications, messages aux favoris et offres, sans limite.', en: 'With {offre}: relists, messages to favourites and offers, unlimited.', es: 'Con {offre}: republicaciones, mensajes a favoritos y ofertas, sin límite.', it: 'Con {offre}: ripubblicazioni, messaggi ai preferiti e offerte, senza limiti.', de: 'Mit {offre}: Neueinstellungen, Nachrichten an Favoriten und Angebote, unbegrenzt.' },
    bv_passer_nom: { fr: 'Passer à {offre}', en: 'Upgrade to {offre}', es: 'Pasar a {offre}', it: 'Passa a {offre}', de: 'Zu {offre} wechseln' },
    bv_passer: { fr: 'Passer à {offre} · {prix}', en: 'Upgrade to {offre} · {prix}', es: 'Pasar a {offre} · {prix}', it: 'Passa a {offre} · {prix}', de: 'Zu {offre} wechseln · {prix}' },
    bv_plus_tard: { fr: 'Plus tard', en: 'Later', es: 'Más tarde', it: 'Più tardi', de: 'Später' },
    bv_ne_plus: { fr: 'Ne plus me proposer', en: 'Don’t suggest again', es: 'No volver a proponer', it: 'Non propormelo più', de: 'Nicht mehr vorschlagen' },
    bv_q: { fr: 'Garder ces suggestions après une vente ?', en: 'Keep these suggestions after a sale?', es: '¿Mantener estas sugerencias tras una venta?', it: 'Tenere questi suggerimenti dopo una vendita?', de: 'Diese Vorschläge nach einem Verkauf behalten?' },
    bv_q_oui: { fr: 'Oui, garder', en: 'Yes, keep', es: 'Sí, mantener', it: 'Sì, tieni', de: 'Ja, behalten' },
    bv_q_non: { fr: 'Non, plus jamais', en: 'No, never again', es: 'No, nunca más', it: 'No, mai più', de: 'Nein, nie wieder' },
    bv_reglage_titre: { fr: 'Après une vente', en: 'After a sale', es: 'Tras una venta', it: 'Dopo una vendita', de: 'Nach einem Verkauf' },
    bv_reglage: { fr: 'Suggestions d’offre après une vente', en: 'Plan suggestions after a sale', es: 'Sugerencias de plan tras una venta', it: 'Suggerimenti di piano dopo una vendita', de: 'Tarifvorschläge nach einem Verkauf' },
    bv_reglage_d: { fr: 'Au plus une fois par semaine, jamais pendant un travail du robot.', en: 'At most once a week, never while the robot is working.', es: 'Como mucho una vez por semana, nunca mientras el robot trabaja.', it: 'Al massimo una volta a settimana, mai mentre il robot lavora.', de: 'Höchstens einmal pro Woche, nie während der Roboter arbeitet.' },
    c_heure: { fr: '{n}/{max} cette heure', en: '{n}/{max} this hour', es: '{n}/{max} esta hora', it: '{n}/{max} quest’ora', de: '{n}/{max} diese Stunde' },
    c_heure_min: { fr: 'au moins {n}/{max} cette heure', en: 'at least {n}/{max} this hour', es: 'al menos {n}/{max} esta hora', it: 'almeno {n}/{max} quest’ora', de: 'mindestens {n}/{max} diese Stunde' },
    c_jour: { fr: '{n}/{max} aujourd’hui', en: '{n}/{max} today', es: '{n}/{max} hoy', it: '{n}/{max} oggi', de: '{n}/{max} heute' },
    c_maj: { fr: 'Version {v} disponible', en: 'Version {v} available', es: 'Versión {v} disponible', it: 'Versione {v} disponibile', de: 'Version {v} verfügbar' },
    c_maj_b: { fr: 'Mettre à jour', en: 'Update', es: 'Actualizar', it: 'Aggiorna', de: 'Aktualisieren' },
    c_maj_depassee: { fr: 'Extension dépassée · mise à jour nécessaire', en: 'Extension out of date · update needed', es: 'Extensión desfasada · hay que actualizar', it: 'Estensione superata · aggiornamento necessario', de: 'Erweiterung veraltet · Update nötig' },
    c_maj_comment: { fr: 'Comment ?', en: 'How?', es: '¿Cómo?', it: 'Come?', de: 'Wie?' },
    c_maj_orion1: { fr: 'Touche « Mettre à jour ».', en: 'Tap “Update”.', es: 'Toca «Actualizar».', it: 'Tocca «Aggiorna».', de: 'Tippe auf „Aktualisieren“.' },
    c_maj_orion2: { fr: 'Fichiers : touche le zip, puis Orion → Extensions → + → le dossier VRM-Orion.', en: 'Files: tap the zip, then Orion → Extensions → + → the VRM-Orion folder.', es: 'Archivos: toca el zip, luego Orion → Extensiones → + → la carpeta VRM-Orion.', it: 'File: tocca lo zip, poi Orion → Estensioni → + → la cartella VRM-Orion.', de: 'Dateien: Tippe auf das ZIP, dann Orion → Erweiterungen → + → den Ordner VRM-Orion.' },
    c_maj_orion3: { fr: 'Recharge cette page.', en: 'Reload this page.', es: 'Recarga esta página.', it: 'Ricarica questa pagina.', de: 'Lade diese Seite neu.' },
    c_maj_chrome1: { fr: 'Ouvre le fichier : il se dézippe.', en: 'Open the file: it unzips.', es: 'Abre el archivo: se descomprime.', it: 'Apri il file: si decomprime.', de: 'Öffne die Datei: sie wird entpackt.' },
    c_maj_chrome2: { fr: 'Remplace l’ancien dossier VRM.', en: 'Replace the old VRM folder.', es: 'Sustituye la carpeta VRM antigua.', it: 'Sostituisci la vecchia cartella VRM.', de: 'Ersetze den alten VRM-Ordner.' },
    c_maj_chrome3: { fr: 'chrome://extensions → ⟳ sur VRM.', en: 'chrome://extensions → ⟳ on VRM.', es: 'chrome://extensions → ⟳ en VRM.', it: 'chrome://extensions → ⟳ su VRM.', de: 'chrome://extensions → ⟳ bei VRM.' },
    c_favoris: { fr: 'Favoris', en: 'Favourites', es: 'Favoritos', it: 'Preferiti', de: 'Favoriten' },
    c_annonces: { fr: 'Annonces', en: 'Listings', es: 'Anuncios', it: 'Annunci', de: 'Anzeigen' },
    c_ventes: { fr: 'Ventes', en: 'Sales', es: 'Ventas', it: 'Vendite', de: 'Verkäufe' },
    c_achats: { fr: 'Achats', en: 'Purchases', es: 'Compras', it: 'Acquisti', de: 'Käufe' },
    c_ce_compte: { fr: 'Ce compte', en: 'This account', es: 'Esta cuenta', it: 'Questo account', de: 'Dieses Konto' },
    c_tous: { fr: 'Tous les comptes', en: 'All accounts', es: 'Todas las cuentas', it: 'Tutti gli account', de: 'Alle Konten' },
    c_details: { fr: 'Détails', en: 'Details', es: 'Detalles', it: 'Dettagli', de: 'Details' },
    c_fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    c_tout_arreter: { fr: 'Tout arrêter', en: 'Stop everything', es: 'Detener todo', it: 'Ferma tutto', de: 'Alles stoppen' },
    c_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Reanudar', it: 'Riprendi', de: 'Fortsetzen' },
    c_arret_en_cours: { fr: 'Arrêt…', en: 'Stopping…', es: 'Deteniendo…', it: 'Arresto…', de: 'Wird gestoppt…' },
    // ── les messages aux favoris ──
    f_titre: { fr: 'Messages aux favoris', en: 'Messages to favourites', es: 'Mensajes a favoritos', it: 'Messaggi ai preferiti', de: 'Nachrichten an Favoriten' },
    f_sur: { fr: '{n} sur {total}', en: '{n} of {total}', es: '{n} de {total}', it: '{n} su {total}', de: '{n} von {total}' },
    f_a_heure: { fr: '(à {h})', en: '(at {h})', es: '(a las {h})', it: '(alle {h})', de: '(um {h})' },
    // 5.421 — réponses rapides (sans IA), lots aux favoris, relance des offres ratées, Agent VRM.
    bm_agent: { fr: "Agent VRM", en: "VRM agent", es: "Agente VRM", it: "Agente VRM", de: "VRM-Agent" },
    bm_agent_sous: { fr: "Négocie par paliers, répond aux questions sûres", en: "Negotiates in steps and answers safe questions on its own", es: "Negocia por tramos y responde solo a las preguntas seguras", it: "Negozia a scaglioni e risponde da solo alle domande sicure", de: "Verhandelt in Stufen und beantwortet sichere Fragen selbst" },
    bm_reponses: { fr: "Réponses rapides", en: "Quick replies", es: "Respuestas rápidas", it: "Risposte rapide", de: "Schnellantworten" },
    bm_reponses_sous: { fr: "Tes réponses toutes prêtes, par question", en: "Your ready-made replies, by question", es: "Tus respuestas listas, por pregunta", it: "Le tue risposte pronte, per domanda", de: "Deine fertigen Antworten, je Frage" },
    bm_relance: { fr: "Relancer les offres ratées", en: "Follow up missed offers", es: "Reactivar ofertas perdidas", it: "Rilanciare le offerte perse", de: "Verpasste Angebote nachfassen" },
    bm_relance_sous: { fr: "Une contre-offre après une offre refusée ou expirée", en: "A counter-offer after a declined or expired offer", es: "Una contraoferta tras una oferta rechazada o caducada", it: "Una controfferta dopo un’offerta rifiutata o scaduta", de: "Ein Gegenangebot nach einem abgelehnten oder abgelaufenen Angebot" },
    rr_titre: { fr: "Réponses rapides", en: "Quick replies", es: "Respuestas rápidas", it: "Risposte rapide", de: "Schnellantworten" },
    rr_lecture: { fr: "Je lis la question…", en: "Reading the question…", es: "Leyendo la pregunta…", it: "Leggo la domanda…", de: "Ich lese die Frage…" },
    rr_pas_su: { fr: "Les réponses rapides n’ont pas pu être préparées.", en: "Quick replies could not be prepared.", es: "No se pudieron preparar las respuestas rápidas.", it: "Non è stato possibile preparare le risposte rapide.", de: "Schnellantworten konnten nicht vorbereitet werden." },
    rr_pas_lu: { fr: "Conversation pas encore lue : VRM la lit seul.", en: "Conversation not read yet: VRM reads it by itself.", es: "Conversación aún no leída: VRM la lee solo.", it: "Conversazione non ancora letta: VRM la legge da solo.", de: "Unterhaltung noch nicht gelesen: VRM liest sie von allein." },
    rr_mes_modeles: { fr: "Mes modèles", en: "My templates", es: "Mis plantillas", it: "I miei modelli", de: "Meine Vorlagen" },
    rr_envoyer: { fr: "Envoyer", en: "Send", es: "Enviar", it: "Invia", de: "Senden" },
    rr_modifier: { fr: "Modifier", en: "Edit", es: "Editar", it: "Modifica", de: "Bearbeiten" },
    rr_ia_absente: { fr: "Sans IA : mots-clés seulement. « Avec ma clé IA » n’est pas proposé : VRM ne garde aucune clé IA de vendeur.", en: "No AI: keywords only. “With my AI key” isn’t offered: VRM stores no seller AI key.", es: "Sin IA: solo palabras clave. «Con mi clave IA» no está disponible: VRM no guarda ninguna clave IA del vendedor.", it: "Senza IA: solo parole chiave. «Con la mia chiave IA» non è disponibile: VRM non conserva chiavi IA del venditore.", de: "Ohne KI: nur Stichwörter. „Mit meinem KI-Schlüssel“ gibt es nicht: VRM speichert keinen KI-Schlüssel des Verkäufers." },
    rr_c_dispo: { fr: "Disponibilité", en: "Availability", es: "Disponibilidad", it: "Disponibilità", de: "Verfügbarkeit" },
    rr_c_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    rr_c_envoi: { fr: "Envoi et délai", en: "Shipping and timing", es: "Envío y plazo", it: "Spedizione e tempi", de: "Versand und Dauer" },
    rr_c_lot: { fr: "Lot", en: "Bundle", es: "Lote", it: "Lotto", de: "Paket" },
    rr_c_prix: { fr: "Dernier prix", en: "Best price", es: "Último precio", it: "Ultimo prezzo", de: "Letzter Preis" },
    rr_c_etat: { fr: "État et défauts", en: "Condition and flaws", es: "Estado y defectos", it: "Condizioni e difetti", de: "Zustand und Mängel" },
    rr_c_authenticite: { fr: "Authenticité", en: "Authenticity", es: "Autenticidad", it: "Autenticità", de: "Echtheit" },
    rr_c_photos: { fr: "Photos en plus", en: "More photos", es: "Más fotos", it: "Altre foto", de: "Mehr Fotos" },
    rr_c_echange: { fr: "Échange", en: "Trade", es: "Intercambio", it: "Scambio", de: "Tausch" },
    rr_m_taille: { fr: "La taille de cette annonce n’est pas lue : pas de réponse proposée.", en: "This listing’s size isn’t known: no reply suggested.", es: "No se conoce la talla de este anuncio: no se propone respuesta.", it: "La taglia di questo annuncio non è nota: nessuna risposta proposta.", de: "Die Größe dieser Anzeige ist unbekannt: keine Antwort vorgeschlagen." },
    rr_m_prix: { fr: "Le prix de cette annonce n’est pas lu : pas de réponse proposée.", en: "This listing’s price isn’t known: no reply suggested.", es: "No se conoce el precio de este anuncio: no se propone respuesta.", it: "Il prezzo di questo annuncio non è noto: nessuna risposta proposta.", de: "Der Preis dieser Anzeige ist unbekannt: keine Antwort vorgeschlagen." },
    rr_m_article: { fr: "L’annonce de cette conversation n’est pas reconnue : pas de réponse proposée.", en: "This conversation’s listing isn’t recognised: no reply suggested.", es: "No se reconoce el anuncio de esta conversación: no se propone respuesta.", it: "L’annuncio di questa conversazione non è riconosciuto: nessuna risposta proposta.", de: "Die Anzeige dieser Unterhaltung ist unbekannt: keine Antwort vorgeschlagen." },
    rr_m_pseudo: { fr: "Le pseudo n’est pas lu : pas de réponse proposée.", en: "The username isn’t known: no reply suggested.", es: "No se conoce el usuario: no se propone respuesta.", it: "Il nome utente non è noto: nessuna risposta proposta.", de: "Der Nutzername ist unbekannt: keine Antwort vorgeschlagen." },
    rr_m_partie: { fr: "Cette annonce n’est plus en vente : « toujours disponible » n’est pas proposé.", en: "This listing is no longer for sale: “still available” isn’t suggested.", es: "Este anuncio ya no está a la venta: no se propone «sigue disponible».", it: "Questo annuncio non è più in vendita: «ancora disponibile» non viene proposto.", de: "Diese Anzeige ist nicht mehr im Verkauf: „noch verfügbar“ wird nicht vorgeschlagen." },
    rr_m_mini: { fr: "Ta réponse dirait ton prix mini : tu as choisi de ne pas le dire.", en: "Your reply would reveal your minimum price: you chose not to.", es: "Tu respuesta diría tu precio mínimo: elegiste no decirlo.", it: "La tua risposta direbbe il tuo prezzo minimo: hai scelto di non dirlo.", de: "Deine Antwort würde deinen Mindestpreis nennen: du hast das abgelehnt." },
    rr_m_interdit: { fr: "Ce texte contient un mot qui fait refuser le compte : pas proposé.", en: "This text contains a word that gets accounts refused: not suggested.", es: "Este texto contiene una palabra que hace rechazar la cuenta: no se propone.", it: "Questo testo contiene una parola che fa rifiutare l’account: non proposto.", de: "Dieser Text enthält ein Wort, das zur Sperre führt: nicht vorgeschlagen." },
    rr_m_autre: { fr: "Une information manque : pas de réponse proposée.", en: "Some information is missing: no reply suggested.", es: "Falta un dato: no se propone respuesta.", it: "Manca un’informazione: nessuna risposta proposta.", de: "Eine Angabe fehlt: keine Antwort vorgeschlagen." },
    rr_modeles_t: { fr: "Mes réponses, par question", en: "My replies, by question", es: "Mis respuestas, por pregunta", it: "Le mie risposte, per domanda", de: "Meine Antworten, je Frage" },
    rr_modeles_note: { fr: "Une ligne = une version (5 au plus). Variables : {pseudo} {article} {taille} {prix} {prix_mini}. Vide = le modèle de VRM, dans la langue de l’acheteur.", en: "One line = one version (5 max). Variables: {pseudo} {article} {taille} {prix} {prix_mini}. Empty = VRM’s template, in the buyer’s language.", es: "Una línea = una versión (5 como máximo). Variables: {pseudo} {article} {taille} {prix} {prix_mini}. Vacío = la plantilla de VRM, en el idioma del comprador.", it: "Una riga = una versione (5 al massimo). Variabili: {pseudo} {article} {taille} {prix} {prix_mini}. Vuoto = il modello di VRM, nella lingua dell’acquirente.", de: "Eine Zeile = eine Version (höchstens 5). Variablen: {pseudo} {article} {taille} {prix} {prix_mini}. Leer = die VRM-Vorlage in der Sprache des Käufers." },
    rr_defaut_ph: { fr: "Vide : le modèle de VRM", en: "Empty: VRM’s template", es: "Vacío: la plantilla de VRM", it: "Vuoto: il modello di VRM", de: "Leer: die VRM-Vorlage" },
    rr_reveler: { fr: "Dire mon prix mini ({prix_mini})", en: "Reveal my minimum price ({prix_mini})", es: "Decir mi precio mínimo ({prix_mini})", it: "Dire il mio prezzo minimo ({prix_mini})", de: "Meinen Mindestpreis nennen ({prix_mini})" },
    rr_reveler_note: { fr: "Éteint : une version qui le contient n’est jamais proposée. L’Agent VRM ne le dit jamais.", en: "Off: a version containing it is never suggested. The VRM agent never reveals it.", es: "Apagado: nunca se propone una versión que lo contenga. El agente VRM nunca lo dice.", it: "Spento: una versione che lo contiene non viene mai proposta. L’agente VRM non lo dice mai.", de: "Aus: eine Version damit wird nie vorgeschlagen. Der VRM-Agent nennt ihn nie." },
    // 5.783 (ext-accueil) — premiers pas, réponses de chaque article, lots proposables, mode vacances en un clic.
    pp_titre: { fr: "Premiers pas", en: "Getting started", es: "Primeros pasos", it: "Primi passi", de: "Erste Schritte" },
    pp_sous: { fr: "Quatre étapes, deux minutes.", en: "Four steps, two minutes.", es: "Cuatro pasos, dos minutos.", it: "Quattro passi, due minuti.", de: "Vier Schritte, zwei Minuten." },
    pp_e_vrm: { fr: "Créer ton compte VRM", en: "Create your VRM account", es: "Crea tu cuenta VRM", it: "Crea il tuo account VRM", de: "Dein VRM-Konto erstellen" },
    pp_e_vinted: { fr: "Ouvrir Vinted sur ton compte", en: "Open Vinted on your account", es: "Abre Vinted con tu cuenta", it: "Apri Vinted con il tuo account", de: "Vinted mit deinem Konto öffnen" },
    pp_e_repub: { fr: "Une première republication", en: "A first relisting", es: "Una primera republicación", it: "Una prima ripubblicazione", de: "Ein erstes Neueinstellen" },
    pp_e_rythme: { fr: "Choisir ton rythme", en: "Choose your pace", es: "Elige tu ritmo", it: "Scegli il tuo ritmo", de: "Tempo wählen" },
    pp_fait: { fr: "Fait", en: "Done", es: "Hecho", it: "Fatto", de: "Erledigt" },
    pp_essai: { fr: "Essai fait", en: "Trial done", es: "Prueba hecha", it: "Prova fatta", de: "Test erledigt" },
    pp_connecter: { fr: "Me connecter", en: "Sign in", es: "Conectarme", it: "Accedi", de: "Anmelden" },
    pp_ouvrir_vinted: { fr: "Ouvrir vinted.fr", en: "Open vinted.fr", es: "Abrir vinted.fr", it: "Apri vinted.fr", de: "vinted.fr öffnen" },
    pp_essayer: { fr: "Essayer", en: "Try it", es: "Probar", it: "Prova", de: "Ausprobieren" },
    pp_garder: { fr: "Garder le conseillé", en: "Keep recommended", es: "Mantener el recomendado", it: "Tieni il consigliato", de: "Empfehlung behalten" },
    pp_regler: { fr: "Régler", en: "Adjust", es: "Ajustar", it: "Regola", de: "Anpassen" },
    pp_faites: { fr: "Déjà fait : {n} sur 4", en: "Already done: {n} of 4", es: "Ya hecho: {n} de 4", it: "Già fatto: {n} su 4", de: "Schon erledigt: {n} von 4" },
    pp_passer: { fr: "Passer", en: "Skip", es: "Omitir", it: "Salta", de: "Überspringen" },
    pp_pret: { fr: "Tout est prêt.", en: "You’re all set.", es: "Todo está listo.", it: "È tutto pronto.", de: "Alles bereit." },
    pp_pas_su: { fr: "Pas su lire ton rythme.", en: "Couldn’t read your pace.", es: "No se pudo leer tu ritmo.", it: "Ritmo non letto.", de: "Tempo nicht gelesen." },
    pp_pourquoi: { fr: "Chaque étape se coche toute seule quand VRM la voit faite : connecté, ton compte dans l’onglet, une republication (un essai suffit : la vérification de l’atelier), ton rythme enregistré. « Passer » ferme ce parcours ; il se revoit dans Paramètres.", en: "Each step ticks itself when VRM sees it done: signed in, your account in the tab, a relisting (a trial is enough: the workshop check), your pace saved. “Skip” closes this guide; replay it from Settings.", es: "Cada paso se marca solo cuando VRM lo ve hecho: conectado, tu cuenta en la pestaña, una republicación (basta una prueba: la verificación del taller), tu ritmo guardado. «Omitir» cierra esta guía; se vuelve a ver en Ajustes.", it: "Ogni passo si spunta da solo quando VRM lo vede fatto: connesso, il tuo account nella scheda, una ripubblicazione (basta una prova: la verifica del laboratorio), il tuo ritmo salvato. «Salta» chiude la guida; si rivede in Impostazioni.", de: "Jeder Schritt hakt sich ab, sobald VRM ihn erledigt sieht: angemeldet, dein Konto im Tab, ein Neueinstellen (ein Test reicht: die Prüfung der Werkstatt), dein Tempo gespeichert. „Überspringen“ schließt die Anleitung; in den Einstellungen erneut ansehen." },
    pp_revoir: { fr: "Revoir les premiers pas", en: "Replay getting started", es: "Volver a ver los primeros pasos", it: "Rivedi i primi passi", de: "Erste Schritte erneut ansehen" },
    rart_titre: { fr: "Tes réponses pour cet article", en: "Your answers for this item", es: "Tus respuestas para este artículo", it: "Le tue risposte per questo articolo", de: "Deine Antworten zu diesem Artikel" },
    rart_noter: { fr: "Noter une réponse", en: "Save an answer", es: "Anotar una respuesta", it: "Annota una risposta", de: "Antwort notieren" },
    rart_ranger: { fr: "Ranger", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    rart_retirer: { fr: "Retirer", en: "Remove", es: "Quitar", it: "Rimuovi", de: "Entfernen" },
    rart_texte: { fr: "Ta réponse, telle qu’elle partira", en: "Your answer, exactly as it will be sent", es: "Tu respuesta, tal como se enviará", it: "La tua risposta, così come partirà", de: "Deine Antwort, genau so wie sie gesendet wird" },
    rart_sujet: { fr: "Sujet", en: "Topic", es: "Tema", it: "Argomento", de: "Thema" },
    rart_s_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    rart_s_mesures: { fr: "Mesures", en: "Measurements", es: "Medidas", it: "Misure", de: "Maße" },
    rart_s_boite: { fr: "Boîte", en: "Box", es: "Caja", it: "Scatola", de: "Karton" },
    rart_s_defauts: { fr: "Défauts", en: "Flaws", es: "Defectos", it: "Difetti", de: "Mängel" },
    rart_s_etat: { fr: "État", en: "Condition", es: "Estado", it: "Condizioni", de: "Zustand" },
    rart_s_envoi: { fr: "Envoi", en: "Shipping", es: "Envío", it: "Spedizione", de: "Versand" },
    rart_s_autre: { fr: "Autre", en: "Other", es: "Otro", it: "Altro", de: "Sonstiges" },
    rart_aucune: { fr: "Aucune réponse notée.", en: "No saved answer.", es: "Ninguna respuesta anotada.", it: "Nessuna risposta annotata.", de: "Keine notierte Antwort." },
    rart_pas_su: { fr: "Tes réponses : pas lues.", en: "Your answers: not read.", es: "Tus respuestas: no leídas.", it: "Le tue risposte: non lette.", de: "Deine Antworten: nicht gelesen." },
    rart_demande: { fr: "Demandé", en: "Asked", es: "Preguntado", it: "Richiesto", de: "Gefragt" },
    rart_pourquoi: { fr: "Rangées pour CET article (son numéro d’annonce), dans ton compte VRM. La réponse automatique les utilise d’abord, mot pour mot ; si l’acheteur demande aussi autre chose, la conversation reste à toi. Rien n’est inventé.", en: "Saved for THIS item (its listing number), in your VRM account. Automatic replies use them first, word for word; if the buyer also asks something else, the conversation stays yours. Nothing is made up.", es: "Guardadas para ESTE artículo (su número de anuncio), en tu cuenta VRM. La respuesta automática las usa primero, palabra por palabra; si el comprador pregunta otra cosa, la conversación queda para ti. Nada se inventa.", it: "Salvate per QUESTO articolo (il numero dell’annuncio), nel tuo account VRM. La risposta automatica le usa per prime, parola per parola; se l’acquirente chiede altro, la conversazione resta a te. Niente è inventato.", de: "Für DIESEN Artikel gespeichert (seine Anzeigennummer), in deinem VRM-Konto. Automatische Antworten nutzen sie zuerst, Wort für Wort; fragt der Käufer noch etwas anderes, bleibt das Gespräch bei dir. Nichts wird erfunden." },
    lot_sans_plancher_n: { fr: "{n} lot(s) sans prix plancher : pose un prix mini ou un prix d’achat.", en: "{n} bundle(s) without a floor price: set a minimum or purchase price.", es: "{n} lote(s) sin precio mínimo: pon un precio mínimo o de compra.", it: "{n} lotto/i senza prezzo minimo: imposta un prezzo minimo o d’acquisto.", de: "{n} Paket(e) ohne Mindestpreis: lege einen Mindest- oder Einkaufspreis fest." },
    lot_exclus_n: { fr: "{n} membre(s) exclu(s) par toi : aucun lot.", en: "{n} member(s) you excluded: no bundle.", es: "{n} miembro(s) excluido(s) por ti: ningún lote.", it: "{n} membro/i esclusi da te: nessun lotto.", de: "{n} von dir ausgeschlossene(s) Mitglied(er): kein Paket." },
    vv_titre: { fr: "Vacances en un clic", en: "One-click holiday", es: "Vacaciones en un clic", it: "Vacanza in un clic", de: "Urlaub mit einem Klick" },
    vv_sous: { fr: "Vinted en vacances, VRM en pause.", en: "Vinted on holiday, VRM paused.", es: "Vinted de vacaciones, VRM en pausa.", it: "Vinted in vacanza, VRM in pausa.", de: "Vinted im Urlaub, VRM pausiert." },
    vv_partir: { fr: "Partir — ce compte", en: "Go away — this account", es: "Irme — esta cuenta", it: "Parti — questo account", de: "Weg — dieses Konto" },
    vv_partir_tous: { fr: "Tous mes comptes", en: "All my accounts", es: "Todas mis cuentas", it: "Tutti i miei account", de: "Alle meine Konten" },
    vv_rentrer: { fr: "Je suis rentré", en: "I’m back", es: "Ya volví", it: "Sono tornato", de: "Ich bin zurück" },
    vv_q_compte: { fr: "Mettre ce compte en vacances sur Vinted et arrêter tout ce que VRM y fait ?", en: "Put this account on holiday on Vinted and stop everything VRM does there?", es: "¿Poner esta cuenta de vacaciones en Vinted y detener todo lo que VRM hace en ella?", it: "Mettere questo account in vacanza su Vinted e fermare tutto ciò che VRM vi fa?", de: "Dieses Konto auf Vinted in den Urlaub setzen und alles stoppen, was VRM dort tut?" },
    vv_q_tous: { fr: "Tous tes comptes : VRM s’arrête tout de suite ; chaque compte passe en vacances quand son onglet s’ouvre.", en: "All your accounts: VRM stops now; each account goes on holiday when its tab opens.", es: "Todas tus cuentas: VRM se detiene ya; cada cuenta pasa a vacaciones cuando se abre su pestaña.", it: "Tutti i tuoi account: VRM si ferma subito; ogni account va in vacanza quando si apre la sua scheda.", de: "Alle deine Konten: VRM stoppt sofort; jedes Konto geht in den Urlaub, sobald sein Tab geöffnet wird." },
    vv_oui: { fr: "Partir", en: "Go", es: "Irme", it: "Parti", de: "Los" },
    vv_e_fait: { fr: "En vacances · relu", en: "On holiday · checked", es: "De vacaciones · verificado", it: "In vacanza · verificato", de: "Im Urlaub · geprüft" },
    vv_e_deja: { fr: "Déjà en vacances", en: "Already on holiday", es: "Ya de vacaciones", it: "Già in vacanza", de: "Schon im Urlaub" },
    vv_e_file: { fr: "VRM en pause · Vinted à l’ouverture de son onglet", en: "VRM paused · Vinted when its tab opens", es: "VRM en pausa · Vinted al abrir su pestaña", it: "VRM in pausa · Vinted all’apertura della sua scheda", de: "VRM pausiert · Vinted, sobald sein Tab offen ist" },
    vv_e_echec: { fr: "VRM en pause · Vinted pas changé", en: "VRM paused · Vinted not changed", es: "VRM en pausa · Vinted sin cambiar", it: "VRM in pausa · Vinted non cambiato", de: "VRM pausiert · Vinted nicht geändert" },
    vv_e_verifier: { fr: "À vérifier sur Vinted", en: "Check on Vinted", es: "Comprobar en Vinted", it: "Da verificare su Vinted", de: "Auf Vinted prüfen" },
    vv_e_rouvrir: { fr: "Actif · Vinted rouvert à l’ouverture de son onglet", en: "Active · Vinted reopens when its tab opens", es: "Activa · Vinted se reabre al abrir su pestaña", it: "Attivo · Vinted riaperto all’apertura della sua scheda", de: "Aktiv · Vinted öffnet wieder, sobald sein Tab offen ist" },
    vv_e_rouvert: { fr: "Actif · Vinted rouvert, relu", en: "Active · Vinted reopened, checked", es: "Activa · Vinted reabierto, verificado", it: "Attivo · Vinted riaperto, verificato", de: "Aktiv · Vinted wieder offen, geprüft" },
    vv_e_echec_retour: { fr: "Actif · Vinted encore en vacances", en: "Active · Vinted still on holiday", es: "Activa · Vinted aún de vacaciones", it: "Attivo · Vinted ancora in vacanza", de: "Aktiv · Vinted noch im Urlaub" },
    vv_e_actif: { fr: "Actif", en: "Active", es: "Activa", it: "Attivo", de: "Aktiv" },
    vv_retour: { fr: "De retour. Mis de côté : {liste}.", en: "Back. Set aside: {liste}.", es: "De vuelta. Apartado: {liste}.", it: "Di ritorno. Messo da parte: {liste}.", de: "Zurück. Zurückgestellt: {liste}." },
    vv_retour_rien: { fr: "De retour. Rien n’a été mis de côté.", en: "Back. Nothing was set aside.", es: "De vuelta. Nada quedó apartado.", it: "Di ritorno. Niente è stato messo da parte.", de: "Zurück. Nichts wurde zurückgestellt." },
    vv_pourquoi: { fr: "« Partir » arrête tout de suite chaque geste de VRM sur le compte (messages, offres, republications, favoris ; les bordereaux restent possibles) et met Vinted en vacances dans l’onglet de ce compte ; « fait » seulement relu sur ton profil. Un compte dont l’onglet n’est pas ouvert reste « à l’ouverture de son onglet ». Au retour, Vinted est rouvert seulement là où VRM l’avait mis en vacances, et ce qui a été mis de côté est dit.", en: "“Go away” stops every VRM action on the account right away (messages, offers, relistings, favourites; shipping labels stay possible) and puts Vinted on holiday in that account’s tab; “done” only once read back on your profile. An account whose tab isn’t open stays “when its tab opens”. On return, Vinted reopens only where VRM put it on holiday, and what was set aside is listed.", es: "«Irme» detiene enseguida cada gesto de VRM en la cuenta (mensajes, ofertas, republicaciones, favoritos; las etiquetas de envío siguen posibles) y pone Vinted de vacaciones en la pestaña de esa cuenta; «hecho» solo tras releer tu perfil. Una cuenta sin pestaña abierta queda «al abrir su pestaña». Al volver, Vinted se reabre solo donde VRM lo puso de vacaciones, y se dice lo apartado.", it: "«Parti» ferma subito ogni gesto di VRM sull’account (messaggi, offerte, ripubblicazioni, preferiti; le etichette di spedizione restano possibili) e mette Vinted in vacanza nella scheda di quell’account; «fatto» solo riletto sul tuo profilo. Un account senza scheda aperta resta «all’apertura della sua scheda». Al ritorno, Vinted si riapre solo dove VRM l’aveva messo in vacanza, e si dice cosa è stato messo da parte.", de: "„Weg“ stoppt sofort jede VRM-Aktion auf dem Konto (Nachrichten, Angebote, Neueinstellungen, Favoriten; Versandetiketten bleiben möglich) und setzt Vinted im Tab dieses Kontos in den Urlaub; „erledigt“ erst nach erneutem Lesen deines Profils. Ein Konto ohne offenen Tab bleibt „sobald sein Tab offen ist“. Bei der Rückkehr wird Vinted nur dort wieder geöffnet, wo VRM es in den Urlaub gesetzt hat, und Zurückgestelltes wird genannt." },
    vv_pas_su: { fr: "État des vacances : pas lu.", en: "Holiday status: not read.", es: "Estado de vacaciones: no leído.", it: "Stato vacanza: non letto.", de: "Urlaubsstatus: nicht gelesen." },
    lot_titre: { fr: "Lots possibles · {n}", en: "Possible bundles · {n}", es: "Lotes posibles · {n}", it: "Lotti possibili · {n}", de: "Mögliche Pakete · {n}" },
    lot_mode: { fr: "Envoi", en: "Sending", es: "Envío", it: "Invio", de: "Versand" },
    lot_mode_essai: { fr: "Essai", en: "Trial", es: "Prueba", it: "Prova", de: "Test" },
    lot_mode_reel: { fr: "Envoyer", en: "Send", es: "Enviar", it: "Invia", de: "Senden" },
    lot_essai_ligne: { fr: "{n} articles à {s} : proposé {p}. Rien envoyé.", en: "{n} items at {s}: would offer {p}. Nothing sent.", es: "{n} artículos a {s}: propondría {p}. Nada enviado.", it: "{n} articoli a {s}: proporrebbe {p}. Niente inviato.", de: "{n} Artikel für {s}: Angebot {p}. Nichts gesendet." },
    lot_essai_vide: { fr: "Rien ne part. Les lots s’affichent ici.", en: "Nothing is sent. Bundles appear here.", es: "No se envía nada. Los lotes aparecen aquí.", it: "Non parte nulla. I lotti appaiono qui.", de: "Nichts wird gesendet. Pakete erscheinen hier." },
    lot_taux: { fr: "Réduction du lot", en: "Bundle discount", es: "Descuento del lote", it: "Sconto del lotto", de: "Paketrabatt" },
    lot_lecture: { fr: "Je cherche les lots…", en: "Looking for bundles…", es: "Buscando lotes…", it: "Cerco i lotti…", de: "Ich suche Pakete…" },
    lot_pas_su: { fr: "Les lots n’ont pas pu être calculés.", en: "Bundles could not be calculated.", es: "No se pudieron calcular los lotes.", it: "Non è stato possibile calcolare i lotti.", de: "Pakete konnten nicht berechnet werden." },
    lot_aucun: { fr: "Personne n’a aimé deux de tes articles en vente pour l’instant.", en: "Nobody has liked two of your items for sale yet.", es: "Por ahora nadie ha marcado dos de tus artículos en venta.", it: "Per ora nessuno ha messo tra i preferiti due tuoi articoli in vendita.", de: "Bisher hat niemand zwei deiner Artikel im Verkauf gemerkt." },
    lot_appris: { fr: "Le geste « lot » de Vinted a été vu sur ce compte ; VRM écrit le prix du lot dans le message, l’acheteur crée le lot.", en: "Vinted’s bundle gesture was seen on this account; VRM writes the bundle price in the message, the buyer creates the bundle.", es: "Se vio el gesto «lote» de Vinted en esta cuenta; VRM escribe el precio del lote en el mensaje y el comprador crea el lote.", it: "Il gesto «lotto» di Vinted è stato visto su questo account; VRM scrive il prezzo del lotto nel messaggio, l’acquirente crea il lotto.", de: "Die Paket-Geste von Vinted wurde auf diesem Konto gesehen; VRM schreibt den Paketpreis in die Nachricht, der Käufer erstellt das Paket." },
    lot_pas_appris: { fr: "VRM ne sait pas encore faire le lot sur Vinted : il écrit le prix du lot dans le message. Fais un lot une fois à la main, VRM le notera.", en: "VRM can’t make the bundle on Vinted yet: it writes the bundle price in the message. Make a bundle once by hand and VRM will note it.", es: "VRM aún no sabe crear el lote en Vinted: escribe el precio del lote en el mensaje. Haz un lote una vez a mano y VRM lo anotará.", it: "VRM non sa ancora creare il lotto su Vinted: scrive il prezzo del lotto nel messaggio. Crea un lotto una volta a mano, VRM lo annoterà.", de: "VRM kann das Paket auf Vinted noch nicht anlegen: es schreibt den Paketpreis in die Nachricht. Lege einmal ein Paket von Hand an, VRM merkt es sich." },
    lot_ligne: { fr: "Lot de {n} · @{pseudo}", en: "Bundle of {n} · @{pseudo}", es: "Lote de {n} · @{pseudo}", it: "Lotto di {n} · @{pseudo}", de: "Paket mit {n} · @{pseudo}" },
    lot_prix: { fr: "{prix} proposé (au lieu de {somme})", en: "{prix} offered (instead of {somme})", es: "{prix} propuesto (en lugar de {somme})", it: "{prix} proposto (invece di {somme})", de: "{prix} angeboten (statt {somme})" },
    lot_prix_remonte: { fr: "{prix} proposé : remonté à tes prix mini (au lieu de {somme})", en: "{prix} offered: raised to your minimum prices (instead of {somme})", es: "{prix} propuesto: subido a tus precios mínimos (en lugar de {somme})", it: "{prix} proposto: alzato ai tuoi prezzi minimi (invece di {somme})", de: "{prix} angeboten: auf deine Mindestpreise angehoben (statt {somme})" },
    lot_sans_plancher: { fr: "Pas de lot : un article n’a ni prix mini ni prix d’achat.", en: "No bundle: one item has neither a minimum nor a purchase price.", es: "Sin lote: un artículo no tiene precio mínimo ni de compra.", it: "Nessun lotto: un articolo non ha né prezzo minimo né prezzo d’acquisto.", de: "Kein Paket: ein Artikel hat weder Mindest- noch Einkaufspreis." },
    lot_plancher_prix: { fr: "Pas de lot : tes prix mini atteignent déjà la somme.", en: "No bundle: your minimum prices already reach the total.", es: "Sin lote: tus precios mínimos ya alcanzan la suma.", it: "Nessun lotto: i tuoi prezzi minimi raggiungono già la somma.", de: "Kein Paket: deine Mindestpreise erreichen schon die Summe." },
    lot_prix_pas_su: { fr: "Pas de lot : un prix n’est pas lu.", en: "No bundle: a price isn’t known.", es: "Sin lote: no se conoce un precio.", it: "Nessun lotto: un prezzo non è noto.", de: "Kein Paket: ein Preis ist unbekannt." },
    lot_envoyer: { fr: "Envoyer le lot", en: "Send bundle", es: "Enviar el lote", it: "Invia il lotto", de: "Paket senden" },
    lot_deja: { fr: "Déjà proposé", en: "Already offered", es: "Ya propuesto", it: "Già proposto", de: "Schon angeboten" },
    lot_confirme_q: { fr: "Écrire à @{pseudo} pour lui proposer ses {n} articles à {prix} ?", en: "Write to @{pseudo} to offer their {n} items for {prix}?", es: "¿Escribir a @{pseudo} para proponerle sus {n} artículos por {prix}?", it: "Scrivere a @{pseudo} per proporgli i suoi {n} articoli a {prix}?", de: "@{pseudo} schreiben und die {n} Artikel für {prix} anbieten?" },
    lot_oui: { fr: "Oui, envoyer", en: "Yes, send", es: "Sí, enviar", it: "Sì, invia", de: "Ja, senden" },
    lot_parti: { fr: "Lot proposé à {prix}.", en: "Bundle offered at {prix}.", es: "Lote propuesto a {prix}.", it: "Lotto proposto a {prix}.", de: "Paket für {prix} angeboten." },
    rel_titre: { fr: "Relancer seul", en: "Follow up on its own", es: "Reactivar solo", it: "Rilanciare da solo", de: "Selbst nachfassen" },
    rel_auto_note: { fr: "Éteint : rien ne part sans ton toucher. Allumé : mêmes garde-fous que l’acceptation automatique.", en: "Off: nothing is sent without your tap. On: same safeguards as automatic acceptance.", es: "Apagado: nada sale sin tu toque. Encendido: las mismas protecciones que la aceptación automática.", it: "Spento: niente parte senza il tuo tocco. Acceso: stesse protezioni dell’accettazione automatica.", de: "Aus: nichts geht ohne deinen Tipp raus. An: dieselben Schutzregeln wie die automatische Annahme." },
    rel_note: { fr: "Une seule relance par acheteur et par article, l’article toujours en vente, jamais sous ton prix mini (sinon ta règle).", en: "One follow-up per buyer and item, item still for sale, never below your minimum (otherwise your rule).", es: "Una sola reactivación por comprador y artículo, el artículo aún en venta, nunca por debajo de tu mínimo (si no, tu regla).", it: "Un solo rilancio per acquirente e articolo, articolo ancora in vendita, mai sotto il tuo minimo (altrimenti la tua regola).", de: "Ein Nachfassen pro Käufer und Artikel, Artikel noch im Verkauf, nie unter deinem Mindestpreis (sonst deine Regel)." },
    rel_jours: { fr: "Relancer après (jours)", en: "Follow up after (days)", es: "Reactivar tras (días)", it: "Rilanciare dopo (giorni)", de: "Nachfassen nach (Tagen)" },
    rel_taux: { fr: "Contre-offre : réduction (%)", en: "Counter-offer: discount (%)", es: "Contraoferta: descuento (%)", it: "Controfferta: sconto (%)", de: "Gegenangebot: Rabatt (%)" },
    rel_liste: { fr: "À relancer", en: "To follow up", es: "Por reactivar", it: "Da rilanciare", de: "Nachzufassen" },
    rel_lecture: { fr: "Je lis tes conversations…", en: "Reading your conversations…", es: "Leyendo tus conversaciones…", it: "Leggo le tue conversazioni…", de: "Ich lese deine Unterhaltungen…" },
    rel_pas_su: { fr: "La liste n’a pas pu être lue.", en: "The list could not be read.", es: "No se pudo leer la lista.", it: "Non è stato possibile leggere l’elenco.", de: "Die Liste konnte nicht gelesen werden." },
    rel_aucune: { fr: "Aucune offre refusée ou expirée à relancer.", en: "No declined or expired offer to follow up.", es: "Ninguna oferta rechazada o caducada por reactivar.", it: "Nessuna offerta rifiutata o scaduta da rilanciare.", de: "Kein abgelehntes oder abgelaufenes Angebot zum Nachfassen." },
    rel_pret: { fr: "Prête : proposer {prix}", en: "Ready: offer {prix}", es: "Lista: proponer {prix}", it: "Pronto: proporre {prix}", de: "Bereit: {prix} anbieten" },
    rel_attente: { fr: "{prix} à proposer à partir du {quand}", en: "{prix} to offer from {quand}", es: "{prix} a proponer a partir del {quand}", it: "{prix} da proporre dal {quand}", de: "{prix} ab dem {quand} anzubieten" },
    rel_refusee: { fr: "Offre de {offre} refusée", en: "Offer of {offre} declined", es: "Oferta de {offre} rechazada", it: "Offerta di {offre} rifiutata", de: "Angebot von {offre} abgelehnt" },
    rel_expiree: { fr: "Offre de {offre} expirée", en: "Offer of {offre} expired", es: "Oferta de {offre} caducada", it: "Offerta di {offre} scaduta", de: "Angebot von {offre} abgelaufen" },
    rel_r_deja: { fr: "Déjà relancé", en: "Already followed up", es: "Ya reactivado", it: "Già rilanciato", de: "Schon nachgefasst" },
    rel_r_vendu: { fr: "Plus en vente : pas de relance", en: "No longer for sale: no follow-up", es: "Ya no está a la venta: sin reactivación", it: "Non più in vendita: nessun rilancio", de: "Nicht mehr im Verkauf: kein Nachfassen" },
    rel_r_pas_su: { fr: "Pas sûr que l’article soit encore en vente : pas de relance", en: "Not sure the item is still for sale: no follow-up", es: "No es seguro que siga a la venta: sin reactivación", it: "Non è certo che sia ancora in vendita: nessun rilancio", de: "Unklar, ob der Artikel noch im Verkauf ist: kein Nachfassen" },
    rel_r_prix: { fr: "Prix de l’annonce pas lu : pas de relance", en: "Listing price unknown: no follow-up", es: "Precio del anuncio desconocido: sin reactivación", it: "Prezzo dell’annuncio non noto: nessun rilancio", de: "Anzeigenpreis unbekannt: kein Nachfassen" },
    rel_r_plancher: { fr: "Ni prix mini ni prix d’achat : pas de relance", en: "No minimum or purchase price: no follow-up", es: "Sin precio mínimo ni de compra: sin reactivación", it: "Né prezzo minimo né d’acquisto: nessun rilancio", de: "Weder Mindest- noch Einkaufspreis: kein Nachfassen" },
    rel_r_plancher_prix: { fr: "Ton prix mini atteint le prix : pas de relance", en: "Your minimum reaches the price: no follow-up", es: "Tu mínimo alcanza el precio: sin reactivación", it: "Il tuo minimo raggiunge il prezzo: nessun rilancio", de: "Dein Mindestpreis erreicht den Preis: kein Nachfassen" },
    rel_r_date: { fr: "Date de l’offre pas lue : pas de relance", en: "Offer date unknown: no follow-up", es: "Fecha de la oferta desconocida: sin reactivación", it: "Data dell’offerta non nota: nessun rilancio", de: "Angebotsdatum unbekannt: kein Nachfassen" },
    rel_envoyer: { fr: "Relancer à {prix}", en: "Follow up at {prix}", es: "Reactivar a {prix}", it: "Rilancia a {prix}", de: "Für {prix} nachfassen" },
    rel_confirme_q: { fr: "Proposer {prix} à @{pseudo} ?", en: "Offer {prix} to @{pseudo}?", es: "¿Proponer {prix} a @{pseudo}?", it: "Proporre {prix} a @{pseudo}?", de: "@{pseudo} {prix} anbieten?" },
    rel_oui: { fr: "Oui, envoyer l’offre", en: "Yes, send the offer", es: "Sí, enviar la oferta", it: "Sì, invia l’offerta", de: "Ja, Angebot senden" },
    rel_parti: { fr: "Contre-offre de {prix} envoyée.", en: "Counter-offer of {prix} sent.", es: "Contraoferta de {prix} enviada.", it: "Controfferta di {prix} inviata.", de: "Gegenangebot über {prix} gesendet." },
    rel_confirme_auto: { fr: "VRM enverra seul chaque relance prête, une par acheteur et par article, au hasard de 3 à 20 min après, dans tes limites.", en: "VRM will send each ready follow-up on its own, one per buyer and item, 3 to 20 min later at random, within your limits.", es: "VRM enviará solo cada reactivación lista, una por comprador y artículo, entre 3 y 20 min después al azar, dentro de tus límites.", it: "VRM invierà da solo ogni rilancio pronto, uno per acquirente e articolo, da 3 a 20 min dopo a caso, nei tuoi limiti.", de: "VRM sendet jedes fertige Nachfassen selbst, eines pro Käufer und Artikel, zufällig 3 bis 20 Min. später, in deinen Grenzen." },
    ag_titre: { fr: "Agent VRM", en: "VRM agent", es: "Agente VRM", it: "Agente VRM", de: "VRM-Agent" },
    ag_etat_note: { fr: "Éteint par défaut. Un seul compte à la fois : celui de l’onglet.", en: "Off by default. One account at a time: the tab’s account.", es: "Apagado por defecto. Una cuenta a la vez: la de la pestaña.", it: "Spento per impostazione. Un account alla volta: quello della scheda.", de: "Standardmäßig aus. Ein Konto zur Zeit: das des Tabs." },
    ag_resume: { fr: "À chaque offre, il applique tes paliers : accepter au-dessus de ton prix mini, contre-offre au palier suivant, refuser sous ton seuil de refus. Il répond seul aux questions sûres (disponibilité, taille, envoi, lot, photos) avec tes modèles ; le reste est « à toi ».", en: "On each offer it applies your steps: accept above your minimum, counter at the next step, decline below your refusal threshold. It answers safe questions (availability, size, shipping, bundle, photos) with your templates; the rest is “yours”.", es: "En cada oferta aplica tus tramos: aceptar por encima de tu mínimo, contraoferta en el tramo siguiente, rechazar por debajo de tu umbral. Responde solo a las preguntas seguras (disponibilidad, talla, envío, lote, fotos) con tus plantillas; lo demás es «tuyo».", it: "A ogni offerta applica i tuoi scaglioni: accettare sopra il tuo minimo, controfferta allo scaglione successivo, rifiutare sotto la tua soglia. Risponde da solo alle domande sicure (disponibilità, taglia, spedizione, lotto, foto) con i tuoi modelli; il resto è «tuo».", de: "Bei jedem Angebot wendet er deine Stufen an: annehmen über deinem Mindestpreis, Gegenangebot auf der nächsten Stufe, ablehnen unter deiner Schwelle. Sichere Fragen (Verfügbarkeit, Größe, Versand, Paket, Fotos) beantwortet er mit deinen Vorlagen; der Rest ist „deins“." },
    ag_negocier: { fr: "Négocier les offres", en: "Negotiate offers", es: "Negociar las ofertas", it: "Negoziare le offerte", de: "Angebote verhandeln" },
    ag_negocier_note: { fr: "Jamais sous ton prix mini (sinon ta règle) ; sans les deux, il ne négocie pas cet article et le dit.", en: "Never below your minimum (otherwise your rule); without either, it doesn’t negotiate that item and says so.", es: "Nunca por debajo de tu mínimo (si no, tu regla); sin ninguno de los dos, no negocia ese artículo y lo dice.", it: "Mai sotto il tuo minimo (altrimenti la tua regola); senza nessuno dei due, non negozia quell’articolo e lo dice.", de: "Nie unter deinem Mindestpreis (sonst deine Regel); ohne beides verhandelt er diesen Artikel nicht und sagt es." },
    ag_negocier_note_art: { fr: "Jamais sous ton prix mini (sinon ta règle) ; sans les deux, il ne négocie pas cet article et le dit.", en: "Never below your minimum (otherwise your rule); without either, it doesn’t negotiate that item and says so.", es: "Nunca por debajo de tu mínimo (si no, tu regla); sin ninguno de los dos, no negocia ese artículo y lo dice.", it: "Mai sotto il tuo minimo (altrimenti la tua regola); senza nessuno dei due, non negozia quell’articolo e lo dice.", de: "Nie unter deinem Mindestpreis (sonst deine Regel); ohne beides verhandelt er diesen Artikel nicht und sagt es." },
    ag_repondre: { fr: "Répondre aux questions sûres", en: "Answer safe questions", es: "Responder a las preguntas seguras", it: "Rispondere alle domande sicure", de: "Sichere Fragen beantworten" },
    ag_repondre_note: { fr: "Une réponse par question, jamais deux messages d’affilée, jamais ton prix mini.", en: "One reply per question, never two messages in a row, never your minimum price.", es: "Una respuesta por pregunta, nunca dos mensajes seguidos, nunca tu precio mínimo.", it: "Una risposta per domanda, mai due messaggi di fila, mai il tuo prezzo minimo.", de: "Eine Antwort pro Frage, nie zwei Nachrichten hintereinander, nie dein Mindestpreis." },
    ag_essai: { fr: "Commencer en mode Essai", en: "Start in trial mode", es: "Empezar en modo prueba", it: "Iniziare in modalità prova", de: "Im Testmodus starten" },
    ag_essai_note: { fr: "Il montre ce qu’il aurait fait, sans rien envoyer.", en: "It shows what it would have done, without sending anything.", es: "Muestra lo que habría hecho, sin enviar nada.", it: "Mostra cosa avrebbe fatto, senza inviare nulla.", de: "Er zeigt, was er getan hätte, ohne etwas zu senden." },
    ag_essai_jours: { fr: "Durée de l’essai (jours)", en: "Trial length (days)", es: "Duración de la prueba (días)", it: "Durata della prova (giorni)", de: "Testdauer (Tage)" },
    ag_calme: { fr: "Heures calmes", en: "Quiet hours", es: "Horas tranquilas", it: "Ore tranquille", de: "Ruhezeiten" },
    ag_calme_note: { fr: "De … à … (heure de Paris) : aucune réponse automatique.", en: "From … to … (Paris time): no automatic reply.", es: "De … a … (hora de París): ninguna respuesta automática.", it: "Dalle … alle … (ora di Parigi): nessuna risposta automatica.", de: "Von … bis … (Pariser Zeit): keine automatische Antwort." },
    ag_gardes: { fr: "Chaque décision est écrite au journal avant le geste. Vérification, pause de Vinted (403/429) ou compte bloqué : l’agent s’arrête et te prévient.", en: "Each decision is logged before the action. Verification, Vinted pause (403/429) or blocked account: the agent stops and tells you.", es: "Cada decisión se anota antes del gesto. Verificación, pausa de Vinted (403/429) o cuenta bloqueada: el agente se detiene y te avisa.", it: "Ogni decisione è annotata prima del gesto. Verifica, pausa di Vinted (403/429) o account bloccato: l’agente si ferma e ti avvisa.", de: "Jede Entscheidung wird vor der Aktion protokolliert. Prüfung, Vinted-Pause (403/429) oder gesperrtes Konto: der Agent hält an und sagt es dir." },
    ag_confirme_resume: { fr: "Il acceptera, contre-offrira ou refusera seul selon tes paliers, et répondra seul aux questions sûres.", en: "It will accept, counter or decline on its own following your steps, and answer safe questions on its own.", es: "Aceptará, contraofertará o rechazará solo según tus tramos, y responderá solo a las preguntas seguras.", it: "Accetterà, farà controfferte o rifiuterà da solo secondo i tuoi scaglioni, e risponderà da solo alle domande sicure.", de: "Er nimmt an, macht Gegenangebote oder lehnt ab nach deinen Stufen und beantwortet sichere Fragen selbst." },
    ag_confirme_essai: { fr: "Mode Essai pendant {n} jours : rien ne partira, tu verras ce qu’il aurait fait.", en: "Trial mode for {n} days: nothing will be sent, you’ll see what it would have done.", es: "Modo prueba durante {n} días: no se enviará nada, verás lo que habría hecho.", it: "Modalità prova per {n} giorni: non partirà nulla, vedrai cosa avrebbe fatto.", de: "Testmodus für {n} Tage: nichts wird gesendet, du siehst, was er getan hätte." },
    ag_confirme_reel: { fr: "Sans essai : les gestes partiront dès maintenant ({n} j d’essai ignorés).", en: "No trial: actions will start now ({n} trial days skipped).", es: "Sin prueba: los gestos saldrán desde ahora ({n} días de prueba omitidos).", it: "Senza prova: i gesti partiranno da subito ({n} giorni di prova ignorati).", de: "Ohne Test: Aktionen starten sofort ({n} Testtage übersprungen)." },
    ag_oui: { fr: "Oui", en: "Yes", es: "Sí", it: "Sì", de: "Ja" },
    ag_non: { fr: "Non", en: "No", es: "No", it: "No", de: "Nein" },
    rac_titre: { fr: "Répondre aux acheteurs", en: "Reply to buyers", es: "Responder a los compradores", it: "Rispondere agli acquirenti", de: "Käufern antworten" },
    rac_pas_su: { fr: "Le journal des réponses n’a pas pu être lu.", en: "The reply log could not be read.", es: "No se pudo leer el registro de respuestas.", it: "Non è stato possibile leggere il registro delle risposte.", de: "Das Antwortprotokoll konnte nicht gelesen werden." },
    rac_ia_ok: { fr: "Réponses écrites : prêtes.", en: "Written replies: ready.", es: "Respuestas escritas: listas.", it: "Risposte scritte: pronte.", de: "Geschriebene Antworten: bereit." },
    rac_ia_tel: { fr: "Réponses écrites : à préparer une fois (dans VRM → Automatisations).", en: "Written replies: set up once (in VRM → Automations).", es: "Respuestas escritas: preparar una vez (en VRM → Automatismos).", it: "Risposte scritte: da preparare una volta (in VRM → Automatismi).", de: "Geschriebene Antworten: einmal einrichten (in VRM → Automatisierungen)." },
    rac_ia_cours: { fr: "Réponses écrites : préparation en cours.", en: "Written replies: setting up.", es: "Respuestas escritas: preparando.", it: "Risposte scritte: preparazione in corso.", de: "Geschriebene Antworten: wird eingerichtet." },
    rac_ia_offre: { fr: "Réponses écrites : avec Pro. Ici : réponses sûres seulement.", en: "Written replies: with Pro. Here: safe replies only.", es: "Respuestas escritas: con Pro. Aquí: solo respuestas seguras.", it: "Risposte scritte: con Pro. Qui: solo risposte sicure.", de: "Geschriebene Antworten: mit Pro. Hier: nur sichere Antworten." },
    rac_ia_offre_passu: { fr: "Offre pas relue : réponses sûres seulement.", en: "Plan not read: safe replies only.", es: "Plan no leído: solo respuestas seguras.", it: "Piano non letto: solo risposte sicure.", de: "Abo nicht gelesen: nur sichere Antworten." },
    rac_ia_absente: { fr: "L’IA marche sur Chrome pour ordinateur. Sans elle : réponses sûres seulement.", en: "The AI works on desktop Chrome. Without it: safe replies only.", es: "La IA funciona en Chrome para ordenador. Sin ella: solo respuestas seguras.", it: "L’IA funziona su Chrome per computer. Senza: solo risposte sicure.", de: "Die KI läuft auf Chrome für Computer. Ohne sie: nur sichere Antworten." },
    rac_eteint: { fr: "Éteint sur ce compte (s’allume dans VRM → Automatisations).", en: "Off on this account (turn on in VRM → Automations).", es: "Apagado en esta cuenta (se enciende en VRM → Automatismos).", it: "Spento su questo account (si accende in VRM → Automatismi).", de: "Aus für dieses Konto (in VRM → Automatisierungen einschalten)." },
    rac_essai: { fr: "Mode essai : rien ne part, tout est noté.", en: "Trial mode: nothing is sent, everything is logged.", es: "Modo prueba: no sale nada, todo se anota.", it: "Modalità prova: non parte nulla, tutto è annotato.", de: "Testmodus: nichts wird gesendet, alles wird notiert." },
    rac_reel: { fr: "Mode réel : les réponses partent seules.", en: "Live mode: replies go out on their own.", es: "Modo real: las respuestas salen solas.", it: "Modalità reale: le risposte partono da sole.", de: "Echtmodus: Antworten gehen selbst raus." },
    rac_aurait: { fr: "J’aurais envoyé : « {t} »", en: "I would have sent: “{t}”", es: "Habría enviado: «{t}»", it: "Avrei inviato: «{t}»", de: "Ich hätte gesendet: „{t}“" },
    rac_fait: { fr: "Envoyé : « {t} »", en: "Sent: “{t}”", es: "Enviado: «{t}»", it: "Inviato: «{t}»", de: "Gesendet: „{t}“" },
    rac_prevu: { fr: "Va partir : « {t} »", en: "About to send: “{t}”", es: "Va a salir: «{t}»", it: "Sta per partire: «{t}»", de: "Wird gesendet: „{t}“" },
    rac_offre: { fr: "(offre {m})", en: "(offer {m})", es: "(oferta {m})", it: "(offerta {m})", de: "(Angebot {m})" },
    rac_a_toi: { fr: "À toi : rien n’est parti.", en: "Your turn: nothing was sent.", es: "Te toca: no salió nada.", it: "Tocca a te: non è partito nulla.", de: "Du bist dran: nichts gesendet." },
    rac_annule: { fr: "Annulée : rien n’est parti.", en: "Cancelled: nothing was sent.", es: "Anulada: no salió nada.", it: "Annullata: non è partito nulla.", de: "Abgebrochen: nichts gesendet." },
    rac_autre: { fr: "Rien n’est parti.", en: "Nothing was sent.", es: "No salió nada.", it: "Non è partito nulla.", de: "Nichts gesendet." },
    rac_src_ia: { fr: "écrit par l’IA", en: "written by the AI", es: "escrito por la IA", it: "scritto dall’IA", de: "von der KI geschrieben" },
    rac_src_modele: { fr: "modèle", en: "template", es: "plantilla", it: "modello", de: "Vorlage" },
    rac_arrete: { fr: "Arrêté sur un frein de Vinted : rallume dans VRM quand c’est réglé.", en: "Stopped by a Vinted brake: turn back on in VRM when it’s solved.", es: "Detenido por un freno de Vinted: vuelve a encender en VRM cuando esté resuelto.", it: "Fermato da un freno di Vinted: riaccendi in VRM quando è risolto.", de: "Durch eine Vinted-Bremse gestoppt: in VRM wieder einschalten, wenn es gelöst ist." },
    rac_manque: { fr: "Question à laquelle je n’ai pas la réponse : {s} — à toi", en: "Question I can’t answer: {s} — your turn", es: "Pregunta sin respuesta: {s} — te toca", it: "Domanda senza risposta: {s} — tocca a te", de: "Frage ohne Antwort: {s} — du bist dran" },
    rac_vide: { fr: "Aucune réponse pour l’instant.", en: "No reply yet.", es: "Ninguna respuesta por ahora.", it: "Nessuna risposta per ora.", de: "Noch keine Antwort." },
    ag_tableau: { fr: "Tableau de bord", en: "Dashboard", es: "Panel", it: "Pannello", de: "Übersicht" },
    ag_lecture: { fr: "Je lis le journal de l’agent…", en: "Reading the agent’s log…", es: "Leyendo el registro del agente…", it: "Leggo il registro dell’agente…", de: "Ich lese das Protokoll des Agenten…" },
    ag_pas_su: { fr: "Le journal de l’agent n’a pas pu être lu.", en: "The agent’s log could not be read.", es: "No se pudo leer el registro del agente.", it: "Non è stato possibile leggere il registro dell’agente.", de: "Das Protokoll des Agenten konnte nicht gelesen werden." },
    ag_arrete: { fr: "Agent arrêté ({raison}) : Vinted a freiné ce compte. Rallume-le quand c’est réglé.", en: "Agent stopped ({raison}): Vinted slowed this account. Turn it back on once it’s sorted.", es: "Agente detenido ({raison}): Vinted frenó esta cuenta. Vuelve a encenderlo cuando esté resuelto.", it: "Agente fermo ({raison}): Vinted ha frenato questo account. Riaccendilo quando è risolto.", de: "Agent angehalten ({raison}): Vinted hat dieses Konto gebremst. Schalte ihn wieder ein, wenn es geklärt ist." },
    ag_essai_en_cours: { fr: "Mode Essai jusqu’au {quand} : rien ne part.", en: "Trial mode until {quand}: nothing is sent.", es: "Modo prueba hasta el {quand}: no sale nada.", it: "Modalità prova fino al {quand}: non parte nulla.", de: "Testmodus bis {quand}: nichts wird gesendet." },
    ag_t_jour: { fr: "Décisions aujourd’hui", en: "Decisions today", es: "Decisiones hoy", it: "Decisioni oggi", de: "Entscheidungen heute" },
    ag_t_attente: { fr: "En attente", en: "Pending", es: "Pendientes", it: "In attesa", de: "Ausstehend" },
    ag_t_a_toi: { fr: "À toi", en: "Yours", es: "Para ti", it: "Per te", de: "Für dich" },
    ag_t_taux: { fr: "Taux d’acceptation", en: "Acceptance rate", es: "Tasa de aceptación", it: "Tasso di accettazione", de: "Annahmequote" },
    ag_aucune: { fr: "Aucune décision pour l’instant.", en: "No decision yet.", es: "Ninguna decisión por ahora.", it: "Nessuna decisione per ora.", de: "Noch keine Entscheidung." },
    ag_g_accepter: { fr: "Accepter l’offre", en: "Accept offer", es: "Aceptar la oferta", it: "Accettare l’offerta", de: "Angebot annehmen" },
    ag_g_contre: { fr: "Contre-offre", en: "Counter-offer", es: "Contraoferta", it: "Controfferta", de: "Gegenangebot" },
    ag_g_refuser: { fr: "Refuser l’offre", en: "Decline offer", es: "Rechazar la oferta", it: "Rifiutare l’offerta", de: "Angebot ablehnen" },
    ag_g_repondre: { fr: "Réponse", en: "Reply", es: "Respuesta", it: "Risposta", de: "Antwort" },
    ag_g_a_toi: { fr: "À toi de répondre", en: "Yours to answer", es: "Te toca responder", it: "Tocca a te rispondere", de: "Du bist dran" },
    ag_e_prevu: { fr: "prévu", en: "scheduled", es: "previsto", it: "previsto", de: "geplant" },
    ag_e_envol: { fr: "en cours", en: "in progress", es: "en curso", it: "in corso", de: "läuft" },
    ag_e_fait: { fr: "fait", en: "done", es: "hecho", it: "fatto", de: "erledigt" },
    ag_e_essai: { fr: "essai : il l’aurait fait", en: "trial: it would have done it", es: "prueba: lo habría hecho", it: "prova: l’avrebbe fatto", de: "Test: hätte er getan" },
    ag_e_a_toi: { fr: "à toi", en: "yours", es: "para ti", it: "per te", de: "für dich" },
    ag_e_saute: { fr: "sauté (changé depuis)", en: "skipped (changed since)", es: "omitido (cambió desde entonces)", it: "saltato (cambiato nel frattempo)", de: "übersprungen (seitdem geändert)" },
    ag_e_refuse: { fr: "refusé par Vinted", en: "refused by Vinted", es: "rechazado por Vinted", it: "rifiutato da Vinted", de: "von Vinted abgelehnt" },
    ag_e_incertain: { fr: "pas confirmé", en: "not confirmed", es: "no confirmado", it: "non confermato", de: "nicht bestätigt" },
    ag_offre_de: { fr: "offre de {m}", en: "offer of {m}", es: "oferta de {m}", it: "offerta di {m}", de: "Angebot von {m}" },
    ag_r_palier: { fr: "palier suivant de tes tranches", en: "next step of your ranges", es: "siguiente tramo de tus rangos", it: "scaglione successivo", de: "nächste Stufe deiner Spannen" },
    ag_r_flexible: { fr: "« rester flexible » : à moins de ton écart", en: "“stay flexible”: within your margin", es: "«ser flexible»: dentro de tu margen", it: "«restare flessibile»: entro il tuo margine", de: "„flexibel bleiben“: innerhalb deines Spielraums" },
    ag_r_seuil: { fr: "au-dessus de ton prix mini", en: "above your minimum price", es: "por encima de tu precio mínimo", it: "sopra il tuo prezzo minimo", de: "über deinem Mindestpreis" },
    ag_r_refus: { fr: "sous ton seuil de refus", en: "below your refusal threshold", es: "por debajo de tu umbral de rechazo", it: "sotto la tua soglia di rifiuto", de: "unter deiner Ablehnungsschwelle" },
    ag_r_plancher: { fr: "ni prix mini ni prix d’achat : il ne négocie pas", en: "no minimum or purchase price: it does not negotiate", es: "sin precio mínimo ni de compra: no negocia", it: "né prezzo minimo né d’acquisto: non negozia", de: "weder Mindest- noch Einkaufspreis: er verhandelt nicht" },
    ag_r_prix: { fr: "prix de l’annonce pas lu", en: "listing price unknown", es: "precio del anuncio desconocido", it: "prezzo dell’annuncio non noto", de: "Anzeigenpreis unbekannt" },
    ag_r_en_vente: { fr: "pas prouvée en vente : il n’accepte pas", en: "not proven for sale: it does not accept", es: "no está probado que siga a la venta: no acepta", it: "non è provato che sia in vendita: non accetta", de: "nicht nachweislich im Verkauf: er nimmt nicht an" },
    ag_r_double: { fr: "double vente pas exclue : il n’accepte pas", en: "double sale not ruled out: it does not accept", es: "no se descarta una doble venta: no acepta", it: "doppia vendita non esclusa: non accetta", de: "Doppelverkauf nicht ausgeschlossen: er nimmt nicht an" },
    ag_r_sous_plancher: { fr: "sous ton plancher", en: "below your floor", es: "por debajo de tu mínimo", it: "sotto il tuo minimo", de: "unter deiner Untergrenze" },
    ag_r_paliers: { fr: "plus de palier possible", en: "no step left", es: "ningún tramo posible", it: "nessuno scaglione possibile", de: "keine Stufe mehr möglich" },
    ag_r_ambigue: { fr: "question pas reconnue", en: "question not recognised", es: "pregunta no reconocida", it: "domanda non riconosciuta", de: "Frage nicht erkannt" },
    ag_r_plusieurs: { fr: "plusieurs questions mélangées", en: "several questions mixed", es: "varias preguntas mezcladas", it: "più domande insieme", de: "mehrere Fragen gemischt" },
    ag_r_photos: { fr: "pas d’autres photos sur l’annonce", en: "no other photos on the listing", es: "no hay más fotos en el anuncio", it: "nessun’altra foto nell’annuncio", de: "keine weiteren Fotos in der Anzeige" },
    ag_r_partie: { fr: "annonce pas prouvée en vente", en: "listing not proven for sale", es: "anuncio no probado a la venta", it: "annuncio non provato in vendita", de: "Anzeige nicht nachweislich im Verkauf" },
    ag_r_mini: { fr: "la réponse dirait ton prix mini", en: "the reply would reveal your minimum", es: "la respuesta diría tu mínimo", it: "la risposta direbbe il tuo minimo", de: "die Antwort würde deinen Mindestpreis nennen" },
    ag_r_risque: { fr: "litige, retour, réclamation ou hors plateforme", en: "dispute, return, complaint or off-platform", es: "disputa, devolución, reclamación o fuera de la plataforma", it: "controversia, reso, reclamo o fuori piattaforma", de: "Streit, Rückgabe, Beschwerde oder außerhalb der Plattform" },
    ag_r_categorie: { fr: "question qu’il ne traite pas seul", en: "a question it does not handle alone", es: "pregunta que no trata solo", it: "domanda che non gestisce da solo", de: "Frage, die er nicht allein beantwortet" },
    ag_r_info: { fr: "une information manque", en: "some information is missing", es: "falta un dato", it: "manca un’informazione", de: "eine Angabe fehlt" },
    ag_r_autre: { fr: "autre raison", en: "other reason", es: "otra razón", it: "altro motivo", de: "anderer Grund" },
    ag_voir: { fr: "Voir", en: "View", es: "Ver", it: "Vedi", de: "Ansehen" },
    f_prochain: { fr: 'prochain dans {dans}', en: 'next in {dans}', es: 'siguiente en {dans}', it: 'prossimo tra {dans}', de: 'nächste in {dans}' },
    f_part: { fr: 'un message part', en: 'a message is being sent', es: 'se envía un mensaje', it: 'un messaggio sta partendo', de: 'eine Nachricht wird gesendet' },
    f_pas: { fr: '{n} pas envoyé(s)', en: '{n} not sent', es: '{n} no enviado(s)', it: '{n} non inviato/i', de: '{n} nicht gesendet' },
    f_garde: { fr: 'Garde cet onglet ouvert : les messages partent d’ici, un par un.', en: 'Keep this tab open: messages go from here, one by one.', es: 'Deja esta pestaña abierta: los mensajes salen de aquí, uno a uno.', it: 'Tieni aperta questa scheda: i messaggi partono da qui, uno alla volta.', de: 'Lass diesen Tab offen: Die Nachrichten gehen von hier, eine nach der anderen.' },
    q_ouverture: { fr: 'Vinted vient d’être ouvert : VRM attend un peu', en: 'Vinted was just opened: VRM waits a little', es: 'Vinted acaba de abrirse: VRM espera un poco', it: 'Vinted è appena stato aperto: VRM aspetta un po’', de: 'Vinted wurde gerade geöffnet: VRM wartet kurz' },
    q_sorte: { fr: '{n} par heure maximum', en: '{n} per hour maximum', es: '{n} por hora como máximo', it: '{n} all’ora al massimo', de: 'höchstens {n} pro Stunde' },
    q_heure: { fr: '50 actions par heure maximum', en: '50 actions per hour maximum', es: '50 acciones por hora como máximo', it: '50 azioni all’ora al massimo', de: 'höchstens 50 Aktionen pro Stunde' },
    q_jour: { fr: 'limite du jour atteint', en: 'daily limit reached', es: 'límite diario alcanzado', it: 'limite giornaliero raggiunto', de: 'Tageslimit erreicht' },
    q_rythme: { fr: 'ton espacement entre deux messages', en: 'your spacing between two messages', es: 'tu intervalo entre dos mensajes', it: 'il tuo intervallo tra due messaggi', de: 'dein Abstand zwischen zwei Nachrichten' },
    q_autre: { fr: 'un autre compte vient d’agir', en: 'another account just acted', es: 'otra cuenta acaba de actuar', it: 'un altro account ha appena agito', de: 'ein anderes Konto hat gerade gehandelt' },
    q_serie: { fr: 'la même série vient de passer sur un autre compte', en: 'the same series just ran on another account', es: 'la misma serie acaba de pasar en otra cuenta', it: 'la stessa serie è appena passata su un altro account', de: 'dieselbe Serie lief gerade auf einem anderen Konto' },
    q_rodage: { fr: 'compte récent : VRM y va doucement', en: 'new account: VRM goes gently', es: 'cuenta reciente: VRM va despacio', it: 'account recente: VRM va piano', de: 'neues Konto: VRM geht es sanft an' },
    q_espace: { fr: 'pas de rafale', en: 'no bursts', es: 'sin ráfagas', it: 'niente raffiche', de: 'keine Serienschüsse' },
    q_calme: { fr: 'moment calme', en: 'quiet moment', es: 'momento tranquilo', it: 'momento tranquillo', de: 'ruhige Phase' },
    f_en_haut: { fr: 'Les messages partent : suis-les en haut de la carte.', en: 'Messages are being sent: follow them at the top of the card.', es: 'Los mensajes se están enviando: síguelos arriba de la tarjeta.', it: 'I messaggi stanno partendo: seguili in cima alla scheda.', de: 'Die Nachrichten werden gesendet: Verfolge sie oben in der Karte.' },
    f_fin_robot: { fr: 'Arrêté : Vinted demande une vérification. Fais-la sur Vinted, puis relance d’ici.', en: 'Stopped: Vinted asks for a check. Do it on Vinted, then restart from here.', es: 'Detenido: Vinted pide una verificación. Hazla en Vinted y vuelve a lanzar desde aquí.', it: 'Fermato: Vinted chiede una verifica. Falla su Vinted, poi rilancia da qui.', de: 'Gestoppt: Vinted verlangt eine Prüfung. Erledige sie auf Vinted und starte dann hier neu.' },
    f_fin_arret: { fr: 'Arrêté, comme tu l’as demandé. Le reste n’est pas parti.', en: 'Stopped, as you asked. The rest was not sent.', es: 'Detenido, como pediste. El resto no se envió.', it: 'Fermato, come hai chiesto. Il resto non è partito.', de: 'Gestoppt, wie gewünscht. Der Rest wurde nicht gesendet.' },
    f_fin_interrompu: { fr: 'Interrompu : le reste n’est pas parti.', en: 'Interrupted: the rest was not sent.', es: 'Interrumpido: el resto no se envió.', it: 'Interrotto: il resto non è partito.', de: 'Unterbrochen: Der Rest wurde nicht gesendet.' },
    f_fin_interrompu_t: { fr: 'Interrompu : {t}', en: 'Interrupted: {t}', es: 'Interrumpido: {t}', it: 'Interrotto: {t}', de: 'Unterbrochen: {t}' },
    f_envoye_a: { fr: 'envoyé à {n} personne(s)', en: 'sent to {n} person(s)', es: 'enviado a {n} persona(s)', it: 'inviato a {n} persona/e', de: 'an {n} Person(en) gesendet' },
    f_envoyes: { fr: '{n} envoyé(s)', en: '{n} sent', es: '{n} enviado(s)', it: '{n} inviato/i', de: '{n} gesendet' },
    f_ensuite: { fr: 'Ensuite : les réponses arrivent dans tes messages Vinted.', en: 'Next: replies arrive in your Vinted messages.', es: 'Después: las respuestas llegan a tus mensajes de Vinted.', it: 'Poi: le risposte arrivano nei tuoi messaggi Vinted.', de: 'Danach: Antworten kommen in deinen Vinted-Nachrichten an.' },
    f_verifier: { fr: '{n} message(s) à vérifier sur Vinted : regarde la conversation avant de relancer.', en: '{n} message(s) to check on Vinted: look at the conversation before restarting.', es: '{n} mensaje(s) que revisar en Vinted: mira la conversación antes de relanzar.', it: '{n} messaggio/i da controllare su Vinted: guarda la conversazione prima di rilanciare.', de: '{n} Nachricht(en) auf Vinted prüfen: Schau dir das Gespräch an, bevor du neu startest.' },
    fa_tout_arrete: { fr: 'Envoi arrêté.', en: 'Sending stopped.', es: 'Envío detenido.', it: 'Invio fermato.', de: 'Senden gestoppt.' },   // 5.517 : la phrase seule, « Reprendre l’envoi » est À CÔTÉ
    fa_reseau: { fr: 'Pas de réseau : rien ne part. Ça reprend tout seul.', en: 'No network: nothing is sent. It resumes by itself.', es: 'Sin red: no sale nada. Se reanuda solo.', it: 'Nessuna rete: non parte nulla. Riprende da solo.', de: 'Kein Netz: Nichts wird gesendet. Es geht von selbst weiter.' },
    fa_pause: { fr: 'Vinted demande de ralentir : rien ne part. Ça reprend tout seul après la pause.', en: 'Vinted asks to slow down: nothing is sent. It resumes after the pause.', es: 'Vinted pide ir más despacio: no sale nada. Se reanuda tras la pausa.', it: 'Vinted chiede di rallentare: non parte nulla. Riprende dopo la pausa.', de: 'Vinted bittet um Pause: Nichts wird gesendet. Es geht danach weiter.' },
    fa_autre_compte: { fr: 'Cet onglet est connecté sur un autre compte Vinted : rien ne part. Reviens sur le bon compte.', en: 'This tab is signed in to another Vinted account: nothing is sent. Switch back to the right one.', es: 'Esta pestaña está en otra cuenta de Vinted: no sale nada. Vuelve a la cuenta correcta.', it: 'Questa scheda è su un altro account Vinted: non parte nulla. Torna all’account giusto.', de: 'Dieser Tab ist mit einem anderen Vinted-Konto angemeldet: Nichts wird gesendet. Wechsle zurück.' },
    fa_onglet: { fr: 'Aucun onglet Vinted ouvert sur ce compte : rien ne part. Garde un onglet Vinted ouvert.', en: 'No Vinted tab open on this account: nothing is sent. Keep a Vinted tab open.', es: 'Ninguna pestaña de Vinted abierta en esta cuenta: no sale nada. Deja una abierta.', it: 'Nessuna scheda Vinted aperta su questo account: non parte nulla. Tienine una aperta.', de: 'Kein Vinted-Tab für dieses Konto offen: Nichts wird gesendet. Lass einen Vinted-Tab offen.' },
    fa_vrm: { fr: 'VRM ne répond pas pour l’instant : rien ne part. Ça reprend tout seul.', en: 'VRM is not answering right now: nothing is sent. It resumes by itself.', es: 'VRM no responde ahora: no sale nada. Se reanuda solo.', it: 'VRM non risponde ora: non parte nulla. Riprende da solo.', de: 'VRM antwortet gerade nicht: Nichts wird gesendet. Es geht von selbst weiter.' },
    fa_verification: { fr: 'Vinted demande une vérification : fais-la sur Vinted. Rien ne part avant.', en: 'Vinted asks for a check: do it on Vinted. Nothing is sent until then.', es: 'Vinted pide una verificación: hazla en Vinted. No sale nada antes.', it: 'Vinted chiede una verifica: falla su Vinted. Non parte nulla prima.', de: 'Vinted verlangt eine Prüfung: Erledige sie auf Vinted. Vorher wird nichts gesendet.' },
    fa_vrm_attend: { fr: 'VRM attend que ta page vinted.fr réponde : recharge-la, VRM reprend seul.', en: 'VRM is waiting for your vinted.fr page to answer: reload it, VRM resumes by itself.', es: 'VRM espera que tu página vinted.fr responda: recárgala, VRM sigue solo.', it: 'VRM attende che la pagina vinted.fr risponda: ricaricala, VRM riprende da solo.', de: 'VRM wartet auf deine vinted.fr-Seite: lade sie neu, VRM macht von selbst weiter.' },
    fa_garde: { fr: 'Une protection du compte retient la suite : rien ne part. Regarde « Sécurité du compte ».', en: 'An account safeguard holds the rest: nothing is sent. See “Account safety”.', es: 'Una protección de la cuenta retiene el resto: no sale nada. Mira «Seguridad de la cuenta».', it: 'Una protezione dell’account trattiene il resto: non parte nulla. Vedi «Sicurezza dell’account».', de: 'Ein Kontoschutz hält den Rest zurück: Nichts wird gesendet. Siehe „Kontosicherheit“.' },
    // ── l'écran « action en cours » ──
    a_favoris: { fr: 'Envoi des messages aux favoris', en: 'Sending messages to favourites', es: 'Enviando mensajes a favoritos', it: 'Invio dei messaggi ai preferiti', de: 'Nachrichten an Favoriten werden gesendet' },
    a_republier: { fr: 'Republication', en: 'Relisting', es: 'Republicación', it: 'Ripubblicazione', de: 'Neu einstellen' },
    // ── (5.408) la chaîne d'une paire pendant la republication ──
    r_coffre: { fr: 'Coffre', en: 'Vault', es: 'Copia', it: 'Archivio', de: 'Tresor' },
    r_brouillon: { fr: 'Brouillon', en: 'Draft', es: 'Borrador', it: 'Bozza', de: 'Entwurf' },
    r_supprimee: { fr: 'Supprimée', en: 'Deleted', es: 'Eliminado', it: 'Eliminato', de: 'Gelöscht' },
    r_enligne: { fr: 'En ligne', en: 'Online', es: 'Publicado', it: 'Online', de: 'Online' },
    r_enligne_dans: { fr: 'En ligne dans {dans}', en: 'Online in {dans}', es: 'Publicado en {dans}', it: 'Online tra {dans}', de: 'Online in {dans}' },
    r_photos: { fr: 'photo {fait} sur {total}', en: 'photo {fait} of {total}', es: 'foto {fait} de {total}', it: 'foto {fait} di {total}', de: 'Foto {fait} von {total}' },
    // ── (5.750, `publierfrise`) le dépôt d'une fiche, champ par champ, sur l'écran plein ──
    d_titre: { fr: 'Ce que VRM remplit', en: 'What VRM fills in', es: 'Lo que VRM rellena', it: 'Cosa compila VRM', de: 'Was VRM ausfüllt' },
    d_c_photos: { fr: 'Photos', en: 'Photos', es: 'Fotos', it: 'Foto', de: 'Fotos' },
    d_c_categorie: { fr: 'Catégorie', en: 'Category', es: 'Categoría', it: 'Categoria', de: 'Kategorie' },
    d_c_titre: { fr: 'Titre', en: 'Title', es: 'Título', it: 'Titolo', de: 'Titel' },
    d_c_description: { fr: 'Description', en: 'Description', es: 'Descripción', it: 'Descrizione', de: 'Beschreibung' },
    d_c_marque: { fr: 'Marque', en: 'Brand', es: 'Marca', it: 'Marca', de: 'Marke' },
    d_c_taille: { fr: 'Taille', en: 'Size', es: 'Talla', it: 'Taglia', de: 'Größe' },
    d_c_couleurs: { fr: 'Couleurs', en: 'Colours', es: 'Colores', it: 'Colori', de: 'Farben' },
    d_c_colis: { fr: 'Colis', en: 'Parcel', es: 'Paquete', it: 'Pacco', de: 'Paket' },
    d_c_etat: { fr: 'État', en: 'Condition', es: 'Estado', it: 'Condizioni', de: 'Zustand' },
    d_c_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    d_reste: { fr: 'Vérifie {quoi}', en: 'Check {quoi}', es: 'Revisa {quoi}', it: 'Verifica {quoi}', de: 'Prüfe {quoi}' },
    d_valider_cours: { fr: 'Valider : envoi à Vinted…', en: 'Confirm: sending to Vinted…', es: 'Validar: enviando a Vinted…', it: 'Conferma: invio a Vinted…', de: 'Bestätigen: wird an Vinted gesendet…' },
    d_valider_fait: { fr: 'Validé par Vinted', en: 'Confirmed by Vinted', es: 'Validado por Vinted', it: 'Confermato da Vinted', de: 'Von Vinted bestätigt' },
    d_valider_refus: { fr: 'Vinted a refusé « Valider »', en: 'Vinted refused “Confirm”', es: 'Vinted rechazó «Validar»', it: 'Vinted ha rifiutato «Conferma»', de: 'Vinted hat „Bestätigen“ abgelehnt' },
    d_valider_geste: { fr: 'Le brouillon est rangé sur Vinted : finis-le dans Mes brouillons.', en: 'The draft is saved on Vinted: finish it in My drafts.', es: 'El borrador está guardado en Vinted: termínalo en Mis borradores.', it: 'La bozza è salvata su Vinted: finiscila in Le mie bozze.', de: 'Der Entwurf liegt auf Vinted: beende ihn unter Meine Entwürfe.' },
    r_etapes: { fr: 'Étapes de cette annonce', en: 'Steps for this listing', es: 'Pasos de este anuncio', it: 'Passaggi di questo annuncio', de: 'Schritte für diese Anzeige' },
    a_baisse: { fr: 'Baisse des prix', en: 'Lowering prices', es: 'Bajada de precios', it: 'Ribasso dei prezzi', de: 'Preise senken' },
    a_offres: { fr: 'Réponse aux offres', en: 'Answering offers', es: 'Respuesta a ofertas', it: 'Risposta alle offerte', de: 'Angebote beantworten' },
    a_faites: { fr: '{n} fait(s)', en: '{n} done', es: '{n} hecho(s)', it: '{n} fatto/i', de: '{n} erledigt' },
    a_en_cours: { fr: 'En cours sur Vinted…', en: 'Working on Vinted…', es: 'En curso en Vinted…', it: 'In corso su Vinted…', de: 'Läuft auf Vinted…' },
    a_pub_attente: { fr: 'Brouillon prêt · VRM le met en ligne à {h}', en: 'Draft ready · VRM puts it live at {h}', es: 'Borrador listo · VRM lo publica a las {h}', it: 'Bozza pronta · VRM la pubblica alle {h}', de: 'Entwurf fertig · VRM stellt ihn um {h} online' },
    a_pub_dans: { fr: 'dans {dans}', en: 'in {dans}', es: 'en {dans}', it: 'tra {dans}', de: 'in {dans}' },
    a_pub_maintenant: { fr: 'mise en ligne en cours', en: 'going live now', es: 'publicando ahora', it: 'pubblicazione in corso', de: 'wird jetzt online gestellt' },
    a_ensuite: { fr: 'Ensuite dans {dans}', en: 'Next in {dans}', es: 'Después en {dans}', it: 'Poi tra {dans}', de: 'Weiter in {dans}' },
    a_suivants: { fr: 'Ensuite', en: 'Up next', es: 'Después', it: 'Poi', de: 'Als Nächstes' },
    a_en_direct: { fr: 'en cours sur Vinted', en: 'working on Vinted', es: 'en curso en Vinted', it: 'in corso su Vinted', de: 'läuft auf Vinted' },
    a_reduire: { fr: 'Réduire', en: 'Minimise', es: 'Reducir', it: 'Riduci', de: 'Verkleinern' },
    a_agrandir: { fr: 'Afficher', en: 'Show', es: 'Mostrar', it: 'Mostra', de: 'Anzeigen' },
    a_bloque_form: { fr: 'Vinted est verrouillé pendant que VRM remplit le formulaire. « Tout arrêter » pour reprendre la main.', en: 'Vinted is locked while VRM fills in the form. “Stop everything” to take back control.', es: 'Vinted queda bloqueado mientras VRM rellena el formulario. «Detener todo» para recuperar el control.', it: 'Vinted è bloccato mentre VRM compila il modulo. «Ferma tutto» per riprendere il controllo.', de: 'Vinted ist gesperrt, während VRM das Formular ausfüllt. „Alles stoppen“, um die Kontrolle zurückzuholen.' },
    a_bloque: { fr: 'Vinted est verrouillé pendant que VRM agit. « Réduire » pour continuer à naviguer.', en: 'Vinted is locked while VRM works. “Minimise” to keep browsing.', es: 'Vinted queda bloqueado mientras VRM actúa. «Reducir» para seguir navegando.', it: 'Vinted è bloccato mentre VRM agisce. «Riduci» per continuare a navigare.', de: 'Vinted ist gesperrt, während VRM arbeitet. „Verkleinern“, um weiterzusurfen.' },
    // 5.440 : la fenêtre des messages aux favoris (étape, chiffres, état de chaque ligne et sa raison courte).
    fa_qui: { fr: 'Message pour l’article', en: 'Message about the item', es: 'Mensaje sobre el artículo', it: 'Messaggio sull’articolo', de: 'Nachricht zum Artikel' },
    fa_article: { fr: 'Article', en: 'Item', es: 'Artículo', it: 'Articolo', de: 'Artikel' },
    fa_liste: { fr: 'Les favoris de cet envoi', en: 'Favourites in this run', es: 'Favoritos de este envío', it: 'Preferiti di questo invio', de: 'Favoriten dieses Versands' },
    fa_e_preparation: { fr: 'Préparation…', en: 'Getting ready…', es: 'Preparando…', it: 'Preparazione…', de: 'Vorbereitung …' },
    // 5.473 (Julien, 1er déc. : « c'est quoi la pause ») — la pause dite en clair, la fin d'un envoi, l'accueil des freins.
    fp_etape: { fr: 'En pause · rien ne part', en: 'Paused · nothing is sent', es: 'En pausa · no se envía nada', it: 'In pausa · non parte nulla', de: 'Pausiert · nichts wird gesendet' },
    fp_v_429: { fr: 'Vinted demande de ralentir', en: 'Vinted asks to slow down', es: 'Vinted pide ir más despacio', it: 'Vinted chiede di rallentare', de: 'Vinted bittet, langsamer zu machen' },
    fp_v_403: { fr: 'Vinted a refusé une demande', en: 'Vinted refused a request', es: 'Vinted rechazó una solicitud', it: 'Vinted ha rifiutato una richiesta', de: 'Vinted hat eine Anfrage abgelehnt' },
    fp_v: { fr: 'Vinted demande une pause', en: 'Vinted asks for a pause', es: 'Vinted pide una pausa', it: 'Vinted chiede una pausa', de: 'Vinted bittet um eine Pause' },
    fp_toi: { fr: 'En pause par toi', en: 'Paused by you', es: 'En pausa por ti', it: 'In pausa da te', de: 'Von dir pausiert' },
    fp_toi_sous: { fr: 'Rien n’est perdu · « Reprendre » quand tu veux', en: 'Nothing is lost · “Resume” whenever you like', es: 'No se pierde nada · «Reanudar» cuando quieras', it: 'Non si perde nulla · «Riprendi» quando vuoi', de: 'Nichts geht verloren · „Fortsetzen“, wann du willst' },
    fp_sous: { fr: 'Rien n’est perdu · reprise seule à {h}', en: 'Nothing is lost · resumes by itself at {h}', es: 'No se pierde nada · se reanuda sola a las {h}', it: 'Non si perde nulla · riprende da sola alle {h}', de: 'Nichts geht verloren · geht um {h} von selbst weiter' },
    fp_sous_reprise: { fr: 'Rien n’est perdu · reprise en cours…', en: 'Nothing is lost · resuming…', es: 'No se pierde nada · reanudando…', it: 'Non si perde nulla · in ripresa…', de: 'Nichts geht verloren · wird fortgesetzt …' },
    fp_dans: { fr: 'dans {dans}', en: 'in {dans}', es: 'en {dans}', it: 'tra {dans}', de: 'in {dans}' },
    fp_reprise: { fr: 'reprise…', en: 'resuming…', es: 'reanudando…', it: 'in ripresa…', de: 'geht weiter …' },
    fp_code_429: { fr: '« trop de demandes », 429', en: '“too many requests”, 429', es: '«demasiadas solicitudes», 429', it: '«troppe richieste», 429', de: '„zu viele Anfragen“, 429' },
    fp_code_403: { fr: '« refusé », 403', en: '“forbidden”, 403', es: '«rechazado», 403', it: '«rifiutato», 403', de: '„verweigert“, 403' },
    fp_code_inconnu: { fr: 'code non dit', en: 'code not given', es: 'código no indicado', it: 'codice non indicato', de: 'Code nicht angegeben' },
    fp_pq_envoi: { fr: 'Vinted a refusé l’envoi d’un message aux favoris ({code}).', en: 'Vinted refused to send a message to a favourite ({code}).', es: 'Vinted rechazó el envío de un mensaje a un favorito ({code}).', it: 'Vinted ha rifiutato l’invio di un messaggio a un preferito ({code}).', de: 'Vinted hat das Senden einer Nachricht an einen Favoriten abgelehnt ({code}).' },
    fp_pq_autre: { fr: 'Vinted a refusé une autre demande de VRM ({code}) : une lecture de ton compte, pas un message.', en: 'Vinted refused another VRM request ({code}): a read of your account, not a message.', es: 'Vinted rechazó otra solicitud de VRM ({code}): una lectura de tu cuenta, no un mensaje.', it: 'Vinted ha rifiutato un’altra richiesta di VRM ({code}): una lettura del tuo account, non un messaggio.', de: 'Vinted hat eine andere VRM-Anfrage abgelehnt ({code}): ein Lesen deines Kontos, keine Nachricht.' },
    fp_pq_req: { fr: 'Demande refusée : {r}.', en: 'Refused request: {r}.', es: 'Solicitud rechazada: {r}.', it: 'Richiesta rifiutata: {r}.', de: 'Abgelehnte Anfrage: {r}.' },
    fp_pq_palier: { fr: 'Après chaque refus, VRM n’envoie plus rien à Vinted pendant {m} min, puis reprend seul.', en: 'After each refusal, VRM sends nothing to Vinted for {m} min, then resumes by itself.', es: 'Tras cada rechazo, VRM no envía nada a Vinted durante {m} min y luego se reanuda solo.', it: 'Dopo ogni rifiuto, VRM non invia nulla a Vinted per {m} min, poi riprende da solo.', de: 'Nach jeder Ablehnung schickt VRM {m} Min. lang nichts an Vinted und macht dann von selbst weiter.' },
    fp_pq_page: { fr: 'La page de Vinted a reçu un refus ({code}) pendant l’envoi d’un message aux favoris.', en: 'The Vinted page got a refusal ({code}) while sending a message to a favourite.', es: 'La página de Vinted recibió un rechazo ({code}) durante el envío de un mensaje a un favorito.', it: 'La pagina di Vinted ha ricevuto un rifiuto ({code}) durante l’invio di un messaggio a un preferito.', de: 'Die Vinted-Seite hat beim Senden einer Nachricht an einen Favoriten eine Ablehnung ({code}) erhalten.' },
    fp_pq_par_page: { fr: 'VRM envoie par la page de Vinted (clics et frappe), jamais par ses propres requêtes.', en: 'VRM sends through the Vinted page (clicks and typing), never through its own requests.', es: 'VRM envía a través de la página de Vinted (clics y escritura), nunca con sus propias solicitudes.', it: 'VRM invia tramite la pagina di Vinted (clic e digitazione), mai con richieste proprie.', de: 'VRM sendet über die Vinted-Seite (Klicks und Tippen), nie über eigene Anfragen.' },
    fp_pq_pas_toi: { fr: 'Ce n’est pas ton bouton « Pause » : c’est Vinted.', en: 'It isn’t your “Pause” button: it’s Vinted.', es: 'No es tu botón «Pausa»: es Vinted.', it: 'Non è il tuo pulsante «Pausa»: è Vinted.', de: 'Das ist nicht dein „Pause“-Knopf, sondern Vinted.' },
    fp_pq_toi: { fr: 'Tu as touché « Pause » : le message en cours a fini, rien d’autre ne part.', en: 'You tapped “Pause”: the current message finished, nothing else is sent.', es: 'Tocaste «Pausa»: el mensaje en curso terminó, no sale nada más.', it: 'Hai toccato «Pausa»: il messaggio in corso è finito, non parte altro.', de: 'Du hast „Pause“ getippt: Die laufende Nachricht ist fertig, sonst geht nichts raus.' },
    fp_pq_sorte: { fr: 'Vinted limite les messages aux favoris à 15 par heure et par compte ; ton rythme peut être plus bas (Paramètres).', en: 'Vinted limits messages to favourites to 15 per hour per account; your pace may be lower (Settings).', es: 'Vinted limita los mensajes a favoritos a 15 por hora y cuenta; tu ritmo puede ser menor (Ajustes).', it: 'Vinted limita i messaggi ai preferiti a 15 all’ora per account; il tuo ritmo può essere più basso (Impostazioni).', de: 'Vinted begrenzt Nachrichten an Favoriten auf 15 pro Stunde und Konto; dein Tempo kann niedriger sein (Einstellungen).' },
    fp_pq_heure: { fr: 'Ta limite d’actions de l’heure est atteint (Paramètres → Rythme).', en: 'Your hourly action cap is reached (Settings → Pace).', es: 'Se alcanzó tu límite de acciones por hora (Ajustes → Ritmo).', it: 'Hai raggiunto il limite di azioni all’ora (Impostazioni → Ritmo).', de: 'Dein Stundenlimit für Aktionen ist erreicht (Einstellungen → Tempo).' },
    fp_pq_jour: { fr: 'Ta limite du jour est atteint : la suite part à l’heure dite.', en: 'Your daily cap is reached: the rest goes at the time shown.', es: 'Se alcanzó tu límite diario: el resto sale a la hora indicada.', it: 'Hai raggiunto il limite giornaliero: il resto parte all’ora indicata.', de: 'Dein Tageslimit ist erreicht: Der Rest geht zur angezeigten Zeit raus.' },
    fp_pq_rien_perdu: { fr: 'Rien n’est perdu : les favoris en attente partiront dans l’ordre.', en: 'Nothing is lost: waiting favourites will go out in order.', es: 'No se pierde nada: los favoritos en espera saldrán en orden.', it: 'Non si perde nulla: i preferiti in attesa partiranno in ordine.', de: 'Nichts geht verloren: Wartende Favoriten gehen der Reihe nach raus.' },
    fp_h_sorte: { fr: 'Limite de l’heure atteint (15/h)', en: 'Hourly cap reached (15/h)', es: 'Límite por hora alcanzado (15/h)', it: 'Limite orario raggiunto (15/h)', de: 'Stundenlimit erreicht (15/h)' },
    fp_h_heure: { fr: 'Limite d’actions de l’heure atteint', en: 'Hourly action cap reached', es: 'Límite de acciones por hora alcanzado', it: 'Limite di azioni orario raggiunto', de: 'Stundenlimit für Aktionen erreicht' },
    fp_h_jour: { fr: 'Limite du jour atteint', en: 'Daily cap reached', es: 'Límite diario alcanzado', it: 'Limite giornaliero raggiunto', de: 'Tageslimit erreicht' },
    fp_personnes: { fr: '{n} personnes', en: '{n} people', es: '{n} personas', it: '{n} persone', de: '{n} Personen' },
    fp_avec_offre: { fr: 'avec offre', en: 'with an offer', es: 'con oferta', it: 'con offerta', de: 'mit Angebot' },
    fp_avec_offre_n: { fr: '{n} avec offre', en: '{n} with an offer', es: '{n} con oferta', it: '{n} con offerta', de: '{n} mit Angebot' },
    fp_l_pause: { fr: 'En pause', en: 'Paused', es: 'En pausa', it: 'In pausa', de: 'Pausiert' },
    fp_sur_envoyes: { fr: 'sur {t} envoyés', en: 'of {t} sent', es: 'de {t} enviados', it: 'su {t} inviati', de: 'von {t} gesendet' },
    fp_mettre_pause: { fr: 'Mettre en pause', en: 'Pause', es: 'Pausar', it: 'Metti in pausa', de: 'Pausieren' },
    nq_pause: { fr: 'Vinted a demandé une pause', en: 'Vinted asked for a pause', es: 'Vinted pidió una pausa', it: 'Vinted ha chiesto una pausa', de: 'Vinted hat um eine Pause gebeten' },
    nq_pause_quoi: { fr: 'VRM a attendu, puis repris seul', en: 'VRM waited, then resumed by itself', es: 'VRM esperó y luego siguió solo', it: 'VRM ha atteso, poi è ripartito da solo', de: 'VRM hat gewartet und dann selbst weitergemacht' },
    nq_prudence: { fr: 'Compte ralenti 24 h', en: 'Account slowed for 24 h', es: 'Cuenta ralentizada 24 h', it: 'Account rallentato per 24 h', de: 'Konto 24 Std. verlangsamt' },
    nq_prudence_quoi: { fr: 'après un refus de Vinted', en: 'after a refusal from Vinted', es: 'tras un rechazo de Vinted', it: 'dopo un rifiuto di Vinted', de: 'nach einer Ablehnung durch Vinted' },
    nq_captcha: { fr: 'Vinted demande une vérification', en: 'Vinted asks for a check', es: 'Vinted pide una verificación', it: 'Vinted chiede una verifica', de: 'Vinted verlangt eine Prüfung' },
    nq_captcha_quoi: { fr: 'fais-la sur vinted.fr', en: 'do it on vinted.fr', es: 'hazla en vinted.fr', it: 'falla su vinted.fr', de: 'erledige sie auf vinted.fr' },
    nq_moderation: { fr: 'Vinted vérifie une annonce', en: 'Vinted is reviewing a listing', es: 'Vinted revisa un anuncio', it: 'Vinted sta verificando un annuncio', de: 'Vinted prüft eine Anzeige' },
    nq_moderation_quoi: { fr: 'VRM attend sa décision', en: 'VRM waits for its decision', es: 'VRM espera su decisión', it: 'VRM attende la sua decisione', de: 'VRM wartet auf die Entscheidung' },
    nq_deconnecte: { fr: 'Session Vinted expirée', en: 'Vinted session expired', es: 'Sesión de Vinted caducada', it: 'Sessione Vinted scaduta', de: 'Vinted-Sitzung abgelaufen' },
    nq_deconnecte_quoi: { fr: 'reconnecte-toi sur vinted.fr', en: 'sign back in on vinted.fr', es: 'vuelve a iniciar sesión en vinted.fr', it: 'riaccedi su vinted.fr', de: 'melde dich auf vinted.fr wieder an' },
    f_fin_arret_toi: { fr: 'Arrêté par « Tout arrêter ». Le reste n’est pas parti.', en: 'Stopped by “Stop everything”. The rest was not sent.', es: 'Detenido con «Detener todo». El resto no se envió.', it: 'Fermato con «Ferma tutto». Il resto non è partito.', de: 'Mit „Alles stoppen“ angehalten. Der Rest wurde nicht gesendet.' },
    f_fin_arret_pause: { fr: 'Arrêté pendant la pause de Vinted. Le reste n’est pas parti.', en: 'Stopped during Vinted’s pause. The rest was not sent.', es: 'Detenido durante la pausa de Vinted. El resto no se envió.', it: 'Fermato durante la pausa di Vinted. Il resto non è partito.', de: 'Während der Vinted-Pause angehalten. Der Rest wurde nicht gesendet.' },
    f_envoye_a_1: { fr: 'Envoyé à 1 personne', en: 'Sent to 1 person', es: 'Enviado a 1 persona', it: 'Inviato a 1 persona', de: 'An 1 Person gesendet' },
    f_envoye_a_n: { fr: 'Envoyé à {n} personnes', en: 'Sent to {n} people', es: 'Enviado a {n} personas', it: 'Inviato a {n} persone', de: 'An {n} Personen gesendet' },
    f_rien_parti: { fr: 'Aucun message envoyé', en: 'No message sent', es: 'Ningún mensaje enviado', it: 'Nessun messaggio inviato', de: 'Keine Nachricht gesendet' },
    f_relancer_1: { fr: 'Relancer le favori restant', en: 'Restart the remaining favourite', es: 'Relanzar el favorito restante', it: 'Rilancia il preferito rimasto', de: 'Verbleibenden Favoriten neu starten' },
    f_relancer_n: { fr: 'Relancer les {n}', en: 'Restart the {n}', es: 'Relanzar los {n}', it: 'Rilancia i {n}', de: 'Die {n} neu starten' },
    fa_ailleurs_court: { fr: 'Ventes ailleurs pas revérifiées récemment', en: 'Sales elsewhere not rechecked lately', es: 'Ventas en otros sitios sin revisar', it: 'Vendite altrove non ricontrollate', de: 'Verkäufe anderswo nicht neu geprüft' },
    fa_ailleurs_pq: { fr: 'Tes ventes sur les autres sites n’ont pas été revérifiées récemment : assure-toi que ces articles ne sont pas vendus ailleurs.', en: 'Your sales on the other sites have not been rechecked recently: make sure these items are not sold elsewhere.', es: 'Tus ventas en los otros sitios no se han revisado recientemente: asegúrate de que estos artículos no se hayan vendido en otro sitio.', it: 'Le tue vendite sugli altri siti non sono state ricontrollate di recente: assicurati che questi articoli non siano venduti altrove.', de: 'Deine Verkäufe auf den anderen Seiten wurden länger nicht geprüft: Stell sicher, dass diese Artikel nicht anderswo verkauft sind.' },
    fa_e_pause_vinted: { fr: 'En pause (Vinted) jusqu’à {h}', en: 'Paused (Vinted) until {h}', es: 'En pausa (Vinted) hasta las {h}', it: 'In pausa (Vinted) fino alle {h}', de: 'Pause (Vinted) bis {h}' },
    fa_e_pause_vinted_sans: { fr: 'En pause (Vinted)', en: 'Paused (Vinted)', es: 'En pausa (Vinted)', it: 'In pausa (Vinted)', de: 'Pause (Vinted)' },
    f6_parti: { fr: 'C’est parti', en: 'It went out', es: 'Se envió', it: 'È partito', de: 'Ist raus' },
    f6_pas_parti: { fr: 'Pas parti', en: 'Didn’t go out', es: 'No se envió', it: 'Non è partito', de: 'Nicht raus' },
    f6_incertain_geste: { fr: 'Un envoi est à vérifier : regarde la conversation sur Vinted, puis touche « C’est parti » ou « Pas parti » sur sa ligne. Rien n’est parti.', en: 'One message needs checking: look at the conversation on Vinted, then tap “It went out” or “Didn’t go out” on its row. Nothing was sent.', es: 'Hay un envío por comprobar: mira la conversación en Vinted y toca «Se envió» o «No se envió» en su fila. No se envió nada.', it: 'Un invio è da verificare: guarda la conversazione su Vinted, poi tocca «È partito» o «Non è partito» sulla sua riga. Non è partito nulla.', de: 'Ein Versand ist zu prüfen: sieh dir die Unterhaltung auf Vinted an und tippe in seiner Zeile auf „Ist raus“ oder „Nicht raus“. Nichts wurde gesendet.' },
    fa_e_att_tout_arrete: { fr: 'Envoi arrêté.', en: 'Sending stopped.', es: 'Envío detenido.', it: 'Invio fermato.', de: 'Senden gestoppt.' },   // 5.517 : « Reprendre l’envoi » est dans la fenêtre
    fa_reprendre_envoi: { fr: 'Reprendre l’envoi', en: 'Resume sending', es: 'Reanudar el envío', it: 'Riprendi l’invio', de: 'Senden fortsetzen' },
    fa_reprendre_ko: { fr: 'Pas repris : réessaie. Rien n’est parti.', en: 'Not resumed: try again. Nothing was sent.', es: 'No se reanudó: inténtalo de nuevo. No se envió nada.', it: 'Non ripreso: riprova. Non è partito nulla.', de: 'Nicht fortgesetzt: erneut versuchen. Nichts wurde gesendet.' },
    fa_e_att_reseau: { fr: 'Pas de réseau', en: 'No network', es: 'Sin red', it: 'Nessuna rete', de: 'Kein Netz' },
    fa_e_att_autre_compte: { fr: 'Autre compte sur Vinted', en: 'Other account on Vinted', es: 'Otra cuenta en Vinted', it: 'Altro account su Vinted', de: 'Anderes Konto auf Vinted' },
    fa_e_att_onglet: { fr: 'Aucun onglet Vinted', en: 'No Vinted tab', es: 'Sin pestaña de Vinted', it: 'Nessuna scheda Vinted', de: 'Kein Vinted-Tab' },
    fa_e_att_vrm: { fr: 'VRM muet · essai dans 30 s', en: 'VRM silent · retry in 30 s', es: 'VRM sin respuesta · reintento 30 s', it: 'VRM muto · riprova tra 30 s', de: 'VRM stumm · neuer Versuch 30 s' },
    fa_e_att_garde: { fr: 'Garde de sécurité', en: 'Safety guard', es: 'Protección activa', it: 'Protezione attiva', de: 'Schutz aktiv' },
    fa_e_attente: { fr: 'En attente du prochain favori', en: 'Waiting for the next favourite', es: 'Esperando el siguiente favorito', it: 'In attesa del prossimo preferito', de: 'Wartet auf den nächsten Favoriten' },
    fa_e_cloche: { fr: 'Recherche du favori dans les notifications…', en: 'Finding the favourite in notifications…', es: 'Buscando el favorito en las notificaciones…', it: 'Ricerca del preferito nelle notifiche…', de: 'Favorit in den Benachrichtigungen suchen …' },
    fa_e_conversation: { fr: 'Ouverture de la conversation…', en: 'Opening the conversation…', es: 'Abriendo la conversación…', it: 'Apertura della conversazione…', de: 'Unterhaltung wird geöffnet …' },
    fa_e_verification: { fr: 'Vérification de la conversation…', en: 'Checking the conversation…', es: 'Comprobando la conversación…', it: 'Verifica della conversazione…', de: 'Unterhaltung wird geprüft …' },
    fa_e_offre: { fr: 'Envoi de l’offre…', en: 'Sending the offer…', es: 'Enviando la oferta…', it: 'Invio dell’offerta…', de: 'Angebot wird gesendet …' },
    fa_e_ecriture: { fr: 'Écriture du message…', en: 'Writing the message…', es: 'Escribiendo el mensaje…', it: 'Scrittura del messaggio…', de: 'Nachricht wird geschrieben …' },
    fa_e_envoi: { fr: 'Envoi du message…', en: 'Sending the message…', es: 'Enviando el mensaje…', it: 'Invio del messaggio…', de: 'Nachricht wird gesendet …' },
    fa_e_envoye: { fr: 'Message envoyé ✓', en: 'Message sent ✓', es: 'Mensaje enviado ✓', it: 'Messaggio inviato ✓', de: 'Nachricht gesendet ✓' },
    fa_envoye_1: { fr: '1 envoyé', en: '1 sent', es: '1 enviado', it: '1 inviato', de: '1 gesendet' },
    fa_envoye_n: { fr: '{n} envoyés', en: '{n} sent', es: '{n} enviados', it: '{n} inviati', de: '{n} gesendet' },
    fa_saute_1: { fr: '1 sauté', en: '1 skipped', es: '1 omitido', it: '1 saltato', de: '1 übersprungen' },
    fa_saute_n: { fr: '{n} sautés', en: '{n} skipped', es: '{n} omitidos', it: '{n} saltati', de: '{n} übersprungen' },
    // 5.440.1 : UN mot par état partout (fenêtre, panneau, bilan) : envoyé · pas envoyé · sauté · en attente · à vérifier.
    fa_pas_1: { fr: '1 pas envoyé', en: '1 not sent', es: '1 no enviado', it: '1 non inviato', de: '1 nicht gesendet' },
    fa_pas_n: { fr: '{n} pas envoyés', en: '{n} not sent', es: '{n} no enviados', it: '{n} non inviati', de: '{n} nicht gesendet' },
    fa_annule_1: { fr: '1 annulé', en: '1 cancelled', es: '1 cancelado', it: '1 annullato', de: '1 abgebrochen' },
    fa_annule_n: { fr: '{n} annulés', en: '{n} cancelled', es: '{n} cancelados', it: '{n} annullati', de: '{n} abgebrochen' },
    fa_attente_1: { fr: '1 en attente', en: '1 waiting', es: '1 en espera', it: '1 in attesa', de: '1 wartet' },
    fa_attente_n: { fr: '{n} en attente', en: '{n} waiting', es: '{n} en espera', it: '{n} in attesa', de: '{n} warten' },
    f6_rc_local_saute: { fr: 'Un favori n’est pas parti ({mot}) : rien n’est parti pour lui, VRM continue avec les suivants.', en: 'One favourite was not sent ({mot}): nothing was sent to them, VRM goes on with the next ones.', es: 'Un favorito no se envió ({mot}): no se le envió nada, VRM sigue con los siguientes.', it: 'Un preferito non è partito ({mot}): non gli è stato inviato nulla, VRM continua con i successivi.', de: 'Ein Favorit wurde nicht gesendet ({mot}): nichts ging an ihn, VRM macht mit den nächsten weiter.' },
    f6_rc_locaux_suite_1: { fr: 'Un favori n’est pas parti ({mot}) : la file est en pause, rien n’est parti pour lui. Ouvre Vinted dans l’onglet de travail, vérifie que la cloche et la messagerie s’affichent, puis touche « {bouton} ».', en: 'One favourite was not sent ({mot}): the queue is paused, nothing was sent to them. Open Vinted in the work tab, check that the bell and the inbox show, then tap “{bouton}”.', es: 'Un favorito no se envió ({mot}): la cola está en pausa, no se le envió nada. Abre Vinted en la pestaña de trabajo, comprueba que la campana y la mensajería se muestran y toca «{bouton}».', it: 'Un preferito non è partito ({mot}): la coda è in pausa, non gli è stato inviato nulla. Apri Vinted nella scheda di lavoro, controlla che la campanella e i messaggi si vedano, poi tocca «{bouton}».', de: 'Ein Favorit wurde nicht gesendet ({mot}): Die Warteschlange ist pausiert, nichts ging an ihn. Öffne Vinted im Arbeits-Tab, prüfe, dass Glocke und Postfach angezeigt werden, und tippe dann auf „{bouton}“.' },
    f6_rc_locaux_suite_n: { fr: '{n} favoris de suite ne sont pas partis (le dernier : {mot}) : la file est en pause, rien n’est parti pour eux. Ouvre Vinted dans l’onglet de travail, vérifie que la cloche et la messagerie s’affichent, puis touche « {bouton} ».', en: '{n} favourites in a row were not sent (the last one: {mot}): the queue is paused, nothing was sent to them. Open Vinted in the work tab, check that the bell and the inbox show, then tap “{bouton}”.', es: '{n} favoritos seguidos no se enviaron (el último: {mot}): la cola está en pausa, no se les envió nada. Abre Vinted en la pestaña de trabajo, comprueba que la campana y la mensajería se muestran y toca «{bouton}».', it: '{n} preferiti di fila non sono partiti (l’ultimo: {mot}): la coda è in pausa, non è stato inviato nulla. Apri Vinted nella scheda di lavoro, controlla che la campanella e i messaggi si vedano, poi tocca «{bouton}».', de: '{n} Favoriten nacheinander wurden nicht gesendet (der letzte: {mot}): Die Warteschlange ist pausiert, nichts ging an sie. Öffne Vinted im Arbeits-Tab, prüfe, dass Glocke und Postfach angezeigt werden, und tippe dann auf „{bouton}“.' },
    fa_reste_1: { fr: '1 restant', en: '1 left', es: '1 restante', it: '1 rimanente', de: '1 übrig' },
    fa_reste_n: { fr: '{n} restants', en: '{n} left', es: '{n} restantes', it: '{n} rimanenti', de: '{n} übrig' },
    fa_l_envoye: { fr: 'Envoyé', en: 'Sent', es: 'Enviado', it: 'Inviato', de: 'Gesendet' },
    fa_l_saute: { fr: 'Sauté', en: 'Skipped', es: 'Omitido', it: 'Saltato', de: 'Übersprungen' },
    fa_l_pas: { fr: 'Pas envoyé', en: 'Not sent', es: 'No enviado', it: 'Non inviato', de: 'Nicht gesendet' },
    fa_l_verifier: { fr: 'À vérifier', en: 'To check', es: 'Por comprobar', it: 'Da verificare', de: 'Prüfen' },
    fa_l_cours: { fr: 'En cours', en: 'In progress', es: 'En curso', it: 'In corso', de: 'Läuft' },
    fa_l_attente: { fr: 'En attente', en: 'Waiting', es: 'En espera', it: 'In attesa', de: 'Wartet' },
    // 5.554 (Julien, 5 déc.) : « Déjà contacté » — un fait calme, compté à part, jamais « sauté ».
    fp_t_vinted: { fr: 'Pause Vinted', en: 'Vinted pause', es: 'Pausa de Vinted', it: 'Pausa Vinted', de: 'Vinted-Pause' },
    fp_t_toi: { fr: 'Ta pause', en: 'Your pause', es: 'Tu pausa', it: 'La tua pausa', de: 'Deine Pause' },
    fp_t_sorte: { fr: 'Limite {n}/h', en: 'Limit {n}/h', es: 'Límite {n}/h', it: 'Limite {n}/h', de: 'Limit {n}/h' },
    fp_t_heure: { fr: 'Limite de l’heure', en: 'Hourly limit', es: 'Límite por hora', it: 'Limite orario', de: 'Stundenlimit' },
    fp_t_jour: { fr: 'Limite du jour', en: 'Daily limit', es: 'Límite diario', it: 'Limite giornaliero', de: 'Tageslimit' },
    fp_s_h: { fr: 'Reprise {h}', en: 'Resumes {h}', es: 'Vuelve {h}', it: 'Riprende {h}', de: 'Weiter {h}' },
    f6_e_envoye_h: { fr: 'Envoyé · {h}', en: 'Sent · {h}', es: 'Enviado · {h}', it: 'Inviato · {h}', de: 'Gesendet · {h}' },
    f6_v: { fr: 'version {v}', en: 'version {v}', es: 'versión {v}', it: 'versione {v}', de: 'Version {v}' },
    fa_l_deja: { fr: 'Déjà contacté', en: 'Already contacted', es: 'Ya contactado', it: 'Già contattato', de: 'Bereits kontaktiert' },
    ann_sur: { fr: '{n} sur {m} montrées', en: '{n} of {m} shown', es: '{n} de {m} mostradas', it: '{n} su {m} mostrate', de: '{n} von {m} angezeigt' },
    v9_a_confirmer: { fr: 'à relire', en: 'to recheck', es: 'por releer', it: 'da rileggere', de: 'neu lesen' },
    v9_a_confirmer_r: { fr: "Liste lue il y a plus de 24 h : VRM la relit seul", en: "List read over 24 h ago: VRM rereads it by itself", es: "Lista leída hace más de 24 h: VRM la relee solo", it: "Elenco letto oltre 24 h fa: VRM lo rilegge da solo", de: "Liste vor über 24 h gelesen: VRM liest sie von allein neu" },
    fa_reste_fin: { fr: '{n} restants · fin vers {h}', en: '{n} left · ends around {h}', es: '{n} restantes · fin hacia las {h}', it: '{n} rimanenti · fine verso le {h}', de: '{n} übrig · Ende gegen {h}' },
    fa_deja_1: { fr: '1 déjà contacté', en: '1 already contacted', es: '1 ya contactado', it: '1 già contattato', de: '1 bereits kontaktiert' },
    fa_deja_n: { fr: '{n} déjà contactés', en: '{n} already contacted', es: '{n} ya contactados', it: '{n} già contattati', de: '{n} bereits kontaktiert' },
    f6_e_deja: { fr: 'Déjà contacté', en: 'Already contacted', es: 'Ya contactado', it: 'Già contattato', de: 'Bereits kontaktiert' },
    f6_r_deja_conv: { fr: 'Conversation déjà commencée', en: 'Conversation already started', es: 'Conversación ya empezada', it: 'Conversazione già iniziata', de: 'Gespräch schon begonnen' },
    f6_l_envoi: { fr: '{h} · version {v}', en: '{h} · version {v}', es: '{h} · versión {v}', it: '{h} · versione {v}', de: '{h} · Version {v}' },
    f6_l_offre: { fr: 'offre faite à {h}', en: 'offer made at {h}', es: 'oferta hecha a las {h}', it: 'offerta fatta alle {h}', de: 'Angebot um {h}' },
    f6_po_aria: { fr: 'Prix {p}, offre faite {o}, −{c} %', en: 'Price {p}, offer made {o}, −{c} %', es: 'Precio {p}, oferta hecha {o}, −{c} %', it: 'Prezzo {p}, offerta fatta {o}, −{c} %', de: 'Preis {p}, Angebot {o}, −{c} %' },
    fa_l_annule: { fr: 'Annulé', en: 'Cancelled', es: 'Cancelado', it: 'Annullato', de: 'Abgebrochen' },
    fa_r_annonce_indisponible: { fr: 'Plus en vente', en: 'No longer for sale', es: 'Ya no está a la venta', it: 'Non più in vendita', de: 'Nicht mehr im Verkauf' },
    fa_r_article_vendu: { fr: 'Article vendu', en: 'Item sold', es: 'Artículo vendido', it: 'Articolo venduto', de: 'Artikel verkauft' },
    fa_r_favori_trop_ancien: { fr: 'Pas dans tes notifications', en: 'Not in your notifications', es: 'No está en tus notificaciones', it: 'Non nelle tue notifiche', de: 'Nicht in Benachrichtigungen' },
    fa_r_conversation_deja_contactee: { fr: 'Déjà contacté', en: 'Already contacted', es: 'Ya contactado', it: 'Già contattato', de: 'Bereits kontaktiert' },
    fa_r_conversation_existante: { fr: 'Déjà en conversation', en: 'Already in a conversation', es: 'Ya en una conversación', it: 'Già in conversazione', de: 'Bereits im Gespräch' },
    fa_r_offre_sous_plancher: { fr: 'Prix déjà au minimum', en: 'Price already at minimum', es: 'Precio ya en el mínimo', it: 'Prezzo già al minimo', de: 'Preis schon am Minimum' },
    fa_r_conversation_refusee: { fr: 'Vinted n’ouvre pas cette conversation', en: 'Vinted won’t open this conversation', es: 'Vinted no abre esta conversación', it: 'Vinted non apre questa conversazione', de: 'Vinted öffnet diese Unterhaltung nicht' },
    fa_r_filtre: { fr: 'Écarté par tes réglages', en: 'Excluded by your settings', es: 'Excluido por tus ajustes', it: 'Escluso dalle tue impostazioni', de: 'Durch deine Einstellungen ausgeschlossen' },
    fa_r_element_introuvable: { fr: 'Rien n’est parti — relance « Envoyer »', en: 'Nothing was sent — tap “Send” again', es: 'No se envió nada — vuelve a tocar «Enviar»', it: 'Non è partito nulla — tocca di nuovo «Invia»', de: 'Nichts gesendet — tippe erneut auf „Senden“' },
    fa_r_notification_pas_trouvee: { fr: 'En recherche — VRM réessaie seul', en: 'Searching — VRM retries by itself', es: 'En búsqueda — VRM reintenta solo', it: 'In ricerca — VRM riprova da solo', de: 'Wird gesucht — VRM versucht es selbst erneut' },
    fa_r_fil_non_relu: { fr: 'Conversation non relue', en: 'Chat not reread', es: 'Chat no releído', it: 'Chat non riletta', de: 'Chat nicht gelesen' },
    fa_r_destinataire_different: { fr: 'Autre personne', en: 'Other person', es: 'Otra persona', it: 'Altra persona', de: 'Andere Person' },
    fa_r_article_different: { fr: 'Autre article', en: 'Other item', es: 'Otro artículo', it: 'Altro articolo', de: 'Anderer Artikel' },
    fa_r_variable_manquante: { fr: 'Variable inconnue', en: 'Unknown variable', es: 'Variable desconocida', it: 'Variabile sconosciuta', de: 'Unbekannte Variable' },
    fa_r_identite_non_confirmee: { fr: 'Identité non confirmée', en: 'Identity not confirmed', es: 'Identidad no confirmada', it: 'Identità non confermata', de: 'Identität unbestätigt' },
    fa_r_onglet_vinted: { fr: 'Onglet Vinted fermé', en: 'Vinted tab closed', es: 'Pestaña de Vinted cerrada', it: 'Scheda Vinted chiusa', de: 'Vinted-Tab geschlossen' },
    fa_r_compte_vinted_different: { fr: 'Un autre compte est connecté', en: 'Another account is signed in', es: 'Hay otra cuenta conectada', it: 'È connesso un altro account', de: 'Ein anderes Konto ist angemeldet' },
    fa_r_compte_vinted_absent: { fr: 'Compte Vinted pas connecté', en: 'Vinted account not signed in', es: 'Cuenta de Vinted no conectada', it: 'Account Vinted non connesso', de: 'Vinted-Konto nicht angemeldet' },
    fa_r_pause_vinted: { fr: 'Vinted demande une pause', en: 'Vinted asked for a pause', es: 'Vinted pide una pausa', it: 'Vinted chiede una pausa', de: 'Vinted bittet um eine Pause' },
    fa_r_vinted_robot: { fr: 'Vinted demande une vérification', en: 'Vinted asks for a check', es: 'Vinted pide una verificación', it: 'Vinted chiede una verifica', de: 'Vinted verlangt eine Prüfung' },
    fa_r_telephone_a_verifier: { fr: 'Vérifie ton téléphone sur Vinted', en: 'Verify your phone on Vinted', es: 'Verifica tu teléfono en Vinted', it: 'Verifica il telefono su Vinted', de: 'Bestätige dein Telefon bei Vinted' },
    fa_r_texte_refuse: { fr: 'Message refusé par Vinted', en: 'Message refused by Vinted', es: 'Mensaje rechazado por Vinted', it: 'Messaggio rifiutato da Vinted', de: 'Nachricht von Vinted abgelehnt' },
    fa_r_texte_interdit: { fr: 'Message à revoir', en: 'Message needs editing', es: 'Mensaje por revisar', it: 'Messaggio da rivedere', de: 'Nachricht überarbeiten' },
    fa_r_offre_refusee: { fr: 'Offre refusée par Vinted', en: 'Offer refused by Vinted', es: 'Oferta rechazada por Vinted', it: 'Offerta rifiutata da Vinted', de: 'Angebot von Vinted abgelehnt' },
    fa_r_offre_prix_inconnu: { fr: 'Prix de l’offre inconnu', en: 'Offer price unknown', es: 'Precio de la oferta desconocido', it: 'Prezzo dell’offerta sconosciuto', de: 'Angebotspreis unbekannt' },
    fa_r_quota_extension: { fr: 'Limite de l’heure atteinte', en: 'Hourly limit reached', es: 'Límite por hora alcanzado', it: 'Limite orario raggiunto', de: 'Stundenlimit erreicht' },
    fa_r_tout_arrete: { fr: 'Arrêté par toi', en: 'Stopped by you', es: 'Detenido por ti', it: 'Fermato da te', de: 'Von dir gestoppt' },
    fa_r_autorisation_expiree: { fr: 'Envoi arrêté', en: 'Sending stopped', es: 'Envío detenido', it: 'Invio fermato', de: 'Versand gestoppt' },
    fa_r_creation_non_confirmee: { fr: 'Regarde la conversation sur Vinted', en: 'Check the conversation on Vinted', es: 'Revisa la conversación en Vinted', it: 'Controlla la conversazione su Vinted', de: 'Prüfe die Unterhaltung auf Vinted' },
    fa_r_reponse_inconnue: { fr: 'Regarde la conversation sur Vinted', en: 'Check the conversation on Vinted', es: 'Revisa la conversación en Vinted', it: 'Controlla la conversazione su Vinted', de: 'Prüfe die Unterhaltung auf Vinted' },
    fa_r_offre_annonce_demande: { fr: 'Message sans offre requis', en: 'No-offer message needed', es: 'Falta mensaje sin oferta', it: 'Serve messaggio senza offerta', de: 'Nachricht ohne Angebot nötig' },
    fa_r_offre_apres_message: { fr: 'Message parti : fais l’offre à la main', en: 'Message sent: make the offer by hand', es: 'Mensaje enviado: haz la oferta a mano', it: 'Messaggio inviato: fai l’offerta a mano', de: 'Nachricht gesendet: Angebot von Hand machen' },
    fa_r_offre_incertaine: { fr: 'Regarde l’offre sur Vinted', en: 'Check the offer on Vinted', es: 'Revisa la oferta en Vinted', it: 'Controlla l’offerta su Vinted', de: 'Prüfe das Angebot auf Vinted' },
    fa_pause: { fr: 'Pause', en: 'Pause', es: 'Pausa', it: 'Pausa', de: 'Pause' },
    fa_pause_apres: { fr: 'Pause après celui-ci…', en: 'Pausing after this one…', es: 'Pausa después de este…', it: 'Pausa dopo questo…', de: 'Pause nach diesem …' },
    fa_verrou: { fr: 'La page Vinted est bloquée pendant l’envoi. « Réduire » pour continuer à naviguer.', en: 'The Vinted page is locked while sending. “Minimise” to keep browsing.', es: 'La página de Vinted está bloqueada durante el envío. «Reducir» para seguir navegando.', it: 'La pagina di Vinted è bloccata durante l’invio. «Riduci» per continuare a navigare.', de: 'Die Vinted-Seite ist während des Versands gesperrt. „Verkleinern“, um weiterzusurfen.' },
    fa_fin: { fr: 'Envoi terminé', en: 'Sending finished', es: 'Envío terminado', it: 'Invio terminato', de: 'Versand beendet' },
    fa_verif_1: { fr: '1 à vérifier', en: '1 to check', es: '1 por comprobar', it: '1 da verificare', de: '1 zu prüfen' },
    fa_verif_n: { fr: '{n} à vérifier', en: '{n} to check', es: '{n} por comprobar', it: '{n} da verificare', de: '{n} zu prüfen' },
    fa_nonenv_1: { fr: '1 non envoyé', en: '1 not sent', es: '1 no enviado', it: '1 non inviato', de: '1 nicht gesendet' },
    fa_nonenv_n: { fr: '{n} non envoyés', en: '{n} not sent', es: '{n} no enviados', it: '{n} non inviati', de: '{n} nicht gesendet' },
    fa_fin_onglet: { fr: 'En pause · onglet fermé', en: 'Paused · tab closed', es: 'En pausa · pestaña cerrada', it: 'In pausa · scheda chiusa', de: 'Pausiert · Tab geschlossen' },
    fa_fin_interrompu: { fr: 'Envoi interrompu', en: 'Sending interrupted', es: 'Envío interrumpido', it: 'Invio interrotto', de: 'Versand unterbrochen' },
    fa_r_historique_non_verifie: { fr: 'Conversation déjà commencée — rien n’est parti', en: 'Conversation already started — nothing was sent', es: 'Conversación ya empezada — no se envió nada', it: 'Conversazione già iniziata — non è partito nulla', de: 'Unterhaltung schon begonnen — nichts gesendet' },
    fa_fin_arret: { fr: 'Envoi arrêté', en: 'Sending stopped', es: 'Envío detenido', it: 'Invio fermato', de: 'Versand gestoppt' },
    a_arrete: { fr: 'Arrêté. Rien d’autre ne part.', en: 'Stopped. Nothing else is sent.', es: 'Detenido. No sale nada más.', it: 'Fermato. Non parte nient’altro.', de: 'Gestoppt. Nichts weiter wird gesendet.' },
    a_fini: { fr: 'Terminé', en: 'Done', es: 'Terminado', it: 'Finito', de: 'Fertig' },
    a_verif: { fr: 'Vinted demande une vérification : fais-la sur la page. VRM attend, rien ne part.', en: 'Vinted asks for a check: do it on the page. VRM waits, nothing is sent.', es: 'Vinted pide una verificación: hazla en la página. VRM espera, no sale nada.', it: 'Vinted chiede una verifica: falla sulla pagina. VRM aspetta, non parte nulla.', de: 'Vinted verlangt eine Prüfung: Erledige sie auf der Seite. VRM wartet, nichts wird gesendet.' },
    a_verif_robot: { fr: 'Vinted demande une vérification (anti-robot). Fais-la ici sur la page.', en: 'Vinted asks for a check (anti-bot). Do it here on the page.', es: 'Vinted pide una verificación (anti-robot). Hazla aquí en la página.', it: 'Vinted chiede una verifica (anti-robot). Falla qui sulla pagina.', de: 'Vinted verlangt eine Prüfung (Anti-Bot). Erledige sie hier auf der Seite.' },
    a_verif_compte: { fr: '{n} sur {total} envoyés · {reste} en attente', en: '{n} of {total} sent · {reste} waiting', es: '{n} de {total} enviados · {reste} en espera', it: '{n} su {total} inviati · {reste} in attesa', de: '{n} von {total} gesendet · {reste} warten' },
    a_verif_page: { fr: 'Vinted demande une vérification : fais-la sur la page, VRM reprend seul.', en: 'Vinted asks for a check: do it on the page, VRM resumes by itself.', es: 'Vinted pide una verificación: hazla en la página, VRM se reanuda solo.', it: 'Vinted chiede una verifica: falla sulla pagina, VRM riprende da solo.', de: 'Vinted verlangt eine Prüfung: Erledige sie auf der Seite, VRM macht von selbst weiter.' },   // 5.520 : VRM reprend seul, aucun bouton
    a_refus_robot: { fr: 'Vinted a demandé une vérification : ouvre Vinted et fais-la, l’envoi reprend seul.', en: 'Vinted asked for a check: open Vinted and do it, sending resumes by itself.', es: 'Vinted pidió una verificación: abre Vinted y hazla, el envío se reanuda solo.', it: 'Vinted ha chiesto una verifica: apri Vinted e falla, l’invio riprende da solo.', de: 'Vinted hat eine Prüfung verlangt: Öffne Vinted und erledige sie, das Senden geht von selbst weiter.' },   // 5.520 : l'envoi reprend seul, aucun bouton
    a_verif_faite_q: { fr: 'Vérification faite : VRM reprend.', en: 'Check done: VRM resumes.', es: 'Verificación hecha: VRM se reanuda.', it: 'Verifica fatta: VRM riprende.', de: 'Prüfung erledigt: VRM macht weiter.' },   // 5.520 : VRM reprend seul, aucun bouton
    a_onglet_travail: { fr: 'VRM · onglet de travail — ne le ferme pas', en: 'VRM · work tab — do not close it', es: 'VRM · pestaña de trabajo — no la cierres', it: 'VRM · scheda di lavoro — non chiuderla', de: 'VRM · Arbeitstab — nicht schließen' },
    a_ouvrir_vrm: { fr: 'Ouvrir VRM', en: 'Open VRM', es: 'Abrir VRM', it: 'Apri VRM', de: 'VRM öffnen' },
    a_verif_faite: { fr: 'Vérification faite', en: 'Check done', es: 'Verificación hecha', it: 'Verifica fatta', de: 'Prüfung erledigt' },
    a_doucement: { fr: 'On reprend plus doucement pendant 24 h.', en: 'We resume more slowly for 24 h.', es: 'Se reanuda más despacio durante 24 h.', it: 'Si riprende più lentamente per 24 h.', de: 'Es geht 24 h lang langsamer weiter.' },
    a_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Reanudar', it: 'Riprendi', de: 'Fortsetzen' },
    a_vinted_dit: { fr: 'Vinted affiche un message : lis-le, VRM se met de côté.', en: 'Vinted shows a message: read it, VRM steps aside.', es: 'Vinted muestra un mensaje: léelo, VRM se aparta.', it: 'Vinted mostra un messaggio: leggilo, VRM si fa da parte.', de: 'Vinted zeigt eine Meldung: Lies sie, VRM tritt zur Seite.' },
    // ── messages brefs, bandeaux, alertes ──
    t_ok: { fr: 'C’est fait', en: 'Done', es: 'Hecho', it: 'Fatto', de: 'Erledigt' },
    d_titre: { fr: 'VRM · avant de publier', en: 'VRM · before publishing', es: 'VRM · antes de publicar', it: 'VRM · prima di pubblicare', de: 'VRM · vor dem Veröffentlichen' },
    // ── 5.407 : la liste des favoris à cocher et son récapitulatif ──
    // 5.486 (`lirecloche`) : « Lire mes favoris » par la page des notifications.
    lc_bouton: { fr: 'Lire tous mes favoris', en: 'Read all my favourites', es: 'Leer todos mis favoritos', it: 'Leggi tutti i miei preferiti', de: 'Alle meine Favoriten lesen' },
    lc_encours: { fr: 'Lecture de tes notifications Vinted…', en: 'Reading your Vinted notifications…', es: 'Leyendo tus notificaciones de Vinted…', it: 'Lettura delle tue notifiche Vinted…', de: 'Deine Vinted-Mitteilungen werden gelesen…' },
    lc_fin: { fr: 'Toutes tes notifications sont lues.', en: 'All your notifications have been read.', es: 'Todas tus notificaciones se han leído.', it: 'Tutte le tue notifiche sono state lette.', de: 'Alle deine Mitteilungen wurden gelesen.' },
    lc_partiel: { fr: '{k} pages lues sur {n} : touche encore pour la suite.', en: '{k} of {n} pages read: tap again for more.', es: '{k} de {n} páginas leídas: toca otra vez para seguir.', it: '{k} pagine lette su {n}: tocca ancora per il resto.', de: '{k} von {n} Seiten gelesen: erneut tippen für den Rest.' },
    lc_aide: { fr: "VRM lit tes notifications sans quitter ta page, sans rien envoyer.", en: "VRM reads your notifications without leaving your page, sending nothing.", es: "VRM lee tus notificaciones sin salir de tu página, sin enviar nada.", it: "VRM legge le tue notifiche senza lasciare la pagina, senza inviare nulla.", de: "VRM liest deine Mitteilungen, ohne deine Seite zu verlassen, und sendet nichts." },
    // 5.602.0 : l'état d'en haut des favoris quand personne ne peut recevoir de message (une phrase ≤ 8 mots, des chiffres, UN geste).
    fh_rien_t: { fr: 'Personne à qui écrire sur ce compte', en: 'Nobody to message on this account', es: 'Nadie a quien escribir en esta cuenta', it: 'Nessuno a cui scrivere su questo account', de: 'Niemand zum Anschreiben auf diesem Konto' },
    fh_rien_pq: { fr: 'VRM n’écrit qu’aux favoris d’un article encore en vente, une seule fois par personne, et seulement quand la notification dit qui l’a aimé.', en: 'VRM only messages favourites of an item still for sale, once per person, and only when the notification says who liked it.', es: 'VRM solo escribe a los favoritos de un artículo aún a la venta, una vez por persona, y solo si la notificación dice quién lo marcó.', it: 'VRM scrive solo ai preferiti di un articolo ancora in vendita, una volta per persona, e solo se la notifica dice chi l’ha aggiunto.', de: 'VRM schreibt nur Favoriten eines noch angebotenen Artikels an, einmal pro Person, und nur wenn die Mitteilung sagt, wer ihn gemerkt hat.' },
    fh_reglages_t: { fr: 'Écris ton message pour ce compte', en: 'Write your message for this account', es: 'Escribe tu mensaje para esta cuenta', it: 'Scrivi il tuo messaggio per questo account', de: 'Schreib deine Nachricht für dieses Konto' },
    fh_absents_t: { fr: 'Aucun favori lu sur ce compte', en: 'No favourites read on this account', es: 'Ningún favorito leído en esta cuenta', it: 'Nessun preferito letto su questo account', de: 'Keine Favoriten auf diesem Konto gelesen' },
    fh_bloque_t: { fr: 'Envoi impossible pour l’instant', en: 'Sending is not possible yet', es: 'Envío imposible por ahora', it: 'Invio impossibile per ora', de: 'Senden gerade nicht möglich' },
    fh_bloque_pq: { fr: 'VRM ne peut pas préparer les messages pour l’instant.', en: 'VRM cannot prepare the messages right now.', es: 'VRM no puede preparar los mensajes por ahora.', it: 'VRM non può preparare i messaggi per ora.', de: 'VRM kann die Nachrichten gerade nicht vorbereiten.' },
    fh_ecrire: { fr: 'Écrire mon message', en: 'Write my message', es: 'Escribir mi mensaje', it: 'Scrivi il mio messaggio', de: 'Meine Nachricht schreiben' },
    fh_relire: { fr: 'Relire mes favoris', en: 'Read my favourites again', es: 'Volver a leer mis favoritos', it: 'Rileggi i miei preferiti', de: 'Favoriten neu lesen' },
    fh_pourquoi: { fr: 'Pourquoi ?', en: 'Why?', es: '¿Por qué?', it: 'Perché?', de: 'Warum?' },
    fh_c_vente: { fr: 'plus en vente', en: 'no longer for sale', es: 'ya no a la venta', it: 'non più in vendita', de: 'nicht mehr im Angebot' },
    fh_c_sans: { fr: 'sans article précis', en: 'without a specific item', es: 'sin artículo concreto', it: 'senza articolo preciso', de: 'ohne bestimmten Artikel' },
    fh_c_deja: { fr: 'déjà écrits', en: 'already messaged', es: 'ya escritos', it: 'già contattati', de: 'schon angeschrieben' },
    fh_c_preuve: { fr: 'attendent une preuve', en: 'awaiting proof', es: 'esperan una prueba', it: 'attendono una prova', de: 'warten auf einen Nachweis' },
    fl_lu: { fr: '{n} favoris · du plus récent au plus ancien', en: '{n} favourites · newest first', es: '{n} favoritos · del más reciente al más antiguo', it: '{n} preferiti · dal più recente al più vecchio', de: '{n} Favoriten · neueste zuerst' },
    f6_file_active: { fr: 'Une file d’envoi est restée ouverte chez VRM : {n} en attente', en: 'A send queue was left open in VRM: {n} waiting', es: 'Una cola de envío quedó abierta en VRM: {n} en espera', it: 'Una coda di invio è rimasta aperta in VRM: {n} in attesa', de: 'Eine Sendewarteschlange ist in VRM offen geblieben: {n} wartend' },
    f6_file_pause: { fr: 'Une file d’envoi est en pause : {n} en attente', en: 'A send queue is paused: {n} waiting', es: 'Una cola de envío está en pausa: {n} en espera', it: 'Una coda di invio è in pausa: {n} in attesa', de: 'Eine Sendewarteschlange ist pausiert: {n} wartend' },
    f6_file_note: { fr: 'Reprends-la d’ici, ou annule-la pour en envoyer une autre.', en: 'Resume it from here, or cancel it to send another one.', es: 'Reanúdala desde aquí o anúlala para enviar otra.', it: 'Riprendila da qui, o annullala per inviarne un’altra.', de: 'Setze sie hier fort oder brich sie ab, um eine andere zu senden.' },
    f6_annuler_file: { fr: 'Annuler la file', en: 'Cancel the queue', es: 'Anular la cola', it: 'Annulla la coda', de: 'Warteschlange abbrechen' },
    f6_remplacer: { fr: 'Annuler l’ancienne file et envoyer à {n}', en: 'Cancel the old queue and send to {n}', es: 'Anular la cola anterior y enviar a {n}', it: 'Annulla la vecchia coda e invia a {n}', de: 'Alte Warteschlange abbrechen und an {n} senden' },
    f6_r_trop_ancien: { fr: 'pas dans tes notifications', en: 'not in your notifications', es: 'no está en tus notificaciones', it: 'non nelle tue notifiche', de: 'nicht in Benachrichtigungen' },
    f6_travail_voile: { fr: 'Cet onglet exécute vos tâches', en: 'This tab is running your tasks', es: 'Esta pestaña ejecuta tus tareas', it: 'Questa scheda esegue le tue attività', de: 'Dieser Tab führt deine Aufgaben aus' },
    f6_travail_note: { fr: 'Page verrouillée jusqu’à la fin de la tâche. Ne ferme pas l’onglet.', en: 'Page locked until the task is done. Do not close the tab.', es: 'Página bloqueada hasta el final de la tarea. No cierres la pestaña.', it: 'Pagina bloccata fino alla fine dell’attività. Non chiudere la scheda.', de: 'Seite gesperrt bis zum Ende der Aufgabe. Tab nicht schließen.' },
    f6_offre_remontee: { fr: 'offre {p} (remontée au prix mini)', en: 'offer {p} (raised to the minimum)', es: 'oferta {p} (subida al mínimo)', it: 'offerta {p} (alzata al minimo)', de: 'Angebot {p} (auf Mindestpreis angehoben)' },
    f6_arrete: { fr: 'Arrêté', en: 'Stopped', es: 'Detenido', it: 'Fermato', de: 'Gestoppt' },
    f6_seg_tous: { fr: 'Tous', en: 'All', es: 'Todos', it: 'Tutti', de: 'Alle' },
    f6_seg_nouveaux: { fr: 'Pas encore contactés', en: 'Not contacted yet', es: 'Aún sin contactar', it: 'Non ancora contattati', de: 'Noch nicht kontaktiert' },
    f6_seg_envoyes: { fr: 'Envoyés', en: 'Sent', es: 'Enviados', it: 'Inviati', de: 'Gesendet' },
    f6_seg_ignores: { fr: 'Vendus · Vinted', en: 'Sold · Vinted', es: 'Vendidos · Vinted', it: 'Venduti · Vinted', de: 'Verkauft · Vinted' },
    f6_e_repondu: { fr: 'L’acheteur a répondu', en: 'The buyer replied', es: 'El comprador respondió', it: 'L’acquirente ha risposto', de: 'Der Käufer hat geantwortet' },
    f6_r_repondu_geste: { fr: 'offre faite ; réponds-lui sur Vinted', en: 'offer made; reply on Vinted', es: 'oferta hecha; respóndele en Vinted', it: 'offerta fatta; rispondi su Vinted', de: 'Angebot gemacht; antworte auf Vinted' },
    f6_e_vendu: { fr: 'Vendu / réservé', en: 'Sold / reserved', es: 'Vendido / reservado', it: 'Venduto / riservato', de: 'Verkauft / reserviert' },
    f6_e_vinted: { fr: 'Refusé par Vinted', en: 'Refused by Vinted', es: 'Rechazado por Vinted', it: 'Rifiutato da Vinted', de: 'Von Vinted abgelehnt' },
    f6_r_deja_avant: { fr: 'déjà contacté avant', en: 'already contacted before', es: 'ya contactado antes', it: 'già contattato prima', de: 'schon vorher kontaktiert' },
    f6_d_offre: { fr: 'Offre faite {p} · {h}', en: 'Offer made {p} · {h}', es: 'Oferta hecha {p} · {h}', it: 'Offerta fatta {p} · {h}', de: 'Angebot gemacht {p} · {h}' },
    f6_d_offre_sans: { fr: 'Offre faite · {h}', en: 'Offer made · {h}', es: 'Oferta hecha · {h}', it: 'Offerta fatta · {h}', de: 'Angebot gemacht · {h}' },
    f6_d_message: { fr: 'Message envoyé · {h}', en: 'Message sent · {h}', es: 'Mensaje enviado · {h}', it: 'Messaggio inviato · {h}', de: 'Nachricht gesendet · {h}' },
    f6_d_message_v: { fr: 'Message envoyé · {h} · version {v}', en: 'Message sent · {h} · version {v}', es: 'Mensaje enviado · {h} · versión {v}', it: 'Messaggio inviato · {h} · versione {v}', de: 'Nachricht gesendet · {h} · Version {v}' },
    f6_d_refus_statut: { fr: 'Offre refusée · Vinted {s} · {h}', en: 'Offer refused · Vinted {s} · {h}', es: 'Oferta rechazada · Vinted {s} · {h}', it: 'Offerta rifiutata · Vinted {s} · {h}', de: 'Angebot abgelehnt · Vinted {s} · {h}' },
    f6_e_pas: { fr: 'Pas envoyé', en: 'Not sent', es: 'No enviado', it: 'Non inviato', de: 'Nicht gesendet' },
    f6_d_refus: { fr: 'Vinted : « {t} » · {h}', en: 'Vinted: “{t}” · {h}', es: 'Vinted: «{t}» · {h}', it: 'Vinted: «{t}» · {h}', de: 'Vinted: „{t}“ · {h}' },
    f6_avert_dressing: { fr: 'Ton dressing n’a pas été relu récemment : VRM relit chaque article au moment d’envoyer.', en: 'Your wardrobe was not reread recently: VRM rereads each item when sending.', es: 'Tu armario no se ha releído hace poco: VRM relee cada artículo al enviar.', it: 'Il tuo guardaroba non è stato riletto di recente: VRM rilegge ogni articolo all’invio.', de: 'Dein Kleiderschrank wurde länger nicht gelesen: VRM liest jeden Artikel beim Senden neu.' },
    f6_uniques: { fr: 'Tes messages sont uniques à ton compte', en: 'Your messages are unique to your account', es: 'Tus mensajes son únicos para tu cuenta', it: 'I tuoi messaggi sono unici per il tuo account', de: 'Deine Nachrichten sind einzigartig für dein Konto' },
    f6_sur_t: { fr: 'Pourquoi c’est sûr', en: 'Why it’s safe', es: 'Por qué es seguro', it: 'Perché è sicuro', de: 'Warum es sicher ist' },
    f6_sur_1: { fr: 'Une pause au hasard entre deux messages (20 à 60 s par défaut), jamais deux fois la même', en: 'A random pause between two messages (20 to 60 s by default), never twice the same', es: 'Una pausa al azar entre dos mensajes (20 a 60 s por defecto), nunca dos veces igual', it: 'Una pausa casuale tra due messaggi (20–60 s di default), mai due volte uguale', de: 'Eine zufällige Pause zwischen zwei Nachrichten (standardmäßig 20–60 s), nie zweimal gleich' },
    f6_sur_2: { fr: 'Le temps d’écrire le message, comme une personne', en: 'The time to write the message, like a person', es: 'El tiempo de escribir el mensaje, como una persona', it: 'Il tempo di scrivere il messaggio, come una persona', de: 'Die Zeit zum Schreiben der Nachricht, wie ein Mensch' },
    f6_sur_3: { fr: '15 favoris par heure au plus, 50 actions par heure, une limite par jour', en: 'At most 15 favourites per hour, 50 actions per hour, a daily cap', es: 'Como máximo 15 favoritos por hora, 50 acciones por hora, un límite diario', it: 'Al massimo 15 preferiti l’ora, 50 azioni l’ora, un tetto giornaliero', de: 'Höchstens 15 Favoriten pro Stunde, 50 Aktionen pro Stunde, ein Tageslimit' },
    f6_sur_4: { fr: 'Un compte à la fois, une requête à la fois', en: 'One account at a time, one request at a time', es: 'Una cuenta a la vez, una petición a la vez', it: 'Un account alla volta, una richiesta alla volta', de: 'Ein Konto nach dem anderen, eine Anfrage nach der anderen' },
    f6_sur_5: { fr: 'Pause dès que Vinted demande de ralentir', en: 'Pause as soon as Vinted asks to slow down', es: 'Pausa en cuanto Vinted pide ir más despacio', it: 'Pausa appena Vinted chiede di rallentare', de: 'Pause, sobald Vinted bremst' },
    f6_sur_6: { fr: 'Arrêt à la première vérification de Vinted, puis reprise en douceur', en: 'Stop at Vinted’s first check, then a gentle restart', es: 'Parada en la primera verificación de Vinted, luego reanudación suave', it: 'Stop alla prima verifica di Vinted, poi ripresa dolce', de: 'Stopp bei der ersten Vinted-Prüfung, dann sanfter Neustart' },
    f6_sur_7: { fr: 'Seulement au nom du compte ouvert dans l’onglet', en: 'Only on behalf of the account open in the tab', es: 'Solo en nombre de la cuenta abierta en la pestaña', it: 'Solo a nome dell’account aperto nella scheda', de: 'Nur im Namen des im Tab geöffneten Kontos' },
    f6_sur_8: { fr: 'Jamais deux fois la même personne pour le même article', en: 'Never twice the same person for the same item', es: 'Nunca dos veces la misma persona para el mismo artículo', it: 'Mai due volte la stessa persona per lo stesso articolo', de: 'Nie zweimal dieselbe Person für denselben Artikel' },
    f6_envoyer: { fr: 'Envoyer', en: 'Send', es: 'Enviar', it: 'Invia', de: 'Senden' },
    // 5.465 — favoris : visuel et côté pratique (une phrase, « Pourquoi ? », offre en %, envoyés aujourd'hui, progression, qui part).
    f6_phrase: { fr: 'Écris à ceux qui aiment tes articles', en: 'Message people who like your items', es: 'Escribe a quien le gustan tus artículos', it: 'Scrivi a chi ama i tuoi articoli', de: 'Schreib denen, die deine Artikel mögen' },
    f6_pourquoi: { fr: 'Pourquoi ?', en: 'Why?', es: '¿Por qué?', it: 'Perché?', de: 'Warum?' },
    f6_au_mini: { fr: 'prix mini', en: 'min. price', es: 'precio mín.', it: 'prezzo min.', de: 'Mindestpreis' },
    f6_message_seul: { fr: 'message', en: 'message', es: 'mensaje', it: 'messaggio', de: 'Nachricht' },
    f6_envoyes_jour: { fr: 'Envoyés aujourd’hui', en: 'Sent today', es: 'Enviados hoy', it: 'Inviati oggi', de: 'Heute gesendet' },
    f6_p_envoyes: { fr: '{n} envoyés', en: '{n} sent', es: '{n} enviados', it: '{n} inviati', de: '{n} gesendet' },
    f6_p_encours: { fr: '{n} en cours', en: '{n} sending', es: '{n} en curso', it: '{n} in corso', de: '{n} läuft' },
    f6_p_avenir: { fr: '{n} à venir', en: '{n} to come', es: '{n} por enviar', it: '{n} da inviare', de: '{n} folgen' },
    f6_qui_part: { fr: 'Qui reçoit quoi', en: 'Who gets what', es: 'Quién recibe qué', it: 'Chi riceve cosa', de: 'Wer bekommt was' },
    f6_reprendre_envoyer: { fr: 'Reprendre et envoyer', en: 'Resume and send', es: 'Reanudar y enviar', it: 'Riprendi e invia', de: 'Fortsetzen und senden' },
    f6_reprendre_gestes: { fr: 'Reprendre les gestes', en: 'Resume actions', es: 'Reanudar acciones', it: 'Riprendi le azioni', de: 'Aktionen fortsetzen' },
    f6_reprendre_ko: { fr: 'Reprise impossible : réessaie. Rien n’est parti.', en: 'Could not resume: try again. Nothing was sent.', es: 'No se pudo reanudar: inténtalo de nuevo. No se envió nada.', it: 'Ripresa non riuscita: riprova. Non è partito nulla.', de: 'Fortsetzen fehlgeschlagen: erneut versuchen. Nichts wurde gesendet.' },
    f6_envoyer_un: { fr: 'Envoyer le message et l’offre à {qui}', en: 'Send the message and offer to {qui}', es: 'Enviar el mensaje y la oferta a {qui}', it: 'Invia il messaggio e l’offerta a {qui}', de: 'Nachricht und Angebot an {qui} senden' },
    f6_c_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    f6_c_acheteur: { fr: 'Acheteur', en: 'Buyer', es: 'Comprador', it: 'Acquirente', de: 'Käufer' },
    f6_c_date: { fr: 'Favori le', en: 'Liked on', es: 'Favorito el', it: 'Preferito il', de: 'Favorisiert am' },
    f6_c_etat: { fr: 'État', en: 'Status', es: 'Estado', it: 'Stato', de: 'Status' },
    f6_e_nouveau: { fr: 'Pas encore contacté', en: 'Not contacted yet', es: 'Aún sin contactar', it: 'Non ancora contattato', de: 'Noch nicht kontaktiert' },
    f6_e_attente: { fr: 'En attente', en: 'Waiting', es: 'En espera', it: 'In attesa', de: 'Wartet' },
    f6_e_attente_h: { fr: 'En attente · {h}', en: 'Waiting · {h}', es: 'En espera · {h}', it: 'In attesa · {h}', de: 'Wartet · {h}' },
    f6_e_encours: { fr: 'Envoi en cours', en: 'Sending', es: 'Enviando', it: 'Invio in corso', de: 'Wird gesendet' },
    f6_e_envoye: { fr: 'Message envoyé', en: 'Message sent', es: 'Mensaje enviado', it: 'Messaggio inviato', de: 'Nachricht gesendet' },
    f6_e_offre: { fr: 'Offre faite', en: 'Offer made', es: 'Oferta hecha', it: 'Offerta fatta', de: 'Angebot gemacht' },
    f6_e_ignore: { fr: 'Ignoré', en: 'Skipped', es: 'Omitido', it: 'Ignorato', de: 'Übersprungen' },
    f6_d_verif: { fr: 'Relu sur Vinted {n} fois, pas encore sûr · nouvelle relecture vers {h}', en: 'Reread on Vinted {n} times, not sure yet · next check around {h}', es: 'Releído en Vinted {n} veces, aún sin certeza · nueva lectura hacia las {h}', it: 'Riletto su Vinted {n} volte, non ancora certo · nuova lettura verso le {h}', de: '{n}-mal auf Vinted gelesen, noch unsicher · nächste Prüfung gegen {h}' },
    f6_d_verif_fin: { fr: 'Pas confirmé après {n} relectures : {p}. Regarde la conversation sur Vinted.', en: 'Not confirmed after {n} checks: {p}. Look at the conversation on Vinted.', es: 'Sin confirmar tras {n} lecturas: {p}. Mira la conversación en Vinted.', it: 'Non confermato dopo {n} letture: {p}. Guarda la conversazione su Vinted.', de: 'Nach {n} Prüfungen nicht bestätigt: {p}. Sieh dir die Unterhaltung auf Vinted an.' },
    f6_v_illisible: { fr: 'Vinted n’a pas montré la conversation', en: 'Vinted did not show the conversation', es: 'Vinted no mostró la conversación', it: 'Vinted non ha mostrato la conversazione', de: 'Vinted hat die Unterhaltung nicht gezeigt' },
    f6_v_forme: { fr: 'la conversation est arrivée sous une forme inconnue', en: 'the conversation came in an unknown form', es: 'la conversación llegó en una forma desconocida', it: 'la conversazione è arrivata in una forma sconosciuta', de: 'die Unterhaltung kam in unbekannter Form' },
    f6_v_incomplete: { fr: 'la conversation est trop longue pour être lue en entier', en: 'the conversation is too long to read in full', es: 'la conversación es demasiado larga para leerla entera', it: 'la conversazione è troppo lunga per leggerla tutta', de: 'die Unterhaltung ist zu lang, um sie ganz zu lesen' },
    f6_v_auteur: { fr: 'un message sans auteur lisible', en: 'a message with no readable author', es: 'un mensaje sin autor legible', it: 'un messaggio senza autore leggibile', de: 'eine Nachricht ohne lesbaren Absender' },
    f6_v_autre_texte: { fr: 'un autre message de toi, pas ce texte', en: 'another message from you, not this text', es: 'otro mensaje tuyo, no este texto', it: 'un altro tuo messaggio, non questo testo', de: 'eine andere Nachricht von dir, nicht dieser Text' },
    f6_v_frein: { fr: 'Vinted a demandé de ralentir pendant la relecture', en: 'Vinted asked to slow down during the check', es: 'Vinted pidió ir más despacio durante la lectura', it: 'Vinted ha chiesto di rallentare durante la lettura', de: 'Vinted bat während der Prüfung um Verlangsamung' },
    f6_r_pas_vu_page: { fr: 'relu sur Vinted : rien n’est parti, tu peux le renvoyer', en: 'checked on Vinted: nothing was sent, you can send it again', es: 'comprobado en Vinted: no salió nada, puedes reenviarlo', it: 'verificato su Vinted: non è partito nulla, puoi rinviarlo', de: 'auf Vinted geprüft: nichts gesendet, du kannst es erneut senden' },
    f6_e_verifier: { fr: 'À vérifier sur Vinted', en: 'Check on Vinted', es: 'Comprobar en Vinted', it: 'Da verificare su Vinted', de: 'Auf Vinted prüfen' },
    f6_e_refus: { fr: 'Pas parti', en: 'Not sent', es: 'No enviado', it: 'Non inviato', de: 'Nicht gesendet' },
    f6_offre: { fr: 'offre {p}', en: 'offer {p}', es: 'oferta {p}', it: 'offerta {p}', de: 'Angebot {p}' },
    f6_sans_offre: { fr: 'sans offre', en: 'no offer', es: 'sin oferta', it: 'senza offerta', de: 'ohne Angebot' },
    f6_sous_plancher: { fr: 'sans offre : prix mini au prix de l’annonce', en: 'no offer: minimum equals the listing price', es: 'sin oferta: el mínimo iguala el precio', it: 'senza offerta: il minimo eguaglia il prezzo', de: 'ohne Angebot: Mindestpreis gleich Anzeigenpreis' },
    f6_r_vendu: { fr: 'article vendu', en: 'item sold', es: 'artículo vendido', it: 'articolo venduto', de: 'Artikel verkauft' },
    f6_r_deja: { fr: 'déjà contacté', en: 'already contacted', es: 'ya contactado', it: 'già contattato', de: 'bereits kontaktiert' },
    f6_r_sous_mini: { fr: 'offre sous le prix mini', en: 'offer below minimum price', es: 'oferta por debajo del precio mínimo', it: 'offerta sotto il prezzo minimo', de: 'Angebot unter Mindestpreis' },
    f6_r_conv: { fr: 'conversation refusée par Vinted', en: 'conversation refused by Vinted', es: 'conversación rechazada por Vinted', it: 'conversazione rifiutata da Vinted', de: 'Unterhaltung von Vinted abgelehnt' },
    f6_r_texte: { fr: 'texte refusé', en: 'text refused', es: 'texto rechazado', it: 'testo rifiutato', de: 'Text abgelehnt' },
    f6_r_robot: { fr: 'vérification de Vinted', en: 'Vinted check', es: 'verificación de Vinted', it: 'verifica di Vinted', de: 'Vinted-Prüfung' },
    f6_r_frein: { fr: 'Vinted demande de ralentir', en: 'Vinted asks to slow down', es: 'Vinted pide ir más despacio', it: 'Vinted chiede di rallentare', de: 'Vinted bittet um Pause' },
    f6_r_offre_refusee: { fr: 'offre refusée par Vinted', en: 'offer refused by Vinted', es: 'oferta rechazada por Vinted', it: 'offerta rifiutata da Vinted', de: 'Angebot von Vinted abgelehnt' },
    f6_r_sans_acheteur: { fr: 'acheteur inconnu', en: 'buyer unknown', es: 'comprador desconocido', it: 'acquirente sconosciuto', de: 'Käufer unbekannt' },
    f6_r_non_prouve: { fr: 'acheteur pas encore confirmé', en: 'buyer not confirmed yet', es: 'comprador aún sin confirmar', it: 'acquirente non ancora confermato', de: 'Käufer noch nicht bestätigt' },
    f6_r_offre_prix: { fr: 'prix de l’offre inconnu', en: 'offer price unknown', es: 'precio de la oferta desconocido', it: 'prezzo dell’offerta sconosciuto', de: 'Angebotspreis unbekannt' },
    f6_r_filtre: { fr: 'écarté par tes filtres', en: 'left out by your filters', es: 'descartado por tus filtros', it: 'escluso dai tuoi filtri', de: 'durch deine Filter ausgeschlossen' },
    f6_r_plus_a_contacter: { fr: 'vendu, réservé ou contacté', en: 'sold, reserved or contacted', es: 'vendido, reservado o contactado', it: 'venduto, riservato o contattato', de: 'verkauft, reserviert, kontaktiert' },
    f6_r_pas: { fr: 'pas parti', en: 'not sent', es: 'no enviado', it: 'non inviato', de: 'nicht gesendet' },
    f6_r_annule: { fr: 'arrêté avant son tour', en: 'stopped before its turn', es: 'detenido antes de su turno', it: 'fermato prima del suo turno', de: 'vor seiner Reihe gestoppt' },
    f6_r_offre_annonce_demande: { fr: 'message sans offre requis', en: 'no-offer message needed', es: 'falta mensaje sin oferta', it: 'serve messaggio senza offerta', de: 'Nachricht ohne Angebot nötig' },
    f6_r_element_introuvable: { fr: 'conversation non montrée', en: 'chat not shown', es: 'chat no mostrado', it: 'chat non mostrata', de: 'Chat nicht gezeigt' },
    f6_r_notification_pas_trouvee: { fr: 'notification en recherche (VRM réessaie seul)', en: 'notification being searched (VRM retries by itself)', es: 'notificación en búsqueda (VRM reintenta solo)', it: 'notifica in ricerca (VRM riprova da solo)', de: 'Benachrichtigung wird gesucht (VRM versucht es selbst erneut)' },
    f6_r_fil_non_relu: { fr: 'conversation pas relue chez Vinted', en: 'conversation not reread on Vinted', es: 'conversación no releída en Vinted', it: 'conversazione non riletta su Vinted', de: 'Unterhaltung bei Vinted nicht gelesen' },
    f6_r_destinataire_different: { fr: 'autre personne dans la conversation', en: 'another person in the conversation', es: 'otra persona en la conversación', it: 'un’altra persona nella conversazione', de: 'andere Person in der Unterhaltung' },
    f6_r_article_different: { fr: 'autre article dans la conversation', en: 'another item in the conversation', es: 'otro artículo en la conversación', it: 'un altro articolo nella conversazione', de: 'anderer Artikel in der Unterhaltung' },
    f6_r_variable_manquante: { fr: 'variable du message inconnue pour cet article', en: 'message variable unknown for this item', es: 'variable del mensaje desconocida para este artículo', it: 'variabile del messaggio sconosciuta per questo articolo', de: 'Nachrichtenvariable für diesen Artikel unbekannt' },
    f6_r_identite_non_confirmee: { fr: 'article ou destinataire pas confirmé', en: 'item or recipient not confirmed', es: 'artículo o destinatario no confirmado', it: 'articolo o destinatario non confermato', de: 'Artikel oder Empfänger nicht bestätigt' },
    f6_r_historique_non_verifie: { fr: 'conversation pas vérifiée', en: 'conversation not verified', es: 'conversación no verificada', it: 'conversazione non verificata', de: 'Unterhaltung nicht geprüft' },
    f6_r_vrm_attend: { fr: 'VRM attend ta page vinted.fr', en: 'VRM waits for your vinted.fr page', es: 'VRM espera tu página vinted.fr', it: 'VRM attende la pagina vinted.fr', de: 'VRM wartet auf vinted.fr' },
    fa_r_vrm_attend: { fr: 'VRM attend · recharge ta page vinted.fr', en: 'VRM waits · reload your vinted.fr page', es: 'VRM espera · recarga tu página vinted.fr', it: 'VRM attende · ricarica la pagina vinted.fr', de: 'VRM wartet · lade vinted.fr neu' },
    f6_r_autre: { fr: 'refusé', en: 'refused', es: 'rechazado', it: 'rifiutato', de: 'abgelehnt' },
    f6_chercher: { fr: 'Article ou acheteur', en: 'Item or buyer', es: 'Artículo o comprador', it: 'Articolo o acquirente', de: 'Artikel oder Käufer' },
    f6_reglages: { fr: 'Réglages', en: 'Settings', es: 'Ajustes', it: 'Impostazioni', de: 'Einstellungen' },
    f6_n: { fr: '{n} favoris', en: '{n} favourites', es: '{n} favoritos', it: '{n} preferiti', de: '{n} Favoriten' },
    f6_n1: { fr: '1 favori', en: '1 favourite', es: '1 favorito', it: '1 preferito', de: '1 Favorit' },
    f6_tout: { fr: 'Cocher tous les pas encore contactés', en: 'Select all not contacted yet', es: 'Marcar todos los aún sin contactar', it: 'Seleziona tutti i non ancora contattati', de: 'Alle noch nicht kontaktierten auswählen' },
    // 5.417 (favorisperso2) — l’éditeur des messages aux favoris
    fp_v_prenom: { fr: "Prénom", en: "First name", es: "Nombre", it: "Nome", de: "Vorname" },
    fp_v_article: { fr: "Article", en: "Item", es: "Artículo", it: "Articolo", de: "Artikel" },
    fp_v_marque: { fr: "Marque", en: "Brand", es: "Marca", it: "Marca", de: "Marke" },
    fp_v_taille: { fr: "Taille", en: "Size", es: "Talla", it: "Taglia", de: "Größe" },
    fp_v_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    fp_v_prix_offre: { fr: "Prix de l'offre", en: "Offer price", es: "Precio de la oferta", it: "Prezzo dell'offerta", de: "Angebotspreis" },
    fp_v_remise: { fr: "Remise", en: "Discount", es: "Descuento", it: "Sconto", de: "Rabatt" },
    fp_err_vide: { fr: "Message vide : écris-le ou retire-le.", en: "Empty message: write it or remove it.", es: "Mensaje vacío: escríbelo o quítalo.", it: "Messaggio vuoto: scrivilo o toglilo.", de: "Leere Nachricht: schreibe sie oder entferne sie." },
    fp_err_long: { fr: "Trop long : 2 000 caractères au plus (la limite de Vinted).", en: "Too long: 2,000 characters at most (Vinted’s limit).", es: "Demasiado largo: 2000 caracteres como máximo (límite de Vinted).", it: "Troppo lungo: al massimo 2000 caratteri (limite di Vinted).", de: "Zu lang: höchstens 2.000 Zeichen (Grenze von Vinted)." },
    fp_err_variable: { fr: "Variable inconnue : utilise les boutons « + » ci-dessous.", en: "Unknown variable: use the “+” buttons below.", es: "Variable desconocida: usa los botones «+» de abajo.", it: "Variabile sconosciuta: usa i pulsanti «+» qui sotto.", de: "Unbekannte Variable: nutze die „+“-Tasten unten." },
    fp_err_accolade: { fr: "Une accolade n’est pas fermée.", en: "A brace is not closed.", es: "Falta cerrar una llave.", it: "Una parentesi graffa non è chiusa.", de: "Eine geschweifte Klammer ist nicht geschlossen." },
    fp_risque: { fr: "Vinted refuserait ce message — {quoi} : « {mot} ». Il ne partira pas.", en: "Vinted would refuse this message — {quoi}: “{mot}”. It will not be sent.", es: "Vinted rechazaría este mensaje — {quoi}: «{mot}». No se enviará.", it: "Vinted rifiuterebbe questo messaggio — {quoi}: «{mot}». Non partirà.", de: "Vinted würde diese Nachricht ablehnen — {quoi}: „{mot}“. Sie wird nicht gesendet." },
    fp_r_telephone: { fr: "un numéro de téléphone", en: "a phone number", es: "un número de teléfono", it: "un numero di telefono", de: "eine Telefonnummer" },
    fp_r_email: { fr: "une adresse e-mail", en: "an email address", es: "una dirección de correo", it: "un indirizzo e-mail", de: "eine E-Mail-Adresse" },
    fp_r_lien: { fr: "un lien vers un autre site", en: "a link to another site", es: "un enlace a otro sitio", it: "un link a un altro sito", de: "ein Link zu einer anderen Seite" },
    fp_r_paiement: { fr: "un paiement hors plateforme", en: "a payment outside the platform", es: "un pago fuera de la plataforma", it: "un pagamento fuori piattaforma", de: "eine Zahlung außerhalb der Plattform" },
    fp_r_messagerie: { fr: "une autre messagerie", en: "another messaging app", es: "otra mensajería", it: "un'altra app di messaggi", de: "ein anderer Messenger" },
    fp_r_hors: { fr: "une vente hors plateforme", en: "a sale outside the platform", es: "una venta fuera de la plataforma", it: "una vendita fuori piattaforma", de: "ein Verkauf außerhalb der Plattform" },
    fp_r_mainpropre: { fr: "une remise en main propre", en: "a hand-to-hand meeting", es: "una entrega en mano", it: "una consegna a mano", de: "eine persönliche Übergabe" },
    fp_r_contrefacon: { fr: "un mot de contrefaçon", en: "a counterfeit word", es: "una palabra de falsificación", it: "una parola di contraffazione", de: "ein Fälschungswort" },
    fp_st_non: { fr: "✈ {n} · non mesuré", en: "✈ {n} · not measured", es: "✈ {n} · sin medir", it: "✈ {n} · non misurato", de: "✈ {n} · nicht gemessen" },
    fp_st: { fr: "✈ {n} · {o} avec offre · {v} vendus en 14 j", en: "✈ {n} · {o} with offer · {v} sold within 14 d", es: "✈ {n} · {o} con oferta · {v} vendidos en 14 d", it: "✈ {n} · {o} con offerta · {v} venduti in 14 g", de: "✈ {n} · {o} mit Angebot · {v} in 14 T verkauft" },
    fp_st_sans_date: { fr: "+ {n} vendus sans date", en: "+ {n} sold, no date", es: "+ {n} vendidos sin fecha", it: "+ {n} venduti senza data", de: "+ {n} verkauft ohne Datum" },
    fp_message_n: { fr: "Message {n}", en: "Message {n}", es: "Mensaje {n}", it: "Messaggio {n}", de: "Nachricht {n}" },
    fp_retirer: { fr: "Retirer le message {n}", en: "Remove message {n}", es: "Quitar el mensaje {n}", it: "Togli il messaggio {n}", de: "Nachricht {n} entfernen" },
    fp_inserer: { fr: "Insérer", en: "Insert", es: "Insertar", it: "Inserisci", de: "Einfügen" },
    fp_ajouter: { fr: "Ajouter un message", en: "Add a message", es: "Añadir un mensaje", it: "Aggiungi un messaggio", de: "Nachricht hinzufügen" },
    fp_regle_n: { fr: "Règle {n}", en: "Rule {n}", es: "Regla {n}", it: "Regola {n}", de: "Regel {n}" },
    fp_cond1: { fr: "1 condition", en: "1 condition", es: "1 condición", it: "1 condizione", de: "1 Bedingung" },
    fp_condn: { fr: "{n} conditions", en: "{n} conditions", es: "{n} condiciones", it: "{n} condizioni", de: "{n} Bedingungen" },
    fp_monter: { fr: "Monter la règle", en: "Move rule up", es: "Subir la regla", it: "Sposta su", de: "Regel nach oben" },
    fp_descendre: { fr: "Descendre la règle", en: "Move rule down", es: "Bajar la regla", it: "Sposta giù", de: "Regel nach unten" },
    fp_regle_retirer: { fr: "Retirer la règle", en: "Remove rule", es: "Quitar la regla", it: "Togli la regola", de: "Regel entfernen" },
    fp_c_heures: { fr: "Heures (Paris)", en: "Hours (Paris)", es: "Horas (París)", it: "Ore (Parigi)", de: "Uhrzeit (Paris)" },
    fp_de: { fr: "de", en: "from", es: "de", it: "da", de: "von" },
    fp_a: { fr: "à", en: "to", es: "a", it: "a", de: "bis" },
    fp_c_prix: { fr: "Prix de l'article", en: "Item price", es: "Precio del artículo", it: "Prezzo dell'articolo", de: "Artikelpreis" },
    fp_c_jours: { fr: "Jours", en: "Days", es: "Días", it: "Giorni", de: "Tage" },
    fp_c_marques: { fr: "Marques (séparées par des virgules)", en: "Brands (comma-separated)", es: "Marcas (separadas por comas)", it: "Marche (separate da virgole)", de: "Marken (durch Kommas getrennt)" },
    fp_marques_ex: { fr: "Nike, Adidas", en: "Nike, Adidas", es: "Nike, Adidas", it: "Nike, Adidas", de: "Nike, Adidas" },
    fp_regle_ajouter: { fr: "Ajouter une règle", en: "Add a rule", es: "Añadir una regla", it: "Aggiungi una regola", de: "Regel hinzufügen" },
    fp_ap_aucun: { fr: "Aucun favori lu pour ce compte : l’aperçu viendra avec le premier.", en: "No favourite read for this account yet: the preview comes with the first one.", es: "Ningún favorito leído en esta cuenta: la vista previa llegará con el primero.", it: "Nessun preferito letto per questo account: l’anteprima arriverà con il primo.", de: "Noch kein Favorit für dieses Konto gelesen: die Vorschau kommt mit dem ersten." },
    fp_ap_sur: { fr: "Sur le favori", en: "On the favourite", es: "En el favorito", it: "Sul preferito", de: "Für den Favoriten" },
    fp_ap_calcul: { fr: "calcul…", en: "working…", es: "calculando…", it: "calcolo…", de: "wird berechnet…" },
    fp_ap_rien_variable: { fr: "aucun message possible", en: "no message possible", es: "ningún mensaje posible", it: "nessun messaggio possibile", de: "keine Nachricht möglich" },
    fp_ap_rien_texte: { fr: "aucun message accepté par Vinted", en: "no message Vinted would accept", es: "ningún mensaje aceptado por Vinted", it: "nessun messaggio accettato da Vinted", de: "keine Nachricht, die Vinted annimmt" },
    fp_ap_rien_note: { fr: "Rien ne partirait à ce favori : il manque une information (marque, taille, prix) ou chaque message serait refusé.", en: "Nothing would be sent to this favourite: some information is missing (brand, size, price) or every message would be refused.", es: "No se enviaría nada a este favorito: falta un dato (marca, talla, precio) o cada mensaje sería rechazado.", it: "Non partirebbe nulla a questo preferito: manca un’informazione (marca, taglia, prezzo) o ogni messaggio verrebbe rifiutato.", de: "An diesen Favoriten würde nichts gesendet: eine Angabe fehlt (Marke, Größe, Preis) oder jede Nachricht würde abgelehnt." },
    fp_ap_regle: { fr: "règle {n}", en: "rule {n}", es: "regla {n}", it: "regola {n}", de: "Regel {n}" },
    fp_ap_defaut: { fr: "message 1 article", en: "single-item message", es: "mensaje de 1 artículo", it: "messaggio 1 articolo", de: "Nachricht für 1 Artikel" },
    fp_ap_hasard: { fr: "une version au hasard parmi {n}", en: "one version at random out of {n}", es: "una versión al azar entre {n}", it: "una versione a caso tra {n}", de: "eine zufällige von {n} Versionen" },
    fp_ap_sans_offre: { fr: "Sans offre (aucune réduction réglée, ou prix illisible).", en: "No offer (no discount set, or price unreadable).", es: "Sin oferta (sin descuento o precio ilegible).", it: "Senza offerta (nessuno sconto impostato, o prezzo illeggibile).", de: "Kein Angebot (kein Rabatt eingestellt oder Preis unlesbar)." },
    fp_ap_sous_plancher: { fr: "Pas d’offre : ton plancher atteint le prix de l’annonce.", en: "No offer: your floor reaches the listing price.", es: "Sin oferta: tu mínimo alcanza el precio del anuncio.", it: "Nessuna offerta: il tuo minimo raggiunge il prezzo dell’annuncio.", de: "Kein Angebot: deine Untergrenze erreicht den Anzeigenpreis." },
    fp_ap_offre: { fr: "Offre {p}.", en: "Offer {p}.", es: "Oferta {p}.", it: "Offerta {p}.", de: "Angebot {p}." },
    fp_ap_offre_pct: { fr: "Offre {p} (−{pct} %), envoyée avec le message.", en: "Offer {p} (−{pct}%), sent with the message.", es: "Oferta {p} (−{pct} %), enviada con el mensaje.", it: "Offerta {p} (−{pct}%), inviata con il messaggio.", de: "Angebot {p} (−{pct} %), mit der Nachricht gesendet." },
    fp_ap_offre_mini: { fr: "Offre {p} : remontée à ton prix mini.", en: "Offer {p}: raised to your minimum price.", es: "Oferta {p}: subida a tu precio mínimo.", it: "Offerta {p}: alzata al tuo prezzo minimo.", de: "Angebot {p}: auf deinen Mindestpreis angehoben." },
    fp_ap_offre_achat: { fr: "Offre {p} : remontée à ta règle.", en: "Offer {p}: raised to your rule.", es: "Oferta {p}: subida a tu regla.", it: "Offerta {p}: alzata alla tua regola.", de: "Angebot {p}: auf deine Regel angehoben." },
    fp_ap_lot: { fr: "S’il a aimé plusieurs de tes articles (une fois par personne) :", en: "If they liked several of your items (once per person):", es: "Si le gustaron varios de tus artículos (una vez por persona):", it: "Se ha apprezzato più tuoi articoli (una volta per persona):", de: "Wenn mehrere deiner Artikel gefallen (einmal pro Person):" },
    fp_ap_recevrait: { fr: "Ce favori recevrait", en: "This favourite would receive", es: "Este favorito recibiría", it: "Questo preferito riceverebbe", de: "Dieser Favorit bekäme" },
    fp_sur: { fr: "Sur {c}", en: "On {c}", es: "En {c}", it: "Su {c}", de: "Auf {c}" },
    fp_sur_note: { fr: " · le compte de cet onglet", en: " · the account of this tab", es: " · la cuenta de esta pestaña", it: " · l’account di questa scheda", de: " · das Konto dieses Tabs" },
    fp_sure_ko: { fr: "Garde au moins un message 1 article sans {marque}, {taille}, {prix_offre} ni {remise} : il part quand l’information manque.", en: "Keep at least one single-item message without {marque}, {taille}, {prix_offre} or {remise}: it is sent when the information is missing.", es: "Deja al menos un mensaje de 1 artículo sin {marque}, {taille}, {prix_offre} ni {remise}: se envía cuando falta el dato.", it: "Tieni almeno un messaggio 1 articolo senza {marque}, {taille}, {prix_offre} né {remise}: parte quando manca l’informazione.", de: "Behalte mindestens eine Nachricht für 1 Artikel ohne {marque}, {taille}, {prix_offre} oder {remise}: sie geht raus, wenn die Angabe fehlt." },
    fp_offre_autre: { fr: "Offre réglée aujourd’hui : {o}. Un pourcentage ci-dessous la remplace.", en: "Offer set today: {o}. A percentage below replaces it.", es: "Oferta actual: {o}. Un porcentaje abajo la sustituye.", it: "Offerta attuale: {o}. Una percentuale qui sotto la sostituisce.", de: "Aktuelles Angebot: {o}. Ein Prozentsatz unten ersetzt es." },
    fp_t_un: { fr: "Message par défaut (1 article)", en: "Default message (1 item)", es: "Mensaje por defecto (1 artículo)", it: "Messaggio predefinito (1 articolo)", de: "Standardnachricht (1 Artikel)" },
    fp_un_note: { fr: "Une version tirée au hasard à chaque envoi, jamais deux fois de suite la même à la même personne.", en: "One version picked at random for each send, never the same one twice in a row to the same person.", es: "Una versión al azar en cada envío, nunca dos veces seguidas la misma a la misma persona.", it: "Una versione a caso a ogni invio, mai la stessa due volte di fila alla stessa persona.", de: "Bei jedem Versand eine zufällige Version, nie zweimal hintereinander dieselbe an dieselbe Person." },
    fp_t_lot: { fr: "Message lot (plusieurs articles aimés)", en: "Bundle message (several liked items)", es: "Mensaje lote (varios artículos)", it: "Messaggio lotto (più articoli)", de: "Bündelnachricht (mehrere Artikel)" },
    fp_lot_note: { fr: "Quand la personne a aimé au moins 2 de tes articles : une fois par personne, message puis offre.", en: "When the person liked at least 2 of your items: once per person, message then offer.", es: "Cuando la persona marcó al menos 2 de tus artículos: una vez por persona, mensaje y luego oferta.", it: "Quando la persona ha apprezzato almeno 2 tuoi articoli: una volta per persona, messaggio poi offerta.", de: "Wenn die Person mindestens 2 deiner Artikel mag: einmal pro Person, erst Nachricht, dann Angebot." },
    fp_t_regles: { fr: "Messages conditionnels", en: "Conditional messages", es: "Mensajes condicionales", it: "Messaggi condizionali", de: "Bedingte Nachrichten" },
    fp_regles_note: { fr: "Un message différent selon l’heure, le jour, le prix ou la marque. Une seule règle s’applique : la plus précise, puis la plus haute.", en: "A different message depending on the time, day, price or brand. Only one rule applies: the most specific, then the highest.", es: "Un mensaje distinto según la hora, el día, el precio o la marca. Solo se aplica una regla: la más precisa y, luego, la más alta.", it: "Un messaggio diverso secondo l’ora, il giorno, il prezzo o la marca. Si applica una sola regola: la più precisa, poi la più in alto.", de: "Eine andere Nachricht je nach Uhrzeit, Tag, Preis oder Marke. Es gilt nur eine Regel: die genaueste, dann die oberste." },
    fp_t_offre: { fr: "Offre automatique", en: "Automatic offer", es: "Oferta automática", it: "Offerta automatica", de: "Automatisches Angebot" },
    fp_offre_note: { fr: "Toujours envoyée avec le message ; jamais sous ton plancher : prix mini, sinon ta règle (elle y est remontée).", en: "Always sent with the message; never below your floor: minimum price, otherwise your rule (raised to it).", es: "Siempre enviada con el mensaje; nunca bajo tu mínimo: precio mínimo, si no, tu regla (se sube).", it: "Sempre inviata con il messaggio; mai sotto il tuo minimo: prezzo minimo, altrimenti la tua regola (alzata).", de: "Immer mit der Nachricht gesendet; nie unter deiner Untergrenze: Mindestpreis, sonst deine Regel (angehoben)." },
    fp_offre_pct: { fr: "Réduction", en: "Discount", es: "Descuento", it: "Sconto", de: "Rabatt" },
    fp_arrondi: { fr: "Arrondi", en: "Rounding", es: "Redondeo", it: "Arrotondamento", de: "Rundung" },
    fp_arrondi_non: { fr: "Au centime", en: "To the cent", es: "Al céntimo", it: "Al centesimo", de: "Auf den Cent" },
    fp_arrondi_oui: { fr: "À l'euro inférieur", en: "Down to the euro", es: "Al euro inferior", it: "All'euro inferiore", de: "Auf den Euro abgerundet" },
    fp_t_delai: { fr: "Délai avant envoi et filtres", en: "Delay before sending and filters", es: "Espera antes del envío y filtros", it: "Attesa prima dell’invio e filtri", de: "Wartezeit vor dem Senden und Filter" },
    fp_delai_note: { fr: "Appliqués à la liste ET au moment de l’envoi.", en: "Applied to the list AND at send time.", es: "Aplicados a la lista Y en el envío.", it: "Applicati alla lista E al momento dell’invio.", de: "Gelten für die Liste UND beim Senden." },
    fp_delai: { fr: "Attendre (minutes après le favori)", en: "Wait (minutes after the favourite)", es: "Esperar (minutos tras el favorito)", it: "Attendere (minuti dopo il preferito)", de: "Warten (Minuten nach dem Favoriten)" },
    fp_t_apercu: { fr: "Aperçu", en: "Preview", es: "Vista previa", it: "Anteprima", de: "Vorschau" },
    fp_stats_note: { fr: "Statistiques sur {n} envois notés dans ce navigateur ; « non mesuré » sous 10 envois ; vendu = l’annonce du message vendue dans les 14 jours.", en: "Statistics on {n} sends recorded in this browser; “not measured” under 10 sends; sold = the message’s listing sold within 14 days.", es: "Estadísticas de {n} envíos anotados en este navegador; «sin medir» por debajo de 10; vendido = el anuncio del mensaje vendido en 14 días.", it: "Statistiche su {n} invii registrati in questo browser; «non misurato» sotto 10 invii; venduto = l’annuncio del messaggio venduto entro 14 giorni.", de: "Statistik über {n} in diesem Browser erfasste Sendungen; „nicht gemessen“ unter 10; verkauft = Anzeige der Nachricht innerhalb von 14 Tagen verkauft." },
    fp_stats_sans_ventes: { fr: "Statistiques sur {n} envois ; les ventes n’ont pas pu être relues (« vendus » non compté).", en: "Statistics on {n} sends; sales could not be read (“sold” not counted).", es: "Estadísticas de {n} envíos; no se pudieron leer las ventas («vendidos» no contado).", it: "Statistiche su {n} invii; le vendite non sono state rilette («venduti» non contati).", de: "Statistik über {n} Sendungen; Verkäufe konnten nicht gelesen werden („verkauft“ nicht gezählt)." },
    fp_stats_ko: { fr: "Statistiques pas lues (réessaie plus tard).", en: "Statistics not read (try again later).", es: "Estadísticas no leídas (vuelve a intentarlo).", it: "Statistiche non lette (riprova più tardi).", de: "Statistik nicht gelesen (später erneut versuchen)." },
    fp_stats_charge: { fr: "Statistiques en lecture…", en: "Reading statistics…", es: "Leyendo estadísticas…", it: "Lettura delle statistiche…", de: "Statistik wird gelesen…" },
    f6_reglages_titre: { fr: 'Messages aux favoris', en: 'Messages to favourites', es: 'Mensajes a favoritos', it: 'Messaggi ai preferiti', de: 'Nachrichten an Favoriten' },
    f6_offre_regle: { fr: 'Offre : {o}, toujours faite. Remontée au prix mini (sinon ta règle) si elle tombe dessous.', en: 'Offer: {o}, always made. Raised to the minimum price (otherwise your rule) if it falls below.', es: 'Oferta: {o}, siempre hecha. Subida al precio mínimo (si no, tu regla) si queda por debajo.', it: 'Offerta: {o}, sempre fatta. Alzata al prezzo minimo (altrimenti la tua regola) se scende sotto.', de: 'Angebot: {o}, immer gemacht. Auf den Mindestpreis (sonst deine Regel) angehoben, wenn es darunter fällt.' },
    f6_offre_vrm: { fr: 'L’offre se règle dans VRM (Messages → Favoris).', en: 'The offer is set in VRM (Messages → Favourites).', es: 'La oferta se ajusta en VRM (Mensajes → Favoritos).', it: 'L’offerta si imposta in VRM (Messaggi → Preferiti).', de: 'Das Angebot wird in VRM eingestellt (Nachrichten → Favoriten).' },
    f6_sans_offre_regle: { fr: 'Sans offre de prix.', en: 'No price offer.', es: 'Sin oferta de precio.', it: 'Senza offerta di prezzo.', de: 'Ohne Preisangebot.' },
    f6_fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    f6_reglages_charge: { fr: 'Je lis tes réglages…', en: 'Reading your settings…', es: 'Leyendo tus ajustes…', it: 'Leggo le tue impostazioni…', de: 'Deine Einstellungen werden gelesen…' },
    f6_vide: { fr: 'Aucun favori dans ce filtre.', en: 'No favourite in this filter.', es: 'Ningún favorito en este filtro.', it: 'Nessun preferito in questo filtro.', de: 'Kein Favorit in diesem Filter.' },
    f6_fin_travail: { fr: 'Tu as fermé l’onglet de travail : rien de plus n’est parti.', en: 'You closed the work tab: nothing more was sent.', es: 'Cerraste la pestaña de trabajo: no se envió nada más.', it: 'Hai chiuso la scheda di lavoro: nient’altro è partito.', de: 'Du hast den Arbeitstab geschlossen: nichts weiter wurde gesendet.' },
    f6_rythme_note: { fr: 'Le temps entre deux messages est tiré au hasard à chaque fois.', en: 'The time between two messages is random every time.', es: 'El tiempo entre dos mensajes es aleatorio cada vez.', it: 'Il tempo tra due messaggi è casuale ogni volta.', de: 'Die Zeit zwischen zwei Nachrichten ist jedes Mal zufällig.' },
    fl_coches: { fr: '{n} cochés', en: '{n} selected', es: '{n} marcados', it: '{n} selezionati', de: '{n} ausgewählt' },
    fl_coche1: { fr: '1 coché', en: '1 selected', es: '1 marcado', it: '1 selezionato', de: '1 ausgewählt' },
    fl_max: { fr: '{max} par heure maximum', en: '{max} per hour at most', es: '{max} por hora como máximo', it: 'al massimo {max} all’ora', de: 'höchstens {max} pro Stunde' },
    fl_tout: { fr: 'Tout cocher', en: 'Select all', es: 'Marcar todo', it: 'Seleziona tutto', de: 'Alle auswählen' },
    fl_rien: { fr: 'Rien', en: 'None', es: 'Ninguno', it: 'Nessuno', de: 'Keine' },
    fl_toutes: { fr: 'Toutes les annonces', en: 'All listings', es: 'Todos los anuncios', it: 'Tutti gli annunci', de: 'Alle Anzeigen' },
    fl_annonce: { fr: 'Filtrer par annonce', en: 'Filter by listing', es: 'Filtrar por anuncio', it: 'Filtra per annuncio', de: 'Nach Anzeige filtern' },
    fl_nouveaux: { fr: 'Pas encore contactés', en: 'Not contacted yet', es: 'Aún sin contactar', it: 'Non ancora contattati', de: 'Noch nicht kontaktiert' },
    fl_envoyer: { fr: 'Envoyer à {n} favoris', en: 'Send to {n} favourites', es: 'Enviar a {n} favoritos', it: 'Invia a {n} preferiti', de: 'An {n} Favoriten senden' },
    fl_envoyer1: { fr: 'Envoyer à 1 favori', en: 'Send to 1 favourite', es: 'Enviar a 1 favorito', it: 'Invia a 1 preferito', de: 'An 1 Favoriten senden' },
    fl_aucun: { fr: 'Coche au moins un favori pour lui écrire.', en: 'Select at least one favourite to write to.', es: 'Marca al menos un favorito para escribirle.', it: 'Seleziona almeno un preferito a cui scrivere.', de: 'Wähle mindestens einen Favoriten aus, um ihm zu schreiben.' },
    fl_reste: { fr: 'Les {n} autres restent cochés : ils partiront à l’envoi suivant ({max} par heure maximum).', en: 'The other {n} stay selected: they go with the next send ({max} per hour at most).', es: 'Los otros {n} siguen marcados: saldrán en el siguiente envío ({max} por hora como máximo).', it: 'Gli altri {n} restano selezionati: partiranno con l’invio successivo (al massimo {max} all’ora).', de: 'Die anderen {n} bleiben ausgewählt: Sie gehen mit dem nächsten Versand ({max} pro Stunde höchstens).' },
    fl_suivants: { fr: 'Envoyer les {n} suivants à {h}', en: 'Send the next {n} at {h}', es: 'Enviar los {n} siguientes a las {h}', it: 'Invia i {n} successivi alle {h}', de: 'Die nächsten {n} um {h} senden' },
    fl_mini: { fr: 'mini {p}', en: 'min {p}', es: 'mín. {p}', it: 'min {p}', de: 'min. {p}' },
    fl_mini_rien: { fr: 'mini —', en: 'min —', es: 'mín. —', it: 'min —', de: 'min. —' },
    fl_sans_mini: { fr: '{n} sans prix mini', en: '{n} without a minimum price', es: '{n} sin precio mínimo', it: '{n} senza prezzo minimo', de: '{n} ohne Mindestpreis' },
    fl_fixer: { fr: 'Fixer', en: 'Set', es: 'Fijar', it: 'Imposta', de: 'Festlegen' },
    fr_sous_mini: { fr: 'offre {o} < mini {m}', en: 'offer {o} < min {m}', es: 'oferta {o} < mín. {m}', it: 'offerta {o} < min {m}', de: 'Angebot {o} < min. {m}' },
    fr_sous_n: { fr: '{n} offre(s) sous le prix mini de l’article : décoche-les ou fixe le mini avant d’envoyer.', en: '{n} offer(s) below the item’s minimum price: unselect them or set the minimum before sending.', es: '{n} oferta(s) por debajo del precio mínimo: desmárcalas o fija el mínimo antes de enviar.', it: '{n} offerta/e sotto il prezzo minimo: deselezionale o imposta il minimo prima di inviare.', de: '{n} Angebot(e) unter dem Mindestpreis: abwählen oder Mindestpreis festlegen, bevor du sendest.' },
    fr_decocher: { fr: 'Les décocher', en: 'Unselect them', es: 'Desmarcarlas', it: 'Deselezionale', de: 'Abwählen' },
    fl_voir: { fr: 'Voir les {n} suivants', en: 'Show the next {n}', es: 'Ver los {n} siguientes', it: 'Mostra i {n} successivi', de: 'Die nächsten {n} anzeigen' },
    fl_e_offre: { fr: 'offre déjà envoyée', en: 'offer already sent', es: 'oferta ya enviada', it: 'offerta già inviata', de: 'Angebot bereits gesendet' },
    fl_e_message: { fr: 'message déjà envoyé', en: 'message already sent', es: 'mensaje ya enviado', it: 'messaggio già inviato', de: 'Nachricht bereits gesendet' },
    fl_e_encours: { fr: 'message en cours', en: 'message in progress', es: 'mensaje en curso', it: 'messaggio in corso', de: 'Nachricht läuft' },
    fl_e_verifier: { fr: 'à vérifier sur Vinted', en: 'to check on Vinted', es: 'por comprobar en Vinted', it: 'da verificare su Vinted', de: 'auf Vinted prüfen' },
    fl_e_pas: { fr: 'pas envoyé, pas reproposé', en: 'not sent, not offered again', es: 'no enviado, no se vuelve a proponer', it: 'non inviato, non riproposto', de: 'nicht gesendet, nicht erneut angeboten' },
    fl_e_sans_acheteur: { fr: 'notification sans acheteur — ouvre-la une fois sur Vinted', en: 'notification without a buyer — open it once on Vinted', es: 'notificación sin comprador — ábrela una vez en Vinted', it: 'notifica senza acquirente — aprila una volta su Vinted', de: 'Benachrichtigung ohne Käufer — öffne sie einmal auf Vinted' },
    fl_e_prouve: { fr: 'destinataire pas encore sûr : ouvre ce favori depuis la cloche de Vinted', en: 'recipient not confirmed yet: open this favourite from the Vinted bell', es: 'destinatario aún no seguro: abre este favorito desde la campana de Vinted', it: 'destinatario non ancora certo: apri questo preferito dalla campanella di Vinted', de: 'Empfänger noch nicht sicher: Öffne diesen Favoriten über die Vinted-Glocke' },
    fl_e_prix: { fr: 'prix de l’offre pas calculable', en: 'offer price can’t be worked out', es: 'precio de la oferta no calculable', it: 'prezzo dell’offerta non calcolabile', de: 'Angebotspreis nicht berechenbar' },
    fl_caches1: { fr: '1 favori d’un article vendu ou retiré : caché', en: '1 favourite of a sold or removed item: hidden', es: '1 favorito de un artículo vendido o retirado: oculto', it: '1 preferito di un articolo venduto o ritirato: nascosto', de: '1 Favorit eines verkauften oder entfernten Artikels: ausgeblendet' },
    fl_caches: { fr: '{n} favoris d’articles vendus ou retirés : cachés', en: '{n} favourites of sold or removed items: hidden', es: '{n} favoritos de artículos vendidos o retirados: ocultos', it: '{n} preferiti di articoli venduti o ritirati: nascosti', de: '{n} Favoriten verkaufter oder entfernter Artikel: ausgeblendet' },
    fl_vide: { fr: 'Aucun favori avec ce filtre.', en: 'No favourite with this filter.', es: 'Ningún favorito con este filtro.', it: 'Nessun preferito con questo filtro.', de: 'Kein Favorit mit diesem Filter.' },
    fl_plus: { fr: 'Les {n} plus récents sur {total}.', en: 'The {n} most recent of {total}.', es: 'Los {n} más recientes de {total}.', it: 'I {n} più recenti su {total}.', de: 'Die {n} neuesten von {total}.' },
    fl_personne: { fr: 'Personne à qui écrire pour l’instant : chaque favori ci-dessous a déjà été contacté ou attend.', en: 'No one to write to for now: each favourite below has already been contacted or is waiting.', es: 'Nadie a quien escribir por ahora: cada favorito de abajo ya fue contactado o está en espera.', it: 'Nessuno a cui scrivere per ora: ogni preferito qui sotto è già stato contattato o è in attesa.', de: 'Im Moment niemand zum Anschreiben: Jeder Favorit unten wurde schon kontaktiert oder wartet.' },
    fl_acheteur: { fr: 'Un acheteur', en: 'A buyer', es: 'Un comprador', it: 'Un acquirente', de: 'Ein Käufer' },
    fl_article: { fr: 'Article', en: 'Item', es: 'Artículo', it: 'Articolo', de: 'Artikel' },
    fl_cocher: { fr: 'Écrire à {qui}', en: 'Write to {qui}', es: 'Escribir a {qui}', it: 'Scrivi a {qui}', de: '{qui} schreiben' },
    fr_par: { fr: '{n} favoris', en: '{n} favourites', es: '{n} favoritos', it: '{n} preferiti', de: '{n} Favoriten' },
    fr_par1: { fr: '1 favori', en: '1 favourite', es: '1 favorito', it: '1 preferito', de: '1 Favorit' },
    fr_offre: { fr: 'offre à {p}', en: 'offer at {p}', es: 'oferta a {p}', it: 'offerta a {p}', de: 'Angebot zu {p}' },
    fr_offre_mode: { fr: 'Avec une offre {o}', en: 'With an offer {o}', es: 'Con una oferta {o}', it: 'Con un’offerta {o}', de: 'Mit einem Angebot {o}' },
    fr_sans_offre: { fr: 'Sans offre de prix', en: 'No price offer', es: 'Sin oferta de precio', it: 'Senza offerta di prezzo', de: 'Ohne Preisangebot' },
    fr_arrondi: { fr: 'arrondie à l’euro', en: 'rounded to the euro', es: 'redondeada al euro', it: 'arrotondata all’euro', de: 'auf den Euro gerundet' },
    fr_message: { fr: 'Le message', en: 'The message', es: 'El mensaje', it: 'Il messaggio', de: 'Die Nachricht' },
    fr_versions: { fr: 'une de tes {n} versions, au hasard', en: 'one of your {n} versions, at random', es: 'una de tus {n} versiones, al azar', it: 'una delle tue {n} versioni, a caso', de: 'eine deiner {n} Versionen, zufällig' },
    fr_duree: { fr: 'Environ {d} · {h} par heure maximum', en: 'About {d} · {h} per hour at most', es: 'Unos {d} · {h} por hora como máximo', it: 'Circa {d} · al massimo {h} all’ora', de: 'Etwa {d} · höchstens {h} pro Stunde' },
    fr_rien_avant: { fr: 'Rien ne part avant « Confirmer l’envoi ». Garde cet onglet Vinted ouvert ; tu peux tout arrêter à tout moment.', en: 'Nothing is sent before “Confirm sending”. Keep this Vinted tab open; you can stop everything at any time.', es: 'No sale nada antes de «Confirmar el envío». Deja esta pestaña de Vinted abierta; puedes pararlo todo en cualquier momento.', it: 'Non parte nulla prima di «Conferma l’invio». Tieni aperta questa scheda di Vinted; puoi fermare tutto in qualsiasi momento.', de: 'Nichts wird vor „Senden bestätigen“ gesendet. Lass diesen Vinted-Tab offen; du kannst jederzeit alles stoppen.' },
    fr_confirmer: { fr: 'Confirmer l’envoi', en: 'Confirm sending', es: 'Confirmar el envío', it: 'Conferma l’invio', de: 'Senden bestätigen' },
    fr_retour: { fr: 'Retour à la liste', en: 'Back to the list', es: 'Volver a la lista', it: 'Torna alla lista', de: 'Zurück zur Liste' },
    fr_envoi: { fr: 'Envoi…', en: 'Sending…', es: 'Enviando…', it: 'Invio…', de: 'Wird gesendet…' },
    // ── (5.423, `modifavantapres`) avant / pendant / après d'une modification d'annonce ──
    m3_avant: { fr: 'Avant', en: 'Before', es: 'Antes', it: 'Prima', de: 'Vorher' },
    m3_apres: { fr: 'Après', en: 'After', es: 'Después', it: 'Dopo', de: 'Nachher' },
    m3_photo: { fr: 'Photo', en: 'Photo', es: 'Foto', it: 'Foto', de: 'Foto' },
    m3_titre: { fr: 'Titre', en: 'Title', es: 'Título', it: 'Titolo', de: 'Titel' },
    m3_prix: { fr: 'Prix', en: 'Price', es: 'Precio', it: 'Prezzo', de: 'Preis' },
    m3_etat: { fr: 'État', en: 'Status', es: 'Estado', it: 'Stato', de: 'Status' },
    m3_depuis: { fr: 'En ligne depuis', en: 'Online since', es: 'Publicado desde', it: 'Online da', de: 'Online seit' },
    m3_num: { fr: 'N°', en: 'No.', es: 'N.º', it: 'N.', de: 'Nr.' },
    m3_champs: { fr: 'Champs recopiés', en: 'Fields copied', es: 'Campos copiados', it: 'Campi copiati', de: 'Übernommene Felder' },
    m3_maintenant: { fr: 'maintenant', en: 'now', es: 'ahora', it: 'adesso', de: 'jetzt' },
    m3_il_y_a: { fr: 'il y a {n} j', en: '{n} d ago', es: 'hace {n} d', it: '{n} g fa', de: 'vor {n} T.' },
    m3_aujourdhui: { fr: 'aujourd’hui', en: 'today', es: 'hoy', it: 'oggi', de: 'heute' },
    m3_garde: { fr: '{v} (gardé)', en: '{v} (kept)', es: '{v} (se mantiene)', it: '{v} (mantenuto)', de: '{v} (bleibt)' },
    m3_memes_photos: { fr: 'mêmes photos', en: 'same photos', es: 'mismas fotos', it: 'stesse foto', de: 'gleiche Fotos' },
    m3_nouvelle: { fr: 'nouvelle annonce', en: 'new listing', es: 'anuncio nuevo', it: 'nuovo annuncio', de: 'neue Anzeige' },
    m3_s_en_vente: { fr: 'En ligne', en: 'Online', es: 'Publicado', it: 'Online', de: 'Online' },
    m3_s_masque: { fr: 'Masquée', en: 'Hidden', es: 'Oculto', it: 'Nascosto', de: 'Ausgeblendet' },
    m3_s_brouillon: { fr: 'Brouillon', en: 'Draft', es: 'Borrador', it: 'Bozza', de: 'Entwurf' },
    m3_s_reserve: { fr: 'Réservée', en: 'Reserved', es: 'Reservado', it: 'Riservato', de: 'Reserviert' },
    m3_s_vendu: { fr: 'Vendue', en: 'Sold', es: 'Vendido', it: 'Venduto', de: 'Verkauft' },
    m3_s_ferme: { fr: 'Fermée', en: 'Closed', es: 'Cerrada', it: 'Chiusa', de: 'Geschlossen' },
    m3_s_a_confirmer: { fr: 'Pas revue', en: 'Not checked', es: 'Sin revisar', it: 'Non rivista', de: 'Nicht geprüft' },
    m3_c_categorie: { fr: 'catégorie', en: 'category', es: 'categoría', it: 'categoria', de: 'Kategorie' },
    m3_c_marque: { fr: 'marque', en: 'brand', es: 'marca', it: 'marca', de: 'Marke' },
    m3_c_taille: { fr: 'taille', en: 'size', es: 'talla', it: 'taglia', de: 'Größe' },
    m3_c_etat: { fr: 'état', en: 'condition', es: 'estado', it: 'condizioni', de: 'Zustand' },
    m3_c_couleurs: { fr: 'couleurs', en: 'colours', es: 'colores', it: 'colori', de: 'Farben' },
    m3_c_colis: { fr: 'colis', en: 'parcel', es: 'paquete', it: 'pacco', de: 'Paket' },
    m3_c_description: { fr: 'description', en: 'description', es: 'descripción', it: 'descrizione', de: 'Beschreibung' },
    m3_c_corrige: { fr: 'corrigé', en: 'corrected', es: 'corregido', it: 'corretto', de: 'korrigiert' },
    m3_c_manque: { fr: 'à corriger', en: 'to fix', es: 'por corregir', it: 'da correggere', de: 'zu korrigieren' },
    m3_c_absent: { fr: 'aucun sur l’annonce', en: 'none on the listing', es: 'ninguno en el anuncio', it: 'nessuno sull’annuncio', de: 'keins in der Anzeige' },
    m3_c_pas_verifie: { fr: 'vérifiés au départ de l’annonce (rien ne part incomplet)', en: 'checked when the listing starts (nothing incomplete is sent)', es: 'se comprueban al salir el anuncio (no sale nada incompleto)', it: 'verificati alla partenza dell’annuncio (non parte nulla di incompleto)', de: 'beim Start der Anzeige geprüft (nichts Unvollständiges wird gesendet)' },
    m3_total: { fr: '{n} annonces', en: '{n} listings', es: '{n} anuncios', it: '{n} annunci', de: '{n} Anzeigen' },
    m3_total_1: { fr: '1 annonce', en: '1 listing', es: '1 anuncio', it: '1 annuncio', de: '1 Anzeige' },
    m3_t_baisse: { fr: '{n} prix baissés', en: '{n} prices lowered', es: '{n} precios bajados', it: '{n} prezzi ribassati', de: '{n} Preise gesenkt' },
    m3_t_baisse_1: { fr: '1 prix baissé', en: '1 price lowered', es: '1 precio bajado', it: '1 prezzo ribassato', de: '1 Preis gesenkt' },
    m3_t_hausse: { fr: '{n} prix montés', en: '{n} prices raised', es: '{n} precios subidos', it: '{n} prezzi aumentati', de: '{n} Preise erhöht' },
    m3_t_hausse_1: { fr: '1 prix monté', en: '1 price raised', es: '1 precio subido', it: '1 prezzo aumentato', de: '1 Preis erhöht' },
    m3_t_republier: { fr: '{n} republiées', en: '{n} relisted', es: '{n} republicados', it: '{n} ripubblicati', de: '{n} neu eingestellt' },
    m3_t_republier_1: { fr: '1 republiée', en: '1 relisted', es: '1 republicado', it: '1 ripubblicato', de: '1 neu eingestellt' },
    m3_t_masquer: { fr: '{n} masquées', en: '{n} hidden', es: '{n} ocultos', it: '{n} nascosti', de: '{n} ausgeblendet' },
    m3_t_masquer_1: { fr: '1 masquée', en: '1 hidden', es: '1 oculto', it: '1 nascosto', de: '1 ausgeblendet' },
    m3_t_afficher: { fr: '{n} affichées', en: '{n} shown', es: '{n} visibles', it: '{n} visibili', de: '{n} eingeblendet' },
    m3_t_afficher_1: { fr: '1 affichée', en: '1 shown', es: '1 visible', it: '1 visibile', de: '1 eingeblendet' },
    m3_feuille: { fr: 'Avant / après — relis avant de lancer', en: 'Before / after — check before you start', es: 'Antes / después — revisa antes de lanzar', it: 'Prima / dopo — controlla prima di avviare', de: 'Vorher / nachher — vor dem Start prüfen' },
    m3_vert: { fr: 'En vert : ce qui change. En gris : ce qui reste pareil. « — » : VRM ne le sait pas.', en: 'Green: what changes. Grey: what stays the same. “—”: VRM doesn’t know it.', es: 'En verde: lo que cambia. En gris: lo que no cambia. «—»: VRM no lo sabe.', it: 'In verde: ciò che cambia. In grigio: ciò che resta uguale. «—»: VRM non lo sa.', de: 'Grün: was sich ändert. Grau: was gleich bleibt. „—“: VRM weiß es nicht.' },
    m3_revoir: { fr: 'Voir l’avant / après', en: 'See before / after', es: 'Ver antes / después', it: 'Vedi prima / dopo', de: 'Vorher / nachher ansehen' },
    m3_lancer: { fr: 'Lancer', en: 'Start', es: 'Lanzar', it: 'Avvia', de: 'Starten' },
    // 5.432 (`gardeprix`, `prixpartout`) : la garde du prix et le prix partout.
    gp_titre: { fr: 'Ce prix est-il juste ?', en: 'Is this price right?', es: '¿Es correcto este precio?', it: 'Questo prezzo è giusto?', de: 'Stimmt dieser Preis?' },
    gp_au_lieu: { fr: 'au lieu de {avant}', en: 'instead of {avant}', es: 'en lugar de {avant}', it: 'invece di {avant}', de: 'statt {avant}' },
    gp_r_frappe: { fr: 'Une faute de frappe probable (10 fois moins, ou 10 fois plus).', en: 'Probably a typo (10 times less, or 10 times more).', es: 'Probablemente un error de tecleo (10 veces menos o 10 veces más).', it: 'Probabile errore di battitura (10 volte meno o 10 volte più).', de: 'Wahrscheinlich ein Tippfehler (10-mal weniger oder 10-mal mehr).' },
    gp_r_chute: { fr: '{pct} % sous le prix actuel (ton seuil : {seuil} %).', en: '{pct}% below the current price (your limit: {seuil}%).', es: '{pct} % por debajo del precio actual (tu límite: {seuil} %).', it: '{pct}% sotto il prezzo attuale (la tua soglia: {seuil}%).', de: '{pct} % unter dem aktuellen Preis (deine Grenze: {seuil} %).' },
    gp_r_plancher_mini: { fr: 'Sous ton prix mini ({p}).', en: 'Below your minimum price ({p}).', es: 'Por debajo de tu precio mínimo ({p}).', it: 'Sotto il tuo prezzo minimo ({p}).', de: 'Unter deinem Mindestpreis ({p}).' },
    gp_r_plancher_achat: { fr: "Sous ta règle ({p}).", en: "Below your rule ({p}).", es: "Por debajo de tu regla ({p}).", it: "Sotto la tua regola ({p}).", de: "Unter deiner Regel ({p})." },
    gp_r_zero: { fr: 'Un prix de 0 € ou moins ne part jamais.', en: 'A price of €0 or less is never sent.', es: 'Un precio de 0 € o menos nunca se envía.', it: 'Un prezzo di 0 € o meno non parte mai.', de: 'Ein Preis von 0 € oder weniger wird nie gesendet.' },
    gp_oui: { fr: 'Oui, {p}', en: 'Yes, {p}', es: 'Sí, {p}', it: 'Sì, {p}', de: 'Ja, {p}' },
    gp_confirme_q: { fr: 'Desserrer la garde ? Une baisse plus forte partira sans te demander.', en: 'Loosen the guard? A bigger drop will go without asking you.', es: '¿Aflojar la protección? Una bajada mayor saldrá sin preguntarte.', it: 'Allentare la protezione? Un ribasso maggiore partirà senza chiedertelo.', de: 'Sperre lockern? Eine stärkere Senkung geht dann ohne Nachfrage raus.' },
    gp_confirme_oui: { fr: 'Oui, desserrer', en: 'Yes, loosen it', es: 'Sí, aflojar', it: 'Sì, allenta', de: 'Ja, lockern' },
    gp_corriger: { fr: 'Corriger', en: 'Fix it', es: 'Corregir', it: 'Correggi', de: 'Korrigieren' },
    gp_bloquees: { fr: 'Bloqué par la garde du prix', en: 'Blocked by the price guard', es: 'Bloqueado por la protección de precio', it: 'Bloccato dalla protezione del prezzo', de: 'Von der Preissperre blockiert' },
    // 14 déc. (extension sobre) : le NOM de la rangée (Paramètres) est court ; la phrase du curseur dit ce qu'il règle.
    gp_nom: { fr: 'Garde du prix', en: 'Price guard', es: 'Protección de precio', it: 'Protezione del prezzo', de: 'Preissperre' },
    gp_seuil: { fr: 'Bloquer une baisse de plus de', en: 'Block a drop of more than', es: 'Bloquear una bajada de más de', it: 'Blocca un ribasso di oltre', de: 'Senkung sperren ab' },
    gp_seuil_note: { fr: 'À la main, VRM te demande de confirmer le chiffre ; en automatique, rien ne part et VRM te prévient.', en: 'By hand, VRM asks you to check the figure again; automatically, nothing is sent and VRM tells you.', es: 'A mano, VRM te pide confirmar la cifra; en automático, no sale nada y VRM te avisa.', it: 'A mano, VRM ti chiede di confermare la cifra; in automatico, non parte nulla e VRM ti avvisa.', de: 'Von Hand lässt VRM dich die Zahl noch einmal prüfen; automatisch geht nichts raus und VRM sagt es dir.' },
    pp_tous: { fr: 'Sur tous les sites où elle est en ligne', en: 'On every site where it is listed', es: 'En todos los sitios donde está publicado', it: 'Su tutti i siti dove è online', de: 'Auf allen Seiten, auf denen es online ist' },
    pp_meme: { fr: 'Même prix partout', en: 'Same price everywhere', es: 'Mismo precio en todas partes', it: 'Stesso prezzo ovunque', de: 'Überall derselbe Preis' },
    pp_plus: { fr: '+{n} % sur Leboncoin / Vestiaire', en: '+{n}% on Leboncoin / Vestiaire', es: '+{n} % en Leboncoin / Vestiaire', it: '+{n}% su Leboncoin / Vestiaire', de: '+{n} % auf Leboncoin / Vestiaire' },
    pp_lecture: { fr: "Les autres sites de cet article se lisent…", en: "Reading the other sites of this item…", es: "Leyendo los otros sitios de este artículo…", it: "Lettura degli altri siti di questo articolo…", de: "Die anderen Seiten dieses Artikels werden gelesen…" },
    pp_lecture_art: { fr: "Les autres sites de cet article se lisent…", en: "Reading the other sites of this item…", es: "Leyendo los otros sitios de este artículo…", it: "Lettura degli altri siti di questo articolo…", de: "Die anderen Seiten dieses Artikels werden gelesen…" },
    pp_aucun: { fr: 'En ligne seulement ici (aucun lien vers un autre site).', en: 'Listed only here (no link to another site).', es: 'Publicado solo aquí (sin enlace a otro sitio).', it: 'Online solo qui (nessun collegamento a un altro sito).', de: 'Nur hier online (keine Verknüpfung zu einer anderen Seite).' },
    pp_pas_su: { fr: 'Les autres sites n’ont pas pu être lus : seul ce site changera.', en: 'The other sites could not be read: only this site will change.', es: 'No se pudieron leer los otros sitios: solo cambiará este.', it: 'Non è stato possibile leggere gli altri siti: cambierà solo questo.', de: 'Die anderen Seiten konnten nicht gelesen werden: nur diese ändert sich.' },
    pp_dit_vc: { fr: 'Vestiaire : à changer sur Vestiaire (VRM n’y change pas les prix par la page).', en: 'Vestiaire: change it on Vestiaire (VRM does not change prices there through the page).', es: 'Vestiaire: cámbialo en Vestiaire (VRM no cambia allí los precios desde la página).', it: 'Vestiaire: cambialo su Vestiaire (VRM non cambia lì i prezzi dalla pagina).', de: 'Vestiaire: auf Vestiaire ändern (VRM ändert dort keine Preise über die Seite).' },
    pp_dit_vc_court: { fr: 'à changer sur Vestiaire (pas par la page)', en: 'change it on Vestiaire (not through the page)', es: 'cámbialo en Vestiaire (no desde la página)', it: 'da cambiare su Vestiaire (non dalla pagina)', de: 'auf Vestiaire ändern (nicht über die Seite)' },
    pp_dit_compte: { fr: 'autre compte Vinted : part quand tu ouvres ce compte', en: 'another Vinted account: goes when you open that account', es: 'otra cuenta de Vinted: sale cuando abras esa cuenta', it: 'altro account Vinted: parte quando apri quell’account', de: 'anderes Vinted-Konto: geht, wenn du dieses Konto öffnest' },
    pp_attente: { fr: '{site} : en attente — ouvre {site} connecté sur le compte de l’annonce, le prix partira tout seul.', en: '{site}: waiting — open {site} signed in to the listing’s account, the price will go on its own.', es: '{site}: en espera — abre {site} con la cuenta del anuncio, el precio saldrá solo.', it: '{site}: in attesa — apri {site} con l’account dell’annuncio, il prezzo partirà da solo.', de: '{site}: wartet — öffne {site} mit dem Konto der Anzeige, der Preis geht von selbst.' },
    pp_un_a_la_fois: { fr: 'Un site à la fois, chacun avec son compte vérifié ; chaque prix est relu sur le site.', en: 'One site at a time, each with its account checked; every price is read back on the site.', es: 'Un sitio a la vez, cada uno con su cuenta verificada; cada precio se vuelve a leer en el sitio.', it: 'Un sito alla volta, ognuno con il suo account verificato; ogni prezzo viene riletto sul sito.', de: 'Eine Seite nach der anderen, jede mit geprüftem Konto; jeder Preis wird auf der Seite nachgelesen.' },
    m3_retour: { fr: 'Modifier', en: 'Edit', es: 'Editar', it: 'Modifica', de: 'Ändern' },
    m3_e_coffre: { fr: 'Coffre', en: 'Vault', es: 'Copia', it: 'Archivio', de: 'Tresor' },
    m3_e_brouillon: { fr: 'Brouillon relu', en: 'Draft checked', es: 'Borrador revisado', it: 'Bozza verificata', de: 'Entwurf geprüft' },
    m3_e_supprimee: { fr: 'Supprimée', en: 'Deleted', es: 'Eliminado', it: 'Eliminato', de: 'Gelöscht' },
    m3_e_enligne: { fr: 'En ligne', en: 'Online', es: 'Publicado', it: 'Online', de: 'Online' },
    m3_e_lu: { fr: 'Prix lu', en: 'Price read', es: 'Precio leído', it: 'Prezzo letto', de: 'Preis gelesen' },
    m3_e_tape: { fr: 'Nouveau prix tapé', en: 'New price typed', es: 'Nuevo precio escrito', it: 'Nuovo prezzo digitato', de: 'Neuer Preis getippt' },
    m3_e_enregistre: { fr: 'Enregistré', en: 'Saved', es: 'Guardado', it: 'Salvato', de: 'Gespeichert' },
    m3_e_verifie: { fr: 'Vérifié', en: 'Checked', es: 'Comprobado', it: 'Verificato', de: 'Geprüft' },
    m3_e_lu_m: { fr: 'Annonce lue', en: 'Listing read', es: 'Anuncio leído', it: 'Annuncio letto', de: 'Anzeige gelesen' },
    m3_en_cours: { fr: 'en cours', en: 'in progress', es: 'en curso', it: 'in corso', de: 'läuft' },
    m3_a_reprendre: { fr: 'arrêtée ici', en: 'stopped here', es: 'detenido aquí', it: 'fermato qui', de: 'hier gestoppt' },
    m3_ecoule: { fr: 'Écoulé {e} · environ {r} restant', en: 'Elapsed {e} · about {r} left', es: 'Transcurrido {e} · unos {r} restantes', it: 'Trascorso {e} · circa {r} rimanenti', de: 'Vergangen {e} · noch etwa {r}' },
    m3_ecoule_seul: { fr: 'Écoulé {e}', en: 'Elapsed {e}', es: 'Transcurrido {e}', it: 'Trascorso {e}', de: 'Vergangen {e}' },
    m3_bilan: { fr: 'Faites : {ok} · à reprendre : {ko}', en: 'Done: {ok} · to resume: {ko}', es: 'Hechas: {ok} · por retomar: {ko}', it: 'Fatte: {ok} · da riprendere: {ko}', de: 'Erledigt: {ok} · fortzusetzen: {ko}' },
    m3_bilan_ok: { fr: 'Faites : {ok}', en: 'Done: {ok}', es: 'Hechas: {ok}', it: 'Fatte: {ok}', de: 'Erledigt: {ok}' },
    // 18 déc. : republication ACCEPTÉE par Vinted (identifiant rendu) que Vinted vérifie encore — jamais « à reprendre ».
    m3_verif: { fr: 'Vinted vérifie', en: 'Vinted is checking', es: 'Vinted revisa', it: 'Vinted controlla', de: 'Vinted prüft' },
    m3_verif_resume: { fr: 'Publiée · Vinted vérifie', en: 'Published · Vinted is checking', es: 'Publicado · Vinted revisa', it: 'Pubblicato · Vinted controlla', de: 'Veröffentlicht · Vinted prüft' },
    m3_verif_dit: { fr: 'Vinted a accepté la mise en ligne et la vérifie. VRM la relit seul et dira « En ligne » dès qu’elle y est — rien n’est renvoyé.', en: 'Vinted accepted the listing and is checking it. VRM rereads it on its own and will say “Live” as soon as it is — nothing is sent again.', es: 'Vinted aceptó la publicación y la está revisando. VRM la vuelve a leer solo y dirá «En línea» en cuanto lo esté — no se reenvía nada.', it: 'Vinted ha accettato la pubblicazione e la sta controllando. VRM la rilegge da solo e dirà «Online» appena lo è — non viene rinviato nulla.', de: 'Vinted hat die Veröffentlichung angenommen und prüft sie. VRM liest sie selbst erneut und sagt „Online“, sobald sie es ist — nichts wird erneut gesendet.' },
    m3_voir: { fr: 'Voir sur Vinted', en: 'See on Vinted', es: 'Ver en Vinted', it: 'Vedi su Vinted', de: 'Auf Vinted ansehen' },
    m3_ouvrir: { fr: 'Ouvrir sur Vinted', en: 'Open on Vinted', es: 'Abrir en Vinted', it: 'Apri su Vinted', de: 'Auf Vinted öffnen' },
    m3_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Retomar', it: 'Riprendi', de: 'Fortsetzen' },
    m3_fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    m3_lien_nouveau: { fr: 'Nouveau lien', en: 'New link', es: 'Enlace nuevo', it: 'Nuovo link', de: 'Neuer Link' },
    m3_a_masquer: { fr: 'Masquer / afficher', en: 'Hide / show', es: 'Ocultar / mostrar', it: 'Nascondi / mostra', de: 'Ausblenden / einblenden' },
    m3_suivi: { fr: 'Modifications en cours · {i} sur {n}', en: 'Changes in progress · {i} of {n}', es: 'Cambios en curso · {i} de {n}', it: 'Modifiche in corso · {i} di {n}', de: 'Änderungen laufen · {i} von {n}' },
    // ══ 5.433 (`filevisible`, `pauseapres`, `reessai`, `apprisclic`) — la file, la pause, les nouveaux essais, les boutons appris ══
    q7_titre: { fr: 'File d’actions', en: 'Action queue', es: 'Cola de acciones', it: 'Coda delle azioni', de: 'Aktionswarteschlange' },
    q7_lecture: { fr: 'Je lis la file…', en: 'Reading the queue…', es: 'Leyendo la cola…', it: 'Leggo la coda…', de: 'Ich lese die Warteschlange…' },
    q7_vide: { fr: 'Rien dans la file : aucune action ne part.', en: 'Nothing in the queue: no action is going out.', es: 'Nada en la cola: no sale ninguna acción.', it: 'Niente in coda: nessuna azione in partenza.', de: 'Nichts in der Warteschlange: keine Aktion läuft.' },
    q7_note: { fr: 'Une action commencée ne se déplace plus ; « Tout arrêter » l’arrête.', en: 'An action that has started can no longer be moved; “Stop everything” stops it.', es: 'Una acción empezada ya no se mueve; «Parar todo» la detiene.', it: 'Un’azione iniziata non si sposta più; «Ferma tutto» la ferma.', de: 'Eine begonnene Aktion lässt sich nicht mehr verschieben; „Alles stoppen“ stoppt sie.' },
    q7_e_cours: { fr: 'En cours', en: 'In progress', es: 'En curso', it: 'In corso', de: 'Läuft' },
    q7_e_attente: { fr: 'En attente', en: 'Waiting', es: 'En espera', it: 'In attesa', de: 'Wartet' },
    q7_e_prevue: { fr: 'Prévue', en: 'Planned', es: 'Prevista', it: 'Prevista', de: 'Geplant' },
    q7_a: { fr: 'à {h}', en: 'at {h}', es: 'a las {h}', it: 'alle {h}', de: 'um {h}' },
    q7_ensuite: { fr: 'ensuite', en: 'next', es: 'después', it: 'dopo', de: 'danach' },
    q7_depuis: { fr: 'depuis {h}', en: 'since {h}', es: 'desde las {h}', it: 'dalle {h}', de: 'seit {h}' },
    q7_retirer: { fr: 'Retirer', en: 'Remove', es: 'Quitar', it: 'Togli', de: 'Entfernen' },
    q7_monter: { fr: 'Monter', en: 'Move up', es: 'Subir', it: 'Su', de: 'Nach oben' },
    q7_descendre: { fr: 'Descendre', en: 'Move down', es: 'Bajar', it: 'Giù', de: 'Nach unten' },
    q7_pause_apres: { fr: 'Pause après celle-ci', en: 'Pause after this one', es: 'Pausa después de esta', it: 'Pausa dopo questa', de: 'Pause nach dieser' },
    q7_reprendre: { fr: 'Reprendre', en: 'Resume', es: 'Reanudar', it: 'Riprendi', de: 'Fortsetzen' },
    q7_pause_attente: { fr: 'Pause demandée : l’action en cours finit, puis rien d’autre ne part.', en: 'Pause requested: the current action finishes, then nothing else goes out.', es: 'Pausa pedida: la acción en curso termina y luego no sale nada más.', it: 'Pausa richiesta: l’azione in corso finisce, poi non parte altro.', de: 'Pause angefordert: Die laufende Aktion wird beendet, danach läuft nichts mehr.' },
    q7_pause_oui: { fr: 'File en pause : rien ne part avant « Reprendre ».', en: 'Queue paused: nothing goes out before “Resume”.', es: 'Cola en pausa: no sale nada antes de «Reanudar».', it: 'Coda in pausa: non parte nulla prima di «Riprendi».', de: 'Warteschlange pausiert: Vor „Fortsetzen“ läuft nichts.' },
    q7_faites: { fr: 'Dernières actions', en: 'Latest actions', es: 'Últimas acciones', it: 'Ultime azioni', de: 'Letzte Aktionen' },
    q7_i_faite: { fr: 'Faite', en: 'Done', es: 'Hecha', it: 'Fatta', de: 'Erledigt' },
    q7_i_paspartie: { fr: 'Pas partie', en: 'Not sent', es: 'No salió', it: 'Non partita', de: 'Nicht gesendet' },
    q7_i_incertaine: { fr: 'À vérifier sur le site', en: 'Check on the site', es: 'Comprobar en el sitio', it: 'Da verificare sul sito', de: 'Auf der Seite prüfen' },
    q7_i_refusee: { fr: 'Refusée', en: 'Refused', es: 'Rechazada', it: 'Rifiutata', de: 'Abgelehnt' },
    q7_i_retiree: { fr: 'Retirée', en: 'Removed', es: 'Quitada', it: 'Tolta', de: 'Entfernt' },
    q7_i_erreur: { fr: 'Arrêtée', en: 'Stopped', es: 'Detenida', it: 'Fermata', de: 'Gestoppt' },
    q7_prog: { fr: "Republication programmée · {n} articles", en: "Scheduled relisting · {n} items", es: "Republicación programada · {n} artículos", it: "Ripubblicazione programmata · {n} articoli", de: "Geplante Neueinstellung · {n} Artikel" },
    q7_prog_art: { fr: "Republication programmée · {n} articles", en: "Scheduled relisting · {n} items", es: "Republicación programada · {n} artículos", it: "Ripubblicazione programmata · {n} articoli", de: "Geplante Neueinstellung · {n} Artikel" },
    q7_prog_1: { fr: "Republication programmée · 1 article", en: "Scheduled relisting · 1 item", es: "Republicación programada · 1 artículo", it: "Ripubblicazione programmata · 1 articolo", de: "Geplante Neueinstellung · 1 Artikel" },
    q7_prog_1_art: { fr: "Republication programmée · 1 article", en: "Scheduled relisting · 1 item", es: "Republicación programada · 1 artículo", it: "Ripubblicazione programmata · 1 articolo", de: "Geplante Neueinstellung · 1 Artikel" },
    q7_en_cours_n: { fr: '{n} actions dans la file', en: '{n} actions in the queue', es: '{n} acciones en la cola', it: '{n} azioni in coda', de: '{n} Aktionen in der Warteschlange' },
    q7_en_cours_n_1: { fr: '1 action dans la file', en: '1 action in the queue', es: '1 acción en la cola', it: '1 azione in coda', de: '1 Aktion in der Warteschlange' },
    q7_voir: { fr: 'Voir la file', en: 'See the queue', es: 'Ver la cola', it: 'Vedi la coda', de: 'Warteschlange ansehen' },
    // <taches-mots> 26 déc. (`taches`) : la liste de tâches (vrm-taches.js) ; les mêmes phrases dans VRM (src/i18n/langues/*/taches.js).
    tch_titre: { fr: "Tâches", en: "Tasks", es: "Tareas", it: "Attività", de: "Aufgaben" },
    tch_annuler: { fr: "Annuler les {n} en attente", en: "Cancel the {n} waiting", es: "Cancelar las {n} en espera", it: "Annulla le {n} in attesa", de: "{n} wartende abbrechen" },
    tch_annuler_1: { fr: "Annuler celle en attente", en: "Cancel the one waiting", es: "Cancelar la que espera", it: "Annulla quella in attesa", de: "Wartende abbrechen" },
    tch_effacer: { fr: "Effacer les {n} terminées", en: "Clear the {n} finished", es: "Borrar las {n} terminadas", it: "Cancella le {n} finite", de: "{n} fertige entfernen" },
    tch_effacer_1: { fr: "Effacer celle terminée", en: "Clear the finished one", es: "Borrar la terminada", it: "Cancella quella finita", de: "Fertige entfernen" },
    tch_plus: { fr: "Autres gestes", en: "More actions", es: "Más acciones", it: "Altre azioni", de: "Weitere Aktionen" },
    tch_finies: { fr: "{f} / {n} terminées", en: "{f} / {n} finished", es: "{f} / {n} terminadas", it: "{f} / {n} finite", de: "{f} / {n} fertig" },
    tch_plier: { fr: "Replier", en: "Collapse", es: "Plegar", it: "Riduci", de: "Einklappen" },
    tch_deplier: { fr: "Déplier", en: "Expand", es: "Desplegar", it: "Espandi", de: "Ausklappen" },
    tch_filtre: { fr: "Filtrer par statut", en: "Filter by status", es: "Filtrar por estado", it: "Filtra per stato", de: "Nach Status filtern" },
    tch_f_tous: { fr: "Tous les statuts", en: "All statuses", es: "Todos los estados", it: "Tutti gli stati", de: "Alle Status" },
    tch_f_cours: { fr: "En cours", en: "In progress", es: "En curso", it: "In corso", de: "Läuft" },
    tch_f_attente: { fr: "En attente", en: "Waiting", es: "En espera", it: "In attesa", de: "Wartet" },
    tch_f_echec: { fr: "Échecs", en: "Failed", es: "Fallos", it: "Non riuscite", de: "Fehlgeschlagen" },
    tch_f_fait: { fr: "Faits", en: "Done", es: "Hechas", it: "Fatte", de: "Erledigt" },
    tch_f_annule: { fr: "Annulés", en: "Cancelled", es: "Canceladas", it: "Annullate", de: "Abgebrochen" },
    tch_vide: { fr: "Rien dans ce statut", en: "Nothing with this status", es: "Nada en este estado", it: "Niente in questo stato", de: "Nichts mit diesem Status" },
    tch_gardees: { fr: "{n} mises en ligne gardées : l’ancienne annonce est déjà supprimée.", en: "{n} postings kept: the old listing is already deleted.", es: "{n} publicaciones mantenidas: el anuncio antiguo ya está eliminado.", it: "{n} pubblicazioni mantenute: il vecchio annuncio è già eliminato.", de: "{n} Veröffentlichungen bleiben: Die alte Anzeige ist schon gelöscht." },
    tch_gardees_1: { fr: "1 mise en ligne gardée : l’ancienne annonce est déjà supprimée.", en: "1 posting kept: the old listing is already deleted.", es: "1 publicación mantenida: el anuncio antiguo ya está eliminado.", it: "1 pubblicazione mantenuta: il vecchio annuncio è già eliminato.", de: "1 Veröffentlichung bleibt: Die alte Anzeige ist schon gelöscht." },
    tch_sans_titre: { fr: "Titre pas encore lu", en: "Title not read yet", es: "Título aún no leído", it: "Titolo non ancora letto", de: "Titel noch nicht gelesen" },
    tch_sans_nom: { fr: "Personne pas encore lue", en: "Person not read yet", es: "Persona aún no leída", it: "Persona non ancora letta", de: "Person noch nicht gelesen" },
    tch_n_articles: { fr: "{n} articles", en: "{n} items", es: "{n} artículos", it: "{n} articoli", de: "{n} Artikel" },
    tch_n_articles_1: { fr: "1 article", en: "1 item", es: "1 artículo", it: "1 articolo", de: "1 Artikel" },
    tch_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    tch_ko: { fr: "Rien n’a changé. Réessaie.", en: "Nothing changed. Try again.", es: "No ha cambiado nada. Inténtalo de nuevo.", it: "Non è cambiato nulla. Riprova.", de: "Nichts geändert. Versuche es erneut." },
    tch_t_republier: { fr: "Republication", en: "Relisting", es: "Republicación", it: "Ripubblicazione", de: "Neu eingestellt" },
    tch_t_programme: { fr: "Republication programmée", en: "Scheduled relisting", es: "Republicación programada", it: "Ripubblicazione programmata", de: "Geplantes Neueinstellen" },
    tch_t_modif: { fr: "Modification", en: "Edit", es: "Modificación", it: "Modifica", de: "Änderung" },
    tch_t_favori: { fr: "Message à un favori", en: "Message to a favourite", es: "Mensaje a un favorito", it: "Messaggio a un preferito", de: "Nachricht an einen Favoriten" },
    tch_t_accepter: { fr: "Accepter l’offre", en: "Accept the offer", es: "Aceptar la oferta", it: "Accetta l’offerta", de: "Angebot annehmen" },
    tch_t_refuser: { fr: "Refuser l’offre", en: "Decline the offer", es: "Rechazar la oferta", it: "Rifiuta l’offerta", de: "Angebot ablehnen" },
    tch_t_contre: { fr: "Contre-offre", en: "Counter-offer", es: "Contraoferta", it: "Controfferta", de: "Gegenangebot" },
    tch_t_photo: { fr: "Photo", en: "Photo", es: "Foto", it: "Foto", de: "Foto" },
    tch_t_message: { fr: "Message", en: "Message", es: "Mensaje", it: "Messaggio", de: "Nachricht" },
    tch_t_reponse: { fr: "Réponse à une offre", en: "Reply to an offer", es: "Respuesta a una oferta", it: "Risposta a un’offerta", de: "Antwort auf ein Angebot" },
    tch_t_baisse: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    tch_t_prix: { fr: "Prix", en: "Price", es: "Precio", it: "Prezzo", de: "Preis" },
    tch_t_masquer: { fr: "Masquer ou afficher", en: "Hide or show", es: "Ocultar o mostrar", it: "Nascondi o mostra", de: "Aus- oder einblenden" },
    tch_t_supprimer: { fr: "Suppression", en: "Deletion", es: "Eliminación", it: "Eliminazione", de: "Löschung" },
    tch_t_publier: { fr: "Publication", en: "Posting", es: "Publicación", it: "Pubblicazione", de: "Veröffentlichung" },
    tch_t_lot: { fr: "Lot aux favoris", en: "Bundle to favourites", es: "Lote a favoritos", it: "Lotto ai preferiti", de: "Bündel an Favoriten" },
    tch_t_offre: { fr: "Offre", en: "Offer", es: "Oferta", it: "Offerta", de: "Angebot" },
    tch_t_agent: { fr: "Agent VRM", en: "VRM agent", es: "Agente VRM", it: "Agente VRM", de: "VRM-Agent" },
    tch_t_relance: { fr: "Relance", en: "Follow-up", es: "Recordatorio", it: "Sollecito", de: "Erinnerung" },
    tch_t_bordereau: { fr: "Bordereau", en: "Shipping label", es: "Etiqueta de envío", it: "Etichetta", de: "Versandetikett" },
    tch_t_vacances: { fr: "Mode vacances", en: "Holiday mode", es: "Modo vacaciones", it: "Modalità vacanza", de: "Urlaubsmodus" },
    tch_t_evaluation: { fr: "Évaluation", en: "Review", es: "Valoración", it: "Valutazione", de: "Bewertung" },
    tch_t_apresvente: { fr: "Après-vente", en: "After-sale", es: "Posventa", it: "Post-vendita", de: "Nach dem Verkauf" },
    tch_t_pause: { fr: "Mise en pause", en: "Pause", es: "Pausa", it: "Pausa", de: "Pausieren" },
    tch_t_retrait: { fr: "Retrait de l’annonce", en: "Listing withdrawal", es: "Retirada del anuncio", it: "Ritiro dell’annuncio", de: "Anzeige zurückziehen" },
    tch_t_autre: { fr: "Action", en: "Action", es: "Acción", it: "Azione", de: "Aktion" },
    tch_e_photo: { fr: "Envoi de la photo {k}/{n}…", en: "Sending photo {k}/{n}…", es: "Enviando la foto {k}/{n}…", it: "Invio della foto {k}/{n}…", de: "Foto {k}/{n} wird gesendet…" },
    tch_e_prepa: { fr: "Préparation…", en: "Preparing…", es: "Preparando…", it: "Preparazione…", de: "Vorbereitung…" },
    tch_e_brouillon: { fr: "Création du brouillon…", en: "Creating the draft…", es: "Creando el borrador…", it: "Creazione della bozza…", de: "Entwurf wird erstellt…" },
    tch_e_suppression: { fr: "Suppression de l’ancienne annonce…", en: "Deleting the old listing…", es: "Eliminando el anuncio antiguo…", it: "Eliminazione del vecchio annuncio…", de: "Alte Anzeige wird gelöscht…" },
    tch_e_mel_cours: { fr: "Mise en ligne…", en: "Posting…", es: "Publicando…", it: "Pubblicazione…", de: "Wird veröffentlicht…" },
    tch_e_mel_a: { fr: "Mise en ligne à {h}", en: "Goes live at {h}", es: "Se publica a las {h}", it: "Online alle {h}", de: "Online um {h}" },
    tch_e_mel_imminente: { fr: "Mise en ligne imminente", en: "About to go live", es: "A punto de publicarse", it: "Pubblicazione imminente", de: "Gleich online" },
    tch_e_mel_sans_heure: { fr: "Mise en ligne prévue, heure pas connue", en: "Posting planned, time not known", es: "Publicación prevista, hora desconocida", it: "Pubblicazione prevista, ora non nota", de: "Veröffentlichung geplant, Uhrzeit unbekannt" },
    tch_e_apres_pub: { fr: "Après {n} publications", en: "After {n} postings", es: "Después de {n} publicaciones", it: "Dopo {n} pubblicazioni", de: "Nach {n} Veröffentlichungen" },
    tch_e_apres_pub_1: { fr: "Après 1 publication", en: "After 1 posting", es: "Después de 1 publicación", it: "Dopo 1 pubblicazione", de: "Nach 1 Veröffentlichung" },
    tch_e_apres_art: { fr: "Après {n} articles", en: "After {n} items", es: "Después de {n} artículos", it: "Dopo {n} articoli", de: "Nach {n} Artikeln" },
    tch_e_apres_art_1: { fr: "Après 1 article", en: "After 1 item", es: "Después de 1 artículo", it: "Dopo 1 articolo", de: "Nach 1 Artikel" },
    tch_e_apres_msg: { fr: "Après {n} messages", en: "After {n} messages", es: "Después de {n} mensajes", it: "Dopo {n} messaggi", de: "Nach {n} Nachrichten" },
    tch_e_apres_msg_1: { fr: "Après 1 message", en: "After 1 message", es: "Después de 1 mensaje", it: "Dopo 1 messaggio", de: "Nach 1 Nachricht" },
    tch_e_apres_act: { fr: "Après {n} tâches", en: "After {n} tasks", es: "Después de {n} tareas", it: "Dopo {n} attività", de: "Nach {n} Aufgaben" },
    tch_e_apres_act_1: { fr: "Après 1 tâche", en: "After 1 task", es: "Después de 1 tarea", it: "Dopo 1 attività", de: "Nach 1 Aufgabe" },
    tch_e_depart: { fr: "Départ imminent", en: "About to start", es: "A punto de empezar", it: "Avvio imminente", de: "Startet gleich" },
    tch_e_depart_a: { fr: "Départ à {h}", en: "Starts at {h}", es: "Empieza a las {h}", it: "Avvio alle {h}", de: "Startet um {h}" },
    tch_e_envoi: { fr: "Envoi imminent", en: "About to send", es: "Envío inminente", it: "Invio imminente", de: "Wird gleich gesendet" },
    tch_e_envoi_a: { fr: "Envoi à {h}", en: "Sends at {h}", es: "Se envía a las {h}", it: "Invio alle {h}", de: "Sendet um {h}" },
    tch_e_envoi_cours: { fr: "Envoi…", en: "Sending…", es: "Enviando…", it: "Invio…", de: "Wird gesendet…" },
    tch_e_cours: { fr: "En cours…", en: "In progress…", es: "En curso…", it: "In corso…", de: "Läuft…" },
    tch_e_file_pause: { fr: "En pause, touche « Reprendre » dans la file", en: "Paused, tap “Resume” in the queue", es: "En pausa, toca «Reanudar» en la cola", it: "In pausa, tocca «Riprendi» nella coda", de: "Pausiert, tippe in der Liste auf „Fortsetzen“" },
    tch_e_vinted_pause: { fr: "Vinted demande une pause, reprise à {h}", en: "Vinted asks for a pause, resumes at {h}", es: "Vinted pide una pausa, sigue a las {h}", it: "Vinted chiede una pausa, riprende alle {h}", de: "Vinted verlangt eine Pause, weiter um {h}" },
    tch_e_vinted_verifie: { fr: "Vinted vérifie l’annonce d’avant", en: "Vinted is checking the previous listing", es: "Vinted revisa el anuncio anterior", it: "Vinted verifica l’annuncio precedente", de: "Vinted prüft die vorige Anzeige" },
    tch_e_vinted_robot: { fr: "Vinted demande une vérification : fais-la sur sa page", en: "Vinted asks for a check: do it on its page", es: "Vinted pide una verificación: hazla en su página", it: "Vinted chiede una verifica: falla sulla sua pagina", de: "Vinted verlangt eine Prüfung: mach sie auf der Seite" },
    tch_e_fait: { fr: "Fait", en: "Done", es: "Hecho", it: "Fatto", de: "Erledigt" },
    tch_e_annule: { fr: "Annulé, rien n’est parti", en: "Cancelled, nothing was sent", es: "Cancelado, no se envió nada", it: "Annullato, non è partito nulla", de: "Abgebrochen, nichts gesendet" },
    tch_e_serie_arretee: { fr: "Pas parti, la série s’est arrêtée avant", en: "Not started, the series stopped before it", es: "No salió, la serie se detuvo antes", it: "Non partito, la serie si è fermata prima", de: "Nicht gestartet, die Serie hielt vorher an" },
    tch_e_saute: { fr: "Sauté", en: "Skipped", es: "Omitido", it: "Saltato", de: "Übersprungen" },
    tch_e_rien_parti: { fr: "Rien n’est parti", en: "Nothing was sent", es: "No se envió nada", it: "Non è partito nulla", de: "Nichts gesendet" },
    tch_e_refuse: { fr: "Refusé", en: "Refused", es: "Rechazado", it: "Rifiutato", de: "Abgelehnt" },
    tch_e_incertain: { fr: "Pas sûr", en: "Not certain", es: "No es seguro", it: "Non è certo", de: "Nicht sicher" },
    tch_e_arret: { fr: "Arrêtée", en: "Stopped", es: "Detenida", it: "Fermata", de: "Angehalten" },
    tch_g_regarder: { fr: "Regarde sur Vinted avant de refaire.", en: "Check on Vinted before trying again.", es: "Mira en Vinted antes de repetir.", it: "Guarda su Vinted prima di rifare.", de: "Schau auf Vinted, bevor du es wiederholst." },
    tch_g_reprendre: { fr: "Touche « Reprendre » dans le panneau, sur Vinted.", en: "Tap “Resume” in the panel, on Vinted.", es: "Toca «Reanudar» en el panel, en Vinted.", it: "Tocca «Riprendi» nel pannello, su Vinted.", de: "Tippe im Panel auf Vinted auf „Fortsetzen“." },
    tch_g_reprendre_retiree: { fr: "L’ancienne annonce est supprimée : touche « Reprendre » sur Vinted.", en: "The old listing is deleted: tap “Resume” on Vinted.", es: "El anuncio antiguo está eliminado: toca «Reanudar» en Vinted.", it: "Il vecchio annuncio è eliminato: tocca «Riprendi» su Vinted.", de: "Die alte Anzeige ist gelöscht: Tippe auf Vinted auf „Fortsetzen“." },
    // </taches-mots>
    q7_s_republier: { fr: 'Republier', en: 'Relist', es: 'Republicar', it: 'Ripubblica', de: 'Neu einstellen' },
    q7_s_baisse: { fr: 'Changer le prix', en: 'Change the price', es: 'Cambiar el precio', it: 'Cambia il prezzo', de: 'Preis ändern' },
    q7_s_prix: { fr: 'Changer le prix', en: 'Change the price', es: 'Cambiar el precio', it: 'Cambia il prezzo', de: 'Preis ändern' },
    q7_s_masquer: { fr: 'Masquer / afficher', en: 'Hide / show', es: 'Ocultar / mostrar', it: 'Nascondi / mostra', de: 'Aus- / einblenden' },
    q7_s_supprimer: { fr: 'Supprimer', en: 'Delete', es: 'Eliminar', it: 'Elimina', de: 'Löschen' },
    q7_s_publier: { fr: 'Publier', en: 'Publish', es: 'Publicar', it: 'Pubblica', de: 'Veröffentlichen' },
    q7_s_favori: { fr: 'Message à un favori', en: 'Message to a favourite', es: 'Mensaje a un favorito', it: 'Messaggio a un preferito', de: 'Nachricht an einen Favoriten' },
    q7_s_lot: { fr: 'Lot aux favoris', en: 'Bundle to favourites', es: 'Lote a favoritos', it: 'Lotto ai preferiti', de: 'Bündel an Favoriten' },
    q7_s_message: { fr: 'Message', en: 'Message', es: 'Mensaje', it: 'Messaggio', de: 'Nachricht' },
    q7_s_offre: { fr: 'Offre', en: 'Offer', es: 'Oferta', it: 'Offerta', de: 'Angebot' },
    q7_s_reponse: { fr: 'Réponse à une offre', en: 'Reply to an offer', es: 'Respuesta a una oferta', it: 'Risposta a un’offerta', de: 'Antwort auf ein Angebot' },
    q7_s_agent: { fr: 'Agent VRM', en: 'VRM agent', es: 'Agente VRM', it: 'Agente VRM', de: 'VRM-Agent' },
    q7_s_relance: { fr: 'Relance', en: 'Follow-up', es: 'Recordatorio', it: 'Sollecito', de: 'Erinnerung' },
    q7_s_bordereau: { fr: 'Bordereau', en: 'Shipping label', es: 'Etiqueta de envío', it: 'Etichetta', de: 'Versandetikett' },
    q7_s_vacances: { fr: 'Mode vacances', en: 'Holiday mode', es: 'Modo vacaciones', it: 'Modalità vacanza', de: 'Urlaubsmodus' },
    q7_s_evaluation: { fr: 'Évaluation', en: 'Review', es: 'Valoración', it: 'Valutazione', de: 'Bewertung' },
    q7_s_apresvente: { fr: 'Après-vente', en: 'After-sale', es: 'Posventa', it: 'Post-vendita', de: 'Nach dem Verkauf' },
    q7_s_pause: { fr: 'Mettre en pause', en: 'Pause the listing', es: 'Pausar el anuncio', it: 'Metti in pausa', de: 'Pausieren' },
    q7_s_retrait: { fr: 'Retirer l’annonce', en: 'Withdraw the listing', es: 'Retirar el anuncio', it: 'Ritira l’annuncio', de: 'Anzeige zurückziehen' },
    q7_s_autre: { fr: 'Action', en: 'Action', es: 'Acción', it: 'Azione', de: 'Aktion' },
    q7_e_reessai: { fr: 'La page Vinted finit de se charger : nouvel essai dans {s} s.', en: 'The Vinted page is still loading: trying again in {s} s.', es: 'La página de Vinted aún se está cargando: nuevo intento en {s} s.', it: 'La pagina di Vinted si sta ancora caricando: nuovo tentativo tra {s} s.', de: 'Die Vinted-Seite lädt noch: neuer Versuch in {s} s.' },
    q7_e_apprendre: { fr: 'Vinted a changé le bouton « {b} » : touche-le une fois dans l’onglet de travail.', en: 'Vinted changed the “{b}” button: tap it once in the work tab.', es: 'Vinted cambió el botón «{b}»: tócalo una vez en la pestaña de trabajo.', it: 'Vinted ha cambiato il pulsante «{b}»: toccalo una volta nella scheda di lavoro.', de: 'Vinted hat die Schaltfläche „{b}“ geändert: Tippe sie einmal im Arbeits-Tab an.' },
    q7_e_appris: { fr: 'Bouton « {b} » appris : VRM reprend l’étape.', en: '“{b}” button learned: VRM resumes the step.', es: 'Botón «{b}» aprendido: VRM retoma el paso.', it: 'Pulsante «{b}» imparato: VRM riprende il passaggio.', de: 'Schaltfläche „{b}“ gelernt: VRM setzt den Schritt fort.' },
    ap7_touche: { fr: 'Touche le bouton « {b} » de la page', en: 'Tap the “{b}” button on the page', es: 'Toca el botón «{b}» de la página', it: 'Tocca il pulsante «{b}» della pagina', de: 'Tippe auf der Seite die Schaltfläche „{b}“ an' },
    ap7_touche_note_vc: { fr: 'Montre ce bouton de Vestiaire une fois, VRM s’en souviendra. Ce toucher ne fait rien partir.', en: 'Show this Vestiaire button once and VRM will remember it. This tap sends nothing.', es: 'Muestra este botón de Vestiaire una vez y VRM lo recordará. Este toque no envía nada.', it: 'Mostra questo pulsante di Vestiaire una volta, VRM lo ricorderà. Questo tocco non invia nulla.', de: 'Zeig diese Vestiaire-Schaltfläche einmal, VRM merkt sie sich. Dieses Antippen sendet nichts.' },
    ap7_touche_note: { fr: 'Vinted a changé ce bouton : montre-le une fois, VRM s’en souviendra. Ce toucher ne fait rien partir.', en: 'Vinted changed this button: show it once and VRM will remember it. This tap sends nothing.', es: 'Vinted cambió este botón: muéstralo una vez y VRM lo recordará. Este toque no envía nada.', it: 'Vinted ha cambiato questo pulsante: mostralo una volta, VRM lo ricorderà. Questo tocco non invia nulla.', de: 'Vinted hat diese Schaltfläche geändert: Zeig sie einmal, VRM merkt sie sich. Dieses Antippen sendet nichts.' },
    // (4 déc., ext. 5.538, `etiquetteebay`) L'étiquette eBay déjà payée par l'acheteur : apprise de SON premier toucher.
    eb8_touche: { fr: 'Touche le lien qui imprime l’étiquette déjà payée', en: 'Tap the link that prints the already-paid label', es: 'Toca el enlace que imprime la etiqueta ya pagada', it: 'Tocca il link che stampa l’etichetta già pagata', de: 'Tippe auf den Link, der das bereits bezahlte Etikett druckt' },
    eb8_touche_note: { fr: 'Une fois : VRM s’en souviendra. Ce toucher ne change rien sur le site, et VRM n’achète jamais d’étiquette.', en: 'Just once: VRM will remember it. This tap changes nothing on the site, and VRM never buys a label.', es: 'Una sola vez: VRM lo recordará. Este toque no cambia nada en el sitio, y VRM nunca compra una etiqueta.', it: 'Una volta sola: VRM lo ricorderà. Questo tocco non cambia nulla sul sito e VRM non compra mai un’etichetta.', de: 'Nur einmal: VRM merkt es sich. Dieses Tippen ändert nichts auf der Seite, und VRM kauft nie ein Etikett.' },
    eb8_achat: { fr: 'Ce bouton achète ou paie : VRM n’achète jamais d’étiquette. Rien n’est retenu.', en: 'This button buys or pays: VRM never buys a label. Nothing is kept.', es: 'Este botón compra o paga: VRM nunca compra una etiqueta. No se guarda nada.', it: 'Questo pulsante compra o paga: VRM non compra mai un’etichetta. Non viene salvato nulla.', de: 'Diese Schaltfläche kauft oder bezahlt: VRM kauft nie ein Etikett. Nichts wird gespeichert.' },
    eb8_pas_lien: { fr: 'Ce bouton n’a pas d’adresse que VRM puisse retenir : touche le lien du PDF de l’étiquette.', en: 'This button has no address VRM can keep: tap the label’s PDF link.', es: 'Este botón no tiene una dirección que VRM pueda guardar: toca el enlace del PDF de la etiqueta.', it: 'Questo pulsante non ha un indirizzo che VRM possa salvare: tocca il link al PDF dell’etichetta.', de: 'Diese Schaltfläche hat keine Adresse, die VRM speichern kann: Tippe auf den PDF-Link des Etiketts.' },
    ap7_cest_lui: { fr:'C’est bien ce bouton ?', en: 'Is this the right button?', es: '¿Es este el botón?', it: 'È proprio questo il pulsante?', de: 'Ist das die richtige Schaltfläche?' },
    ap7_cest_lui_note: { fr: 'Ce geste ne se défait pas : VRM ne s’en servira qu’après ton « Oui ».', en: 'This step cannot be undone: VRM will only use it after your “Yes”.', es: 'Este gesto no se deshace: VRM solo lo usará tras tu «Sí».', it: 'Questo gesto non si annulla: VRM lo userà solo dopo il tuo «Sì».', de: 'Dieser Schritt lässt sich nicht rückgängig machen: VRM nutzt sie erst nach deinem „Ja“.' },
    ap7_autre: { fr: 'Non, un autre', en: 'No, another one', es: 'No, otro', it: 'No, un altro', de: 'Nein, eine andere' },
    ap7_oui: { fr: 'Oui', en: 'Yes', es: 'Sí', it: 'Sì', de: 'Ja' },
    ap7_pas_stable: { fr: 'Ce bouton n’a rien de stable que VRM puisse retenir : touche le bouton lui-même.', en: 'This button has nothing stable VRM can remember: tap the button itself.', es: 'Este botón no tiene nada estable que VRM pueda recordar: toca el botón en sí.', it: 'Questo pulsante non ha nulla di stabile da ricordare: tocca il pulsante stesso.', de: 'Diese Schaltfläche hat nichts Stabiles zum Merken: Tippe die Schaltfläche selbst an.' },
    ap7_pas_unique: { fr: 'Il y a plusieurs boutons pareils ici : VRM ne saurait pas lequel. Touche le bon bouton.', en: 'There are several identical buttons here: VRM would not know which one. Tap the right one.', es: 'Hay varios botones iguales aquí: VRM no sabría cuál. Toca el correcto.', it: 'Ci sono più pulsanti uguali qui: VRM non saprebbe quale. Tocca quello giusto.', de: 'Hier gibt es mehrere gleiche Schaltflächen: VRM wüsste nicht, welche. Tippe die richtige an.' },
    ap7_titre: { fr: 'Ce que VRM a appris', en: 'What VRM has learned', es: 'Lo que VRM ha aprendido', it: 'Cosa ha imparato VRM', de: 'Was VRM gelernt hat' },
    ap7_n: { fr: '{n} boutons appris dans ce navigateur', en: '{n} buttons learned in this browser', es: '{n} botones aprendidos en este navegador', it: '{n} pulsanti imparati in questo browser', de: '{n} Schaltflächen in diesem Browser gelernt' },
    ap7_n_1: { fr: '1 bouton appris dans ce navigateur', en: '1 button learned in this browser', es: '1 botón aprendido en este navegador', it: '1 pulsante imparato in questo browser', de: '1 Schaltfläche in diesem Browser gelernt' },
    ap7_aucun: { fr: 'Aucun bouton appris dans ce navigateur.', en: 'No button learned in this browser.', es: 'Ningún botón aprendido en este navegador.', it: 'Nessun pulsante imparato in questo browser.', de: 'In diesem Browser keine Schaltfläche gelernt.' },
    ap7_note: { fr: 'Quand Vinted change un bouton, VRM te demande de le toucher une fois. Il ne retient que l’élément (jamais un texte ni un prix), dans ce navigateur seulement.', en: 'When Vinted changes a button, VRM asks you to tap it once. It only keeps the element (never a text or a price), in this browser only.', es: 'Cuando Vinted cambia un botón, VRM te pide tocarlo una vez. Solo guarda el elemento (nunca un texto ni un precio), solo en este navegador.', it: 'Quando Vinted cambia un pulsante, VRM ti chiede di toccarlo una volta. Conserva solo l’elemento (mai un testo né un prezzo), solo in questo browser.', de: 'Wenn Vinted eine Schaltfläche ändert, bittet VRM dich, sie einmal anzutippen. Es merkt sich nur das Element (nie einen Text oder Preis), nur in diesem Browser.' },
    ap7_confirme: { fr: 'confirmé', en: 'confirmed', es: 'confirmado', it: 'confermato', de: 'bestätigt' },
    ap7_oublier: { fr: 'Oublier ce que VRM a appris', en: 'Forget what VRM has learned', es: 'Olvidar lo que VRM ha aprendido', it: 'Dimentica cosa ha imparato VRM', de: 'Vergessen, was VRM gelernt hat' },
    ap7_oublier_q: { fr: 'Oublier les boutons appris ? VRM te les redemandera au besoin.', en: 'Forget the learned buttons? VRM will ask you again if needed.', es: '¿Olvidar los botones aprendidos? VRM te los volverá a pedir si hace falta.', it: 'Dimenticare i pulsanti imparati? VRM te li richiederà se serve.', de: 'Gelernte Schaltflächen vergessen? VRM fragt bei Bedarf erneut.' },
    ap7_oublie: { fr: 'C’est oublié.', en: 'Forgotten.', es: 'Olvidado.', it: 'Dimenticato.', de: 'Vergessen.' },
    // 5.435 (22 nov., Julien, choix n° 22) — SAUVEGARDER ET RESTAURER SES RÉGLAGES.
    // 5.440.3 : « Observer Vinted (10 min) » (carte du logo).
    ob_titre: { fr: 'Observer Vinted', en: 'Observe Vinted', es: 'Observar Vinted', it: 'Osserva Vinted', de: 'Vinted beobachten' },
    ob_note: { fr: 'Pendant 10 min, VRM note le chemin que prend la page Vinted (pages, requêtes, clics, cloche) quand tu envoies un message ou une offre à un favori, à la main ou avec un autre outil. Seulement des formes : jamais tes messages, pseudos, jetons ou cookies. Rien n’est envoyé à Vinted.', en: 'For 10 min, VRM notes the path the Vinted page takes (pages, requests, clicks, bell) when you send a message or offer to a favourite, by hand or with another tool. Shapes only: never your messages, usernames, tokens or cookies. Nothing is sent to Vinted.', es: 'Durante 10 min, VRM anota el camino de la página de Vinted (páginas, peticiones, clics, campana) cuando envías un mensaje u oferta a un favorito, a mano o con otra herramienta. Solo formas: nunca tus mensajes, alias, tokens ni cookies. No se envía nada a Vinted.', it: 'Per 10 min, VRM annota il percorso della pagina Vinted (pagine, richieste, clic, campanella) quando invii un messaggio o un’offerta a un preferito, a mano o con un altro strumento. Solo forme: mai i tuoi messaggi, pseudonimi, token o cookie. Niente viene inviato a Vinted.', de: '10 Min. lang notiert VRM den Weg der Vinted-Seite (Seiten, Anfragen, Klicks, Glocke), wenn du einem Favoriten eine Nachricht oder ein Angebot schickst, von Hand oder mit einem anderen Werkzeug. Nur Formen: nie deine Nachrichten, Namen, Tokens oder Cookies. Nichts wird an Vinted gesendet.' },
    ob_switch: { fr: 'Observer Vinted (10 min)', en: 'Observe Vinted (10 min)', es: 'Observar Vinted (10 min)', it: 'Osserva Vinted (10 min)', de: 'Vinted beobachten (10 Min.)' },
    ob_eteint: { fr: 'Éteint', en: 'Off', es: 'Apagado', it: 'Spento', de: 'Aus' },
    ob_en_cours: { fr: 'En cours · encore {min} min · {n} étapes notées', en: 'Running · {min} min left · {n} steps noted', es: 'En curso · quedan {min} min · {n} pasos anotados', it: 'In corso · ancora {min} min · {n} passi annotati', de: 'Läuft · noch {min} Min. · {n} Schritte notiert' },
    ob_fini: { fr: 'Arrêté · {n} étapes notées', en: 'Stopped · {n} steps noted', es: 'Detenido · {n} pasos anotados', it: 'Fermato · {n} passi annotati', de: 'Gestoppt · {n} Schritte notiert' },
    ob_envoyer: { fr: 'Envoyer l’observation', en: 'Send the observation', es: 'Enviar la observación', it: 'Invia l’osservazione', de: 'Beobachtung senden' },
    ob_fichier: { fr: 'Enregistrer dans un fichier', en: 'Save to a file', es: 'Guardar en un archivo', it: 'Salva in un file', de: 'In Datei speichern' },
    ob_fichier_ok: { fr: 'Fichier enregistré ({n} gestes).', en: 'File saved ({n} steps).', es: 'Archivo guardado ({n} pasos).', it: 'File salvato ({n} passi).', de: 'Datei gespeichert ({n} Schritte).' },
    ob_envoye: { fr: 'Observation envoyée ✓ ({n} étapes)', en: 'Observation sent ✓ ({n} steps)', es: 'Observación enviada ✓ ({n} pasos)', it: 'Osservazione inviata ✓ ({n} passi)', de: 'Beobachtung gesendet ✓ ({n} Schritte)' },
    ob_ko: { fr: 'Pas fait. Réessaie.', en: 'Not done. Try again.', es: 'No se hizo. Inténtalo de nuevo.', it: 'Non fatto. Riprova.', de: 'Nicht erledigt. Versuch es noch einmal.' },
    // 5.469 (28 nov.) — « Mode ordinateur allumé » (Paramètres du panneau)
    os_rapide_on: { fr: 'Veille rapide : 1 min 30 à 3 min', en: 'Fast watch: 1 min 30 to 3 min', es: 'Vigilancia rápida: 1 min 30 a 3 min', it: 'Sorveglianza rapida: 1 min 30–3 min', de: 'Schnelle Überwachung: 1 Min. 30 bis 3 Min.' },
    os_rapide_on_sous: { fr: '40 lectures par heure pour ce compte.', en: '40 reads per hour for this account.', es: '40 lecturas por hora para esta cuenta.', it: '40 letture all’ora per questo account.', de: '40 Lesungen pro Stunde für dieses Konto.' },
    os_rapide_off: { fr: 'Veille normale : 4 à 7 min', en: 'Normal watch: 4 to 7 min', es: 'Vigilancia normal: 4 a 7 min', it: 'Sorveglianza normale: 4–7 min', de: 'Normale Überwachung: 4 bis 7 Min.' },
    os_rapide_off_sous: { fr: '20 lectures par heure pour ce compte.', en: '20 reads per hour for this account.', es: '20 lecturas por hora para esta cuenta.', it: '20 letture all’ora per questo account.', de: '20 Lesungen pro Stunde für dieses Konto.' },
    os_rapide_allumer: { fr: 'Passer en veille rapide', en: 'Switch to fast watch', es: 'Pasar a vigilancia rápida', it: 'Passa alla sorveglianza rapida', de: 'Zur schnellen Überwachung' },
    os_rapide_eteindre: { fr: 'Passer en veille normale', en: 'Switch to normal watch', es: 'Pasar a vigilancia normal', it: 'Passa alla sorveglianza normale', de: 'Zur normalen Überwachung' },
    os_titre: { fr: 'Mode ordinateur allumé', en: 'Always-on computer mode', es: 'Modo ordenador encendido', it: 'Modalità computer acceso', de: 'Dauerbetrieb' },
    os_note: { fr: 'Ce profil relit les messages régulièrement et te prévient.', en: 'This profile rereads messages regularly and alerts you.', es: 'Este perfil relee los mensajes con regularidad y te avisa.', it: 'Questo profilo rilegge i messaggi regolarmente e ti avvisa.', de: 'Dieses Profil liest Nachrichten regelmäßig und meldet sich.' },
    os_lecture: { fr: 'Je regarde…', en: 'Checking…', es: 'Miro…', it: 'Controllo…', de: 'Ich schaue nach…' },
    os_off: { fr: 'Éteint sur ce profil.', en: 'Off on this profile.', es: 'Apagado en este perfil.', it: 'Spento su questo profilo.', de: 'In diesem Profil aus.' },
    os_allumer: { fr: 'Allumer', en: 'Turn on', es: 'Encender', it: 'Accendi', de: 'Einschalten' },
    os_eteindre: { fr: 'Éteindre', en: 'Turn off', es: 'Apagar', it: 'Spegni', de: 'Ausschalten' },
    os_c_pret: { fr: '{nom} · prêt', en: '{nom} · ready', es: '{nom} · lista', it: '{nom} · pronto', de: '{nom} · bereit' },
    os_c_deconnecte: { fr: '{nom} · déconnecté de Vinted', en: '{nom} · signed out of Vinted', es: '{nom} · desconectada de Vinted', it: '{nom} · disconnesso da Vinted', de: '{nom} · bei Vinted abgemeldet' },
    os_c_captcha: { fr: '{nom} · vérification Vinted', en: '{nom} · Vinted check', es: '{nom} · verificación de Vinted', it: '{nom} · verifica Vinted', de: '{nom} · Vinted-Prüfung' },
    os_c_pause: { fr: '{nom} · en pause', en: '{nom} · paused', es: '{nom} · en pausa', it: '{nom} · in pausa', de: '{nom} · pausiert' },
    os_c_prudence: { fr: '{nom} · en prudence', en: '{nom} · in caution mode', es: '{nom} · en prudencia', it: '{nom} · in prudenza', de: '{nom} · im Vorsichtsmodus' },
    os_c_boite: { fr: "{nom} · messages pas encore lus, VRM réessaie seul", en: "{nom} · messages not read yet, VRM retries by itself", es: "{nom} · mensajes aún no leídos, VRM lo reintenta solo", it: "{nom} · messaggi non ancora letti, VRM riprova da solo", de: "{nom} · Nachrichten noch nicht gelesen, VRM versucht es von allein" },
    os_c_budget: { fr: '{nom} · lectures de l’heure atteintes', en: '{nom} · hourly reads reached', es: '{nom} · lecturas de la hora agotadas', it: '{nom} · letture dell’ora esaurite', de: '{nom} · Lesungen der Stunde erreicht' },
    os_c_off: { fr: '{nom} · mode éteint', en: '{nom} · mode off', es: '{nom} · modo apagado', it: '{nom} · modalità spenta', de: '{nom} · Modus aus' },
    os_c_eteint: { fr: '{nom} · ne répond plus', en: '{nom} · not responding', es: '{nom} · no responde', it: '{nom} · non risponde', de: '{nom} · antwortet nicht' },
    os_lu: { fr: 'lu il y a {age}', en: 'read {age} ago', es: 'leída hace {age}', it: 'letto {age} fa', de: 'vor {age} gelesen' },
    os_pas_lu: { fr: 'pas encore lu', en: 'not read yet', es: 'aún sin leer', it: 'non ancora letto', de: 'noch nicht gelesen' },
    os_prochain: { fr: 'prochaine lecture dans {dans}', en: 'next read in {dans}', es: 'próxima lectura en {dans}', it: 'prossima lettura tra {dans}', de: 'nächstes Lesen in {dans}' },
    os_actions: { fr: '{n}/{cap} actions cette heure', en: '{n}/{cap} actions this hour', es: '{n}/{cap} acciones esta hora', it: '{n}/{cap} azioni in quest’ora', de: '{n}/{cap} Aktionen in dieser Stunde' },
    os_s: { fr: '{s} s', en: '{s} s', es: '{s} s', it: '{s} s', de: '{s} s' },
    os_m: { fr: '{m} min', en: '{m} min', es: '{m} min', it: '{m} min', de: '{m} Min.' },
    os_ms: { fr: '{m} min {s} s', en: '{m} min {s} s', es: '{m} min {s} s', it: '{m} min {s} s', de: '{m} Min. {s} s' },
    os_autres: { fr: 'Les autres profils de l’ordinateur', en: 'The computer’s other profiles', es: 'Los otros perfiles del ordenador', it: 'Gli altri profili del computer', de: 'Die anderen Profile des Computers' },
    os_guide: { fr: 'Ajouter un compte à l’ordinateur', en: 'Add an account to the computer', es: 'Añadir una cuenta al ordenador', it: 'Aggiungere un account al computer', de: 'Ein Konto zum Computer hinzufügen' },
    os_e_profil: { fr: '1. Un profil de navigateur par compte', en: '1. One browser profile per account', es: '1. Un perfil de navegador por cuenta', it: '1. Un profilo del browser per account', de: '1. Ein Browserprofil pro Konto' },
    os_e_profil_sous: { fr: 'Dans ton navigateur (Chrome, Edge, Brave ou Opera) : ta photo de profil en haut à droite → Ajouter. Jamais deux comptes Vinted dans le même profil.', en: 'In your browser (Chrome, Edge, Brave or Opera): your profile picture top right → Add. Never two Vinted accounts in one profile.', es: 'En tu navegador (Chrome, Edge, Brave u Opera): tu foto de perfil arriba a la derecha → Añadir. Nunca dos cuentas de Vinted en el mismo perfil.', it: 'Nel tuo browser (Chrome, Edge, Brave o Opera): la tua foto profilo in alto a destra → Aggiungi. Mai due account Vinted nello stesso profilo.', de: 'In deinem Browser (Chrome, Edge, Brave oder Opera): dein Profilbild oben rechts → Hinzufügen. Nie zwei Vinted-Konten im selben Profil.' },
    os_e_extension: { fr: '2. L’extension VRM dans ce profil', en: '2. The VRM extension in this profile', es: '2. La extensión VRM en este perfil', it: '2. L’estensione VRM in questo profilo', de: '2. Die VRM-Erweiterung in diesem Profil' },
    os_e_extension_sous: { fr: 'chrome://extensions → Mode développeur → Charger l’extension non empaquetée (le dossier dézippé).', en: 'chrome://extensions → Developer mode → Load unpacked (the unzipped folder).', es: 'chrome://extensions → Modo desarrollador → Cargar descomprimida (la carpeta descomprimida).', it: 'chrome://extensions → Modalità sviluppatore → Carica non pacchettizzata (la cartella decompressa).', de: 'chrome://extensions → Entwicklermodus → Entpackte laden (der entpackte Ordner).' },
    os_e_connecter: { fr: '3. Le même compte VRM partout', en: '3. The same VRM account everywhere', es: '3. La misma cuenta VRM en todas partes', it: '3. Lo stesso account VRM ovunque', de: '3. Überall dasselbe VRM-Konto' },
    os_e_connecter_sous: { fr: 'Icône VRM → Me connecter, avec ton compte VRM habituel.', en: 'VRM icon → Sign in, with your usual VRM account.', es: 'Icono VRM → Conectarme, con tu cuenta VRM de siempre.', it: 'Icona VRM → Accedi, con il tuo solito account VRM.', de: 'VRM-Symbol → Anmelden, mit deinem üblichen VRM-Konto.' },
    os_e_vinted: { fr: '4. vinted.fr avec CE compte', en: '4. vinted.fr with THIS account', es: '4. vinted.fr con ESTA cuenta', it: '4. vinted.fr con QUESTO account', de: '4. vinted.fr mit DIESEM Konto' },
    os_e_vinted_sous: { fr: 'Connecte-toi sur vinted.fr dans ce profil ; VRM garde un onglet épinglé ouvert.', en: 'Sign in on vinted.fr in this profile; VRM keeps a pinned tab open.', es: 'Inicia sesión en vinted.fr en este perfil; VRM mantiene una pestaña fijada abierta.', it: 'Accedi a vinted.fr in questo profilo; VRM tiene aperta una scheda fissata.', de: 'Melde dich in diesem Profil auf vinted.fr an; VRM hält einen angehefteten Tab offen.' },
    os_e_allumer: { fr: '5. « Allumer » ici', en: '5. “Turn on” here', es: '5. «Encender» aquí', it: '5. «Accendi» qui', de: '5. Hier „Einschalten“' },
    os_e_allumer_sous: { fr: 'Dans chaque profil. La page « Ordinateur serveur » de VRM montre tous les comptes.', en: 'In every profile. VRM’s “Server computer” page shows all accounts.', es: 'En cada perfil. La página «Ordenador servidor» de VRM muestra todas las cuentas.', it: 'In ogni profilo. La pagina «Computer server» di VRM mostra tutti gli account.', de: 'In jedem Profil. Die VRM-Seite „Server-Computer“ zeigt alle Konten.' },
    os_e_garder: { fr: '6. L’ordinateur reste allumé', en: '6. The computer stays on', es: '6. El ordenador sigue encendido', it: '6. Il computer resta acceso', de: '6. Der Computer bleibt an' },
    os_e_garder_sous: { fr: 'Sans mise en veille, navigateur ouvert. Mac : empêcher la suspension. Windows : Alimentation → Jamais.', en: 'No sleep, browser open. Mac: prevent sleeping. Windows: Power → Never.', es: 'Sin suspensión, navegador abierto. Mac: evitar la suspensión. Windows: Energía → Nunca.', it: 'Senza stop, browser aperto. Mac: impedisci lo stop. Windows: Alimentazione → Mai.', de: 'Kein Ruhezustand, Browser offen. Mac: Ruhezustand verhindern. Windows: Energie → Nie.' },
    os_regle: { fr: 'Jamais deux comptes en même temps : chaque profil demande « le tour » à VRM avant d’agir, et garde toutes ses limites.', en: 'Never two accounts at once: each profile asks VRM for “the turn” before acting, and keeps all its limits.', es: 'Nunca dos cuentas a la vez: cada perfil pide «el turno» a VRM antes de actuar y respeta todos sus límites.', it: 'Mai due account insieme: ogni profilo chiede «il turno» a VRM prima di agire e rispetta tutti i limiti.', de: 'Nie zwei Konten gleichzeitig: Jedes Profil fragt VRM vor dem Handeln nach „dem Zug“ und hält alle Grenzen ein.' },
    sr_titre: { fr: 'Sauvegarde de mes réglages', en: 'Backup of my settings', es: 'Copia de mis ajustes', it: 'Backup delle mie impostazioni', de: 'Sicherung meiner Einstellungen' },
    sr_note: { fr: 'Un fichier avec tous tes réglages (messages aux favoris, paliers, Agent VRM, réponses rapides, garde du prix, rythme, relances, horaires). Jamais de mot de passe, jeton, cookie, conversation ni pseudo.', en: 'A file with all your settings (messages to favourites, tiers, VRM Agent, quick replies, price guard, pace, reminders, hours). Never a password, token, cookie, conversation or username.', es: 'Un archivo con todos tus ajustes (mensajes a favoritos, escalones, Agente VRM, respuestas rápidas, control de precio, ritmo, recordatorios, horarios). Nunca contraseña, token, cookie, conversación ni usuario.', it: 'Un file con tutte le tue impostazioni (messaggi ai preferiti, soglie, Agente VRM, risposte rapide, controllo prezzo, ritmo, solleciti, orari). Mai password, token, cookie, conversazioni o nomi utente.', de: 'Eine Datei mit all deinen Einstellungen (Nachrichten an Favoriten, Stufen, VRM-Agent, Schnellantworten, Preisschutz, Tempo, Erinnerungen, Zeiten). Nie Passwort, Token, Cookie, Unterhaltung oder Nutzername.' },
    sr_sauver: { fr: 'Sauvegarder mes réglages', en: 'Back up my settings', es: 'Guardar mis ajustes', it: 'Salva le mie impostazioni', de: 'Meine Einstellungen sichern' },
    sr_restaurer: { fr: 'Restaurer…', en: 'Restore…', es: 'Restaurar…', it: 'Ripristina…', de: 'Wiederherstellen…' },
    sr_sauve: { fr: 'Fichier enregistré : {nom}', en: 'File saved: {nom}', es: 'Archivo guardado: {nom}', it: 'File salvato: {nom}', de: 'Datei gespeichert: {nom}' },
    sr_trop_grand: { fr: 'Fichier trop grand : ce n’est pas une sauvegarde de VRM.', en: 'File too large: this is not a VRM backup.', es: 'Archivo demasiado grande: no es una copia de VRM.', it: 'File troppo grande: non è un backup di VRM.', de: 'Datei zu groß: keine VRM-Sicherung.' },
    sr_illisible: { fr: 'Fichier illisible : rien n’a changé.', en: 'Unreadable file: nothing changed.', es: 'Archivo ilegible: nada ha cambiado.', it: 'File illeggibile: nulla è cambiato.', de: 'Datei unlesbar: nichts geändert.' },
    sr_q: { fr: 'Remplacer {n} réglages par ceux du fichier ?', en: 'Replace {n} settings with those in the file?', es: '¿Sustituir {n} ajustes por los del archivo?', it: 'Sostituire {n} impostazioni con quelle del file?', de: '{n} Einstellungen durch die der Datei ersetzen?' },
    sr_q_1: { fr: 'Remplacer 1 réglage par celui du fichier ?', en: 'Replace 1 setting with the one in the file?', es: '¿Sustituir 1 ajuste por el del archivo?', it: 'Sostituire 1 impostazione con quella del file?', de: '1 Einstellung durch die der Datei ersetzen?' },
    sr_meme_version: { fr: 'Sauvegarde de cette version ({v})', en: 'Backup from this version ({v})', es: 'Copia de esta versión ({v})', it: 'Backup di questa versione ({v})', de: 'Sicherung dieser Version ({v})' },
    sr_autre_version: { fr: 'Sauvegarde d’une autre version ({v}), compatible', en: 'Backup from another version ({v}), compatible', es: 'Copia de otra versión ({v}), compatible', it: 'Backup di un’altra versione ({v}), compatibile', de: 'Sicherung einer anderen Version ({v}), kompatibel' },
    sr_retires: { fr: '{n} éléments du fichier ressemblaient à un secret ou à une personne : ignorés.', en: '{n} items in the file looked like a secret or a person: ignored.', es: '{n} elementos del archivo parecían un secreto o una persona: ignorados.', it: '{n} elementi del file sembravano un segreto o una persona: ignorati.', de: '{n} Einträge der Datei sahen wie ein Geheimnis oder eine Person aus: ignoriert.' },
    sr_autre_compte: { fr: 'Réglages du compte {c} → ce compte', en: 'Settings of account {c} → this account', es: 'Ajustes de la cuenta {c} → esta cuenta', it: 'Impostazioni dell’account {c} → questo account', de: 'Einstellungen von Konto {c} → dieses Konto' },
    sr_autre_note: { fr: 'Ce n’est pas le compte de l’onglet : coche pour les lui appliquer.', en: 'This is not the tab’s account: tick to apply them to it.', es: 'No es la cuenta de la pestaña: marca para aplicárselos.', it: 'Non è l’account della scheda: spunta per applicarle.', de: 'Nicht das Konto des Tabs: ankreuzen, um sie zu übernehmen.' },
    sr_compte: { fr: 'compte {c}', en: 'account {c}', es: 'cuenta {c}', it: 'account {c}', de: 'Konto {c}' },
    sr_rien_a_changer: { fr: 'Rien à changer : tes réglages sont déjà ceux du fichier.', en: 'Nothing to change: your settings already match the file.', es: 'Nada que cambiar: tus ajustes ya son los del archivo.', it: 'Niente da cambiare: le tue impostazioni sono già quelle del file.', de: 'Nichts zu ändern: deine Einstellungen entsprechen der Datei.' },
    sr_refuses: { fr: '{n} refusés par leur règle :', en: '{n} refused by their rule:', es: '{n} rechazados por su regla:', it: '{n} rifiutati dalla loro regola:', de: '{n} von ihrer Regel abgelehnt:' },
    sr_non_btn: { fr: 'Non', en: 'No', es: 'No', it: 'No', de: 'Nein' },
    sr_oui_btn: { fr: 'Oui, remplacer', en: 'Yes, replace', es: 'Sí, sustituir', it: 'Sì, sostituisci', de: 'Ja, ersetzen' },
    sr_rien_change: { fr: 'Rien n’a changé.', en: 'Nothing changed.', es: 'Nada ha cambiado.', it: 'Nulla è cambiato.', de: 'Nichts geändert.' },
    sr_fait: { fr: '{n} réglages restaurés.', en: '{n} settings restored.', es: '{n} ajustes restaurados.', it: '{n} impostazioni ripristinate.', de: '{n} Einstellungen wiederhergestellt.' },
    sr_fait_1: { fr: '1 réglage restauré.', en: '1 setting restored.', es: '1 ajuste restaurado.', it: '1 impostazione ripristinata.', de: '1 Einstellung wiederhergestellt.' },
    sr_rien: { fr: 'rien', en: 'nothing', es: 'nada', it: 'niente', de: 'nichts' },
    sr_oui: { fr: 'oui', en: 'yes', es: 'sí', it: 'sì', de: 'ja' },
    sr_non: { fr: 'non', en: 'no', es: 'no', it: 'no', de: 'nein' },
    sr_allume: { fr: 'allumé', en: 'on', es: 'activado', it: 'attivo', de: 'an' },
    sr_eteint: { fr: 'éteint', en: 'off', es: 'desactivado', it: 'spento', de: 'aus' },
    sr_s_allume: { fr: 'S’allume', en: 'Turns on', es: 'Se activa', it: 'Si attiva', de: 'Wird aktiv' },
    sr_n: { fr: '{n} éléments', en: '{n} items', es: '{n} elementos', it: '{n} elementi', de: '{n} Einträge' },
    sr_n_1: { fr: '1 élément', en: '1 item', es: '1 elemento', it: '1 elemento', de: '1 Eintrag' },
    sr_l_offres_auto: { fr: 'Accepter les offres seul', en: 'Accept offers automatically', es: 'Aceptar ofertas solo', it: 'Accetta offerte da solo', de: 'Angebote selbst annehmen' },
    sr_l_accepte_msg: { fr: 'Message après une offre acceptée', en: 'Message after an accepted offer', es: 'Mensaje tras una oferta aceptada', it: 'Messaggio dopo un’offerta accettata', de: 'Nachricht nach angenommenem Angebot' },
    sr_l_refus_msg: { fr: 'Message de refus d’offre', en: 'Offer refusal message', es: 'Mensaje de rechazo de oferta', it: 'Messaggio di rifiuto offerta', de: 'Ablehnungsnachricht' },
    sr_l_refus_var: { fr: 'Autres versions du refus', en: 'Other refusal versions', es: 'Otras versiones del rechazo', it: 'Altre versioni del rifiuto', de: 'Weitere Ablehnungsversionen' },
    sr_l_paliers: { fr: 'Négociation par paliers', en: 'Tiered negotiation', es: 'Negociación por escalones', it: 'Trattativa a soglie', de: 'Stufenverhandlung' },
    sr_l_rapides: { fr: 'Réponses rapides', en: 'Quick replies', es: 'Respuestas rápidas', it: 'Risposte rapide', de: 'Schnellantworten' },
    sr_l_seuil: { fr: 'Seuil de la garde du prix (%)', en: 'Price guard threshold (%)', es: 'Umbral del control de precio (%)', it: 'Soglia del controllo prezzo (%)', de: 'Schwelle des Preisschutzes (%)' },
    sr_l_retirer: { fr: 'Retirer partout', en: 'Remove everywhere', es: 'Retirar en todas partes', it: 'Rimuovi ovunque', de: 'Überall entfernen' },
    sr_l_publier: { fr: 'Réponses de « Publier sur… »', en: '“Publish on…” answers', es: 'Respuestas de «Publicar en…»', it: 'Risposte di «Pubblica su…»', de: 'Antworten von „Veröffentlichen auf…“' },
    sr_l_cadence: { fr: 'Rythme (actions par heure)', en: 'Pace (actions per hour)', es: 'Ritmo (acciones por hora)', it: 'Ritmo (azioni all’ora)', de: 'Tempo (Aktionen pro Stunde)' },
    sr_l_baisse: { fr: 'Baisse de prix par règle (%)', en: 'Rule-based price drop (%)', es: 'Bajada de precio por regla (%)', it: 'Ribasso a regola (%)', de: 'Preissenkung per Regel (%)' },
    sr_l_favoris: { fr: 'Messages aux favoris (versions)', en: 'Messages to favourites (versions)', es: 'Mensajes a favoritos (versiones)', it: 'Messaggi ai preferiti (versioni)', de: 'Nachrichten an Favoriten (Versionen)' },
    sr_s_bordereau: { fr: 'Bordereau automatique', en: 'Automatic label', es: 'Etiqueta automática', it: 'Etichetta automatica', de: 'Automatisches Etikett' },
    sr_s_msg: { fr: 'Message à l’acheteur', en: 'Message to the buyer', es: 'Mensaje al comprador', it: 'Messaggio all’acquirente', de: 'Nachricht an den Käufer' },
    sr_s_eval: { fr: 'Évaluation 5 étoiles', en: '5-star review', es: 'Valoración 5 estrellas', it: 'Recensione 5 stelle', de: '5-Sterne-Bewertung' },
    sr_s_stock: { fr: 'Stock automatique', en: 'Automatic stock', es: 'Stock automático', it: 'Stock automatico', de: 'Automatischer Bestand' },
    sr_s_cycle: { fr: 'Cycle de vie (horaires)', en: 'Life cycle (hours)', es: 'Ciclo de vida (horarios)', it: 'Ciclo di vita (orari)', de: 'Lebenszyklus (Zeiten)' },
    sr_s_favfiltres: { fr: 'Filtres des favoris', en: 'Favourites filters', es: 'Filtros de favoritos', it: 'Filtri dei preferiti', de: 'Favoritenfilter' },
    sr_s_sauvegarde: { fr: 'Sauvegarde automatique', en: 'Automatic save', es: 'Guardado automático', it: 'Salvataggio automatico', de: 'Automatisches Speichern' },
    sr_s_dressing: { fr: 'Dressing amélioré', en: 'Improved wardrobe', es: 'Armario mejorado', it: 'Guardaroba migliorato', de: 'Verbesserter Kleiderschrank' },
    sr_s_lot: { fr: 'Lot proposé aux favoris', en: 'Bundle offered to favourites', es: 'Lote para favoritos', it: 'Lotto ai preferiti', de: 'Bündel für Favoriten' },
    sr_s_relance: { fr: 'Relance des offres', en: 'Offer follow-up', es: 'Seguimiento de ofertas', it: 'Sollecito offerte', de: 'Angebotserinnerung' },
    sr_s_relances: { fr: 'Relances des acheteurs', en: 'Buyer reminders', es: 'Recordatorios a compradores', it: 'Solleciti agli acquirenti', de: 'Käufererinnerungen' },
    sr_s_agent: { fr: 'Agent VRM (heures calmes)', en: 'VRM Agent (quiet hours)', es: 'Agente VRM (horas tranquilas)', it: 'Agente VRM (ore tranquille)', de: 'VRM-Agent (Ruhezeiten)' },
    sr_s_note: { fr: 'Note des acheteurs', en: 'Buyer rating', es: 'Valoración de compradores', it: 'Valutazione acquirenti', de: 'Käuferbewertung' },
    sr_s_autre: { fr: 'Réglage', en: 'Setting', es: 'Ajuste', it: 'Impostazione', de: 'Einstellung' },
    m3_suivi_fin: { fr: 'Modifications terminées', en: 'Changes finished', es: 'Cambios terminados', it: 'Modifiche terminate', de: 'Änderungen fertig' },
    m3_suivi_fin_republier: { fr: 'Republication terminée', en: 'Relisting finished', es: 'Republicación terminada', it: 'Ripubblicazione terminata', de: 'Neu einstellen fertig' },   // 18 déc. : le titre d'une republication
    // 5.430 (21 nov., Julien, choix n° 75) — LA NOTE DES ACHETEURS.
    na_note: { fr: "★ {e} · {n} évaluations", en: "★ {e} · {n} reviews", es: "★ {e} · {n} valoraciones", it: "★ {e} · {n} recensioni", de: "★ {e} · {n} Bewertungen" },
    na_note_1: { fr: "★ {e} · 1 évaluation", en: "★ {e} · 1 review", es: "★ {e} · 1 valoración", it: "★ {e} · 1 recensione", de: "★ {e} · 1 Bewertung" },
    na_neuf: { fr: "Compte neuf · 0 évaluation", en: "New account · 0 reviews", es: "Cuenta nueva · 0 valoraciones", it: "Account nuovo · 0 recensioni", de: "Neues Konto · 0 Bewertungen" },
    na_pas_su: { fr: "Note pas encore lue", en: "Rating not read yet", es: "Valoración aún no leída", it: "Valutazione non ancora letta", de: "Bewertung noch nicht gelesen" },
    na_avis_basse: { fr: "Acheteur noté ★ {e} ({n} évaluations), à ton seuil de {s} ★ ou moins : VRM ne l’accepte jamais seul. Accepter quand même ? Ça vend l’article.", en: "Buyer rated ★ {e} ({n} reviews), at or below your {s} ★ threshold: VRM never accepts this on its own. Accept anyway? This sells the item.", es: "Comprador con ★ {e} ({n} valoraciones), en tu umbral de {s} ★ o menos: VRM nunca lo acepta solo. ¿Aceptar de todos modos? Esto vende el artículo.", it: "Acquirente con ★ {e} ({n} recensioni), alla tua soglia di {s} ★ o meno: VRM non lo accetta mai da solo. Accettare comunque? Questo vende l’articolo.", de: "Käufer mit ★ {e} ({n} Bewertungen), auf oder unter deiner Schwelle von {s} ★: VRM nimmt das nie allein an. Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_avis_basse_art: { fr: "Acheteur noté ★ {e} ({n} évaluations), à ton seuil de {s} ★ ou moins : VRM ne l’accepte jamais seul. Accepter quand même ? Ça vend l’article.", en: "Buyer rated ★ {e} ({n} reviews), at or below your {s} ★ threshold: VRM never accepts this on its own. Accept anyway? This sells the item.", es: "Comprador con ★ {e} ({n} valoraciones), en tu umbral de {s} ★ o menos: VRM nunca lo acepta solo. ¿Aceptar de todos modos? Esto vende el artículo.", it: "Acquirente con ★ {e} ({n} recensioni), alla tua soglia di {s} ★ o meno: VRM non lo accetta mai da solo. Accettare comunque? Questo vende l’articolo.", de: "Käufer mit ★ {e} ({n} Bewertungen), auf oder unter deiner Schwelle von {s} ★: VRM nimmt das nie allein an. Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_avis_neuf: { fr: "Compte acheteur sans évaluation (tu as choisi de ne pas les accepter seuls). Accepter quand même ? Ça vend l’article.", en: "Buyer account with no reviews (you chose not to accept these automatically). Accept anyway? This sells the item.", es: "Cuenta compradora sin valoraciones (elegiste no aceptarlas automáticamente). ¿Aceptar de todos modos? Esto vende el artículo.", it: "Account acquirente senza recensioni (hai scelto di non accettarli in automatico). Accettare comunque? Questo vende l’articolo.", de: "Käuferkonto ohne Bewertungen (du hast gewählt, diese nicht automatisch anzunehmen). Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_avis_neuf_art: { fr: "Compte acheteur sans évaluation (tu as choisi de ne pas les accepter seuls). Accepter quand même ? Ça vend l’article.", en: "Buyer account with no reviews (you chose not to accept these automatically). Accept anyway? This sells the item.", es: "Cuenta compradora sin valoraciones (elegiste no aceptarlas automáticamente). ¿Aceptar de todos modos? Esto vende el artículo.", it: "Account acquirente senza recensioni (hai scelto di non accettarli in automatico). Accettare comunque? Questo vende l’articolo.", de: "Käuferkonto ohne Bewertungen (du hast gewählt, diese nicht automatisch anzunehmen). Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_avis_pas_su: { fr: "La note de cet acheteur n’a pas pu être lue. Accepter quand même ? Ça vend l’article.", en: "This buyer’s rating could not be read. Accept anyway? This sells the item.", es: "No se pudo leer la valoración de este comprador. ¿Aceptar de todos modos? Esto vende el artículo.", it: "Non è stato possibile leggere la valutazione di questo acquirente. Accettare comunque? Questo vende l’articolo.", de: "Die Bewertung dieses Käufers konnte nicht gelesen werden. Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_avis_pas_su_art: { fr: "La note de cet acheteur n’a pas pu être lue. Accepter quand même ? Ça vend l’article.", en: "This buyer’s rating could not be read. Accept anyway? This sells the item.", es: "No se pudo leer la valoración de este comprador. ¿Aceptar de todos modos? Esto vende el artículo.", it: "Non è stato possibile leggere la valutazione di questo acquirente. Accettare comunque? Questo vende l’articolo.", de: "Die Bewertung dieses Käufers konnte nicht gelesen werden. Trotzdem annehmen? Damit ist der Artikel verkauft." },
    na_accepter_quand_meme: { fr: "Accepter quand même", en: "Accept anyway", es: "Aceptar de todos modos", it: "Accetta comunque", de: "Trotzdem annehmen" },
    na_titre: { fr: "Note des acheteurs", en: "Buyer ratings", es: "Valoración de los compradores", it: "Valutazione degli acquirenti", de: "Käuferbewertungen" },
    na_expl: { fr: "VRM n’accepte jamais seul une offre d’un acheteur noté à ton seuil ou moins, et ne lui fait aucune contre-offre seul (offres auto, Agent VRM, relances) : c’est à toi. Une note pas encore lue : rien ne part seul, VRM la relit plus tard.", en: "VRM never accepts on its own an offer from a buyer rated at or below your threshold, and never sends them a counter-offer on its own (auto offers, VRM Agent, follow-ups): it’s up to you. A rating not yet read : nothing goes out on its own; VRM reads it again later.", es: "VRM nunca acepta solo una oferta de un comprador con una valoración igual o inferior a tu umbral, ni le hace una contraoferta solo (ofertas automáticas, Agente VRM, recordatorios): te toca a ti. Valoración aún no leída : nada sale solo; VRM la vuelve a leer más tarde.", it: "VRM non accetta mai da solo un’offerta di un acquirente valutato alla tua soglia o meno, e non gli fa mai una controfferta da solo (offerte automatiche, Agente VRM, solleciti): tocca a te. Valutazione non ancora letta : niente parte da solo; VRM la rilegge più tardi.", de: "VRM nimmt nie allein ein Angebot eines Käufers an, der auf oder unter deiner Schwelle bewertet ist, und schickt ihm nie allein ein Gegenangebot (Auto-Angebote, VRM-Agent, Nachfassen): Das entscheidest du. Bewertung noch nicht gelesen : nichts geht allein raus; VRM liest sie später erneut." },
    na_seuil: { fr: "Jamais seul à", en: "Never on its own at", es: "Nunca solo con", it: "Mai da solo con", de: "Nie allein bei" },
    na_seuil_opt: { fr: "{s} ★ ou moins", en: "{s} ★ or less", es: "{s} ★ o menos", it: "{s} ★ o meno", de: "{s} ★ oder weniger" },
    na_neuf_r: { fr: "Compte sans évaluation", en: "Account with no reviews", es: "Cuenta sin valoraciones", it: "Account senza recensioni", de: "Konto ohne Bewertungen" },
    na_neuf_r_note: { fr: "Oui : accepté comme les autres, signalé en ambre. Non : c’est à toi.", en: "Yes: accepted like the others, flagged in amber. No: it’s up to you.", es: "Sí: aceptada como las demás, señalada en ámbar. No: te toca a ti.", it: "Sì: accettato come gli altri, segnalato in ambra. No: tocca a te.", de: "Ja: wie die anderen angenommen, gelb markiert. Nein: Das entscheidest du." },
    ag_r_note: { fr: "acheteur noté à ton seuil ou moins", en: "buyer rated at or below your threshold", es: "comprador con valoración igual o inferior a tu umbral", it: "acquirente valutato alla tua soglia o meno", de: "Käufer auf oder unter deiner Schwelle bewertet" },
    ag_r_neuf: { fr: "compte sans évaluation (ton réglage)", en: "account with no reviews (your setting)", es: "cuenta sin valoraciones (tu ajuste)", it: "account senza recensioni (la tua impostazione)", de: "Konto ohne Bewertungen (deine Einstellung)" },
    // 5.430 (21 nov., Julien, choix n° 69) — TRADUIRE LES MESSAGES, sur l'appareil (traducteur intégré à Chrome).
    tr_traduire: { fr: "Traduire", en: "Translate", es: "Traducir", it: "Traduci", de: "Übersetzen" },
    tr_charge: { fr: "Traduction…", en: "Translating…", es: "Traduciendo…", it: "Traduzione…", de: "Wird übersetzt…" },
    tr_depuis: { fr: "Traduit sur cet appareil, depuis : {l}", en: "Translated on this device, from: {l}", es: "Traducido en este dispositivo, desde: {l}", it: "Tradotto su questo dispositivo, da: {l}", de: "Auf diesem Gerät übersetzt, aus: {l}" },
    tr_ko: { fr: "Ce message n’a pas pu être traduit sur cet appareil.", en: "This message could not be translated on this device.", es: "Este mensaje no se pudo traducir en este dispositivo.", it: "Questo messaggio non è stato tradotto su questo dispositivo.", de: "Diese Nachricht konnte auf diesem Gerät nicht übersetzt werden." },
    tr_absente: { fr: "Ce message semble écrit en : {l}. Ce navigateur ne sait pas traduire sur l’appareil (il faut Chrome 138 ou plus récent) ; VRM n’envoie tes messages à aucun service de traduction.", en: "This message seems to be in: {l}. This browser can’t translate on the device (Chrome 138 or later is needed); VRM never sends your messages to a translation service.", es: "Este mensaje parece estar en: {l}. Este navegador no sabe traducir en el dispositivo (hace falta Chrome 138 o posterior); VRM no envía tus mensajes a ningún servicio de traducción.", it: "Questo messaggio sembra scritto in: {l}. Questo browser non sa tradurre sul dispositivo (serve Chrome 138 o successivo); VRM non invia i tuoi messaggi a nessun servizio di traduzione.", de: "Diese Nachricht scheint auf {l} zu sein. Dieser Browser kann nicht auf dem Gerät übersetzen (Chrome 138 oder neuer nötig); VRM schickt deine Nachrichten an keinen Übersetzungsdienst." },
    tr_ma_reponse: { fr: "Traduire ma réponse en : {l}", en: "Translate my reply into: {l}", es: "Traducir mi respuesta a: {l}", it: "Traduci la mia risposta in: {l}", de: "Meine Antwort übersetzen in: {l}" },
    tr_ta_reponse: { fr: "Ta réponse traduite ({l})", en: "Your reply, translated ({l})", es: "Tu respuesta traducida ({l})", it: "La tua risposta tradotta ({l})", de: "Deine Antwort, übersetzt ({l})" },
    tr_ton_texte: { fr: "Ton texte", en: "Your text", es: "Tu texto", it: "Il tuo testo", de: "Dein Text" },
    tr_utiliser: { fr: "Mettre la traduction dans le champ", en: "Put the translation in the box", es: "Poner la traducción en el campo", it: "Metti la traduzione nel campo", de: "Übersetzung ins Feld setzen" },
    tr_verifie: { fr: "Relis-la : rien ne part avant ton toucher sur « Envoyer ».", en: "Read it again: nothing is sent before you tap “Send”.", es: "Reléela: nada sale antes de que toques «Enviar».", it: "Rileggila: niente parte prima che tocchi «Invia».", de: "Lies sie nochmal: Nichts geht raus, bevor du auf „Senden“ tippst." },
    // 5.460 (27 nov., Julien : « le gros panneau directement […] avec les données floutées […] Et on se connecte ici ») —
    //    la connexion DANS le panneau : la feuille, les moyens (mot de passe, code, Google, Discord, créer un compte),
    //    la vérification anti-robot (le jeton que Supabase exige, mesuré le 27 nov.).
    cx6_phrase: { fr: "Connecte l’extension à ton compte VRM.", en: 'Connect the extension to your VRM account.', es: 'Conecta la extensión a tu cuenta VRM.', it: 'Collega l’estensione al tuo account VRM.', de: 'Verbinde die Erweiterung mit deinem VRM-Konto.' },
    cx6_bouton: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },
    cx6_email: { fr: 'Me connecter avec mon e-mail', en: 'Sign in with my e-mail', es: 'Conectarme con mi correo', it: 'Accedi con la mia e-mail', de: 'Mit meiner E-Mail anmelden' },
    cx6_pas_connecte: { fr: 'Pas connecté', en: 'Not connected', es: 'No conectado', it: 'Non connesso', de: 'Nicht verbunden' },
    cx6_attente: { fr: 'En attente de VRM…', en: 'Waiting for VRM…', es: 'Esperando a VRM…', it: 'In attesa di VRM…', de: 'Warte auf VRM…' },
    cx6_connecte: { fr: 'Connecté', en: 'Connected', es: 'Conectado', it: 'Connesso', de: 'Verbunden' },
    cx_titre: { fr: "Connecte VRM", en: "Connect VRM", es: "Conecta VRM", it: "Collega VRM", de: "VRM verbinden" },
    cx_sous: { fr: "Ton compte VRM, pas Vinted.", en: "Your VRM account, not Vinted.", es: "Tu cuenta VRM, no Vinted.", it: "Il tuo account VRM, non Vinted.", de: "Dein VRM-Konto, nicht Vinted." },
    cx_expiree: { fr: "Ta session VRM a expiré.", en: "Your VRM session has expired.", es: "Tu sesión de VRM ha caducado.", it: "La tua sessione VRM è scaduta.", de: "Deine VRM-Sitzung ist abgelaufen." },
    cx_apercu: { fr: "Aperçu flouté : tes données s’affichent une fois connecté.", en: "Blurred preview: your data shows once you are signed in.", es: "Vista previa difuminada: tus datos aparecen al conectarte.", it: "Anteprima sfocata: i tuoi dati compaiono dopo l’accesso.", de: "Unscharfe Vorschau: Deine Daten erscheinen nach der Anmeldung." },
    cx_fermer: { fr: "Fermer", en: "Close", es: "Cerrar", it: "Chiudi", de: "Schließen" },
    cx_mail_lab: { fr: "E-mail de ton compte VRM", en: "Your VRM account e-mail", es: "Correo de tu cuenta VRM", it: "E-mail del tuo account VRM", de: "E-Mail deines VRM-Kontos" },
    cx_mdp_lab: { fr: "Mot de passe VRM", en: "VRM password", es: "Contraseña de VRM", it: "Password VRM", de: "VRM-Passwort" },
    cx_mdp_aide: { fr: "Celui de vrm.center, pas celui de Vinted.", en: "The one for vrm.center, not Vinted.", es: "La de vrm.center, no la de Vinted.", it: "Quella di vrm.center, non di Vinted.", de: "Das von vrm.center, nicht das von Vinted." },
    cx_me_connecter: { fr: "Me connecter", en: "Sign in", es: "Iniciar sesión", it: "Accedi", de: "Anmelden" },
    cx_connexion: { fr: "Connexion…", en: "Signing in…", es: "Conectando…", it: "Accesso…", de: "Anmeldung…" },
    cx_code_b: { fr: "Recevoir un code par e-mail", en: "Get a code by e-mail", es: "Recibir un código por correo", it: "Ricevi un codice via e-mail", de: "Code per E-Mail erhalten" },
    cx_code_envoyer: { fr: "Me connecter avec un code", en: "Sign in with a code", es: "Conectarme con un código", it: "Accedi con un codice", de: "Mit einem Code anmelden" },
    cx_code_aide: { fr: "Un code à 6 chiffres arrive sur cet e-mail. Marche aussi avec un compte Google ou Discord.", en: "A 6-digit code arrives at this e-mail. Also works for a Google or Discord account.", es: "Llega un código de 6 cifras a este correo. También sirve para una cuenta de Google o Discord.", it: "Arriva un codice di 6 cifre a questa e-mail. Funziona anche con un account Google o Discord.", de: "Ein 6-stelliger Code kommt an diese E-Mail. Funktioniert auch mit einem Google- oder Discord-Konto." },
    cx_mdp_b: { fr: "J’ai un mot de passe", en: "I have a password", es: "Tengo una contraseña", it: "Ho una password", de: "Ich habe ein Passwort" },
    cx_creer_b: { fr: "Créer un compte", en: "Create an account", es: "Crear una cuenta", it: "Crea un account", de: "Konto erstellen" },
    cx_creer_titre: { fr: "Créer ton compte VRM", en: "Create your VRM account", es: "Crea tu cuenta VRM", it: "Crea il tuo account VRM", de: "Erstelle dein VRM-Konto" },
    cx_creer_aide: { fr: "Un code arrive sur cet e-mail : il crée ton compte. Tu choisiras un mot de passe dans VRM si tu veux.", en: "A code arrives at this e-mail: it creates your account. You can choose a password in VRM later.", es: "Llega un código a este correo: crea tu cuenta. Podrás elegir una contraseña en VRM si quieres.", it: "Arriva un codice a questa e-mail: crea il tuo account. Potrai scegliere una password in VRM.", de: "Ein Code kommt an diese E-Mail: Er erstellt dein Konto. Ein Passwort kannst du später in VRM wählen." },
    cx_creer_envoyer: { fr: "Créer mon compte", en: "Create my account", es: "Crear mi cuenta", it: "Crea il mio account", de: "Mein Konto erstellen" },
    cx_deja: { fr: "J’ai déjà un compte", en: "I already have an account", es: "Ya tengo una cuenta", it: "Ho già un account", de: "Ich habe schon ein Konto" },
    cx_ou: { fr: "ou", en: "or", es: "o", it: "oppure", de: "oder" },
    cx_fourn: { fr: "Continuer avec {f}", en: "Continue with {f}", es: "Continuar con {f}", it: "Continua con {f}", de: "Weiter mit {f}" },
    cx_fourn_onglet: { fr: "Je t’emmène chez {f}, dans cet onglet. Tu reviendras ici, connecté.", en: "Taking you to {f} in this tab. You will come back here, signed in.", es: "Te llevo a {f}, en esta pestaña. Volverás aquí, conectado.", it: "Ti porto su {f}, in questa scheda. Tornerai qui, connesso.", de: "Ich bringe dich in diesem Tab zu {f}. Du kommst angemeldet hierher zurück." },
    cx_verif_titre: { fr: "Vérification anti-robot", en: "Anti-robot check", es: "Verificación antirobot", it: "Verifica anti-robot", de: "Anti-Roboter-Prüfung" },
    cx_verif_attente: { fr: "Vérification anti-robot…", en: "Anti-robot check…", es: "Verificación antirobot…", it: "Verifica anti-robot…", de: "Anti-Roboter-Prüfung…" },
    cx_verif_case: { fr: "Coche la case de la vérification, puis réessaie.", en: "Tick the check box, then try again.", es: "Marca la casilla de la verificación y vuelve a intentarlo.", it: "Spunta la casella della verifica, poi riprova.", de: "Setze das Häkchen der Prüfung und versuche es erneut." },
    cx_verif_erreur: { fr: "La vérification anti-robot ne se charge pas : désactive un bloqueur pour vrm.center, ou touche « Relier par vrm.center ».", en: "The anti-robot check does not load: turn off a blocker for vrm.center, or tap “Link through vrm.center”.", es: "La verificación antirobot no carga: desactiva un bloqueador para vrm.center, o toca «Vincular con vrm.center».", it: "La verifica anti-robot non si carica: disattiva un blocco per vrm.center, oppure tocca «Collega tramite vrm.center».", de: "Die Anti-Roboter-Prüfung lädt nicht: Schalte einen Blocker für vrm.center ab oder tippe auf „Über vrm.center verbinden“." },
    cx_relier: { fr: "Relier par vrm.center", en: "Link through vrm.center", es: "Vincular con vrm.center", it: "Collega tramite vrm.center", de: "Über vrm.center verbinden" },
    cx_oubli: { fr: "Mot de passe oublié ?", en: "Forgot password?", es: "¿Olvidaste la contraseña?", it: "Password dimenticata?", de: "Passwort vergessen?" },
    cx_code_envoye: { fr: "Code envoyé à {m}. Regarde ta boîte mail (et les indésirables).", en: "Code sent to {m}. Check your inbox (and spam).", es: "Código enviado a {m}. Mira tu correo (y el spam).", it: "Codice inviato a {m}. Controlla la posta (e lo spam).", de: "Code an {m} gesendet. Sieh in dein Postfach (und in den Spam)." },
    cx_mfa_titre: { fr: "Double vérification", en: "Two-step verification", es: "Verificación en dos pasos", it: "Verifica in due passaggi", de: "Zwei-Schritt-Bestätigung" },
    cx_mfa_texte: { fr: "Tape les 6 chiffres de ton application d’authentification.", en: "Type the 6 digits from your authenticator app.", es: "Escribe las 6 cifras de tu aplicación de autenticación.", it: "Digita le 6 cifre della tua app di autenticazione.", de: "Gib die 6 Ziffern aus deiner Authenticator-App ein." },
    cx_mfa_lab: { fr: "Code de l’application", en: "App code", es: "Código de la aplicación", it: "Codice dell’app", de: "Code aus der App" },
    cx_mfa_faux: { fr: "Ce code n’est pas le bon. Tape le code affiché maintenant.", en: "That code is wrong. Type the code shown now.", es: "Ese código no es correcto. Escribe el que se muestra ahora.", it: "Il codice non è giusto. Digita quello mostrato ora.", de: "Der Code ist falsch. Gib den jetzt angezeigten Code ein." },
    cx_mfa_pas_su: { fr: "Double vérification pas vérifiable : rien n’est enregistré. Réessaie.", en: "Two-step check could not be read: nothing was saved. Try again.", es: "No se pudo comprobar la verificación en dos pasos: no se guardó nada. Inténtalo de nuevo.", it: "Impossibile controllare la verifica in due passaggi: niente è stato salvato. Riprova.", de: "Zwei-Schritt-Prüfung nicht lesbar: nichts gespeichert. Versuche es erneut." },
    cx_mfa_expire: { fr: "La demande a expiré : reconnecte-toi.", en: "The request expired: sign in again.", es: "La solicitud ha caducado: vuelve a conectarte.", it: "La richiesta è scaduta: accedi di nuovo.", de: "Die Anfrage ist abgelaufen: melde dich erneut an." },
    cx_mfa_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    cx_creer_lien: { fr: "Un lien au lieu d’un code ? Touche-le, puis « Relier par vrm.center ».", en: "A link instead of a code? Tap it, then “Link through vrm.center”.", es: "¿Un enlace en vez de un código? Tócalo y luego «Vincular con vrm.center».", it: "Un link invece di un codice? Toccalo, poi «Collega tramite vrm.center».", de: "Ein Link statt eines Codes? Tippe darauf, dann „Über vrm.center verbinden“." },
    cx_non_confirme: { fr: "Adresse pas encore confirmée. Un code dans l’e-mail ? « Recevoir un code ». Un lien ? Touche-le, puis « Relier par vrm.center ».", en: "Address not confirmed yet. A code in the e-mail? “Get a code”. A link? Tap it, then “Link through vrm.center”.", es: "Dirección aún sin confirmar. ¿Un código en el correo? «Recibir un código». ¿Un enlace? Tócalo y luego «Vincular con vrm.center».", it: "Indirizzo non ancora confermato. Un codice nell’e-mail? «Ricevi un codice». Un link? Toccalo, poi «Collega tramite vrm.center».", de: "Adresse noch nicht bestätigt. Ein Code in der E-Mail? „Code erhalten“. Ein Link? Tippe darauf, dann „Über vrm.center verbinden“." },
    cx_code_lab: { fr: "Code reçu par e-mail", en: "Code received by e-mail", es: "Código recibido por correo", it: "Codice ricevuto via e-mail", de: "Per E-Mail erhaltener Code" },
    cx_code_aide2: { fr: "Seul le dernier code reçu marche.", en: "Only the latest code works.", es: "Solo vale el último código recibido.", it: "Vale solo l’ultimo codice ricevuto.", de: "Nur der letzte Code gilt." },
    cx_verrou: { fr: "Trop d’essais. Réessaie dans {t}, ou demande un nouveau code.", en: "Too many tries. Try again in {t}, or ask for a new code.", es: "Demasiados intentos. Reinténtalo en {t}, o pide un código nuevo.", it: "Troppi tentativi. Riprova tra {t}, oppure chiedi un nuovo codice.", de: "Zu viele Versuche. Versuche es in {t} erneut oder fordere einen neuen Code an." },
    cx_code_faux: { fr: "Ce code n’est pas le bon (ou il a expiré). Vérifie le DERNIER e-mail reçu, ou demande un nouveau code.", en: "This code is wrong (or expired). Check the LATEST e-mail, or ask for a new code.", es: "Este código no es el correcto (o ha caducado). Mira el ÚLTIMO correo recibido, o pide un código nuevo.", it: "Questo codice non è giusto (o è scaduto). Controlla l’ULTIMA e-mail ricevuta, oppure chiedi un nuovo codice.", de: "Dieser Code ist falsch (oder abgelaufen). Prüfe die LETZTE E-Mail oder fordere einen neuen Code an." },
    cx_restants: { fr: "Encore {n} essai(s) avant une pause.", en: "{n} more try(s) before a pause.", es: "Quedan {n} intento(s) antes de una pausa.", it: "Ancora {n} tentativo/i prima di una pausa.", de: "Noch {n} Versuch(e) bis zur Pause." },
    cx_valider: { fr: "Valider le code", en: "Confirm the code", es: "Validar el código", it: "Conferma il codice", de: "Code bestätigen" },
    cx_verification: { fr: "Vérification…", en: "Checking…", es: "Comprobando…", it: "Verifica…", de: "Prüfung…" },
    cx_renvoyer: { fr: "Renvoyer le code", en: "Send the code again", es: "Reenviar el código", it: "Invia di nuovo il codice", de: "Code erneut senden" },
    cx_renvoyer_dans: { fr: "Renvoyer le code (dans {s} s)", en: "Send the code again (in {s} s)", es: "Reenviar el código (en {s} s)", it: "Invia di nuovo il codice (tra {s} s)", de: "Code erneut senden (in {s} s)" },
    cx_changer_mail: { fr: "Changer d’e-mail", en: "Change e-mail", es: "Cambiar de correo", it: "Cambia e-mail", de: "E-Mail ändern" },
    cx_envoi: { fr: "Envoi du code…", en: "Sending the code…", es: "Enviando el código…", it: "Invio del codice…", de: "Code wird gesendet…" },
    cx_nouveau_code: { fr: "Nouveau code envoyé. Seul ce dernier code marche.", en: "New code sent. Only this latest code works.", es: "Nuevo código enviado. Solo vale este último.", it: "Nuovo codice inviato. Vale solo quest’ultimo.", de: "Neuer Code gesendet. Nur dieser letzte Code gilt." },
    cx_annuler: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    cx_e_vides: { fr: "Tape l’e-mail et le mot de passe de ton compte VRM.", en: "Type the e-mail and password of your VRM account.", es: "Escribe el correo y la contraseña de tu cuenta VRM.", it: "Scrivi l’e-mail e la password del tuo account VRM.", de: "Gib E-Mail und Passwort deines VRM-Kontos ein." },
    cx_e_mail: { fr: "Tape l’e-mail de ton compte VRM.", en: "Type the e-mail of your VRM account.", es: "Escribe el correo de tu cuenta VRM.", it: "Scrivi l’e-mail del tuo account VRM.", de: "Gib die E-Mail deines VRM-Kontos ein." },
    cx_e_pw: { fr: "Tape ton mot de passe VRM.", en: "Type your VRM password.", es: "Escribe tu contraseña de VRM.", it: "Scrivi la tua password VRM.", de: "Gib dein VRM-Passwort ein." },
    cx_e_forme: { fr: "Cet e-mail n’a pas la bonne forme (exemple : prenom@exemple.fr).", en: "This e-mail is not valid (example: name@example.com).", es: "Este correo no es válido (ejemplo: nombre@ejemplo.es).", it: "Questa e-mail non è valida (esempio: nome@esempio.it).", de: "Diese E-Mail ist ungültig (Beispiel: name@beispiel.de)." },
    cx_e_muet: { fr: "L’extension n’a pas répondu. Réessaie dans un instant.", en: "The extension did not answer. Try again in a moment.", es: "La extensión no respondió. Reinténtalo en un momento.", it: "L’estensione non ha risposto. Riprova tra poco.", de: "Die Erweiterung hat nicht geantwortet. Versuche es gleich noch einmal." },
    cx_e_code6: { fr: "Tape le code reçu par e-mail.", en: "Type the code you received by e-mail.", es: "Escribe el código recibido por correo.", it: "Scrivi il codice ricevuto via e-mail.", de: "Gib den per E-Mail erhaltenen Code ein." },
    cx_e_refus: { fr: "Connexion refusée. Réessaie, ou touche « Recevoir un code par e-mail ».", en: "Sign-in refused. Try again, or tap “Get a code by e-mail”.", es: "Conexión rechazada. Reinténtalo, o toca «Recibir un código por correo».", it: "Accesso rifiutato. Riprova, oppure tocca «Ricevi un codice via e-mail».", de: "Anmeldung abgelehnt. Versuche es erneut oder tippe auf „Code per E-Mail erhalten“." },
    // 5.565 (revue des pastilles) — l'île « VRM a capté » (vrm-badge.js `phrasesCapte`) dans SA langue. Chaque nom :
    //    « un|plusieurs|un (compte relié)|plusieurs (compte relié)|genre » ; `cp_lu` : « m. sing.|m. plur.|f. sing.|f. plur. ».
    cp_t_capte: { fr: 'VRM a capté', en: 'VRM picked up', es: 'VRM ha captado', it: 'VRM ha rilevato', de: 'VRM hat erfasst' },
    cp_t_numerote: { fr: 'VRM a numéroté', en: 'VRM numbered', es: 'VRM ha numerado', it: 'VRM ha numerato', de: 'VRM hat nummeriert' },
    cp_t_relie: { fr: 'Compte relié', en: 'Account linked', es: 'Cuenta vinculada', it: 'Account collegato', de: 'Konto verbunden' },
    cp_voir: { fr: 'Voir', en: 'View', es: 'Ver', it: 'Vedi', de: 'Ansehen' },
    cp_lu: { fr: 'lu|lus|lue|lues', en: 'read|read|read|read', es: 'leído|leídos|leída|leídas', it: 'letto|letti|letta|lette', de: 'gelesen|gelesen|gelesen|gelesen' },
    cp_ventes: { fr: 'nouvelle vente|nouvelles ventes|vente|ventes|f', en: 'new sale|new sales|sale|sales|m', es: 'venta nueva|ventas nuevas|venta|ventas|f', it: 'nuova vendita|nuove vendite|vendita|vendite|f', de: 'neuer Verkauf|neue Verkäufe|Verkauf|Verkäufe|m' },
    cp_achats: { fr: 'nouvel achat|nouveaux achats|achat|achats|m', en: 'new purchase|new purchases|purchase|purchases|m', es: 'compra nueva|compras nuevas|compra|compras|f', it: 'nuovo acquisto|nuovi acquisti|acquisto|acquisti|m', de: 'neuer Kauf|neue Käufe|Kauf|Käufe|m' },
    cp_bordereaux: { fr: 'bordereau|bordereaux|bordereau|bordereaux|m', en: 'shipping label|shipping labels|shipping label|shipping labels|m', es: 'etiqueta de envío|etiquetas de envío|etiqueta de envío|etiquetas de envío|f', it: 'etichetta di spedizione|etichette di spedizione|etichetta di spedizione|etichette di spedizione|f', de: 'Versandetikett|Versandetiketten|Versandetikett|Versandetiketten|m' },
    cp_codes: { fr: 'code de retrait|codes de retrait|code de retrait|codes de retrait|m', en: 'pickup code|pickup codes|pickup code|pickup codes|m', es: 'código de recogida|códigos de recogida|código de recogida|códigos de recogida|m', it: 'codice di ritiro|codici di ritiro|codice di ritiro|codici di ritiro|m', de: 'Abholcode|Abholcodes|Abholcode|Abholcodes|m' },
    cp_versements: { fr: 'date de versement|dates de versement|date de versement|dates de versement|f', en: 'payout date|payout dates|payout date|payout dates|m', es: 'fecha de pago|fechas de pago|fecha de pago|fechas de pago|f', it: 'data di accredito|date di accredito|data di accredito|date di accredito|f', de: 'Auszahlungsdatum|Auszahlungsdaten|Auszahlungsdatum|Auszahlungsdaten|m' },
    cp_messages: { fr: 'message|messages|message|messages|m', en: 'message|messages|message|messages|m', es: 'mensaje|mensajes|mensaje|mensajes|m', it: 'messaggio|messaggi|messaggio|messaggi|m', de: 'Nachricht|Nachrichten|Nachricht|Nachrichten|m' },
    cp_offres: { fr: 'offre reçue|offres reçues|offre|offres|f', en: 'offer received|offers received|offer|offers|m', es: 'oferta recibida|ofertas recibidas|oferta|ofertas|f', it: 'offerta ricevuta|offerte ricevute|offerta|offerte|f', de: 'erhaltenes Angebot|erhaltene Angebote|Angebot|Angebote|m' },
    cp_annonces: { fr: 'nouvelle annonce|nouvelles annonces|annonce|annonces|f', en: 'new listing|new listings|listing|listings|m', es: 'anuncio nuevo|anuncios nuevos|anuncio|anuncios|m', it: 'nuovo annuncio|nuovi annunci|annuncio|annunci|m', de: 'neue Anzeige|neue Anzeigen|Anzeige|Anzeigen|m' },
    cp_numerotes: { fr: 'article numéroté|articles numérotés|article numéroté|articles numérotés|m', en: 'item numbered|items numbered|item numbered|items numbered|m', es: 'artículo numerado|artículos numerados|artículo numerado|artículos numerados|m', it: 'articolo numerato|articoli numerati|articolo numerato|articoli numerati|m', de: 'Artikel nummeriert|Artikel nummeriert|Artikel nummeriert|Artikel nummeriert|m' },
    cp_numerotes_art: { fr: 'article numéroté|articles numérotés|article numéroté|articles numérotés|m', en: 'item numbered|items numbered|item numbered|items numbered|m', es: 'artículo numerado|artículos numerados|artículo numerado|artículos numerados|m', it: 'articolo numerato|articoli numerati|articolo numerato|articoli numerati|m', de: 'Artikel nummeriert|Artikel nummeriert|Artikel nummeriert|Artikel nummeriert|m' },
    // ══ 5.599 (`retourrassurant`, 11 déc.) — LE RETOUR D'UNE ACTION : ce qui n'a pas marché · l'état RÉEL d'après · le geste ;
    //    réussi et en cours. Les codes viennent du fond (<retour-action-regle>) ; recopiés dans l'app (src/retourAction/textes.gen.js).
    rt_a_republier: { fr: "La republication n’a pas abouti.", en: "The relist didn’t go through.", es: "La republicación no se completó.", it: "La ripubblicazione non è riuscita.", de: "Das erneute Einstellen hat nicht geklappt." },
    rt_a_prix: { fr: "Le prix n’a pas été changé.", en: "The price wasn’t changed.", es: "El precio no se cambió.", it: "Il prezzo non è stato cambiato.", de: "Der Preis wurde nicht geändert." },
    rt_a_masquer: { fr: "L’annonce n’a pas été masquée.", en: "The listing wasn’t hidden.", es: "El anuncio no se ocultó.", it: "L’annuncio non è stato nascosto.", de: "Die Anzeige wurde nicht ausgeblendet." },
    rt_a_afficher: { fr: "L’annonce n’a pas été remise en vente.", en: "The listing wasn’t put back on sale.", es: "El anuncio no volvió a la venta.", it: "L’annuncio non è tornato in vendita.", de: "Die Anzeige ist nicht wieder im Verkauf." },
    rt_a_favoris: { fr: "L’envoi aux favoris s’est arrêté.", en: "Sending to favourites stopped.", es: "El envío a favoritos se detuvo.", it: "L’invio ai preferiti si è fermato.", de: "Das Senden an Favoriten wurde gestoppt." },
    rt_a_offre: { fr: "Ta réponse à l’offre n’est pas partie.", en: "Your reply to the offer wasn’t sent.", es: "Tu respuesta a la oferta no se envió.", it: "La tua risposta all’offerta non è partita.", de: "Deine Antwort auf das Angebot wurde nicht gesendet." },
    rt_a_message: { fr: "Ton message n’est pas parti.", en: "Your message wasn’t sent.", es: "Tu mensaje no se envió.", it: "Il tuo messaggio non è partito.", de: "Deine Nachricht wurde nicht gesendet." },
    rt_a_publier: { fr: "La publication n’a pas abouti.", en: "Publishing didn’t go through.", es: "La publicación no se completó.", it: "La pubblicazione non è riuscita.", de: "Das Veröffentlichen hat nicht geklappt." },
    rt_a_retirer: { fr: "Le retrait n’a pas abouti.", en: "Removing didn’t go through.", es: "La retirada no se completó.", it: "Il ritiro non è riuscito.", de: "Das Entfernen hat nicht geklappt." },
    rt_a_bordereau: { fr: "Le bordereau n’a pas pu s’ouvrir.", en: "The label couldn’t open.", es: "La etiqueta no se pudo abrir.", it: "L’etichetta non si è aperta.", de: "Das Etikett ließ sich nicht öffnen." },
    rt_a_lecture: { fr: "La lecture n’a pas abouti.", en: "Reading didn’t go through.", es: "La lectura no se completó.", it: "La lettura non è riuscita.", de: "Das Lesen hat nicht geklappt." },
    rt_c_session: { fr: "Reconnecte l’extension à VRM.", en: "Reconnect the extension to VRM.", es: "Vuelve a conectar la extensión a VRM.", it: "Ricollega l’estensione a VRM.", de: "Verbinde die Erweiterung neu mit VRM." },
    rt_c_onglet: { fr: "L’onglet du site est fermé.", en: "The site’s tab is closed.", es: "La pestaña del sitio está cerrada.", it: "La scheda del sito è chiusa.", de: "Der Tab der Seite ist geschlossen." },
    rt_c_compte: { fr: "Un autre compte est ouvert.", en: "Another account is open.", es: "Hay otra cuenta abierta.", it: "È aperto un altro account.", de: "Ein anderes Konto ist geöffnet." },
    rt_c_plafond: { fr: "Limite de l’heure atteinte.", en: "Hourly limit reached.", es: "Límite de la hora alcanzado.", it: "Limite orario raggiunto.", de: "Stundenlimit erreicht." },
    rt_c_pause: { fr: "Le site demande de ralentir.", en: "The site asks to slow down.", es: "El sitio pide ir más despacio.", it: "Il sito chiede di rallentare.", de: "Die Seite bittet, langsamer zu machen." },
    rt_c_captcha: { fr: "Le site demande une vérification.", en: "The site asks for a check.", es: "El sitio pide una verificación.", it: "Il sito chiede una verifica.", de: "Die Seite verlangt eine Prüfung." },
    rt_c_arret: { fr: "Tu as tout arrêté.", en: "You stopped everything.", es: "Lo detuviste todo.", it: "Hai fermato tutto.", de: "Du hast alles gestoppt." },
    rt_c_version: { fr: "L’extension n’est pas à jour.", en: "The extension isn’t up to date.", es: "La extensión no está actualizada.", it: "L’estensione non è aggiornata.", de: "Die Erweiterung ist nicht aktuell." },
    rt_c_reseau: { fr: "Le site n’a pas répondu.", en: "The site didn’t answer.", es: "El sitio no respondió.", it: "Il sito non ha risposto.", de: "Die Seite hat nicht geantwortet." },
    rt_c_refus: { fr: "Le site a refusé.", en: "The site refused.", es: "El sitio lo rechazó.", it: "Il sito ha rifiutato.", de: "Die Seite hat abgelehnt." },
    rt_c_appris: { fr: "Fais ce geste une fois à la main.", en: "Do it once by hand first.", es: "Hazlo una vez a mano.", it: "Fallo una volta a mano.", de: "Mach es einmal von Hand." },
    rt_intact_enligne: { fr: "Ton annonce est toujours en ligne. Rien n’a changé.", en: "Your listing is still live. Nothing changed.", es: "Tu anuncio sigue publicado. No ha cambiado nada.", it: "Il tuo annuncio è ancora online. Non è cambiato nulla.", de: "Deine Anzeige ist weiter online. Nichts hat sich geändert." },
    rt_intact_rien: { fr: "Rien n’est parti. Rien n’a changé.", en: "Nothing was sent. Nothing changed.", es: "No se envió nada. No ha cambiado nada.", it: "Non è partito nulla. Non è cambiato nulla.", de: "Nichts wurde gesendet. Nichts hat sich geändert." },
    rt_intact_prix: { fr: "Ton prix n’a pas changé : {prix}.", en: "Your price hasn’t changed: {prix}.", es: "Tu precio no ha cambiado: {prix}.", it: "Il tuo prezzo non è cambiato: {prix}.", de: "Dein Preis ist unverändert: {prix}." },
    rt_change_prix: { fr: "Le prix affiché est {prix}.", en: "The price shown is {prix}.", es: "El precio mostrado es {prix}.", it: "Il prezzo mostrato è {prix}.", de: "Der angezeigte Preis ist {prix}." },
    rt_intact_visible: { fr: "Ton annonce est toujours visible.", en: "Your listing is still visible.", es: "Tu anuncio sigue visible.", it: "Il tuo annuncio è ancora visibile.", de: "Deine Anzeige ist weiter sichtbar." },
    rt_intact_masquee: { fr: "Ton annonce est toujours masquée.", en: "Your listing is still hidden.", es: "Tu anuncio sigue oculto.", it: "Il tuo annuncio è ancora nascosto.", de: "Deine Anzeige ist weiter ausgeblendet." },
    rt_change_masquee: { fr: "Ton annonce est masquée.", en: "Your listing is hidden.", es: "Tu anuncio está oculto.", it: "Il tuo annuncio è nascosto.", de: "Deine Anzeige ist ausgeblendet." },
    rt_change_visible: { fr: "Ton annonce est visible.", en: "Your listing is visible.", es: "Tu anuncio está visible.", it: "Il tuo annuncio è visibile.", de: "Deine Anzeige ist sichtbar." },
    rt_intact_favoris: { fr: "Aucun message n’est parti. Tes {m} favoris restent cochés.", en: "No message was sent. Your {m} favourites stay ticked.", es: "No se envió ningún mensaje. Tus {m} favoritos siguen marcados.", it: "Nessun messaggio è partito. I tuoi {m} preferiti restano selezionati.", de: "Keine Nachricht wurde gesendet. Deine {m} Favoriten bleiben markiert." },
    rt_intact_aucun: { fr: "Aucun message n’est parti.", en: "No message was sent.", es: "No se envió ningún mensaje.", it: "Nessun messaggio è partito.", de: "Keine Nachricht wurde gesendet." },
    rt_change_favoris: { fr: "{n} envoyés, {m} restent cochés.", en: "{n} sent, {m} stay ticked.", es: "{n} enviados, {m} siguen marcados.", it: "{n} inviati, {m} restano selezionati.", de: "{n} gesendet, {m} bleiben markiert." },
    rt_change_favoris_tous: { fr: "{n} envoyés. Rien d’autre n’est parti.", en: "{n} sent. Nothing else went out.", es: "{n} enviados. No salió nada más.", it: "{n} inviati. Nient’altro è partito.", de: "{n} gesendet. Sonst ging nichts raus." },
    rt_inconnu_messages: { fr: "Certains envois ne sont pas sûrs. Ouvre ta messagerie pour regarder.", en: "Some sends aren’t certain. Open your inbox to check.", es: "Algunos envíos no son seguros. Abre tus mensajes para mirar.", it: "Alcuni invii non sono certi. Apri i messaggi per controllare.", de: "Einige Sendungen sind unsicher. Öffne dein Postfach und schau nach." },
    rt_captcha_file: { fr: "{n} envoyés, {m} restent en file. Rien n’est perdu.", en: "{n} sent, {m} still queued. Nothing is lost.", es: "{n} enviados, {m} siguen en cola. No se pierde nada.", it: "{n} inviati, {m} ancora in coda. Non si perde nulla.", de: "{n} gesendet, {m} noch in der Warteschlange. Nichts geht verloren." },
    rt_intact_offre: { fr: "L’offre attend toujours ta réponse.", en: "The offer is still waiting for your reply.", es: "La oferta sigue esperando tu respuesta.", it: "L’offerta aspetta ancora la tua risposta.", de: "Das Angebot wartet weiter auf deine Antwort." },
    rt_change_offre: { fr: "L’offre n’attend plus : regarde la conversation.", en: "The offer isn’t waiting anymore: check the chat.", es: "La oferta ya no espera: mira la conversación.", it: "L’offerta non è più in attesa: guarda la conversazione.", de: "Das Angebot wartet nicht mehr: sieh dir den Chat an." },
    rt_intact_message: { fr: "Rien n’est parti dans la conversation.", en: "Nothing was sent in the chat.", es: "No se envió nada en la conversación.", it: "Non è partito nulla nella conversazione.", de: "Im Chat wurde nichts gesendet." },
    rt_intact_publier: { fr: "Rien n’a été publié.", en: "Nothing was published.", es: "No se publicó nada.", it: "Non è stato pubblicato nulla.", de: "Es wurde nichts veröffentlicht." },
    rt_change_publier_brouillon: { fr: "Rien n’est en ligne. Le brouillon est gardé.", en: "Nothing is live. The draft is kept.", es: "No hay nada publicado. El borrador se guarda.", it: "Non c’è nulla online. La bozza è conservata.", de: "Nichts ist online. Der Entwurf bleibt gespeichert." },
    rt_change_retirer: { fr: "Retirée de {ok}. Toujours en ligne sur {ko}.", en: "Removed from {ok}. Still live on {ko}.", es: "Retirado de {ok}. Sigue publicado en {ko}.", it: "Ritirato da {ok}. Ancora online su {ko}.", de: "Von {ok} entfernt. Weiter online auf {ko}." },
    rt_intact_enligne_sites: { fr: "Toujours en ligne sur {ko}. Rien n’a changé.", en: "Still live on {ko}. Nothing changed.", es: "Sigue publicado en {ko}. No ha cambiado nada.", it: "Ancora online su {ko}. Non è cambiato nulla.", de: "Weiter online auf {ko}. Nichts hat sich geändert." },
    rt_intact_vente: { fr: "Ta vente n’a pas bougé.", en: "Your sale hasn’t changed.", es: "Tu venta no ha cambiado.", it: "La tua vendita non è cambiata.", de: "Dein Verkauf ist unverändert." },
    rt_intact_lecture: { fr: "Rien n’a été modifié.", en: "Nothing was changed.", es: "No se modificó nada.", it: "Non è stato modificato nulla.", de: "Es wurde nichts geändert." },
    rt_intact_reprise: { fr: "Rien n’est perdu, ça reprend à {heure}.", en: "Nothing is lost, it resumes at {heure}.", es: "No se pierde nada, sigue a las {heure}.", it: "Non si perde nulla, riprende alle {heure}.", de: "Nichts geht verloren, es geht um {heure} weiter." },
    rt_change_brouillon: { fr: "L’ancienne annonce est toujours en ligne. Le brouillon est gardé.", en: "The old listing is still live. The draft is kept.", es: "El anuncio antiguo sigue publicado. El borrador se guarda.", it: "Il vecchio annuncio è ancora online. La bozza è conservata.", de: "Die alte Anzeige ist weiter online. Der Entwurf bleibt gespeichert." },
    rt_change_supprimee: { fr: "L’ancienne est supprimée, la nouvelle est en brouillon : touche Reprendre pour la mettre en ligne.", en: "The old one is deleted, the new one is a draft: tap Resume to put it live.", es: "El antiguo está borrado, el nuevo es un borrador: toca Reanudar para publicarlo.", it: "Il vecchio è eliminato, il nuovo è in bozza: tocca Riprendi per metterlo online.", de: "Die alte ist gelöscht, die neue ist ein Entwurf: tippe auf Fortsetzen, um sie online zu stellen." },
    rt_change_enligne: { fr: "La nouvelle annonce est en ligne.", en: "The new listing is live.", es: "El nuevo anuncio está publicado.", it: "Il nuovo annuncio è online.", de: "Die neue Anzeige ist online." },
    rt_inconnu: { fr: "Je n’ai pas pu vérifier. Ouvre ton dressing pour regarder.", en: "I couldn’t check. Open your wardrobe to look.", es: "No pude comprobarlo. Abre tu armario para mirar.", it: "Non ho potuto controllare. Apri il tuo guardaroba per guardare.", de: "Ich konnte es nicht prüfen. Öffne deinen Kleiderschrank und schau nach." },
    rt_inconnu_site: { fr: "Je n’ai pas pu vérifier. Ouvre {site} pour regarder.", en: "I couldn’t check. Open {site} to look.", es: "No pude comprobarlo. Abre {site} para mirar.", it: "Non ho potuto controllare. Apri {site} per guardare.", de: "Ich konnte es nicht prüfen. Öffne {site} und schau nach." },
    rt_ok_republier: { fr: "Republiée · en ligne à {heure}", en: "Relisted · live at {heure}", es: "Republicado · publicado a las {heure}", it: "Ripubblicato · online alle {heure}", de: "Neu eingestellt · online um {heure}" },
    rt_ok_republier_n: { fr: "{n} annonces republiées · {heure}", en: "{n} listings relisted · {heure}", es: "{n} anuncios republicados · {heure}", it: "{n} annunci ripubblicati · {heure}", de: "{n} Anzeigen neu eingestellt · {heure}" },
    rt_ok_republier_sans: { fr: "Republication faite", en: "Relisting done", es: "Republicación hecha", it: "Ripubblicazione fatta", de: "Neu-Einstellen erledigt" },
    rt_ok_prix: { fr: "Prix passé à {prix}", en: "Price now {prix}", es: "Precio ahora {prix}", it: "Prezzo ora {prix}", de: "Preis jetzt {prix}" },
    rt_ok_prix_sans: { fr: "Prix changé", en: "Price changed", es: "Precio cambiado", it: "Prezzo cambiato", de: "Preis geändert" },
    rt_ok_masquer: { fr: "Annonce masquée", en: "Listing hidden", es: "Anuncio oculto", it: "Annuncio nascosto", de: "Anzeige ausgeblendet" },
    rt_ok_afficher: { fr: "Annonce remise en vente", en: "Listing back on sale", es: "Anuncio de nuevo a la venta", it: "Annuncio di nuovo in vendita", de: "Anzeige wieder im Verkauf" },
    rt_ok_favoris: { fr: "{n} messages envoyés", en: "{n} messages sent", es: "{n} mensajes enviados", it: "{n} messaggi inviati", de: "{n} Nachrichten gesendet" },
    rt_ok_favoris_sautes: { fr: "{n} envoyés, {s} sautés", en: "{n} sent, {s} skipped", es: "{n} enviados, {s} omitidos", it: "{n} inviati, {s} saltati", de: "{n} gesendet, {s} übersprungen" },
    rt_ok_favoris_reste: { fr: "{n} envoyés · {m} restent pour {heure}", en: "{n} sent · {m} left for {heure}", es: "{n} enviados · {m} quedan para las {heure}", it: "{n} inviati · {m} restano per le {heure}", de: "{n} gesendet · {m} bleiben für {heure}" },
    rt_ok_offre: { fr: "Réponse à l’offre envoyée", en: "Offer reply sent", es: "Respuesta a la oferta enviada", it: "Risposta all’offerta inviata", de: "Antwort auf das Angebot gesendet" },
    rt_ok_message: { fr: "Message envoyé", en: "Message sent", es: "Mensaje enviado", it: "Messaggio inviato", de: "Nachricht gesendet" },
    rt_ok_publier: { fr: "Publiée sur {site}", en: "Published on {site}", es: "Publicado en {site}", it: "Pubblicato su {site}", de: "Veröffentlicht auf {site}" },
    rt_ok_retirer: { fr: "Retirée", en: "Removed", es: "Retirado", it: "Ritirato", de: "Entfernt" },
    rt_ok_bordereau: { fr: "Bordereau prêt", en: "Label ready", es: "Etiqueta lista", it: "Etichetta pronta", de: "Etikett bereit" },
    rt_ok_lecture: { fr: "Lu", en: "Read", es: "Leído", it: "Letto", de: "Gelesen" },
    rt_cours_etape: { fr: "Republication · étape {k} sur 4 : {etape}", en: "Relisting · step {k} of 4: {etape}", es: "Republicando · paso {k} de 4: {etape}", it: "Ripubblicazione · passo {k} di 4: {etape}", de: "Neu einstellen · Schritt {k} von 4: {etape}" },
    rt_cours_n: { fr: "{n} sur {total}", en: "{n} of {total}", es: "{n} de {total}", it: "{n} di {total}", de: "{n} von {total}" },
    rt_e_coffre: { fr: "sauvegardée", en: "saved", es: "guardado", it: "salvato", de: "gesichert" },
    rt_e_brouillon: { fr: "brouillon créé", en: "draft created", es: "borrador creado", it: "bozza creata", de: "Entwurf erstellt" },
    rt_e_supprimee: { fr: "ancienne supprimée", en: "old one deleted", es: "antiguo borrado", it: "vecchio eliminato", de: "alte gelöscht" },
    rt_e_enligne: { fr: "en ligne", en: "live", es: "publicado", it: "online", de: "online" },
    rt_g_reessayer: { fr: "Réessayer", en: "Try again", es: "Reintentar", it: "Riprova", de: "Erneut versuchen" },
    rt_g_reprendre: { fr: "Reprendre", en: "Resume", es: "Reanudar", it: "Riprendi", de: "Fortsetzen" },
    rt_g_ouvrir: { fr: "Ouvrir {site}", en: "Open {site}", es: "Abrir {site}", it: "Apri {site}", de: "{site} öffnen" },
    rt_g_connecter: { fr: "Me connecter", en: "Sign in", es: "Conectarme", it: "Accedi", de: "Anmelden" },
    rt_g_fermer: { fr: "Fermer", en: "Close", es: "Cerrar", it: "Chiudi", de: "Schließen" },
    // (11 déc., « juste le robot qui parle ») plusieurs retours : UNE bulle qui dit le compte et se déplie, jamais une pile.
    rt_n_retours: { fr: "{n} retours", en: "{n} updates", es: "{n} avisos", it: "{n} avvisi", de: "{n} Meldungen" },
    rt_robot: { fr: "Le robot VRM", en: "The VRM robot", es: "El robot de VRM", it: "Il robot VRM", de: "Der VRM-Roboter" },
    // 5.746 (21 déc., `offresplan`) : SON offre et ce qui lui reste, dans le panneau.
    of_titre: { fr: "Ton offre", en: "Your plan", es: "Tu plan", it: "Il tuo piano", de: "Dein Tarif" },
    up_b_repub: { fr: "Republications sans limite", en: "Unlimited relists", es: "Republicaciones sin límite", it: "Ripubblicazioni illimitate", de: "Unbegrenzt neu einstellen" },
    up_b_fav: { fr: "Messages aux favoris sans limite", en: "Unlimited messages to favourites", es: "Mensajes a favoritos sin límite", it: "Messaggi ai preferiti illimitati", de: "Unbegrenzt Nachrichten an Favoriten" },
    up_b_offres: { fr: "Offres acceptées sans limite", en: "Unlimited accepted offers", es: "Ofertas aceptadas sin límite", it: "Offerte accettate illimitate", de: "Unbegrenzt angenommene Angebote" },
    up_b_comptes5: { fr: "5 comptes Vinted", en: "5 Vinted accounts", es: "5 cuentas de Vinted", it: "5 account Vinted", de: "5 Vinted-Konten" },
    up_b_kops: { fr: "Kops : tes achats reliés", en: "Kops: your purchases linked", es: "Kops: tus compras vinculadas", it: "Kops: i tuoi acquisti collegati", de: "Kops: deine Käufe verknüpft" },
    up_b_num: { fr: "N° VRM sur tes annonces", en: "VRM numbers on your listings", es: "N.º VRM en tus anuncios", it: "N° VRM sui tuoi annunci", de: "VRM-Nr. auf deinen Anzeigen" },
    up_b_compta: { fr: "Compta et CA à déclarer", en: "Accounts and turnover to declare", es: "Contabilidad e ingresos a declarar", it: "Contabilità e fatturato da dichiarare", de: "Buchhaltung und zu meldender Umsatz" },
    up_b_illimite: { fr: "Comptes illimités", en: "Unlimited accounts", es: "Cuentas ilimitadas", it: "Account illimitati", de: "Unbegrenzte Konten" },
    up_voir: { fr: "Voir les offres", en: "See plans", es: "Ver planes", it: "Vedi i piani", de: "Tarife ansehen" },
    up_avec: { fr: "Avec {nom}", en: "With {nom}", es: "Con {nom}", it: "Con {nom}", de: "Mit {nom}" },
    up_fermer: { fr: "Fermer", en: "Close", es: "Cerrar", it: "Chiudi", de: "Schließen" },
    of_m_republication: { fr: "Republications ce mois", en: "Relists this month", es: "Republicaciones este mes", it: "Ripubblicazioni questo mese", de: "Neu einstellen diesen Monat" },
    of_m_favori: { fr: "Messages aux favoris ce mois", en: "Messages to favourites this month", es: "Mensajes a favoritos este mes", it: "Messaggi ai preferiti questo mese", de: "Nachrichten an Favoriten diesen Monat" },
    of_m_offre: { fr: "Offres auto aujourd’hui", en: "Auto offers today", es: "Ofertas auto hoy", it: "Offerte auto oggi", de: "Auto-Angebote heute" },
    of_m_comptes: { fr: "Comptes Vinted", en: "Vinted accounts", es: "Cuentas de Vinted", it: "Account Vinted", de: "Vinted-Konten" },
    of_q_republication: { fr: "{n} restantes sur {max}", en: "{n} of {max} left", es: "{n} de {max} restantes", it: "{n} su {max} rimaste", de: "{n} von {max} übrig" },
    of_q_republication_1: { fr: "1 restante sur {max}", en: "1 of {max} left", es: "1 de {max} restante", it: "1 su {max} rimasta", de: "1 von {max} übrig" },
    of_q_favori: { fr: "{n} restants sur {max}", en: "{n} of {max} left", es: "{n} de {max} restantes", it: "{n} su {max} rimasti", de: "{n} von {max} übrig" },
    of_q_favori_1: { fr: "1 restant sur {max}", en: "1 of {max} left", es: "1 de {max} restante", it: "1 su {max} rimasto", de: "1 von {max} übrig" },
    of_q_offre: { fr: "{n} restantes sur {max}", en: "{n} of {max} left", es: "{n} de {max} restantes", it: "{n} su {max} rimaste", de: "{n} von {max} übrig" },
    of_q_offre_1: { fr: "1 restante sur {max}", en: "1 of {max} left", es: "1 de {max} restante", it: "1 su {max} rimasta", de: "1 von {max} übrig" },
    of_q_comptes: { fr: "{n} utilisés sur {max}", en: "{n} of {max} in use", es: "{n} de {max} en uso", it: "{n} su {max} in uso", de: "{n} von {max} genutzt" },
    of_q_comptes_1: { fr: "1 utilisé sur {max}", en: "1 of {max} in use", es: "1 de {max} en uso", it: "1 su {max} in uso", de: "1 von {max} genutzt" },
    of_gratuit: { fr: "Gratuit", en: "Free", es: "Gratis", it: "Gratis", de: "Kostenlos" },
    of_extension: { fr: "Starter", en: "Starter", es: "Starter", it: "Starter", de: "Starter" },
    // (26 déc.) L'Accueil du grand panneau (vrm-accueil.js, `page`)
    mz_offres: { fr: "Offres reçues", en: "Offers received", es: "Ofertas recibidas", it: "Offerte ricevute", de: "Erhaltene Angebote" },
    mz_retirer: { fr: "Colis à retirer", en: "Parcels to collect", es: "Paquetes por recoger", it: "Pacchi da ritirare", de: "Pakete abzuholen" },
    mz_periode: { fr: "Période", en: "Period", es: "Período", it: "Periodo", de: "Zeitraum" },
    mz_jours: { fr: "{n} jours", en: "{n} days", es: "{n} días", it: "{n} giorni", de: "{n} Tage" },
    mz_au_moins: { fr: "au moins {n}", en: "at least {n}", es: "al menos {n}", it: "almeno {n}", de: "mindestens {n}" },
    mz_ventes_n: { fr: "ventes", en: "sales", es: "ventas", it: "vendite", de: "Verkäufe" },
    mz_ventes_1: { fr: "vente", en: "sale", es: "venta", it: "vendita", de: "Verkauf" },
    mz_pas_lu: { fr: "pas encore lu", en: "not read yet", es: "aún no leído", it: "non ancora letto", de: "noch nicht gelesen" },
    mz_t_ventes: { fr: "Ventes", en: "Sales", es: "Ventas", it: "Vendite", de: "Verkäufe" },
    mz_t_afaire: { fr: "À faire maintenant", en: "To do now", es: "Por hacer ahora", it: "Da fare adesso", de: "Jetzt zu tun" },
    mz_t_dernieres: { fr: "Dernières ventes", en: "Latest sales", es: "Últimas ventas", it: "Ultime vendite", de: "Letzte Verkäufe" },
    mz_t_activite: { fr: "Activité du compte", en: "Account activity", es: "Actividad de la cuenta", it: "Attività dell’account", de: "Kontoaktivität" },
    mz_t_autos: { fr: "Automatisations", en: "Automations", es: "Automatizaciones", it: "Automazioni", de: "Automatisierungen" },
    mz_t_lus: { fr: "Lu par l’extension", en: "Read by the extension", es: "Leído por la extensión", it: "Letto dall’estensione", de: "Von der Erweiterung gelesen" },
    mz_toutes: { fr: "Toutes", en: "All", es: "Todas", it: "Tutte", de: "Alle" },
    mz_regler: { fr: "Régler", en: "Set up", es: "Ajustar", it: "Regola", de: "Einstellen" },
    mz_voir: { fr: "Voir", en: "View", es: "Ver", it: "Vedi", de: "Ansehen" },
    mz_imprimer: { fr: "Imprimer", en: "Print", es: "Imprimir", it: "Stampa", de: "Drucken" },
    mz_f_imprimer: { fr: "{n} bordereaux prêts", en: "{n} labels ready", es: "{n} etiquetas listas", it: "{n} etichette pronte", de: "{n} Etiketten bereit" },
    mz_f_imprimer_1: { fr: "1 bordereau prêt", en: "1 label ready", es: "1 etiqueta lista", it: "1 etichetta pronta", de: "1 Etikett bereit" },
    mz_f_bordereau: { fr: "{n} ventes sans bordereau", en: "{n} sales without a label", es: "{n} ventas sin etiqueta", it: "{n} vendite senza etichetta", de: "{n} Verkäufe ohne Etikett" },
    mz_f_bordereau_1: { fr: "1 vente sans bordereau", en: "1 sale without a label", es: "1 venta sin etiqueta", it: "1 vendita senza etichetta", de: "1 Verkauf ohne Etikett" },
    mz_f_arretes: { fr: "{n} arrêtés par un message", en: "{n} stopped by a message", es: "{n} detenidas por un mensaje", it: "{n} fermate da un messaggio", de: "{n} durch eine Nachricht gestoppt" },
    mz_f_arrete: { fr: "1 arrêté par un message", en: "1 stopped by a message", es: "1 detenida por un mensaje", it: "1 fermata da un messaggio", de: "1 durch eine Nachricht gestoppt" },
    mz_f_auto_oui: { fr: "Génération automatique allumée", en: "Automatic creation on", es: "Generación automática activada", it: "Generazione automatica attiva", de: "Automatische Erstellung an" },
    mz_f_auto_non: { fr: "Génération automatique éteinte", en: "Automatic creation off", es: "Generación automática desactivada", it: "Generazione automatica spenta", de: "Automatische Erstellung aus" },
    mz_f_offres: { fr: "{n} offres à trancher", en: "{n} offers to answer", es: "{n} ofertas por responder", it: "{n} offerte da valutare", de: "{n} Angebote offen" },
    mz_f_offre: { fr: "1 offre à trancher", en: "1 offer to answer", es: "1 oferta por responder", it: "1 offerta da valutare", de: "1 Angebot offen" },
    mz_f_messages: { fr: "{n} messages non lus", en: "{n} unread messages", es: "{n} mensajes sin leer", it: "{n} messaggi non letti", de: "{n} ungelesene Nachrichten" },
    mz_f_message: { fr: "1 message non lu", en: "1 unread message", es: "1 mensaje sin leer", it: "1 messaggio non letto", de: "1 ungelesene Nachricht" },
    mz_f_retirer: { fr: "{n} colis à retirer", en: "{n} parcels to collect", es: "{n} paquetes por recoger", it: "{n} pacchi da ritirare", de: "{n} Pakete abzuholen" },
    mz_f_retirer_1: { fr: "1 colis à retirer", en: "1 parcel to collect", es: "1 paquete por recoger", it: "1 pacco da ritirare", de: "1 Paket abzuholen" },
    mz_f_rappel: { fr: "C’est le jour d’envoyer", en: "Time to ship", es: "Hoy toca enviar", it: "È il giorno di spedire", de: "Heute versenden" },
    mz_rien_a_faire: { fr: "Rien à faire pour l’instant", en: "Nothing to do for now", es: "Nada por hacer por ahora", it: "Niente da fare per ora", de: "Im Moment nichts zu tun" },
    mz_aucune_vente: { fr: "Aucune vente lue", en: "No sale read", es: "Ninguna venta leída", it: "Nessuna vendita letta", de: "Kein Verkauf gelesen" },
    mz_benefice: { fr: "Bénéfice, 30 jours", en: "Profit, 30 days", es: "Beneficio, 30 días", it: "Utile, 30 giorni", de: "Gewinn, 30 Tage" },
    mz_benefice_sur: { fr: "Avant cotisations, {n} ventes sur {m} avec prix d’achat", en: "Before contributions, {n} of {m} sales with a cost price", es: "Antes de cotizaciones, {n} de {m} ventas con precio de compra", it: "Prima dei contributi, {n} vendite su {m} con prezzo d’acquisto", de: "Vor Abgaben, {n} von {m} Verkäufen mit Einkaufspreis" },
    mz_stock: { fr: "Stock et numéros", en: "Stock and numbers", es: "Stock y números", it: "Magazzino e numeri", de: "Bestand und Nummern" },
    mz_stock_sous: { fr: "numérotés sur {m} en vente", en: "numbered out of {m} for sale", es: "numerados de {m} en venta", it: "numerati su {m} in vendita", de: "nummeriert von {m} im Verkauf" },
    mz_stock_cout: { fr: "achetés {v} ({n} prix connus)", en: "bought for {v} ({n} known prices)", es: "comprados por {v} ({n} precios conocidos)", it: "acquistati {v} ({n} prezzi noti)", de: "für {v} gekauft ({n} bekannte Preise)" },
    mz_achats: { fr: "Achats en route", en: "Purchases on the way", es: "Compras en camino", it: "Acquisti in arrivo", de: "Käufe unterwegs" },
    mz_achats_sous: { fr: "{r} à retirer, {k} reliés à Kops", en: "{r} to collect, {k} linked to Kops", es: "{r} por recoger, {k} vinculadas a Kops", it: "{r} da ritirare, {k} collegati a Kops", de: "{r} abzuholen, {k} mit Kops verknüpft" },
    mz_acheteurs: { fr: "Acheteurs récents", en: "Recent buyers", es: "Compradores recientes", it: "Acquirenti recenti", de: "Letzte Käufer" },
    mz_a_heure: { fr: "Actions cette heure", en: "Actions this hour", es: "Acciones esta hora", it: "Azioni in quest’ora", de: "Aktionen in dieser Stunde" },
    mz_a_jour: { fr: "Actions aujourd’hui", en: "Actions today", es: "Acciones hoy", it: "Azioni oggi", de: "Aktionen heute" },
    mz_a_repub: { fr: "Republiées, 7 jours", en: "Reposted, 7 days", es: "Republicados, 7 días", it: "Ripubblicati, 7 giorni", de: "Neu eingestellt, 7 Tage" },
    mz_a_msg: { fr: "Messages, 7 jours", en: "Messages, 7 days", es: "Mensajes, 7 días", it: "Messaggi, 7 giorni", de: "Nachrichten, 7 Tage" },
    mz_allume: { fr: "Allumé", en: "On", es: "Activado", it: "Attivo", de: "An" },
    mz_eteint: { fr: "Éteint", en: "Off", es: "Desactivado", it: "Spento", de: "Aus" },
    mz_avec: { fr: "Avec Pro", en: "With Pro", es: "Con Pro", it: "Con Pro", de: "Mit Pro" },
    mz_o_ia: { fr: "Annonces IA de test ce mois", en: "AI test listings this month", es: "Anuncios IA de prueba este mes", it: "Annunci IA di prova questo mese", de: "KI-Testanzeigen diesen Monat" },
    mz_o_reste: { fr: "{n} restantes sur {m}", en: "{n} left of {m}", es: "{n} restantes de {m}", it: "{n} rimasti su {m}", de: "{n} von {m} übrig" },
    mz_o_parrain: { fr: "Parrainage", en: "Referrals", es: "Referidos", it: "Inviti", de: "Empfehlungen" },
    mz_nouvelles: { fr: "{n} nouvelles", en: "{n} new", es: "{n} nuevas", it: "{n} nuove", de: "{n} neu" },
    mz_nouvelle: { fr: "1 nouvelle", en: "1 new", es: "1 nueva", it: "1 nuova", de: "1 neu" },
    mz_g_benefice: { fr: "Bénéfice de chaque jour, 30 jours", en: "Profit per day, 30 days", es: "Beneficio de cada día, 30 días", it: "Utile di ogni giorno, 30 giorni", de: "Gewinn pro Tag, 30 Tage" },
    mz_g_age: { fr: "En ligne depuis", en: "Online for", es: "En línea desde", it: "Online da", de: "Online seit" },
    mz_g_7j: { fr: "7 j", en: "7 d", es: "7 d", it: "7 g", de: "7 T" },
    mz_g_30j: { fr: "30 j", en: "30 d", es: "30 d", it: "30 g", de: "30 T" },
    mz_g_60j: { fr: "60 j", en: "60 d", es: "60 d", it: "60 g", de: "60 T" },
    mz_g_plus: { fr: "plus", en: "more", es: "más", it: "oltre", de: "mehr" },
    mz_e_paye: { fr: "Payés", en: "Paid", es: "Pagados", it: "Pagati", de: "Bezahlt" },
    mz_e_expedie: { fr: "En route", en: "On the way", es: "En camino", it: "In viaggio", de: "Unterwegs" },
    mz_e_relais: { fr: "À retirer", en: "To collect", es: "Por recoger", it: "Da ritirare", de: "Abzuholen" },
    mz_b_connecte: { fr: "Relié à VRM", en: "Linked to VRM", es: "Vinculado a VRM", it: "Collegato a VRM", de: "Mit VRM verbunden" },
    mz_b_envoye: { fr: "envoyé à {h}", en: "sent at {h}", es: "enviado a las {h}", it: "inviato alle {h}", de: "gesendet um {h}" },
    mz_connecte: { fr: "Connecte-toi à Vinted", en: "Log in to Vinted", es: "Conéctate a Vinted", it: "Accedi a Vinted", de: "Bei Vinted anmelden" },
    mz_connecte_ici: { fr: "connecté", en: "connected", es: "conectado", it: "connesso", de: "verbunden" },
    mz_gerer: { fr: "Gérer mes comptes", en: "Manage my accounts", es: "Gestionar mis cuentas", it: "Gestisci i miei account", de: "Meine Konten verwalten" },
    mz_ajouter: { fr: "Ajouter un compte", en: "Add an account", es: "Añadir una cuenta", it: "Aggiungi un account", de: "Konto hinzufügen" },
    mz_ajouter_dit: { fr: "Connecte-toi à l’autre compte sur Vinted", en: "Log in to the other account on Vinted", es: "Conéctate a la otra cuenta en Vinted", it: "Accedi all’altro account su Vinted", de: "Melde dich bei Vinted mit dem anderen Konto an" },
    mz_t_offre: { fr: "Ton offre", en: "Your plan", es: "Tu oferta", it: "La tua offerta", de: "Dein Angebot" },
    mz_o_comptes: { fr: "Comptes Vinted", en: "Vinted accounts", es: "Cuentas de Vinted", it: "Account Vinted", de: "Vinted-Konten" },
    mz_o_compris: { fr: "Ventes, bordereaux, messages, favoris, offres et automatisations.", en: "Sales, labels, messages, favourites, offers and automations.", es: "Ventas, etiquetas, mensajes, favoritos, ofertas y automatizaciones.", it: "Vendite, etichette, messaggi, preferiti, offerte e automazioni.", de: "Verkäufe, Etiketten, Nachrichten, Favoriten, Angebote und Automatisierungen." },
    mz_avec_benefice: { fr: "Bénéfice", en: "Profit", es: "Beneficio", it: "Utile", de: "Gewinn" },
    mz_avec_benefice_quoi: { fr: "Ce que chaque vente te rapporte", en: "What each sale earns you", es: "Lo que te deja cada venta", it: "Quanto ti rende ogni vendita", de: "Was jeder Verkauf bringt" },
    mz_o_sans_limite: { fr: "sans limite", en: "no limit", es: "sin límite", it: "senza limiti", de: "ohne Limit" },
    mz_o_ia_pro: { fr: "Annonces IA ce mois", en: "AI listings this month", es: "Anuncios IA este mes", it: "Annunci IA questo mese", de: "KI-Anzeigen diesen Monat" },
    mz_avec_stock: { fr: "Stock et numéros", en: "Stock and numbers", es: "Stock y números", it: "Magazzino e numeri", de: "Bestand und Nummern" },
    mz_avec_stock_quoi: { fr: "Un numéro donné à chaque article", en: "A number for every item", es: "Un número para cada artículo", it: "Un numero per ogni articolo", de: "Eine Nummer für jeden Artikel" },
    mz_avec_achats: { fr: "Achats reliés", en: "Linked purchases", es: "Compras vinculadas", it: "Acquisti collegati", de: "Verknüpfte Käufe" },
    mz_avec_achats_quoi: { fr: "Chaque achat relié à sa vente", en: "Each purchase linked to its sale", es: "Cada compra unida a su venta", it: "Ogni acquisto unito alla vendita", de: "Jeder Kauf mit seinem Verkauf" },
    mz_avec_acheteurs: { fr: "Acheteurs", en: "Buyers", es: "Compradores", it: "Acquirenti", de: "Käufer" },
    mz_avec_acheteurs_quoi: { fr: "Leur historique et leur note", en: "Their history and rating", es: "Su historial y su nota", it: "La loro storia e il voto", de: "Verlauf und Bewertung" },
    mz_avec_voir: { fr: "Voir l’offre", en: "See the plan", es: "Ver la oferta", it: "Vedi l’offerta", de: "Angebot ansehen" },
    et_reglage: { fr: "Ce qui s’écrit sur le bordereau", en: "What is written on the label", es: "Lo que se escribe en la etiqueta", it: "Cosa si scrive sull’etichetta", de: "Was auf dem Etikett steht" },
    of_pro: { fr: "Pro", en: "Pro", es: "Pro", it: "Pro", de: "Pro" },
    of_illimite: { fr: "Elite", en: "Elite", es: "Elite", it: "Elite", de: "Elite" },
    // 5.800 (`voircommeext`) : « Voir comme » dans le panneau, propriétaire seul (le serveur décide).
    vc8_titre: { fr: "Voir comme un client", en: "View as a customer", es: "Ver como un cliente", it: "Vedi come un cliente", de: "Als Kunde ansehen" },
    vc8_note: { fr: "Ce que voit un client, sans rien changer.", en: "What a customer sees, nothing changed.", es: "Lo que ve un cliente, sin cambiar nada.", it: "Ciò che vede un cliente, senza cambiare nulla.", de: "Was ein Kunde sieht, ohne Änderung." },
    vc8_moi: { fr: "Mon compte", en: "My account", es: "Mi cuenta", it: "Il mio account", de: "Mein Konto" },
    vc8_applique: { fr: "Vue appliquée par le serveur.", en: "View applied by the server.", es: "Vista aplicada por el servidor.", it: "Vista applicata dal server.", de: "Ansicht vom Server angewendet." },
    vc8_pas_applique: { fr: "Le serveur n’applique pas encore cette vue.", en: "The server does not apply this view yet.", es: "El servidor aún no aplica esta vista.", it: "Il server non applica ancora questa vista.", de: "Der Server wendet diese Ansicht noch nicht an." },
    vc8_bande: { fr: "Vue : client {nom}", en: "View: {nom} customer", es: "Vista: cliente {nom}", it: "Vista: cliente {nom}", de: "Ansicht: Kunde {nom}" },
    vc8_revenir: { fr: "Revenir à mon compte", en: "Back to my account", es: "Volver a mi cuenta", it: "Torna al mio account", de: "Zurück zu meinem Konto" },
    vc8_reserve: { fr: "Réservé au propriétaire de VRM.", en: "Reserved for the VRM owner.", es: "Reservado al propietario de VRM.", it: "Riservato al proprietario di VRM.", de: "Nur für den VRM-Inhaber." },
    vc8_pas_su: { fr: "VRM n’a pas répondu. Réessaie dans une minute.", en: "VRM did not answer. Try again in a minute.", es: "VRM no respondió. Inténtalo en un minuto.", it: "VRM non ha risposto. Riprova tra un minuto.", de: "VRM hat nicht geantwortet. Versuche es in einer Minute erneut." },
    vc8_pourquoi: { fr: "Le serveur traite ton compte comme un client de cette offre : mêmes portes, mêmes limites, rien n’est payé ni écrit. La vue s’arrête seule après 2 h.", en: "The server treats your account as a customer of this plan: same gates, same limits, nothing is paid or written. The view stops by itself after 2 h.", es: "El servidor trata tu cuenta como un cliente de esta oferta: mismas puertas, mismos límites, nada se paga ni se escribe. La vista se detiene sola tras 2 h.", it: "Il server tratta il tuo account come un cliente di questa offerta: stesse porte, stessi limiti, nulla viene pagato o scritto. La vista si ferma da sola dopo 2 h.", de: "Der Server behandelt dein Konto wie einen Kunden dieses Angebots: gleiche Sperren, gleiche Grenzen, nichts wird bezahlt oder geschrieben. Die Ansicht endet nach 2 Std. von selbst." },
    // (23 déc.) Les offres et le paiement dans le panneau (vrm-badge.js <offres-feuille-dessin>).
    // (23 déc., ext-autonome) Les places des comptes Vinted dans la feuille des offres — textes REPRIS de l’app (src/i18n/langues/*/premierLancement.js, pl.places.*).
    pl_groupe: { fr: "Comptes qui ont une place", en: "Accounts holding a place", es: "Cuentas con plaza", it: "Account con un posto", de: "Konten mit Platz" },
    pl_liberer: { fr: "Libérer cette place", en: "Free this place", es: "Liberar esta plaza", it: "Libera questo posto", de: "Diesen Platz freigeben" },
    pl_liberer_court: { fr: "Libérer", en: "Free", es: "Liberar", it: "Libera", de: "Freigeben" },
    pl_compte: { fr: "Compte {id}", en: "Account {id}", es: "Cuenta {id}", it: "Account {id}", de: "Konto {id}" },
    pl_gelee: { fr: "Place libre", en: "Free place", es: "Plaza libre", it: "Posto libero", de: "Freier Platz" },
    pl_gelee_le: { fr: "Le {date}", en: "On {date}", es: "El {date}", it: "Il {date}", de: "Am {date}" },
    pl_passu: { fr: "Pas pu lire les places", en: "Couldn’t read the places", es: "No se pudieron leer las plazas", it: "Impossibile leggere i posti", de: "Plätze nicht lesbar" },
    pl_regle: { fr: "Une place libérée resservira à un autre compte 7 jours plus tard.", en: "A released place serves another account 7 days later.", es: "Una plaza liberada sirve a otra cuenta 7 días después.", it: "Un posto liberato serve un altro account 7 giorni dopo.", de: "Ein freigegebener Platz dient einem anderen Konto 7 Tage später." },
    pl_conf_titre: { fr: "Libérer la place de {compte} ?", en: "Free {compte}’s place?", es: "¿Liberar la plaza de {compte}?", it: "Liberare il posto di {compte}?", de: "Platz von {compte} freigeben?" },
    pl_conf_desc: { fr: "L’extension n’agira plus pour ce compte : ni republication, ni message aux favoris, ni offre. Ce qui est déjà dans VRM reste. Un autre compte pourra prendre cette place dans 7 jours.", en: "The extension will stop acting for this account: no relisting, no messages to favourites, no offers. What is already in VRM stays. Another account can take this place in 7 days.", es: "La extensión dejará de actuar para esta cuenta: ni republicación, ni mensajes a favoritos, ni ofertas. Lo que ya está en VRM se queda. Otra cuenta podrá ocupar esta plaza en 7 días.", it: "L’estensione non agirà più per questo account: niente ripubblicazioni, messaggi ai preferiti né offerte. Ciò che è già in VRM resta. Un altro account potrà prendere questo posto tra 7 giorni.", de: "Die Erweiterung handelt nicht mehr für dieses Konto: kein Neueinstellen, keine Nachrichten an Favoriten, keine Angebote. Was schon in VRM ist, bleibt. Ein anderes Konto kann diesen Platz in 7 Tagen nehmen." },
    pl_conf_non: { fr: "Annuler", en: "Cancel", es: "Cancelar", it: "Annulla", de: "Abbrechen" },
    pl_conf_ok: { fr: "Libérer", en: "Free", es: "Liberar", it: "Libera", de: "Freigeben" },
    pl_ok: { fr: "Place libérée. Libre pour un autre compte le {date}.", en: "Place freed. Open to another account on {date}.", es: "Plaza liberada. Libre para otra cuenta el {date}.", it: "Posto liberato. Libero per un altro account il {date}.", de: "Platz freigegeben. Frei für ein anderes Konto am {date}." },
    pl_ko: { fr: "Rien n’a changé : pas pu libérer la place. Réessaie.", en: "Nothing changed: couldn’t free the place. Try again.", es: "Nada ha cambiado: no se pudo liberar la plaza. Reinténtalo.", it: "Nulla è cambiato: impossibile liberare il posto. Riprova.", de: "Nichts geändert: Platz nicht freigegeben. Versuche es erneut." },
    pl_aucune: { fr: "Ce compte n’a plus de place.", en: "This account no longer has a place.", es: "Esta cuenta ya no tiene plaza.", it: "Questo account non ha più un posto.", de: "Dieses Konto hat keinen Platz mehr." },
    // (23 déc., ext-autonome) La feuille « Prix mini accepté » de plusieurs annonces (Articles du panneau, ouverte par « Fixer »).
    mi_rien: { fr: "Aucune annonce à régler.", en: "No listing to set.", es: "Ningún anuncio que ajustar.", it: "Nessun annuncio da impostare.", de: "Keine Anzeige einzustellen." },
    mi_enregistrer: { fr: "Enregistrer", en: "Save", es: "Guardar", it: "Salva", de: "Speichern" },
    mi_rien_change: { fr: "Rien à enregistrer.", en: "Nothing to save.", es: "Nada que guardar.", it: "Niente da salvare.", de: "Nichts zu speichern." },
    mi_ok: { fr: "Prix mini enregistré ({n}).", en: "Minimum price saved ({n}).", es: "Precio mínimo guardado ({n}).", it: "Prezzo minimo salvato ({n}).", de: "Mindestpreis gespeichert ({n})." },
    // (23 déc., ext-autonome) iPhone : les messages aux favoris mis en file pour l'ordinateur, depuis le panneau.
    fo_titre: { fr: "Envoyer depuis ton ordinateur ?", en: "Send from your computer?", es: "¿Enviar desde tu ordenador?", it: "Inviare dal tuo computer?", de: "Vom Computer senden?" },
    fo_desc: { fr: "Tes {n} favoris recevront ton message dès que ton ordinateur est allumé, Vinted ouvert. Il garde ta cadence.", en: "Your {n} favourites will get your message as soon as your computer is on with Vinted open. It keeps your pace.", es: "Tus {n} favoritos recibirán tu mensaje en cuanto tu ordenador esté encendido con Vinted abierto. Respeta tu ritmo.", it: "I tuoi {n} preferiti riceveranno il messaggio appena il computer è acceso con Vinted aperto. Rispetta il tuo ritmo.", de: "Deine {n} Favoriten bekommen deine Nachricht, sobald dein Computer an und Vinted offen ist. Dein Tempo bleibt." },
    fo_desc_tous: { fr: "Tes favoris recevront ton message dès que ton ordinateur est allumé, Vinted ouvert. Il garde ta cadence.", en: "Your favourites will get your message as soon as your computer is on with Vinted open. It keeps your pace.", es: "Tus favoritos recibirán tu mensaje en cuanto tu ordenador esté encendido con Vinted abierto. Respeta tu ritmo.", it: "I tuoi preferiti riceveranno il messaggio appena il computer è acceso con Vinted aperto. Rispetta il tuo ritmo.", de: "Deine Favoriten bekommen deine Nachricht, sobald dein Computer an und Vinted offen ist. Dein Tempo bleibt." },
    fo_oui: { fr: "Oui, mettre en file", en: "Yes, queue it", es: "Sí, poner en cola", it: "Sì, metti in coda", de: "Ja, einreihen" },
    fo_envoi: { fr: "Mise en file…", en: "Queuing…", es: "Poniendo en cola…", it: "In coda…", de: "Wird eingereiht…" },
    fo_ok: { fr: "En file pour ton ordinateur ✓", en: "Queued for your computer ✓", es: "En cola para tu ordenador ✓", it: "In coda per il tuo computer ✓", de: "Für deinen Computer eingereiht ✓" },
    fo_ko: { fr: "Pas mis en file. Réessaie.", en: "Not queued. Try again.", es: "No se puso en cola. Inténtalo de nuevo.", it: "Non messo in coda. Riprova.", de: "Nicht eingereiht. Versuch es noch einmal." },
    fo_ko_connexion: { fr: "Connecte-toi à VRM d’abord.", en: "Sign in to VRM first.", es: "Inicia sesión en VRM primero.", it: "Accedi prima a VRM.", de: "Melde dich zuerst bei VRM an." },
    fo_ko_compte: { fr: "Ouvre Vinted sur ton compte d’abord.", en: "Open Vinted on your account first.", es: "Abre Vinted con tu cuenta primero.", it: "Apri prima Vinted sul tuo account.", de: "Öffne zuerst Vinted mit deinem Konto." },
    fo_ko_offre: { fr: "À distance est inclus dès l’offre à 9,99 €.", en: "Remote is included from the €9.99 plan.", es: "A distancia está incluido desde la oferta de 9,99 €.", it: "A distanza è incluso dall’offerta da 9,99 €.", de: "Aus der Ferne ist ab dem Angebot für 9,99 € enthalten." },
    of8_titre: { fr: "Les offres", en: "Plans", es: "Las ofertas", it: "Le offerte", de: "Die Angebote" },
    of8_voir: { fr: "Voir les offres", en: "See plans", es: "Ver las ofertas", it: "Vedi le offerte", de: "Angebote ansehen" },
    of8_charge: { fr: "Lecture des offres…", en: "Loading plans…", es: "Cargando las ofertas…", it: "Caricamento delle offerte…", de: "Angebote werden geladen…" },
    of8_erreur: { fr: "Offres pas lues. Réessaie.", en: "Plans not loaded. Try again.", es: "Ofertas no leídas. Vuelve a intentarlo.", it: "Offerte non lette. Riprova.", de: "Angebote nicht geladen. Versuch es nochmal." },
    of8_relire: { fr: "Réessayer", en: "Try again", es: "Reintentar", it: "Riprova", de: "Erneut versuchen" },
    of8_compte_dabord: { fr: "Crée ton compte VRM pour choisir ton offre.", en: "Create your VRM account to choose a plan.", es: "Crea tu cuenta VRM para elegir tu oferta.", it: "Crea il tuo account VRM per scegliere l’offerta.", de: "Erstelle dein VRM-Konto, um ein Angebot zu wählen." },
    of8_creer: { fr: "Créer mon compte", en: "Create my account", es: "Crear mi cuenta", it: "Crea il mio account", de: "Mein Konto erstellen" },
    of8_deja: { fr: "J’ai déjà un compte", en: "I already have an account", es: "Ya tengo una cuenta", it: "Ho già un account", de: "Ich habe schon ein Konto" },
    of8_proprio: { fr: "Ton compte a tout : rien à payer.", en: "Your account has everything: nothing to pay.", es: "Tu cuenta lo tiene todo: nada que pagar.", it: "Il tuo account ha tutto: niente da pagare.", de: "Dein Konto hat alles: nichts zu zahlen." },
    of8_rythme: { fr: "Rythme de paiement", en: "Billing period", es: "Periodo de pago", it: "Periodo di pagamento", de: "Abrechnungszeitraum" },
    of8_mensuel: { fr: "Au mois", en: "Monthly", es: "Mensual", it: "Mensile", de: "Monatlich" },
    of8_annuel: { fr: "À l’année", en: "Yearly", es: "Anual", it: "Annuale", de: "Jährlich" },
    of8_lancement: { fr: "Offre de lancement : −{pct} %, encore {n} places.", en: "Launch offer: −{pct}%, {n} spots left.", es: "Oferta de lanzamiento: −{pct} %, quedan {n} plazas.", it: "Offerta di lancio: −{pct}%, ancora {n} posti.", de: "Startangebot: −{pct} %, noch {n} Plätze." },
    ab8_titre: { fr: "Mon abonnement", en: "My subscription", es: "Mi suscripción", it: "Il mio abbonamento", de: "Mein Abo" },
    ab8_resilier: { fr: "Résilier", en: "Cancel", es: "Cancelar", it: "Disdici", de: "Kündigen" },
    ab8_reprendre: { fr: "Reprendre mon abonnement", en: "Resume my subscription", es: "Reanudar mi suscripción", it: "Riprendi il mio abbonamento", de: "Mein Abo fortsetzen" },
    ab8_res_titre: { fr: "Résilier ton abonnement ?", en: "Cancel your subscription?", es: "¿Cancelar tu suscripción?", it: "Disdire il tuo abbonamento?", de: "Dein Abo kündigen?" },
    ab8_res_titre_essai: { fr: "Résilier ton essai ?", en: "Cancel your trial?", es: "¿Cancelar tu prueba?", it: "Disdire la tua prova?", de: "Deinen Test kündigen?" },
    ab8_res_desc: { fr: "Tu gardes tes accès jusqu’au {d}. Aucun autre prélèvement, aucun remboursement. Tes données restent. Tu peux changer d’avis jusque-là.", en: "You keep access until {d}. No further charge, no refund. Your data stays. You can change your mind until then.", es: "Conservas el acceso hasta el {d}. Ningún otro cobro, ningún reembolso. Tus datos se quedan. Puedes cambiar de opinión hasta entonces.", it: "Mantieni l’accesso fino al {d}. Nessun altro addebito, nessun rimborso. I tuoi dati restano. Puoi cambiare idea fino ad allora.", de: "Du behältst den Zugang bis zum {d}. Keine weitere Abbuchung, keine Erstattung. Deine Daten bleiben. Bis dahin kannst du es dir anders überlegen." },
    ab8_res_desc_sans: { fr: "Tu gardes tes accès jusqu’à la fin de la période payée. Aucun autre prélèvement, aucun remboursement. Tes données restent.", en: "You keep access until the end of the paid period. No further charge, no refund. Your data stays.", es: "Conservas el acceso hasta el final del periodo pagado. Ningún otro cobro, ningún reembolso. Tus datos se quedan.", it: "Mantieni l’accesso fino alla fine del periodo pagato. Nessun altro addebito, nessun rimborso. I tuoi dati restano.", de: "Du behältst den Zugang bis zum Ende des bezahlten Zeitraums. Keine weitere Abbuchung, keine Erstattung. Deine Daten bleiben." },
    ab8_dessous: { fr: "Moins cher : {nom} à {prix}", en: "Cheaper: {nom} at {prix}", es: "Más barato: {nom} a {prix}", it: "Più economico: {nom} a {prix}", de: "Günstiger: {nom} für {prix}" },
    ab8_pause: { fr: "Juste une pause ?", en: "Just a break?", es: "¿Solo una pausa?", it: "Solo una pausa?", de: "Nur eine Pause?" },
    ab8_pause_note: { fr: "Le mode vacances arrête les gestes. L’abonnement continue.", en: "Holiday mode stops the actions. The subscription continues.", es: "El modo vacaciones detiene las acciones. La suscripción continúa.", it: "La modalità vacanze ferma le azioni. L’abbonamento continua.", de: "Der Urlaubsmodus stoppt die Aktionen. Das Abo läuft weiter." },
    ab8_pause_b: { fr: "Mode vacances", en: "Holiday mode", es: "Modo vacaciones", it: "Modalità vacanze", de: "Urlaubsmodus" },
    ab8_garder: { fr: "Garder mon abonnement", en: "Keep my subscription", es: "Mantener mi suscripción", it: "Tieni il mio abbonamento", de: "Mein Abo behalten" },
    ab8_prochain: { fr: "Prochain prélèvement le {d}.", en: "Next charge on {d}.", es: "Próximo cobro el {d}.", it: "Prossimo addebito il {d}.", de: "Nächste Abbuchung am {d}." },
    ab8_fin_essai: { fr: "Ton essai finit le {d}.", en: "Your trial ends on {d}.", es: "Tu prueba termina el {d}.", it: "La tua prova finisce il {d}.", de: "Dein Test endet am {d}." },
    ab8_res_ok: { fr: "Résilié : tes accès restent jusqu’au {d}.", en: "Cancelled: your access stays until {d}.", es: "Cancelada: tu acceso sigue hasta el {d}.", it: "Disdetto: il tuo accesso resta fino al {d}.", de: "Gekündigt: dein Zugang bleibt bis zum {d}." },
    ab8_res_ok_sans: { fr: "Résilié : tes accès restent jusqu’à la fin de la période payée.", en: "Cancelled: your access stays until the end of the paid period.", es: "Cancelada: tu acceso sigue hasta el final del periodo pagado.", it: "Disdetto: il tuo accesso resta fino alla fine del periodo pagato.", de: "Gekündigt: dein Zugang bleibt bis zum Ende des bezahlten Zeitraums." },
    ab8_repris: { fr: "Abonnement repris.", en: "Subscription resumed.", es: "Suscripción reanudada.", it: "Abbonamento ripreso.", de: "Abo fortgesetzt." },
    ab8_factures: { fr: "Mes factures et ma carte", en: "My invoices and card", es: "Mis facturas y mi tarjeta", it: "Le mie fatture e la mia carta", de: "Meine Rechnungen und Karte" },
    ab8_fx_passu: { fr: "Factures pas lues. Réessaie.", en: "Invoices not read. Try again.", es: "Facturas no leídas. Reinténtalo.", it: "Fatture non lette. Riprova.", de: "Rechnungen nicht gelesen. Erneut versuchen." },
    ab8_fx_aucune: { fr: "Aucune facture pour l’instant.", en: "No invoice yet.", es: "Ninguna factura por ahora.", it: "Nessuna fattura per ora.", de: "Noch keine Rechnung." },
    ab8_fx_voir: { fr: "Voir", en: "View", es: "Ver", it: "Vedi", de: "Ansehen" },
    ab8_fx_paid: { fr: "Payée", en: "Paid", es: "Pagada", it: "Pagata", de: "Bezahlt" },
    ab8_fx_open: { fr: "À payer", en: "To pay", es: "Por pagar", it: "Da pagare", de: "Offen" },
    ab8_fx_void: { fr: "Annulée", en: "Void", es: "Anulada", it: "Annullata", de: "Storniert" },
    ab8_fx_uncollectible: { fr: "Impayée", en: "Unpaid", es: "Impagada", it: "Non pagata", de: "Unbezahlt" },
    ab8_fx_autre: { fr: "—", en: "—", es: "—", it: "—", de: "—" },
    ab8_carte: { fr: "Carte {marque} •••• {fin}", en: "Card {marque} •••• {fin}", es: "Tarjeta {marque} •••• {fin}", it: "Carta {marque} •••• {fin}", de: "Karte {marque} •••• {fin}" },
    ab8_carte_aucune: { fr: "Aucune carte enregistrée", en: "No card saved", es: "Ninguna tarjeta guardada", it: "Nessuna carta salvata", de: "Keine Karte gespeichert" },
    ab8_carte_changer: { fr: "Changer de carte", en: "Change card", es: "Cambiar de tarjeta", it: "Cambia carta", de: "Karte ändern" },
    cp8_titre: { fr: "Mes comptes", en: "My accounts", es: "Mis cuentas", it: "I miei account", de: "Meine Konten" },
    cp8_ici: { fr: "cet onglet", en: "this tab", es: "esta pestaña", it: "questa scheda", de: "dieser Tab" },
    cp8_dans_offre: { fr: "Dans ton offre", en: "In your plan", es: "En tu oferta", it: "Nella tua offerta", de: "In deinem Angebot" },
    cp8_passu: { fr: "place pas lue", en: "seat not read", es: "plaza no leída", it: "posto non letto", de: "Platz nicht gelesen" },
    cp8_place: { fr: "Place {n} sur {max}", en: "Seat {n} of {max}", es: "Plaza {n} de {max}", it: "Posto {n} su {max}", de: "Platz {n} von {max}" },
    cp8_sans_place: { fr: "Sans place : l’extension n’y agit pas", en: "No seat: the extension does not act on it", es: "Sin plaza: la extensión no actúa en ella", it: "Senza posto: l’estensione non agisce", de: "Kein Platz: die Erweiterung handelt dort nicht" },
    cp8_liste_passu: { fr: "Tes comptes n’ont pas pu être lus.", en: "Your accounts could not be read.", es: "No se pudieron leer tus cuentas.", it: "Impossibile leggere i tuoi account.", de: "Deine Konten konnten nicht gelesen werden." },
    cp8_aucun: { fr: "Aucun compte Vinted relié.", en: "No Vinted account linked.", es: "Ninguna cuenta de Vinted vinculada.", it: "Nessun account Vinted collegato.", de: "Kein Vinted-Konto verbunden." },
    cp8_relier: { fr: "Pour relier un compte : connecte-toi à lui sur vinted.fr dans ce Chrome, puis confirme.", en: "To link an account: sign in to it on vinted.fr in this Chrome, then confirm.", es: "Para vincular una cuenta: inicia sesión en vinted.fr en este Chrome y confirma.", it: "Per collegare un account: accedi su vinted.fr in questo Chrome, poi conferma.", de: "Konto verbinden: in diesem Chrome auf vinted.fr anmelden, dann bestätigen." },
    cp8_cadence: { fr: "Cadence et prudence", en: "Pace and caution", es: "Ritmo y prudencia", it: "Ritmo e prudenza", de: "Tempo und Vorsicht" },
    cp8_achats: { fr: "Voir les achats de mes comptes", en: "See my accounts’ purchases", es: "Ver las compras de mis cuentas", it: "Vedi gli acquisti dei miei account", de: "Käufe meiner Konten ansehen" },
    cp8_delier: { fr: "Ne plus capter", en: "Stop capturing", es: "Dejar de captar", it: "Smetti di acquisire", de: "Nicht mehr erfassen" },
    cp8_delier_titre: { fr: "Ne plus capter {compte} ?", en: "Stop capturing {compte}?", es: "¿Dejar de captar {compte}?", it: "Smettere di acquisire {compte}?", de: "{compte} nicht mehr erfassen?" },
    cp8_delier_desc: { fr: "Plus rien n’est capté pour ce compte dans ce Chrome. Ce qui est déjà dans VRM reste. Tu pourras le relier à nouveau.", en: "Nothing more is captured for this account in this Chrome. What is already in VRM stays. You can link it again.", es: "Ya no se capta nada de esta cuenta en este Chrome. Lo que ya está en VRM se queda. Podrás vincularla de nuevo.", it: "Niente più viene acquisito per questo account in questo Chrome. Ciò che è già in VRM resta. Potrai ricollegarlo.", de: "Für dieses Konto wird in diesem Chrome nichts mehr erfasst. Was schon in VRM ist, bleibt. Du kannst es wieder verbinden." },
    cp8_delier_ok: { fr: "Ne plus capter", en: "Stop capturing", es: "Dejar de captar", it: "Smetti di acquisire", de: "Nicht mehr erfassen" },
    cp8_delier_fait: { fr: "Ce compte n’est plus capté dans ce Chrome.", en: "This account is no longer captured in this Chrome.", es: "Esta cuenta ya no se capta en este Chrome.", it: "Questo account non è più acquisito in questo Chrome.", de: "Dieses Konto wird in diesem Chrome nicht mehr erfasst." },
    cp8_delier_ko: { fr: "Pas enregistré : ouvre ce compte sur vinted.fr et réessaie.", en: "Not saved: open this account on vinted.fr and try again.", es: "No guardado: abre esta cuenta en vinted.fr y reinténtalo.", it: "Non salvato: apri questo account su vinted.fr e riprova.", de: "Nicht gespeichert: öffne dieses Konto auf vinted.fr und versuche es erneut." },
    of8_gerer: { fr: "Gérer mon abonnement", en: "Manage my subscription", es: "Gestionar mi suscripción", it: "Gestisci il mio abbonamento", de: "Mein Abo verwalten" },
    of8_fin_le: { fr: "Ton abonnement s’arrête le {d}.", en: "Your subscription ends on {d}.", es: "Tu suscripción termina el {d}.", it: "Il tuo abbonamento termina il {d}.", de: "Dein Abo endet am {d}." },
    of8_paiement_ferme: { fr: "Le paiement ouvre bientôt : rien n’est prélevé.", en: "Payment opens soon: nothing is charged.", es: "El pago abre pronto: no se cobra nada.", it: "Il pagamento apre presto: nulla viene addebitato.", de: "Die Zahlung öffnet bald: nichts wird abgebucht." },
    of8_parrain: { fr: "Un code de parrainage ?", en: "Got a referral code?", es: "¿Un código de referido?", it: "Un codice invito?", de: "Einen Empfehlungscode?" },
    of8_valider: { fr: "Valider", en: "Apply", es: "Validar", it: "Conferma", de: "Übernehmen" },
    of8_gratuit_prix: { fr: "0 €", en: "€0", es: "0 €", it: "0 €", de: "0 €" },
    // (24 déc., proposition 65) la mention à côté de chaque prix d’offre (lue par le serveur dans public/legal/editeur.js)
    of8_tva_ttc: { fr: "TTC", en: "incl. VAT", es: "IVA incl.", it: "IVA incl.", de: "inkl. MwSt." },
    of8_tva_franchise: { fr: "TVA non applicable, art. 293 B du CGI", en: "VAT not applicable, art. 293 B of the French CGI", es: "IVA no aplicable, art. 293 B del CGI francés", it: "IVA non applicabile, art. 293 B del CGI francese", de: "MwSt. nicht anwendbar, Art. 293 B des frz. CGI" },
    of8_ton_offre: { fr: "Ton offre", en: "Your plan", es: "Tu oferta", it: "La tua offerta", de: "Dein Angebot" },
    of8_bientot: { fr: "Bientôt", en: "Soon", es: "Pronto", it: "Presto", de: "Bald" },
    of8_changer: { fr: "Changer", en: "Switch", es: "Cambiar", it: "Cambia", de: "Wechseln" },
    of8_version_vinted: { fr: "Version Vinted", en: "Vinted version", es: "Versión Vinted", it: "Versione Vinted", de: "Vinted-Version" },
    of8_choisir: { fr: "Choisir", en: "Choose", es: "Elegir", it: "Scegli", de: "Wählen" },
    of8_essai: { fr: "Essayer {n} jours sans carte", en: "Try {n} days, no card", es: "Probar {n} días sin tarjeta", it: "Prova {n} giorni senza carta", de: "{n} Tage ohne Karte testen" },
    of8_essai_sur: { fr: "Commencer l’essai de {n} jours", en: "Start the {n}-day trial", es: "Empezar la prueba de {n} días", it: "Inizia la prova di {n} giorni", de: "{n}-Tage-Test starten" },
    of8_cgv: { fr: "J’accepte les", en: "I accept the", es: "Acepto las", it: "Accetto le", de: "Ich akzeptiere die" },
    of8_cgv_lien: { fr: "conditions générales de vente", en: "terms of sale", es: "condiciones generales de venta", it: "condizioni generali di vendita", de: "Allgemeinen Verkaufsbedingungen" },
    // (24 déc., retractation — CGV v10) la case dit ce que dit celle de l'app (`abo.case.acces`) : rétractation au prorata pendant 14 jours, puis résiliation sans remboursement.
    of8_acces: { fr: "Je demande l’accès immédiat. Si je me rétracte dans les 14 jours, seule la part non écoulée me sera remboursée ; ensuite, une résiliation arrête l’abonnement à la fin de la période payée, sans remboursement.", en: "I request immediate access. If I withdraw within 14 days, only the unused part will be refunded; after that, cancelling ends the subscription at the end of the paid period, with no refund.", es: "Solicito el acceso inmediato. Si desisto en un plazo de 14 días, solo se me reembolsará la parte no transcurrida; después, la cancelación termina la suscripción al final del período pagado, sin reembolso.", it: "Chiedo l’accesso immediato. Se recedo entro 14 giorni, mi sarà rimborsata solo la parte non goduta; dopo, la disdetta chiude l’abbonamento alla fine del periodo pagato, senza rimborso.", de: "Ich verlange sofortigen Zugang. Widerrufe ich innerhalb von 14 Tagen, wird mir nur der nicht genutzte Teil erstattet; danach endet das Abo nach Kündigung zum Ende des bezahlten Zeitraums, ohne Erstattung." },
    of8_payer: { fr: "Payer {prix}", en: "Pay {prix}", es: "Pagar {prix}", it: "Paga {prix}", de: "{prix} zahlen" },
    of8_cases: { fr: "Coche les deux cases pour payer.", en: "Tick both boxes to pay.", es: "Marca las dos casillas para pagar.", it: "Spunta le due caselle per pagare.", de: "Hake beide Kästchen an, um zu zahlen." },
    of8_onglet: { fr: "Le paiement s’ouvre dans un onglet. Reviens ici après.", en: "Payment opens in a tab. Come back here after.", es: "El pago se abre en una pestaña. Vuelve aquí después.", it: "Il pagamento si apre in una scheda. Torna qui dopo.", de: "Die Zahlung öffnet sich in einem Tab. Komm danach zurück." },
    of8_onglet_gerer: { fr: "Ton abonnement s’ouvre dans un onglet.", en: "Your subscription opens in a tab.", es: "Tu suscripción se abre en una pestaña.", it: "Il tuo abbonamento si apre in una scheda.", de: "Dein Abo öffnet sich in einem Tab." },
    of8_r_debloque: { fr: "C’est débloqué : {nom}.", en: "Unlocked: {nom}.", es: "Desbloqueado: {nom}.", it: "Sbloccato: {nom}.", de: "Freigeschaltet: {nom}." },
    of8_r_essai: { fr: "Essai commencé : {nom}.", en: "Trial started: {nom}.", es: "Prueba empezada: {nom}.", it: "Prova iniziata: {nom}.", de: "Test gestartet: {nom}." },
    of8_r_annule: { fr: "Paiement annulé : rien n’a été prélevé.", en: "Payment cancelled: nothing was charged.", es: "Pago cancelado: no se ha cobrado nada.", it: "Pagamento annullato: nulla è stato addebitato.", de: "Zahlung abgebrochen: nichts wurde abgebucht." },
    of8_r_en_cours: { fr: "Paiement reçu : ton offre arrive dans un instant.", en: "Payment received: your plan arrives in a moment.", es: "Pago recibido: tu oferta llega en un momento.", it: "Pagamento ricevuto: l’offerta arriva tra un attimo.", de: "Zahlung erhalten: dein Angebot kommt gleich." },
    of8_e_essai_utilise: { fr: "Tu as déjà eu ton essai gratuit.", en: "You already had your free trial.", es: "Ya tuviste tu prueba gratuita.", it: "Hai già avuto la tua prova gratuita.", de: "Du hattest deinen Gratistest schon." },
    of8_e_email: { fr: "Confirme d’abord ton e-mail (le lien reçu).", en: "Confirm your email first (the link you got).", es: "Confirma primero tu e-mail (el enlace recibido).", it: "Conferma prima la tua e-mail (il link ricevuto).", de: "Bestätige zuerst deine E-Mail (der erhaltene Link)." },
    of8_e_deja: { fr: "Tu es déjà abonné.", en: "You are already subscribed.", es: "Ya estás suscrito.", it: "Sei già abbonato.", de: "Du hast schon ein Abo." },
    of8_e_serveur: { fr: "VRM n’a pas répondu : rien n’a été prélevé. Réessaie.", en: "VRM did not answer: nothing was charged. Try again.", es: "VRM no respondió: no se cobró nada. Vuelve a intentarlo.", it: "VRM non ha risposto: nulla è stato addebitato. Riprova.", de: "VRM hat nicht geantwortet: nichts wurde abgebucht. Versuch es nochmal." },
    of8_code_ok: { fr: "Code de parrainage ajouté.", en: "Referral code added.", es: "Código de referido añadido.", it: "Codice invito aggiunto.", de: "Empfehlungscode hinzugefügt." },
    of8_code_forme: { fr: "Ce code n’a pas la bonne forme.", en: "This code is not valid.", es: "Este código no es válido.", it: "Questo codice non è valido.", de: "Dieser Code ist ungültig." },
    of8_b_un_compte: { fr: "1 compte Vinted", en: "1 Vinted account", es: "1 cuenta de Vinted", it: "1 account Vinted", de: "1 Vinted-Konto" },
    of8_b_comptes: { fr: "Jusqu’à {n} comptes Vinted", en: "Up to {n} Vinted accounts", es: "Hasta {n} cuentas de Vinted", it: "Fino a {n} account Vinted", de: "Bis zu {n} Vinted-Konten" },
    of8_b_tous_comptes: { fr: "Tous tes comptes Vinted", en: "All your Vinted accounts", es: "Todas tus cuentas de Vinted", it: "Tutti i tuoi account Vinted", de: "Alle deine Vinted-Konten" },
    of8_b_quota: { fr: "{r} republications, {f} messages aux favoris", en: "{r} reposts, {f} messages to likers", es: "{r} republicaciones, {f} mensajes a favoritos", it: "{r} ripubblicazioni, {f} messaggi ai preferiti", de: "{r} Neuveröffentlichungen, {f} Nachrichten an Favoriten" },
    of8_b_quota_court: { fr: "Quelques gestes chaque mois", en: "A few actions each month", es: "Algunas acciones cada mes", it: "Qualche azione ogni mese", de: "Ein paar Aktionen pro Monat" },
    of8_b_sans_limite: { fr: "Republication et favoris sans limite", en: "Unlimited reposts and likers", es: "Republicación y favoritos sin límite", it: "Ripubblicazioni e preferiti senza limiti", de: "Unbegrenzt neu veröffentlichen und Favoriten" },
    of8_b_vinted: { fr: "Tout depuis l’extension, sur Vinted", en: "Everything from the extension, on Vinted", es: "Todo desde la extensión, en Vinted", it: "Tutto dall’estensione, su Vinted", de: "Alles aus der Erweiterung, auf Vinted" },
    of8_b_app: { fr: "Compta, bénéfice réel et analyses", en: "Accounting, real profit and analytics", es: "Contabilidad, beneficio real y análisis", it: "Contabilità, utile reale e analisi", de: "Buchhaltung, echter Gewinn und Analysen" },
    of8_b_auto_tout: { fr: "Toutes les automatisations, sans limite", en: "Every automation, unlimited", es: "Todas las automatizaciones, sin límite", it: "Tutte le automazioni, senza limiti", de: "Alle Automatisierungen, unbegrenzt" },
    of8_b_auto_liste: { fr: "Republier, favoris, offres, prix, après-vente", en: "Reposts, likes, offers, prices, after-sale", es: "Republicar, favoritos, ofertas, precios, posventa", it: "Ripubblicare, preferiti, offerte, prezzi, post-vendita", de: "Neu einstellen, Favoriten, Angebote, Preise, nach dem Verkauf" },
    of8_b_bots: { fr: "Achats lus depuis tes bots d’achat", en: "Purchases read from your buying bots", es: "Compras leídas desde tus bots de compra", it: "Acquisti letti dai tuoi bot di acquisto", de: "Einkäufe aus deinen Kauf-Bots gelesen" },
    of8_b_ia_pro: { fr: "L’IA comprise : annonces et réponses", en: "AI included: listings and replies", es: "IA incluida: anuncios y respuestas", it: "IA inclusa: annunci e risposte", de: "KI inklusive: Anzeigen und Antworten" },
    of8_b_bientot: { fr: "Leboncoin et Vestiaire : arrive bientôt", en: "Leboncoin and Vestiaire: coming soon", es: "Leboncoin y Vestiaire: llega pronto", it: "Leboncoin e Vestiaire: in arrivo", de: "Leboncoin und Vestiaire: kommt bald" },
    of8_b_tout: { fr: "Tout ce que donne Pro", en: "Everything in Pro", es: "Todo lo que da Pro", it: "Tutto ciò che dà Pro", de: "Alles aus Pro" },
    of8_b_ia: { fr: "L’IA en ligne, usage raisonnable", en: "Online AI, fair use", es: "La IA en línea, uso razonable", it: "L’IA online, uso ragionevole", de: "Online-KI, faire Nutzung" },
    of_changer: { fr: "Changer", en: "Change", es: "Cambiar", it: "Cambia", de: "Ändern" },
    of_libre: { fr: "Pas de limite pour l’instant", en: "No limit for now", es: "Sin límite por ahora", it: "Nessun limite per ora", de: "Vorerst ohne Limit" },
    of_passer_ext: { fr: "Passer à Starter", en: "Switch to Starter", es: "Pasar a Starter", it: "Passa a Starter", de: "Zu Starter wechseln" },
    of_passer_pro: { fr: "Passer à Pro", en: "Upgrade to Pro", es: "Pasar a Pro", it: "Passa a Pro", de: "Zu Pro wechseln" },
    of_r_republication: { fr: "{n} republications restantes ce mois", en: "{n} relists left this month", es: "Te quedan {n} republicaciones este mes", it: "{n} ripubblicazioni rimaste questo mese", de: "Noch {n} Neueinstellungen diesen Monat" },
    of_r_republication_1: { fr: "1 republication restante ce mois", en: "1 relist left this month", es: "Te queda 1 republicación este mes", it: "1 ripubblicazione rimasta questo mese", de: "Noch 1 Neueinstellung diesen Monat" },
    of_r_favori: { fr: "{n} messages aux favoris restants ce mois", en: "{n} favourite messages left this month", es: "Te quedan {n} mensajes a favoritos este mes", it: "{n} messaggi ai preferiti rimasti questo mese", de: "Noch {n} Favoriten-Nachrichten diesen Monat" },
    of_r_favori_1: { fr: "1 message aux favoris restant ce mois", en: "1 favourite message left this month", es: "Te queda 1 mensaje a favoritos este mes", it: "1 messaggio ai preferiti rimasto questo mese", de: "Noch 1 Favoriten-Nachricht diesen Monat" },
    of_r_offre: { fr: "{n} offres auto restantes aujourd’hui", en: "{n} auto offers left today", es: "Te quedan {n} ofertas automáticas hoy", it: "{n} offerte automatiche rimaste oggi", de: "Noch {n} automatische Angebote heute" },
    of_r_offre_1: { fr: "1 offre auto restante aujourd’hui", en: "1 auto offer left today", es: "Te queda 1 oferta automática hoy", it: "1 offerta automatica rimasta oggi", de: "Noch 1 automatisches Angebot heute" },
    of_0_republication: { fr: "Plus de republications ce mois", en: "No relists left this month", es: "No quedan republicaciones este mes", it: "Nessuna ripubblicazione rimasta questo mese", de: "Keine Neueinstellungen mehr diesen Monat" },
    of_0_favori: { fr: "Plus de messages aux favoris ce mois", en: "No favourite messages left this month", es: "No quedan mensajes a favoritos este mes", it: "Nessun messaggio ai preferiti rimasto questo mese", de: "Keine Favoriten-Nachrichten mehr diesen Monat" },
    of_0_offre: { fr: "Plus d’offres auto aujourd’hui", en: "No auto offers left today", es: "No quedan ofertas automáticas hoy", it: "Nessuna offerta automatica rimasta oggi", de: "Keine automatischen Angebote mehr heute" },
    of_l_republication: { fr: "Republications restantes ce mois : —", en: "Relists left this month: —", es: "Republicaciones restantes este mes: —", it: "Ripubblicazioni rimaste questo mese: —", de: "Neueinstellungen übrig diesen Monat: —" },
    of_l_favori: { fr: "Messages aux favoris restants ce mois : —", en: "Favourite messages left this month: —", es: "Mensajes a favoritos restantes este mes: —", it: "Messaggi ai preferiti rimasti questo mese: —", de: "Favoriten-Nachrichten übrig diesen Monat: —" },
    of_l_offre: { fr: "Offres auto restantes aujourd’hui : —", en: "Auto offers left today: —", es: "Ofertas automáticas restantes hoy: —", it: "Offerte automatiche rimaste oggi: —", de: "Automatische Angebote übrig heute: —" },
    of_repart: { fr: "Repart le {d}", en: "Resets on {d}", es: "Se renueva el {d}", it: "Riparte il {d}", de: "Wieder ab {d}" },
    of_comptes: { fr: "{n} comptes Vinted sur {max}", en: "{n} of {max} Vinted accounts", es: "{n} de {max} cuentas de Vinted", it: "{n} account Vinted su {max}", de: "{n} von {max} Vinted-Konten" },
    of_comptes_1: { fr: "1 compte Vinted sur {max}", en: "1 of {max} Vinted accounts", es: "1 de {max} cuentas de Vinted", it: "1 account Vinted su {max}", de: "1 von {max} Vinted-Konten" },
    of_comptes_l: { fr: "Comptes Vinted : — sur {max}", en: "Vinted accounts: — of {max}", es: "Cuentas de Vinted: — de {max}", it: "Account Vinted: — su {max}", de: "Vinted-Konten: — von {max}" },
    of_pas_su: { fr: "Offre pas lue : réessaie dans un moment", en: "Plan not read: try again in a moment", es: "Plan no leído: inténtalo en un momento", it: "Piano non letto: riprova tra poco", de: "Tarif nicht gelesen: versuch es gleich nochmal" },
    of_pas_relu: { fr: "Compteurs pas relus : réessaie dans un moment", en: "Counters not read: try again in a moment", es: "Contadores no leídos: inténtalo en un momento", it: "Contatori non letti: riprova tra poco", de: "Zähler nicht gelesen: versuch es gleich nochmal" },
    of_v_kops: { fr: "Bots d’achat : avec Pro", en: "Buying bots: with Pro", es: "Bots de compra: con Pro", it: "Bot di acquisto: con Pro", de: "Kauf-Bots: mit Pro" },
    of_v_kops_quoi: { fr: "Les achats de tes bots (Kops, V-Tools…) reliés ici, par identité", en: "Purchases from your bots (Kops, V-Tools…) linked here, by identity", es: "Las compras de tus bots (Kops, V-Tools…) vinculadas aquí, por identidad", it: "Gli acquisti dei tuoi bot (Kops, V-Tools…) collegati qui, per identità", de: "Einkäufe deiner Bots (Kops, V-Tools…) hier verbunden, per Identität" },
    of_v_filigrane: { fr: "N° suivi : avec Pro", en: "Tracked no.: with Pro", es: "N.º seguido: con Pro", it: "N. seguito: con Pro", de: "Verfolgte Nr.: mit Pro" },
    of_v_filigrane_quoi: { fr: "Ancienne annonce reconnue, N° gardé à la republication", en: "Old listing recognised, N° kept when relisting", es: "Anuncio antiguo reconocido, n.º guardado al republicar", it: "Vecchio annuncio riconosciuto, N° tenuto alla ripubblicazione", de: "Alte Anzeige erkannt, Nr. bleibt beim Neueinstellen" },
    of_v_tout: { fr: "Avec Pro", en: "With Pro", es: "Con Pro", it: "Con Pro", de: "Mit Pro" },
    of_v_tout_quoi: { fr: "Bots d’achat, N° VRM, compta, toutes tes plateformes dans l’app", en: "Buying bots, VRM N°, accounting, all your platforms in the app", es: "Bots de compra, n.º VRM, contabilidad, todas tus plataformas en la app", it: "Bot di acquisto, N° VRM, contabilità, tutte le tue piattaforme nell’app", de: "Kauf-Bots, VRM-Nr., Buchhaltung, alle deine Plattformen in der App" },
    of_site: { fr: "Leboncoin et Vestiaire : bientôt", en: "Leboncoin and Vestiaire: coming soon", es: "Leboncoin y Vestiaire: pronto", it: "Leboncoin e Vestiaire: in arrivo", de: "Leboncoin und Vestiaire: bald" },
    of_site_quoi: { fr: "Rien n’est capté ni envoyé ici", en: "Nothing is captured or sent here", es: "Aquí no se capta ni se envía nada", it: "Qui non si capta né si invia nulla", de: "Hier wird nichts erfasst oder gesendet" },
    of_site_pas_su: { fr: "Offre pas lue : rien n’est capté ici. Réessaie dans un moment", en: "Plan not read: nothing is captured here. Try again in a moment", es: "Plan no leído: aquí no se capta nada. Inténtalo en un momento", it: "Piano non letto: qui non si capta nulla. Riprova tra poco", de: "Tarif nicht gelesen: hier wird nichts erfasst. Versuch es gleich nochmal" },
  };
  const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  const langue = () => {
    let l = '';
    try { l = (chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || ''; } catch (_) { l = ''; }
    if (!l) { try { l = navigator.language || ''; } catch (_) { l = ''; } }
    l = String(l).slice(0, 2).toLowerCase();
    return LANGUES.includes(l) ? l : 'fr';
  };
  const LANGUE = langue();
  // (5.455.1, vocabulaire-article) Une clé à deux formes : `cle` dit « paire » (Sneakers, mot pour mot), `cle_art`
  // dit « article » ; hors Sneakers (vrm-mots.js, `VRM_MOTS.vend()`), T() prend `cle_art`. Rien de su ⇒ les textes d'avant.
  const T = (cle, vars) => {
    const m = MOTS[cle + '_art'] || MOTS[cle];   // (11 déc., Julien : « dis article, pas paires ») « article » pour tous
    let s = m ? (m[LANGUE] || m.fr) : String(cle);
    return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s;
  };
  // 5.440.1 : la raison d'une file de favoris qui saute ou s'arrête, dite par SON code (serveur : `raisonCode`, `raisonRefus`,
  //    `raisonN`) dans la langue de l'écran, avec le VRAI nom du bouton ; sinon le texte du serveur ENTIER ; jamais coupé.
  const raisonFileFav = (o) => {
    const code = String((o && (o.code || o.raisonCode)) || ''), refus = String((o && (o.refus || o.raisonRefus)) || 'autre').replace(/[^a-z_]/g, '');
    const mot = MOTS['f6_r_' + refus] ? T('f6_r_' + refus) : T('f6_r_autre');
    if (code === 'local_saute') return T('f6_rc_local_saute', { mot });
    if (code === 'locaux_suite') { const n = Number(o.n || o.raisonN) || 0; return T(n > 1 ? 'f6_rc_locaux_suite_n' : 'f6_rc_locaux_suite_1', { n, mot, bouton: T('a_reprendre') }); }
    return String((o && (o.texte != null ? o.texte : o.raison)) || '');
  };
  // La durée « 3 min », « 45 s », « 1 h 05 » (unités communes aux cinq langues).
  const duree = (ms) => { const s = Math.max(0, Math.round(Number(ms) / 1000)); if (s < 60) return s + ' s'; const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ══ LA FEUILLE ══════════════════════════════════════════════════════════
  // Les jetons vivent sur `:host` (une shadow root) ET sur `.vu-racine` (un élément de page) :
  // la même feuille sert les deux. Le JOUR par défaut ; la NUIT par le système, ou par le choix
  // fait dans VRM (`data-theme` « sombre » / « clair » posé sur l'hôte, 5.351).
  // 5.419 (Julien, 21 nov. : « on a un style assez simple et après des couleurs bleu vif qui ne vont pas ensemble ») :
  //    la palette SOBRE « façon Vintex » — fond gris clair / noir, plaques blanches / #1C1C1E, filets gris fins, l'ENCRE
  //    pour le bouton plein, liens à l'encre, un accent VERT SAPIN rare (onglet actif, interrupteurs, cases), ambre =
  //    geste à faire. Plus aucun bleu (audit-couleur-panneau).
  const JOUR = `--vu-coque-uni:#F1F3F6;--vu-coque:#F1F3F6;
    --vu-sur:#16181D;--vu-sur-2:#5F646C;--vu-plaque:#FFFFFF;--vu-plaque-2:#F8F9FA;--vu-encre:#16181D;--vu-muet:#5F646C;--vu-filet:#E4E4E7;
    --vu-ombre:0 .5px 0 rgb(0 0 0/.05),0 1px 2px rgb(0 0 0/.06),0 10px 24px -14px rgb(0 0 0/.22);
    --vu-plein:#111114;--vu-plein-appui:#2C2C2E;--vu-plein-encre:#FFFFFF;--vu-plein-sur-plaque:#111114;--vu-plein-sur-plaque-encre:#FFFFFF;
    --vu-teinte:rgb(118 118 128/.12);--vu-teinte-appui:rgb(118 118 128/.22);--vu-teinte-encre:#111114;--vu-lien:#111114;--vu-anneau:0 0 0 3px rgb(15 107 76/.35);
    --vu-ambre:#8A4B00;--vu-ambre-point:#E08A12;--vu-ok:#1F7A3A;--vu-socle:#E5E5EA;--vu-barre:#0F6B4C;
    --vu-kraft:#F1F2F4;--vu-kraft-encre:#16181D;--vu-kraft-doux:#5F646C;--vu-kraft-bord:#E3E5E9;
    --vu-voile:rgb(0 0 0/.42);--vu-toast:#111114;--vu-toast-encre:#F2F2F7;
    --vu-chg:#E6F4EA;--vu-chg-encre:#1F5A33;--vu-ambre-fond:#FFF4DD;`;
  const NUIT = `--vu-coque-uni:#0E0F11;--vu-coque:#0E0F11;
    --vu-sur:#F2F3F5;--vu-sur-2:#B0B4BB;--vu-plaque:#17181B;--vu-plaque-2:#1D1F23;--vu-encre:#F2F3F5;--vu-muet:#B0B4BB;--vu-filet:#2C2F35;
    --vu-ombre:0 0 0 .5px rgb(255 255 255/.06),0 12px 26px -14px rgb(0 0 0/.85);
    --vu-plein:#F2F2F7;--vu-plein-appui:#D1D1D6;--vu-plein-encre:#111114;--vu-plein-sur-plaque:#F2F2F7;--vu-plein-sur-plaque-encre:#111114;
    --vu-teinte:rgb(118 118 128/.24);--vu-teinte-appui:rgb(118 118 128/.34);--vu-teinte-encre:#F2F2F7;--vu-lien:#F2F2F7;--vu-anneau:0 0 0 3px rgb(63 212 154/.45);
    --vu-ambre:#FFB340;--vu-ambre-point:#F2A33A;--vu-ok:#7FD39A;--vu-socle:#2C2C2E;--vu-barre:#3FD49A;
    --vu-kraft:#24272C;--vu-kraft-encre:#F2F3F5;--vu-kraft-doux:#B0B4BB;--vu-kraft-bord:#33363D;
    --vu-voile:rgb(0 0 0/.62);--vu-toast:#F2F2F7;--vu-toast-encre:#111114;
    --vu-chg:rgb(48 209 88/.16);--vu-chg-encre:#7FD39A;--vu-ambre-fond:rgb(255 179 64/.16);`;
  const CSS = `
  :host, .vu-racine { ${JOUR} }
  @media (prefers-color-scheme: dark) { :host(:not([data-theme="clair"])), .vu-racine:not([data-theme="clair"]) { ${NUIT} } }
  :host([data-theme="sombre"]), .vu-racine[data-theme="sombre"] { ${NUIT} }
  :host, .vu-racine { --vu-police: "Inter VRM", Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    --vu-e-appui: 100ms cubic-bezier(.2,.9,.25,1); --vu-e-retour: 200ms cubic-bezier(.32,1.25,.5,1); }
  .vu-racine, .vu-racine * , .vu-coque, .vu-coque * { box-sizing: border-box; }
  .vu-coque { background-color: var(--vu-coque-uni); background-image: var(--vu-coque); color: var(--vu-sur); border: 1px solid var(--vu-filet); border-radius: 22px;
    box-shadow: 0 1px 2px rgb(0 0 0/.18), 0 30px 60px -24px rgb(0 0 0/.7); font: 400 14px/1.4 var(--vu-police); -webkit-font-smoothing: antialiased; }
  .vu-plaque { background: var(--vu-plaque); color: var(--vu-encre); border-radius: 18px; box-shadow: var(--vu-ombre); }
  .vu-muet { color: var(--vu-muet); }
  .vu-sur-muet { color: var(--vu-sur-2); }
  .vu-chiffres { font-feature-settings: "tnum" 1, "lnum" 1; font-variant-numeric: tabular-nums; }
  /* Les boutons : TROIS formes. Le plein (un seul à l'écran), le secondaire teinté, le lien. */
  .vu-btn { appearance: none; -webkit-appearance: none; margin: 0; border: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 44px; padding: 0 16px; border-radius: 14px; font: 600 15px/1.2 var(--vu-police); cursor: pointer; text-decoration: none; text-align: center;
    -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; -webkit-user-select: none;
    transition: transform var(--vu-e-retour), background-color 160ms ease, filter 160ms ease; }
  .vu-btn:active:not(:disabled) { transform: scale(.97); transition: transform var(--vu-e-appui); }
  .vu-btn:focus-visible, .vu-seg button:focus-visible, .vu-lien:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .vu-btn:disabled { opacity: .5; cursor: default; }
  .vu-plein { min-height: 50px; width: 100%; font-size: 16px; background: var(--vu-plein); color: var(--vu-plein-encre); box-shadow: 0 1px 2px rgb(0 0 0/.18), 0 10px 22px -12px rgb(12 29 48/.6); }
  .vu-plein:active:not(:disabled) { background: var(--vu-plein-appui); }
  .vu-plaque .vu-plein { background: var(--vu-plein-sur-plaque); color: var(--vu-plein-sur-plaque-encre); }
  .vu-sec { background: var(--vu-teinte); color: var(--vu-teinte-encre); }
  /* 5.551 : « Tout arrêter » et les gestes de l'écran d'action — une touche GRISE bien marquée, jamais un plein (ni noir, ni crème). */
  .vu-btn.vu-arret { background: var(--n-carte-2, #202024); color: var(--n-encre, #F5F5F7); box-shadow: inset 0 0 0 1px var(--n-bord, #26262B); font-weight: 650; }
  .vu-btn.vu-arret:active:not(:disabled) { background: var(--n-bord, #26262B); }
  .vu-segs { position: relative; display: flex; gap: 3px; height: 8px; margin: 4px 0; }
  .vu-segs i { flex: 1; min-width: 2px; border-radius: 999px; background: var(--n-carte-2, #202024); }
  .vu-segs i[data-s="fait"] { background: var(--n-encre, #F5F5F7); }
  .vu-segs i[data-s="cours"] { background: linear-gradient(90deg, var(--n-encre, #F5F5F7) 0 40%, var(--n-carte-2, #202024) 40%); background-size: 250% 100%; animation: vu-seg 1.4s linear infinite; }
  @keyframes vu-seg { from { background-position: 100% 0; } to { background-position: 0 0; } }
  .vu-segs ~ .vu-barre { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); margin: 0; }
  @media (prefers-reduced-motion: reduce) { .vu-segs i[data-s="cours"] { animation: none; } }
  .vu-sec:active:not(:disabled) { background: var(--vu-teinte-appui); }
  .vu-coque > .vu-sec, .vu-sur-coque .vu-sec { background: var(--vu-teinte); color: var(--vu-sur); }
  /* 22 nov. (audit, banc « tout toucher ») : un lien court (« Aucun », 37 px) reste une cible de 44 px. */
  .vu-lien { appearance: none; border: 0; background: transparent; padding: 0 4px; min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; color: var(--vu-lien); font: 600 14px/1.2 var(--vu-police); cursor: pointer; text-decoration: none; }
  .vu-sur-coque .vu-lien { color: var(--vu-sur); text-decoration: underline; text-underline-offset: 3px; }
  /* Le contrôle segmenté : une piste, l'onglet choisi en porcelaine. */
  .vu-seg { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0,1fr); gap: 2px; padding: 3px; border-radius: 14px; background: var(--vu-socle); }
  .vu-sur-coque .vu-seg, .vu-coque > .vu-seg { background: var(--vu-teinte); }
  .vu-seg button { appearance: none; border: 0; min-height: 44px; padding: 0 8px; border-radius: 11px; background: transparent; color: var(--vu-muet);
    font: 600 14px/1.2 var(--vu-police); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; -webkit-tap-highlight-color: transparent; touch-action: manipulation; position: relative; }
  .vu-sur-coque .vu-seg button, .vu-coque > .vu-seg button { color: var(--vu-sur-2); }
  .vu-seg button[aria-selected="true"], .vu-seg button[aria-pressed="true"] { background: var(--vu-plaque); color: var(--vu-encre); box-shadow: 0 1px 2px rgb(0 0 0/.16), 0 3px 8px -4px rgb(0 0 0/.3); }
  /* L'étiquette N° en kraft : coin coupé, œillet, chiffres tabulaires (la signature de VRM). */
  .vu-n { position: relative; display: inline-flex; align-items: baseline; gap: 2px; flex: none; height: 24px; padding: 3px 9px 0 14px; background: var(--vu-kraft); color: var(--vu-kraft-encre);
    clip-path: polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%); border-radius: 3px; box-shadow: inset 0 0 0 .5px var(--vu-kraft-bord);
    font: 700 14px/18px var(--vu-police); font-feature-settings: "tnum" 1, "lnum" 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .vu-n small { font-size: 10px; font-weight: 600; color: var(--vu-kraft-doux); }
  .vu-n::before { content: ''; position: absolute; left: 5px; top: 50%; width: 4px; height: 4px; margin-top: -2px; border-radius: 50%; background: var(--vu-plaque); box-shadow: inset 0 0 0 .5px var(--vu-kraft-bord); }
  .vu-n.vu-grand { height: 40px; padding: 7px 14px 0 22px; font-size: 22px; line-height: 28px; clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%); }
  .vu-n.vu-grand small { font-size: 13px; }
  .vu-n.vu-grand::before { left: 8px; width: 6px; height: 6px; margin-top: -3px; }
  /* La progression : un trait fin. */
  .vu-barre { height: 4px; border-radius: 999px; background: var(--vu-socle); overflow: hidden; }
  .vu-sur-coque .vu-barre { background: var(--vu-teinte-appui); }
  .vu-barre > i { display: block; height: 100%; border-radius: 999px; background: var(--vu-barre); transition: width .4s cubic-bezier(.32,.72,0,1); }
  .vu-sur-coque .vu-barre > i { background: var(--vu-sur); }
  /* Le point d'état : neutre quand tout va bien (§7), ambre pour un geste, creux pour une pause. */
  .vu-point { display: inline-block; width: 8px; height: 8px; border-radius: 999px; background: #7FD39A; flex: none; box-shadow: 0 0 0 3px rgb(127 211 154/.22); }
  .vu-point[data-k="geste"] { background: var(--vu-ambre-point); box-shadow: 0 0 0 3px rgb(224 138 18/.25); }
  .vu-point[data-k="pause"], .vu-point[data-k="prudence"], .vu-point[data-k="attente"], .vu-point[data-k="reseau"], .vu-point[data-k="arrete"] { background: transparent; box-shadow: inset 0 0 0 2px currentColor; }
  /* Le bandeau fin (une nouvelle version) et la ligne secondaire. */
  .vu-bandeau { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 4px 4px 4px 14px; border-radius: 14px; background: var(--vu-teinte); color: var(--vu-sur); font: 600 13px/1.3 var(--vu-police); }
  .vu-bandeau > span { flex: 1; min-width: 0; }
  .vu-sous { font: 500 13px/1.4 var(--vu-police); color: var(--vu-sur-2); font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .vu-sous b { color: var(--vu-sur); font-weight: 600; }
  /* Le message bref (en bas, au centre) et le bandeau posés dans la PAGE (hôtes à nous). */
  .vu-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 2147483646; max-width: min(460px, calc(100vw - 32px));
    padding: 12px 16px; border-radius: 14px; background: var(--vu-toast); color: var(--vu-toast-encre); font: 600 14px/1.4 var(--vu-police);
    box-shadow: 0 1px 2px rgb(0 0 0/.25), 0 16px 36px -12px rgb(0 0 0/.55); }
  /* 5.430 — l'étiquette de NOTE d'un acheteur : douce, neutre ; ambre seulement quand il y a quelque chose à surveiller. */
  .vu-note { display: inline-flex; align-items: center; flex: none; height: 22px; padding: 0 8px; border-radius: 999px; background: var(--vu-socle); color: var(--vu-muet);
    font: 600 12px/1 var(--vu-police); white-space: nowrap; font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .vu-note[data-k="ambre"] { color: var(--vu-ambre); background: var(--vu-ambre-fond); font-weight: 700; }
  /* 5.430 — un texte TRADUIT sur l'appareil, sous l'original : un filet à gauche, la provenance en petit. */
  .vu-trad { margin: 6px 0 0; padding: 2px 0 2px 10px; border-left: 2px solid var(--vu-filet); font: 400 14px/1.4 var(--vu-police); white-space: pre-wrap; overflow-wrap: anywhere; }
  .vu-trad small { display: block; margin-top: 3px; font-size: 12px; color: var(--vu-muet); }
  .vu-trad b { display: block; margin-bottom: 2px; font: 600 12px/1.3 var(--vu-police); color: var(--vu-muet); }
  @media (prefers-reduced-motion: reduce) { .vu-btn, .vu-barre > i { transition: none; } .vu-btn:active:not(:disabled) { transform: none; } }
  /* 5.423 (\`modifavantapres\`) : la FRISE des étapes d'une modification d'annonce (une étape = une preuve) et la feuille
     AVANT | APRÈS (ce qui change en vert pastel, ce qui reste en gris, « — » quand VRM ne sait pas). */
  .vu-frise { list-style: none; margin: 0; padding: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px;
    font: 500 12px/1.25 var(--vu-police); color: var(--n-encre-2, var(--vu-muet)); font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .vu-frise li { position: relative; display: grid; justify-items: center; align-content: start; text-align: center; gap: 6px; min-width: 0; }
  .vu-frise li + li::before { content: ''; position: absolute; top: 15px; left: calc(-50% + 20px); right: calc(50% + 20px); height: 2px; border-radius: 2px; background: var(--n-trait, var(--vu-filet)); }
  .vu-frise li[data-etat="faite"] + li::before { background: var(--vu-barre); }
  .vu-fr-i { width: 32px; height: 32px; border-radius: 999px; display: grid; place-items: center; background: var(--n-neutre, var(--vu-teinte)); color: var(--n-encre-2, var(--vu-muet)); }
  .vu-fr-i svg { width: 17px; height: 17px; display: block; }
  .vu-frise [data-etat="faite"] .vu-fr-i { background: var(--vu-chg); color: var(--vu-chg-encre); }
  .vu-frise [data-etat="encours"] .vu-fr-i { background: var(--n-carte, var(--vu-plaque)); color: var(--n-encre, var(--vu-encre)); box-shadow: 0 0 0 2px var(--vu-barre); animation: vu-fr-pouls 1.6s ease-in-out infinite; }
  .vu-frise [data-etat="erreur"] .vu-fr-i { background: var(--vu-ambre-fond); color: var(--vu-ambre); box-shadow: 0 0 0 2px var(--vu-ambre-point); }
  .vu-fr-essai { margin: 6px 0 8px; font-size: 12.5px; line-height: 1.4; color: var(--vu-muet); }
  .vu-fr-essai[data-frise-essai="apprendre"] { color: var(--vu-ambre); font-weight: 600; }
  .vu-fr-t { min-width: 0; overflow-wrap: anywhere; }
  .vu-fr-t b { display: block; font-weight: 600; }
  .vu-frise [data-etat="faite"] .vu-fr-t b, .vu-frise [data-etat="encours"] .vu-fr-t b { color: var(--n-encre, currentColor); }
  .vu-frise [data-etat="erreur"] .vu-fr-t { color: var(--vu-ambre); }
  .vu-frise [data-etat="verif"] .vu-fr-i { background: var(--n-carte, var(--vu-plaque)); color: var(--n-encre, var(--vu-encre)); box-shadow: 0 0 0 2px var(--vu-barre); }
  .vu-fr-t small { display: block; font-size: 11px; font-weight: 500; }
  @keyframes vu-fr-pouls { 0%, 100% { box-shadow: 0 0 0 2px var(--vu-barre); } 50% { box-shadow: 0 0 0 5px var(--vu-teinte); } }
  .vu-aa, .vu-bl { max-width: 880px; }
  .vu-aa { display: grid; gap: 10px; font: 400 14px/1.35 var(--vu-police); color: var(--n-encre, var(--vu-encre)); }
  .vu-aa-tot { font: 650 15px/1.3 var(--vu-police); }
  .vu-aa-note { margin: 0; font-size: 13px; color: var(--n-encre-2, var(--vu-muet)); }
  .vu-aa-l { border: 1px solid var(--n-trait, var(--vu-filet)); border-radius: 14px; background: var(--n-carte, var(--vu-plaque)); color: var(--n-encre, var(--vu-encre)); overflow: hidden; }
  .vu-aa-l > summary { list-style: none; display: grid; grid-template-columns: 44px minmax(0, 1fr) 10px; gap: 6px 10px; align-items: center; min-height: 60px; padding: 8px 12px; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .vu-aa-l > summary::-webkit-details-marker { display: none; }
  .vu-aa-l > summary::after { content: ''; grid-column: 3; grid-row: 1 / span 2; width: 7px; height: 7px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); opacity: .4; justify-self: center; }
  .vu-aa-l[open] > summary::after { transform: rotate(225deg); }
  .vu-aa-l > summary:focus-visible { outline: none; box-shadow: inset var(--vu-anneau); }
  /* 18 déc. : la pastille d'état (.vu-aa-d) sur SA ligne sous le titre, la photo et le chevron sur les deux lignes : à 390 px elle recouvrait « Nouveau lien · … » (banc republier-verif, contrôle C). */
  .vu-aa-l > summary > .vu-aa-img { grid-row: 1 / span 2; }
  .vu-aa-img { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; display: block; background: var(--n-neutre, var(--vu-socle)); }
  .vu-aa-ti { min-width: 0; display: grid; gap: 2px; }
  .vu-aa-ti b { font-weight: 600; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
  .vu-aa-ti small { display: flex; flex-wrap: wrap; gap: 2px 6px; align-items: center; min-width: 0; overflow-wrap: anywhere; color: var(--n-encre-2, var(--vu-muet)); font-size: 12px; }
  .vu-aa-d { grid-column: 2; grid-row: 2; font: 600 13px/1.2 var(--vu-police); white-space: normal; max-width: 100%; text-align: start; justify-self: start; padding: 3px 8px; border-radius: 6px; background: var(--vu-chg); color: var(--vu-chg-encre); font-variant-numeric: tabular-nums; }
  .vu-aa-d[data-ton="ambre"] { background: var(--vu-ambre-fond); color: var(--vu-ambre); }
  .vu-aa-t { display: grid; grid-template-columns: minmax(78px, .7fr) minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--n-trait, var(--vu-filet)); font-variant-numeric: tabular-nums; }
  .vu-aa-t > div { padding: 8px 10px; min-width: 0; border-top: 1px solid var(--n-trait, var(--vu-filet)); overflow-wrap: anywhere; }
  .vu-aa-t > .h { border-top: 0; font: 600 12px/1.3 var(--vu-police); color: var(--n-encre-2, var(--vu-muet)); }
  .vu-aa-t > .k { color: var(--n-encre-2, var(--vu-muet)); font-size: 13px; }
  .vu-aa-t > [data-v="meme"] { color: var(--n-encre-2, var(--vu-muet)); }
  .vu-aa-t > [data-v="chg"] { background: var(--vu-chg); color: var(--vu-chg-encre); font-weight: 600; }
  .vu-aa-t > [data-v="inconnu"] { color: var(--n-encre-2, var(--vu-muet)); }
  .vu-aa-t .vu-aa-img { width: 56px; height: 56px; }
  .vu-aa-t > .plein { grid-column: 2 / -1; }
  .vu-aa-champs { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 6px; }
  .vu-aa-champs li { padding: 2px 8px; border-radius: 6px; background: var(--n-neutre, var(--vu-teinte)); color: var(--n-encre-2, var(--vu-muet)); font-size: 12px; line-height: 20px; }
  .vu-aa-champs li[data-c="corrige"] { background: var(--vu-chg); color: var(--vu-chg-encre); }
  .vu-aa-champs li[data-c="manque"] { background: var(--vu-ambre-fond); color: var(--vu-ambre); font-weight: 600; }
  .vu-bl { display: grid; gap: 8px; }
  .vu-bl-tot { font: 650 15px/1.3 var(--vu-police); color: inherit; }
  .vu-bl-l { font: 400 14px/1.35 var(--vu-police); }
  .vu-bl-c { display: grid; gap: 10px; padding: 0 12px 12px; }
  .vu-bl-c > .vu-aa-t { border: 1px solid var(--n-trait, var(--vu-filet)); border-radius: 10px; overflow: hidden; }
  .vu-bl-c > .vu-frise { padding-top: 4px; }
  .vu-bl-r { margin: 0; color: var(--vu-ambre); font-size: 13px; }
  .vu-bl-g { display: flex; flex-wrap: wrap; gap: 8px; }
  .vu-bl-g .vu-btn, .vu-bl-g .vu-lien { min-height: 44px; }
  .vu-bl-g a.vu-btn { width: auto; }
  @media (prefers-reduced-motion: reduce) { .vu-frise [data-etat="encours"] .vu-fr-i { animation: none; } }
  /* ══ 5.427 — feuille commune « 2ᵉ jet » : la plaque N° fine (20 px, gris très clair, encre, plus de kraft
     ni d'œillet), le bouton à contour fin et rayon 8, le plein à l'encre compact sans halo, le secondaire blanc à contour,
     le segmenté léger. Présentation seule. ══ */
  .vu-n { height: 20px; padding: 0 6px; gap: 2px; align-items: center; border-radius: 5px; clip-path: none; box-shadow: inset 0 0 0 1px var(--vu-kraft-bord); font: 600 12px/20px var(--vu-police); }
  .vu-n::before { display: none; }
  .vu-n small { font-size: 11px; font-weight: 500; }
  .vu-n.vu-grand { height: 22px; padding: 0 7px; font-size: 14px; line-height: 22px; clip-path: none; }
  .vu-n.vu-grand small { font-size: 12px; }
  .vu-btn { border-radius: 8px; font: 500 14px/20px var(--vu-police); gap: 6px; }
  .vu-plein { min-height: 44px; font-size: 14px; font-weight: 600; box-shadow: none; }
  .vu-sec { background: var(--vu-plaque); color: var(--vu-encre); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .vu-sec:active:not(:disabled) { background: var(--vu-plaque-2); }
  .vu-coque > .vu-sec, .vu-sur-coque .vu-sec { background: var(--vu-plaque); color: var(--vu-encre); }
  .vu-lien { font-weight: 500; }
  .vu-seg { gap: 2px; padding: 2px; border-radius: 10px; background: var(--vu-socle); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .vu-seg button { border-radius: 8px; font: 500 13px/1.2 var(--vu-police); }
  .vu-seg button[aria-selected="true"], .vu-seg button[aria-pressed="true"] { box-shadow: 0 1px 2px rgb(16 24 40/.08), inset 0 0 0 1px var(--vu-filet); }
  .vu-bandeau { border-radius: 10px; font: 500 13px/1.3 var(--vu-police); }
  .vu-toast { border-radius: 10px; font: 500 14px/1.4 var(--vu-police); }
  /* ══ fin 5.427 (feuille commune) ══ */
  `;
  // ══ 9 déc. (Julien : le design v4 « sobre, minimaliste », validé dans l'app) — LES JETONS DE LA v4 ═══════════════════════
  //  Recopiés de src/natif/v3.css (`--n-v3-*`, sombre = `:root[data-theme="dark"]`, clair = `:root`) : page #0B0B0D, cartes
  //  #17171A SANS bordure, surface 2 #202024, filet #26262B, encre #F5F5F7, gris #8E8E95, gris faible #5C5C63 ; LE plein est
  //  BLANC, texte noir (clair : l'encre #16181D, texte blanc). `audit-couleurs-app.cjs` et `audit-extension-v4.cjs` les
  //  comparent à v3.css. Le doublon de N° reste celui de jetons.css ; aucun vert dans le panneau (décision du 1er déc.).
  const APP_CLAIR = { 'vif': '#0B7A82', 'n-fond': '#F2F2F4', 'n-carte': '#FFFFFF', 'n-carte-2': '#EDEDF0', 'n-bord': '#E4E4E8', 'n-trait': '#E6E6EA',
    'n-encre': '#16181D', 'n-texte': '#16181D', 'n-encre-2': '#6B6B73', 'n-encre-3': '#6E6E76', 'n-appui': '#EDEDF0',
    'n-ambre': '#16181D', 'n-ambre-fond': '#EDEDF0', 'n-ambre-bord': '#E6E6EA', 'n-gris': '#3A3A42', 'n-gris-fond': '#EDEDF0', 'n-gris-bord': '#E6E6EA',
    'n-inverse': '#16181D', 'n-sur-inverse': '#FFFFFF', 'n-doublon': '#BF2A21',
    'n-accent': '#16181D', 'n-plein': '#16181D', 'n-sur-plein': '#FFFFFF', 'n-teinte': 'rgb(22 24 29 / .06)', 'n-neutre': '#EDEDF0', 'n-filet': '#E6E6EA',
    'n-vert': '#16181D', 'n-vert-fond': '#EDEDF0', 'n-vert-bord': '#E6E6EA', 'n-teal': '#3A3A42', 'n-teal-fond': '#EDEDF0', 'n-teal-bord': '#E6E6EA', 'n-perle-1': '#16181D', 'n-perle-2': '#16181D', 'n-sur-perle': '#FFFFFF', 'n-laterale': '#F2F2F4' };
  // (17 déc., train #2226) « Noir vivant » : l'encre, ses gris et le plein du sombre suivent v3.css (texte #FFFFFF, gris #9A9AA1, faible #8A8A91).
  const APP_SOMBRE = { 'vif': '#5EC8CF', 'n-fond': '#0B0B0D', 'n-carte': '#17171A', 'n-carte-2': '#202024', 'n-bord': '#26262B', 'n-trait': '#26262B',
    'n-encre': '#FFFFFF', 'n-texte': '#FFFFFF', 'n-encre-2': '#9A9AA1', 'n-encre-3': '#8A8A91', 'n-appui': '#202024',
    'n-ambre': '#FFFFFF', 'n-ambre-fond': '#202024', 'n-ambre-bord': '#26262B', 'n-gris': '#D4D4D9', 'n-gris-fond': '#202024', 'n-gris-bord': '#26262B',
    'n-inverse': '#F5F5F7', 'n-sur-inverse': '#000000', 'n-doublon': '#FF7A6E',
    'n-accent': '#FFFFFF', 'n-plein': '#FFFFFF', 'n-sur-plein': '#000000', 'n-teinte': 'rgb(245 245 247 / .08)', 'n-neutre': '#202024', 'n-filet': '#26262B',
    'n-vert': '#FFFFFF', 'n-vert-fond': '#202024', 'n-vert-bord': '#26262B', 'n-teal': '#C9C9CF', 'n-teal-fond': '#202024', 'n-teal-bord': '#26262B', 'n-perle-1': '#FFFFFF', 'n-perle-2': '#FFFFFF', 'n-sur-perle': '#000000', 'n-laterale': '#0B0B0D' };
  // Les jetons de l'extension (`--vu-*`, et ceux de la petite carte) tirés des mêmes valeurs.
  const derives = (c) => ({ 'vu-coque-uni': c['n-fond'], 'vu-coque': 'none', 'vu-sur': c['n-encre'], 'vu-sur-2': c['n-encre-2'], 'vu-plaque': c['n-carte'], 'vu-plaque-2': c['n-carte-2'],
    'vu-encre': c['n-encre'], 'vu-muet': c['n-encre-2'], 'vu-filet': c['n-trait'], 'vu-plein': c['n-plein'], 'vu-plein-appui': c['n-encre-2'], 'vu-plein-encre': c['n-sur-plein'],
    'vu-plein-sur-plaque': c['n-plein'], 'vu-plein-sur-plaque-encre': c['n-sur-plein'], 'vu-teinte': c['n-teinte'], 'vu-teinte-appui': c['n-appui'], 'vu-teinte-encre': c['n-encre'],
    'vu-lien': c['n-encre'], 'vu-anneau': `0 0 0 3px ${c['n-encre-3']}`, 'vu-ambre': c['n-encre'], 'vu-ambre-point': c['n-encre'], 'vu-ambre-fond': c['n-ambre-fond'], 'vu-ok': c['n-encre'],
    'vu-socle': c['n-appui'], 'vu-barre': c['n-encre'], 'vu-kraft': c['n-carte-2'], 'vu-kraft-encre': c['n-encre'], 'vu-kraft-doux': c['n-encre-2'], 'vu-kraft-bord': c['n-bord'],
    'vu-toast': c['n-inverse'], 'vu-toast-encre': c['n-sur-inverse'], 'vu-chg': c['n-appui'], 'vu-chg-encre': c['n-encre'],
    fond: c['n-fond'], carte: c['n-carte'], texte: c['n-encre'], doux: c['n-encre-2'], pale: c['n-encre-3'], accent: c['n-encre'], ambre: c['n-encre'], diode: c['n-encre'],
    verre: c['n-carte'], anneau: c['n-encre-3'], 'fond-carte': c['n-carte'], porc1: c['n-carte'], porc2: c['n-carte'], creux: c['n-appui'], 'plaque-t': c['n-encre'] });
  const decl = (c) => Object.entries(Object.assign({}, c, derives(c))).map(([k, v]) => `--${k}:${v};`).join('');
  const CLAIR_APP = decl(APP_CLAIR), SOMBRE_APP = decl(APP_SOMBRE);
  // Posée EN DERNIER dans une racine (après les feuilles de la carte et de l'écran plein) : elle gagne partout où les
  // anciennes valeurs (vert sapin, ambre, bleu-nuit) étaient écrites.
  const CSS_COULEURS_APP = `
  /* (Sélecteurs aussi précis que ceux d'avant — \`:host(:not([data-theme=…])) .carte[data-grand]\`, \`.vu-racine:not(…)\` — et posés après : ils gagnent.) */
  :host(:not([data-theme="vrm-aucun"])), :host(:not([data-theme="vrm-aucun"])) .carte[data-grand], .vu-racine.vu-racine.vu-racine { ${SOMBRE_APP} }
  /* 5.478 (Julien, 1er déc. : « le gris foncé de l'app, identique ») : le PANNEAU est sombre par défaut, comme l'app ;
     clair seulement si l'app est en « Clair », ou en « Automatique » sur un appareil clair (data-theme="auto"). */
  @media (prefers-color-scheme: light) { :host([data-theme="auto"]), :host([data-theme="auto"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine:not([data-theme="sombre"]) { ${CLAIR_APP} } }
  :host([data-theme="sombre"]), :host([data-theme="sombre"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine[data-theme="sombre"] { ${SOMBRE_APP} }
  :host([data-theme="clair"]), :host([data-theme="clair"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine[data-theme="clair"] { ${CLAIR_APP} }
  .vu-point { background: var(--vu-sur-2); box-shadow: none; }
  .vu-point[data-k="geste"] { background: var(--vu-sur); box-shadow: none; }
  /* 5.551 (Julien, 5 déc.) La carte « en cours » du panneau : « Tout arrêter » sur toute la largeur, la touche grise (jamais un
     plein crème). */
  .carte[data-grand] .principal[data-fav="encours"] [data-fav-arreter].vu-arret { width: 100%; min-height: 48px; margin-top: 10px; border-radius: 12px; background: var(--n-carte-2, #202024); color: var(--n-encre, #F5F5F7); border: 1px solid var(--n-bord, #26262B); box-shadow: none; font-weight: 650; }
  /* ══ 9 déc. — LES FORMES DE LA v4 (src/natif/v4.css, maquette docs/design/maquettes-validees/v4) ══════════════════════════
     Posées EN DERNIER, comme les couleurs : cartes et listes SANS bordure ni ombre (rayon 22, filet entre les rangées), LE plein
     blanc à rayon plein (texte noir ; clair : l'encre), les autres gestes en touches grises plates, la pilule choisie blanche,
     la plaque N° sur la surface 2, des vignettes rayon 14. Seulement le dessin : aucun texte, aucune fonction, aucune garde.
     «scripts/audit-extension-v4.cjs» exige ces formes et l'absence des anciennes couleurs. */
  [data-v4-ext] { --v4-rayon: 22px; }
  .vu-coque { border: 0 !important; border-radius: 22px !important; box-shadow: 0 0 0 1px var(--n-trait), 0 24px 60px -24px rgb(0 0 0 / .7) !important; }
  .vu-plaque { border-radius: 22px !important; box-shadow: none !important; background: var(--n-carte) !important; }
  .vu-btn.vu-plein, .vu-plein, .carte[data-grand].carte .vx6 .vu-btn.vu-plein, .carte[data-grand].carte .vx6 .vu-plein, .carte[data-grand].carte .vx6 .vu-plein:hover:not(:disabled) {
    background: var(--n-plein) !important; background-image: none !important; color: var(--n-sur-plein) !important; box-shadow: none !important;
    border-radius: 12px !important; font-weight: 600 !important; filter: none !important; text-shadow: none !important; }
  .vu-plein { min-height: 54px; font-size: 16px; }
  .vu-plein:active:not(:disabled) { opacity: .85; }
  .vu-sec, .vu-btn.vu-arret, .carte[data-grand].carte .vx6 .corps6 .vu-btn:not(.vu-plein):not(.vu-lien), .carte[data-grand].carte .vx6 .imp6,
  .carte[data-grand].carte .vx6 .filtre5, .carte[data-grand].carte .vx6 details.cols5 > summary, .carte[data-grand].carte .vx6 .pu6, .carte[data-grand].carte .vx6 .fl-puce,
  .carte[data-grand].carte .principal[data-fav="encours"] [data-fav-arreter].vu-arret {
    background-color: var(--n-carte-2) !important; color: var(--n-encre) !important; box-shadow: none !important; border-color: transparent !important; border-radius: 12px !important; }
  .carte[data-grand].carte .vx6 .vu-btn.vu-lien, .carte[data-grand].carte .vx6 .vu-lien { background-color: transparent !important; }
  .carte[data-grand].carte .tete6 .vu-btn:not(.vu-plein), .carte[data-grand].carte .ext6 .vu-btn:not(.vu-plein) { box-shadow: none !important; border-radius: 12px !important; }
  .carte[data-grand].carte .vx6 .ext6 .vu-btn:not(.vu-plein):not(.vu-lien), .carte[data-grand].carte .vx6 .corps6 .ext6 .vu-btn:not(.vu-plein):not(.vu-lien) { background-color: transparent !important; }
  /* Les pilules et segments : 36 dessinés (44 touchés), la choisie BLANCHE, texte noir ; les autres sans contour. */
  .vu-seg { background: var(--n-carte) !important; border-radius: 12px !important; }
  .vu-seg button { border-radius: 10px !important; }
  .vu-seg button[aria-selected="true"], .vu-seg button[aria-pressed="true"],
  .carte[data-grand].carte .vx6 .vu-seg button[aria-selected="true"], .carte[data-grand].carte .vx6 .vu-seg button[aria-pressed="true"], .carte[data-grand].carte .vx6 .seg6 button[aria-selected="true"], .carte[data-grand].carte .vx6 .seg6 button[aria-pressed="true"],
  .carte[data-grand].carte .vx6 .pu6[aria-pressed="true"], .carte[data-grand].carte .vx6 .fl-puce[aria-pressed="true"], .carte[data-grand].carte .vx6 .filtre5[aria-pressed="true"] {
    background-color: color-mix(in srgb, var(--n-encre) 12%, transparent) !important; color: var(--n-encre) !important;
    background-image: radial-gradient(circle at 11px 50%, var(--n-encre) 0 3px, transparent 3.6px) !important; background-repeat: no-repeat !important;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--n-encre) 18%, transparent) !important; padding-inline-start: 22px !important; }
  .carte[data-grand].carte .vx6 .vu-seg button[aria-selected="true"] b, .carte[data-grand].carte .vx6 .seg6 button[aria-pressed="true"] b, .carte[data-grand].carte .vx6 .seg6 button[aria-selected="true"] b { color: inherit !important; opacity: .6; }
  .carte[data-grand].carte .vx6 .vu-seg, .carte[data-grand].carte .vx6 .seg6 { background: transparent !important; }
  .carte[data-grand].carte .vx6 .vu-seg button:not([aria-selected="true"]):not([aria-pressed="true"]), .carte[data-grand].carte .vx6 .seg6 button:not([aria-selected="true"]):not([aria-pressed="true"]) { background-color: var(--n-carte) !important; box-shadow: none !important; color: var(--n-encre-2) !important; border-radius: 10px !important; }
  /* (24 déc., repris de #2155 « robot-accompagne », 17 déc.) Sous « .corps6 », la règle grise des boutons (0,8,0 !important) passait
     AVANT la case choisie (0,6,1) : la teinte et le filet de la choisie étaient effacés, seul le point restait. La case choisie
     d'un segment reprend SON dessin (teinte d'encre 12 %, filet 18 %), plus spécifique (0,10,1). */
  .carte[data-grand].carte .vx6 .corps6 :is(.seg6, .vu-seg) > button.vu-btn:is([aria-pressed="true"], [aria-selected="true"]):not(.vu-plein) {
    background-color: color-mix(in srgb, var(--n-encre) 12%, transparent) !important; color: var(--n-encre) !important;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--n-encre) 18%, transparent) !important; }
  /* Les champs : la surface, sans contour (le focus dessine l'encre). */
  .carte[data-grand].carte .vx6 .cherche5, .carte[data-grand].carte .vx6 .act5, .carte[data-grand].carte .vx6 .prix6, .carte[data-grand].carte .vx6 select,
  .carte[data-grand].carte .vx6 .champ6 input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), .carte[data-grand].carte .vx6 .env6-libre input, .carte[data-grand].carte .vx6 textarea {
    background-color: var(--n-carte) !important; box-shadow: none !important; border-radius: 14px !important; }
  .carte[data-grand].carte .vx6 textarea { border: 0 !important; }
  .carte[data-grand].carte .vx6 .cherche5:focus, .carte[data-grand].carte .vx6 .act5:focus, .carte[data-grand].carte .vx6 .champ6 input:focus, .carte[data-grand].carte .vx6 .prix6:focus, .carte[data-grand].carte .vx6 textarea:focus { box-shadow: inset 0 0 0 1.5px var(--n-encre) !important; }
  /* La page : le fond, une en-tête sans barre (grand titre), la latérale au fond, l'onglet choisi sur la carte. */
  .carte[data-grand].carte, .carte[data-grand].carte .main6, .carte[data-grand].carte .corps6 { background: var(--n-fond) !important; }
  .carte[data-grand].carte .tete6, .carte[data-grand].carte .barre6 { background: var(--n-fond) !important; border-bottom: 0 !important; }
  .carte[data-grand].carte .tete6 h1 { font-weight: 700 !important; letter-spacing: -.3px !important; }
  .carte[data-grand].carte .compte6 { border: 0 !important; background: var(--n-carte) !important; }
  .carte[data-grand].carte .side6 { background: var(--n-laterale) !important; border-color: var(--n-trait) !important; }
  .carte[data-grand].carte .nav6 { border-radius: 14px !important; }
  .carte[data-grand].carte .nav6[aria-current="page"] { background: var(--n-carte) !important; color: var(--n-encre) !important; }
  @media (max-width: 760px) {
    .carte[data-grand].carte .side6 { background: var(--n-fond) !important; }
    .carte[data-grand].carte .side6 > .nav6[aria-current="page"], .carte[data-grand].carte .side6 .plusb6[aria-current="page"], .carte[data-grand].carte .side6 .plusb6[aria-expanded="true"] { background: transparent !important; color: var(--n-encre) !important; }
  }
  /* Les listes : une carte rayon 22, sans bordure ni ombre, un filet entre deux rangées. */
  .carte[data-grand].carte .table6, .carte[data-grand].carte .corps6 .table5, .carte[data-grand].carte .carte5, .vu-aa-l {
    border: 0 !important; border-radius: 22px !important; box-shadow: none !important; background: var(--n-carte) !important; }
  .carte[data-grand].carte .th6r { background: var(--n-carte) !important; border-bottom-color: var(--n-trait) !important; }
  .carte[data-grand].carte .table6 li[data-coche] > .tr6 { background: var(--n-carte-2) !important; }
  .carte[data-grand].carte .tu6 { border: 0 !important; box-shadow: none !important; border-radius: 22px !important; background: var(--n-carte) !important; }
  /* Vignettes : carré sombre rayon 14, sans liseré. */
  .carte[data-grand].carte .art6 .vig, .carte[data-grand].carte .rang .vig, .carte[data-grand].carte .fl-r-l .vig, .carte[data-grand].carte .fl-r-l img, .carte[data-grand].carte .vig6, .carte[data-grand].carte .ov7-art img {
    border-radius: 14px !important; background: var(--n-carte-2) !important; box-shadow: none !important; }
  /* La plaque N° : la surface 2, l'encre, plate (plus de métal ni de dégradé). */
  .carte[data-grand].carte .plaque, .carte[data-grand].carte .vu-n, .vu-n {
    background: var(--n-carte-2) !important; background-image: none !important; color: var(--n-encre) !important; box-shadow: none !important; text-shadow: none !important; border-radius: 7px !important; }
  .carte[data-grand].carte .plaque *, .carte[data-grand].carte .vu-n small { color: var(--n-encre-2) !important; opacity: 1 !important; text-shadow: none !important; }
  /* Les étiquettes d'état : une pilule grise plate, sans liseré. */
  .carte[data-grand].carte .et6, .carte[data-grand].carte .et5, .carte[data-grand].carte .st5 { background: var(--n-carte-2) !important; color: var(--n-encre-2) !important; box-shadow: none !important; }
  .carte[data-grand].carte .et6[data-statut="nouveau"], .carte[data-grand].carte .et6[data-statut="a_expedier"], .carte[data-grand].carte .st5[data-statut="nouveau"], .carte[data-grand].carte .et6[data-ton="ambre"] { color: var(--n-encre) !important; }
  .carte[data-grand].carte .vx6 input[type=checkbox]:not(.sw7), .vu-racine input[type=checkbox] { accent-color: var(--n-encre); }
  /* ══ 21 déc. (Julien, l'app d'abord — B21/B22 de src/natif/boutons-parfaits.css) PLUS DE CAPSULE dans le panneau : le plein et
     les touches en rayon 12, les filtres et segments en rayon 10 ; au repos un filtre est une tuile CALME (filet de l'encre à
     12 %) ; choisi = la tuile éclaircie (l'encre à 12 %) + une DIODE d'encre de 6 px à gauche, jamais un aplat blanc. Le compte
     choisi en tête et « Mis à jour » : rayon 12. Banc : scripts/bancs/ext-offres-panneau.cjs (aucune capsule, choisi = diode). */
  .carte[data-grand].carte .vx6 .filtre5, .carte[data-grand].carte .vx6 .pu6, .carte[data-grand].carte .vx6 .fl-puce { border-radius: 10px !important; }
  .carte[data-grand].carte .vx6 :is(.filtre5, .pu6, .fl-puce):not([aria-pressed="true"]), .carte[data-grand].carte .vx6 .seg6 button:not([aria-selected="true"]):not([aria-pressed="true"]) {
    background-color: transparent !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--n-encre) 12%, transparent) !important; }
  .carte[data-grand].carte .vx6 .seg6 button[aria-pressed="true"] b, .carte[data-grand].carte .vx6 .seg6 button[aria-selected="true"] b, .carte[data-grand].carte .vx6 .vu-seg button[aria-selected="true"] b { opacity: .85; }
  .carte[data-grand].carte .compte6, .carte[data-grand].carte .tete6 .maj6, .carte[data-grand].carte .tete6 button:not(.fermer):not([aria-label]) { border-radius: 12px !important; }
  /* 22 déc. (coordinateur, la règle de l'app : plus de capsule) Les étiquettes d'état (« En vente », « À expédier »…) : du
     TEXTE et une diode de 6 px devant, sans fond ni rayon ; la diode prend la couleur du texte (encre pour un geste, gris sinon). */
  .carte[data-grand].carte :is(.et6, .et5, .st5).et-diode, .carte[data-grand].carte .et6.et6, .carte[data-grand].carte .et5.et5, .carte[data-grand].carte .st5.st5, .et6.et6.et6, .et5.et5.et5, .st5.st5.st5 {
    background-color: transparent !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 0 0 12px !important;
    background-image: radial-gradient(circle at 3px 50%, currentColor 0 3px, transparent 3.6px) !important; background-repeat: no-repeat !important; }
  /* ══ fin v4 ══ */
  `;
  // ══ 23 déc. (ext-design, Julien : « améliore le design de l'extension, de beaux boutons, en accord avec VRM ») ═══════════════
  //  LES TOUCHES DE COULEUR ET LE MOUVEMENT DE L'APP (src/natif/touches-couleur.css, src/natif/mouvement-v5.css), posés APRÈS
  //  les couleurs de l'app, dans chaque racine. Trois teintes OKLCH de même clarté, chacune UN sens, JAMAIS en aplat (un point,
  //  une diode, un chiffre) :  sauge = fait / gagné · glacier = bouge seul · sable = geste à faire (valeurs :
  //  TOUCHES_SOMBRE / TOUCHES_CLAIR ci-dessous). Pas d'orange, pas de violet ; le rouge reste au doublon de N°. Le plein
  //  reste blanc. Mouvement : jamais linéaire, 160–260 ms, sortie ≈ 70 %, transform seulement, rien sous prefers-reduced-motion.
  //  Seulement le dessin : aucun texte, aucune fonction, aucune garde. `scripts/audit-ext-touches.cjs` le juge.
  const TOUCHES_SOMBRE = '--t-sauge:#9ED7B5;--t-glacier:#9BD1E1;--t-sable:#DAC593;--t-fond:16%;';
  const TOUCHES_CLAIR = '--t-sauge:#29734E;--t-glacier:#1D6E82;--t-sable:#6E6418;--t-fond:12%;';
  const STATUTS_TOUCHE = { sauge: ['finalisee', 'fait', 'envoye', 'ok', 'deja', 'relancee'], glacier: ['en_route', 'cours', 'attente', 'depose'], sable: ['a_expedier', 'nouveau', 'offre', 'a_relancer'] };
  const selStatuts = (l) => l.map((k) => `:is(.et6, .et5, .st5)[data-statut="${k}"]`).join(', ');
  const CSS_TOUCHES = `
  :host, :host .carte[data-grand], .vu-racine.vu-racine.vu-racine { ${TOUCHES_SOMBRE}
    --m-sortie: cubic-bezier(.23, 1, .32, 1); --m-tiroir: cubic-bezier(.32, .72, 0, 1); --m-appui: 160ms; --m-entree: 220ms; --m-sortie-d: 160ms;
    --vu-e-appui: 160ms cubic-bezier(.23, 1, .32, 1); --vu-e-retour: 200ms cubic-bezier(.23, 1, .32, 1); }
  @media (prefers-color-scheme: light) { :host([data-theme="auto"]), :host([data-theme="auto"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine:not([data-theme="sombre"]) { ${TOUCHES_CLAIR} } }
  :host([data-theme="sombre"]), :host([data-theme="sombre"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine[data-theme="sombre"] { ${TOUCHES_SOMBRE} }
  :host([data-theme="clair"]), :host([data-theme="clair"]) .carte[data-grand], .vu-racine.vu-racine.vu-racine[data-theme="clair"] { ${TOUCHES_CLAIR} }
  /* Les étiquettes d'état : la DIODE prend la teinte de son sens, le mot reste à l'encre ou au gris. */
  :is(.et6, .et5, .st5) { --t-d: currentColor; }
  ${selStatuts(STATUTS_TOUCHE.sauge)} { --t-d: var(--t-sauge); }
  ${selStatuts(STATUTS_TOUCHE.glacier)} { --t-d: var(--t-glacier); }
  ${selStatuts(STATUTS_TOUCHE.sable)}, :is(.et6, .et5, .st5)[data-ton="ambre"] { --t-d: var(--t-sable); }
  .carte[data-grand].carte.carte :is(.et6, .et5, .st5):is(.et6, .et5, .st5), .et6.et6.et6.et6, .et5.et5.et5.et5, .st5.st5.st5.st5 { background-image: radial-gradient(circle at 3px 50%, var(--t-d) 0 3px, transparent 3.6px) !important; }
  /* La fenêtre du logo : le point d'état (prêt = sauge, un geste = sable). */
  .vu-racine .point.ok { background: var(--t-sauge); }
  .vu-racine .point.geste { background: var(--t-sable); }
  /* ── LES CARTES D'AUTOMATISATION (une carte par automatisation, comme l'app) ── */
  .carte[data-grand].carte .au8-l { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 4px 16px 16px 12px; background: transparent; }
  @media (max-width: 760px) { .carte[data-grand].carte .au8-l { padding: 4px 16px 24px; } }
  /* « pas su » : l'interrupteur dit déjà « — » ; la ligne d'état ne le répète pas (le même signe jamais deux fois). */
  .carte[data-grand].carte .au8-et[data-etat="pas-su"] { visibility: hidden; }
  /* Allumé / Éteint tout court : l'interrupteur le dit déjà ; la ligne ne parle que pour AJOUTER (fait aujourd'hui, arrêt et
     sa raison, « Toujours »). Sans interrupteur (Réponses rapides), elle reste : c'est le seul endroit qui dit l'état. */
  .carte[data-grand].carte .au8:has(.sw7) .au8-et[data-simple] { visibility: hidden; }
  /* Le retour « ‹ Paramètres » : un geste de navigation comme les autres écrans du panneau, sans soulignement. */
  .carte[data-grand].carte .par6-retour { text-decoration: none; color: var(--n-encre); font-weight: 600; gap: 2px; padding: 0 8px 0 4px; border-radius: 12px; }
  .carte[data-grand].carte .par6-retour:active { background: var(--n-carte); }
  .carte[data-grand].carte [data-auto-vue="liste"] .au8 .au6-i.au8-b[aria-selected="true"] { box-shadow: none; }
  .carte[data-grand].carte .au6-li.au8 { position: relative; display: block; padding: 0; border: 0; border-radius: 22px; background: var(--n-carte); }
  .carte[data-grand].carte .au8 .au6-i.au8-b { display: flex; flex-direction: column; align-items: stretch; gap: 12px; width: 100%; min-height: 0; padding: 16px 16px 12px; border: 0; border-radius: 22px; background: transparent; box-shadow: none; text-align: left; }
  .carte[data-grand].carte .au8 .au8-b .mil { display: flex; flex-direction: column; gap: 3px; padding-right: 64px; min-width: 0; }
  .carte[data-grand].carte .au8 .au8-b .ti { font: 600 15px/20px var(--vu-police); color: var(--n-encre); letter-spacing: -.01em; }
  .carte[data-grand].carte .au8 .au8-b .me, .carte[data-grand].carte .au8 .au8-b .me.me { display: block !important; max-width: none; white-space: normal; overflow: visible; font: 400 13px/18px var(--vu-police); color: var(--n-encre-2); }
  .carte[data-grand].carte .au8 > .sw7, .carte[data-grand].carte .au8 > .au6-v { position: absolute; top: 12px; right: 14px; margin: 0; }
  .carte[data-grand].carte .au8 > .au6-v { top: 16px; }
  .carte[data-grand].carte .au8 .au8-e { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 32px; padding-top: 10px; border-top: .5px solid var(--n-trait); }
  .carte[data-grand].carte .au8 .au8-et { --t-d: var(--n-encre-3); padding-left: 14px; font: 600 13px/18px var(--vu-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums;
    background: radial-gradient(circle at 4px 50%, var(--t-d) 0 4px, transparent 4.6px) no-repeat; }
  .carte[data-grand].carte .au8 .au8-et[data-etat="on"] { --t-d: var(--t-glacier); color: var(--n-encre); }
  .carte[data-grand].carte .au8 .au8-et[data-etat="pause"] { --t-d: var(--t-sable); color: var(--n-encre); }
  .carte[data-grand].carte .au8 .au8-et[data-etat="pas-su"] { padding-left: 0; background: none; }
  .carte[data-grand].carte .au8 .au8-r { display: inline-flex; align-items: center; gap: 6px; font: 600 14px/18px var(--vu-police); color: var(--n-encre); white-space: nowrap; }
  .carte[data-grand].carte .au8 .au8-r i { font-style: normal; font-size: 18px; line-height: 1; color: var(--n-encre-3); }
  .carte[data-grand].carte .au8 .au6-i.au8-b[aria-selected="true"] { background: transparent; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--n-encre) 38%, transparent); }
  .carte[data-grand].carte .au8 .au6-i.au8-b:focus-visible { outline: 2px solid var(--n-encre); outline-offset: 2px; }
  /* ── PARAMÈTRES : des groupes en cartes (comme Ma journée) — le titre au-dessus, des rangées sur la carte rayon 22, un filet
     indenté entre deux rangées, une colonne lisible (760 px au plus) ; le plein de l'Accueil respire au-dessus de sa carte. ── */
  .carte[data-grand].carte .par5[data-par-menu] { max-width: 760px; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 { margin: 0 0 22px; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > h3 { margin: 0 0 8px; padding: 0 4px; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r { min-height: 52px; padding: 10px 16px; border: 0; background: var(--n-carte); border-radius: 0; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r + .par6-r { background-image: linear-gradient(var(--n-trait), var(--n-trait)); background-size: calc(100% - 16px) .5px; background-position: 16px 0; background-repeat: no-repeat; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > h3 + .par6-r, .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r:first-child { border-top-left-radius: 22px; border-top-right-radius: 22px; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r:last-child { border-bottom-left-radius: 22px; border-bottom-right-radius: 22px; }
  .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r i { color: var(--n-encre-3); }
  .carte[data-grand].carte .impn6 { margin-bottom: 14px; }
  /* ── LE MOUVEMENT (les cinq règles de l'app) ── */
  @media (prefers-reduced-motion: no-preference) {
    .vu-btn, .carte[data-grand].carte :is(.rg5, .nav6, .par6-r, .au8-b, .sw7, .filtre5, .pu6, .fl-puce, .vu-seg button) {
      transition: transform var(--m-appui) var(--m-sortie), background-color var(--m-appui) var(--m-sortie), box-shadow var(--m-appui) var(--m-sortie), opacity var(--m-appui) var(--m-sortie); }
    .vu-btn:active:not(:disabled), .carte[data-grand].carte :is(.nav6, .filtre5, .pu6, .fl-puce, .vu-seg button):active:not(:disabled) { transform: scale(.97); }
    .carte[data-grand].carte :is(.rg5, .par6-r, .au8-b):active:not(:disabled) { transform: scale(.985); }
    .carte[data-grand].carte .par5[data-par-menu] .grp5 > .par6-r:active { transform: none; background-color: var(--n-carte-2); }
    .carte[data-grand].carte .sw7::after { transition: transform 220ms var(--m-sortie), background-color 220ms var(--m-sortie) !important; }
    @keyframes vrm-m-nait { from { transform: translate3d(0, -4px, 0) scale(.97); } to { transform: none; } }
    @keyframes vrm-m-monte { from { transform: translate3d(0, 8px, 0); } to { transform: none; } }
    .carte[data-grand].carte .conf5 { transform-origin: 50% 0; animation: vrm-m-nait var(--m-entree) var(--m-sortie) both; }
    .carte[data-grand].carte .au8-l > .au8 { animation: vrm-m-monte 240ms var(--m-sortie) both; }
    .carte[data-grand].carte .au8-l > .au8:nth-child(2) { animation-delay: 18ms; } .carte[data-grand].carte .au8-l > .au8:nth-child(3) { animation-delay: 36ms; }
    .carte[data-grand].carte .au8-l > .au8:nth-child(4) { animation-delay: 54ms; } .carte[data-grand].carte .au8-l > .au8:nth-child(n+5) { animation-delay: 72ms; }
  }
  @media (prefers-reduced-motion: reduce) {
    .vu-btn, .carte[data-grand].carte :is(.rg5, .nav6, .par6-r, .au8-b, .sw7, .filtre5, .pu6, .fl-puce, .vu-seg button, .conf5, .au8) { transition: none !important; animation: none !important; transform: none !important; }
    .carte[data-grand].carte .sw7::after { transition: none !important; }
  }
  `;
  function couleursApp(racine) {
    try {
      if (!racine || (racine.querySelector && racine.querySelector('style[data-vrm-couleurs-app]'))) return;
      const st = document.createElement('style'); st.setAttribute('data-vrm-couleurs-app', ''); st.textContent = CSS_COULEURS_APP;
      racine.appendChild(st);
      // 23 déc. (ext-design) : les touches de couleur et le mouvement de l'app, juste après (elles gagnent sur les couleurs).
      const tt = document.createElement('style'); tt.setAttribute('data-vrm-touches', ''); tt.textContent = CSS_TOUCHES;
      racine.appendChild(tt);
    } catch (_) {}
  }
  // La même feuille pour un élément de PAGE (bandeaux et messages brefs de lbc.js, vc-depot.js,
  // ebay.js) : un seul <style id="vrm-ui-page"> dans le document, des sélecteurs à nous seuls.
  const CSS_PAGE = `
  [data-vrm-ui] { all: initial; }
  [data-vrm-ui] { ${SOMBRE_APP} --vu-police: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif; }
  @media (prefers-color-scheme: light) { [data-vrm-ui] { ${CLAIR_APP} } }
  [data-vrm-ui="toast"] { position: fixed !important; left: 50% !important; bottom: 24px !important; transform: translateX(-50%) !important; z-index: 2147483646 !important;
    display: block; max-width: min(460px, calc(100vw - 32px)); padding: 12px 16px; border-radius: 14px; background: var(--vu-toast); color: var(--vu-toast-encre);
    font: 600 14px/1.4 var(--vu-police); box-shadow: 0 1px 2px rgb(0 0 0/.25), 0 16px 36px -12px rgb(0 0 0/.55); transition: opacity .2s ease; }
  [data-vrm-ui="bandeau"] { position: fixed !important; left: 16px !important; bottom: 16px !important; z-index: 2147483645 !important; display: block;
    width: max-content; max-width: min(420px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto; padding: 14px 16px; border-radius: 18px;
    background-color: var(--vu-coque-uni); background-image: var(--vu-coque); color: var(--vu-sur); border: 1px solid var(--vu-filet);
    font: 400 14px/1.45 var(--vu-police); box-shadow: 0 1px 2px rgb(0 0 0/.18), 0 30px 60px -24px rgb(0 0 0/.7); }
  [data-vrm-ui] b, [data-vrm-ui] strong { font-weight: 700; }
  [data-vrm-ui] a { color: inherit; text-decoration: underline; text-underline-offset: 3px; font-weight: 600; }
  [data-vrm-ui] button { all: initial; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin: 8px 8px 0 0; padding: 0 16px;
    border-radius: 14px; background: var(--vu-plein); color: var(--vu-plein-encre); font: 600 14px/1.2 var(--vu-police); cursor: pointer; }
  [data-vrm-ui] button:focus-visible { box-shadow: var(--vu-anneau); }
  [data-vrm-ui] button + button { background: var(--vu-teinte); color: var(--vu-sur); }
  [data-vrm-ui] div, [data-vrm-ui] p, [data-vrm-ui] span, [data-vrm-ui] ul, [data-vrm-ui] li { font: inherit; color: inherit; }
  [data-vrm-ui] div + div, [data-vrm-ui] p { display: block; margin-top: 4px; }
  /* Les anciens gabarits portaient leurs couleurs en ligne (gris sur noir) : sur la coque bleue,
     la feuille commune les reprend (contraste ≥ 4,5:1), sans toucher au texte. */
  [data-vrm-ui="bandeau"] [style*="color:#8A93A3"], [data-vrm-ui="bandeau"] [style*="color:#6B7485"], [data-vrm-ui="bandeau"] [style*="color:#8b95a5"] { color: var(--vu-sur-2) !important; }
  [data-vrm-ui="bandeau"] [style*="color:#E8ECF2"] { color: var(--vu-sur) !important; }
  [data-vrm-ui="bandeau"] [style*="color:#F5A524"] { color: var(--vu-ambre) !important; }
  [data-vrm-ui] button[style] { border: 0 !important; min-height: 44px !important; padding: 0 16px !important; border-radius: 14px !important; font: 600 14px/1.2 var(--vu-police) !important; }
  [data-vrm-ui] button[style]:first-of-type { background: var(--vu-plein) !important; color: var(--vu-plein-encre) !important; }
  [data-vrm-ui] button[style] ~ button[style] { background: var(--vu-teinte) !important; color: var(--vu-sur) !important; }
  @media (prefers-reduced-motion: reduce) { [data-vrm-ui] { transition: none !important; } }
  `;
  // 5.455.2 — LA POLICE DU PANNEAU. La pile commence par « Inter VRM » : l'Inter de l'app (src/design/polices,
  // licence OFL : LICENCE-Inter-OFL.txt, livrée avec), recopiée dans l'extension (inter-vrm.woff2, web-accessible).
  // Sans elle, une machine sans Inter, SF ni Segoe UI prenait DejaVu Sans (bien plus large) et les rangées des
  // favoris débordaient au téléphone. Une @font-face DANS une shadow root n'est pas lue par Chrome : la police est
  // donnée au document par `FontFace` sur ses OCTETS (aucune URL chargée par la page, rien ne dépend de sa CSP),
  // sous le seul nom « Inter VRM » — qu'aucune règle de la page n'emploie : aucun style du site ne change.
  // Demandée par `monter` (les pièces de l'extension seulement), une fois par page.
  const POLICE_NOM = 'Inter VRM', POLICE_FICHIER = 'inter-vrm.woff2';
  const POLICE_PLAGE = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
  let policeDemandee = null;
  function police() {
    if (policeDemandee) return policeDemandee;
    policeDemandee = (async () => {
      try {
        if (typeof FontFace !== 'function' || !document.fonts || typeof document.fonts.add !== 'function') return false;
        const rt = globalThis.chrome && globalThis.chrome.runtime;
        if (!rt || typeof rt.getURL !== 'function') return false;
        const r = await fetch(rt.getURL(POLICE_FICHIER));
        if (!r || !r.ok) return false;
        const f = new FontFace(POLICE_NOM, await r.arrayBuffer(), { weight: '100 900', style: 'normal', display: 'swap', unicodeRange: POLICE_PLAGE });
        document.fonts.add(await f.load());
        return true;
      } catch (_) { return false; }
    })();
    return policeDemandee;
  }
  // Pose la feuille dans une shadow root (ou un élément), une fois.
  function monter(racine) {
    try { police(); } catch (_) {}
    try {
      if (!racine || racine.querySelector && racine.querySelector('style[data-vrm-ui-css]')) return;
      const st = document.createElement('style'); st.setAttribute('data-vrm-ui-css', ''); st.textContent = CSS;
      racine.insertBefore ? racine.insertBefore(st, racine.firstChild) : racine.appendChild(st);
    } catch (_) {}
    couleursApp(racine);   // 5.473 : les couleurs de l'app, posées EN DERNIER (elles gagnent sur les feuilles d'avant)
  }
  // Un élément de PAGE (à nous : un id `vrm-…`) habillé par la feuille commune — plus de style en ligne.
  function habiller(el, sorte) {
    try {
      if (!document.getElementById('vrm-ui-page')) { const st = document.createElement('style'); st.id = 'vrm-ui-page'; st.textContent = CSS_PAGE + CSS_ILE; (document.head || document.documentElement).appendChild(st); }
      el.setAttribute('data-vrm-ui', sorte === 'bandeau' ? 'bandeau' : 'toast');
      el.removeAttribute('style');
      if (sorte !== 'bandeau') { el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); }
    } catch (_) {}
    return el;
  }
  // Les pièces, en HTML (valeurs déjà échappées par l'appelant, ou passées par `esc`).
  const etiquette = (n, grand) => (n ? `<span class="vu-n${grand ? ' vu-grand' : ''}" data-num="${esc(n)}"><small>N°</small>${esc(n)}</span>` : '');
  // 5.551 : la progression en SEGMENTS (un par article, de 2 à 30) — dessin seulement, posé AVANT la barre (qui reste pour
  // les lecteurs d'écran, `role="progressbar"`, et se masque visuellement derrière les segments : CSS `.vu-segs ~ .vu-barre`).
  const segs = (fait, total) => { const t = Number(total) || 0, f = Math.max(0, Math.min(t, Number(fait) || 0)); if (t < 2 || t > 30) return ''; return `<div class="vu-segs segs" aria-hidden="true" data-segs="${f}/${t}">${Array.from({ length: t }, (_, i) => `<i${i < f ? ' data-s="fait"' : i === f ? ' data-s="cours"' : ''}></i>`).join('')}</div>`; };
  const barre = (pc, attrs) => `<div class="vu-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pc)}"${attrs || ''}><i style="width:${Math.max(0, Math.min(100, Number(pc) || 0))}%"></i></div>`;
  // 5.410 : le logo d'un transporteur (la tuile de l'app, copie refabriquée) ; clé inconnue ⇒ '' (jamais une marque devinée).
  const logoTransp = (cle, taille) => { const m = LOGOS_TRANSP[cle]; const t = Number(taille) || 20; return m ? `<span class="vu-transp" aria-hidden="true" style="width:${t}px;height:${t}px"><svg viewBox="0 0 32 32" width="100%" height="100%" focusable="false"><rect width="32" height="32" fill="${m.fond}"/>${m.svg}${LISERE_TRANSP}</svg></span>` : ''; };
  const nomTransp = (cle) => (LOGOS_TRANSP[cle] ? LOGOS_TRANSP[cle].nom : '');
  // ══ 5.423 (`modifavantapres`, Julien 21 nov. : « pour la modification qui est en place dans l'extension, tu peux faire
  //    l'avant / après et un meilleur processus visuel ») — UNE MODIFICATION D'ANNONCE, AVANT / PENDANT / APRÈS ═════════
  //  Une seule règle pour le panneau (vrm-badge.js) et l'écran plein (vrm-action.js). Rien ici n'agit : on DESSINE ce que
  //  le service worker a lu (avant) et ce qu'il a PROUVÉ (pendant, après). Une valeur absente s'écrit « — ».
  // <frise-modif-regle> Les étapes de chaque sorte, dans l'ordre où le service worker les PROUVE :
  //   republier : coffre (annonce enregistrée dans VRM) · brouillon (rendu par la page ET relu conforme à la fiche) ·
  //               supprimée (Vinted a accepté la suppression) · en ligne (Vinted a rendu l'identifiant de la nouvelle) ;
  //   baisse    : prix lu (relu chez Vinted = le prix vu) · nouveau prix tapé (la page le dit dans le champ) ·
  //               enregistré (Vinted a répondu oui) · vérifié (le prix RELU est le nouveau) ;
  //   masquer   : annonce lue (dans le dressing de CE compte) · enregistré (réponse de Vinted) · vérifié (le bouton inverse vu).
  // Une étape est « faite » SEULEMENT si sa preuve est datée (`preuves[k]`, posée par le fond au moment de la preuve) ;
  // jamais déduite de l'étape suivante ni du temps passé. La première sans preuve : « en cours » pendant l'action, en
  // AMBRE (« arrêtée ici ») si l'action s'est arrêtée dessus, sinon « en attente ».
  const Tn = (cle, n) => T(Number(n) === 1 && MOTS[cle + '_1'] ? cle + '_1' : cle, { n });   // « 1 annonce » / « 3 annonces »
  const ETAPES_MODIF = Object.freeze({ republier: Object.freeze(['coffre', 'brouillon', 'supprimee', 'enligne']), baisse: Object.freeze(['lu', 'tape', 'enregistre', 'verifie']), masquer: Object.freeze(['lu', 'enregistre', 'verifie']) });
  function friseModif(m) {
    const sorte = m && typeof m === 'object' && Object.prototype.hasOwnProperty.call(ETAPES_MODIF, m.sorte) ? m.sorte : '';
    if (!sorte) return [];
    const pr = m.preuves && typeof m.preuves === 'object' ? m.preuves : {};
    const err = !!(m.erreur && typeof m.erreur === 'object'), fini = !!m.fin;
    let premier = true;
    return ETAPES_MODIF[sorte].map((k) => {
      const at = Number(pr[k]);
      if (Number.isFinite(at) && at > 0) return { k, etat: 'faite', at };
      // 18 déc. : republication acceptée que Vinted vérifie ⇒ l'étape « En ligne » dit « Vinted vérifie », jamais « arrêtée ici ».
      const etat = premier ? (sorte === 'republier' && k === 'enligne' && m.verif === true ? 'verif' : err ? 'erreur' : fini ? 'attente' : 'encours') : 'attente';
      premier = false;
      return { k, etat, at: null };
    });
  }
  // </frise-modif-regle>
  const ICONES_MODIF = {
    coffre: '<path d="M4 6h16v4H4zM5 10v9h14v-9M10 14h4"/>',
    brouillon: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 14l2 2 3.5-4"/>',
    supprimee: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    enligne: '<path d="M12 18V6M7 11l5-5 5 5M5 21h14"/>',
    lu: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    tape: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    enregistre: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
    verifie: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 9.5"/>',
  };
  const icone = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONES_MODIF[k] || ''}</svg>`;
  const nomEtape = (sorte, k) => T(sorte === 'masquer' && k === 'lu' ? 'm3_e_lu_m' : 'm3_e_' + k);
  const heure = (t) => { try { return new Date(Number(t)).toLocaleTimeString(LANGUE, { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  // 5.433 (`reessai`, `apprisclic`) : la phrase d'un nouvel essai (page pas prête) ou d'un bouton à montrer, telle que le fond
  //    l'a posée (`essai` : quoi, n, max, s, b) — dite sous la frise, jamais une étape cochée de plus.
  const ESSAIS = { reessai: 'q7_e_reessai', apprendre: 'q7_e_apprendre', appris: 'q7_e_appris' };
  const essaiTxt = (e) => (e && ESSAIS[e.quoi] ? T(ESSAIS[e.quoi], { n: Number(e.n) || 1, max: Number(e.max) || 2, s: Number(e.s) || 0, b: String(e.b || e.nom || '') }) : '');
  // La frise : <ol data-frise> ; chaque <li data-etape data-etat data-preuve> (la date de SA preuve, vide sinon).
  function friseHtml(m) {
    const f = friseModif(m);
    if (!f.length) return '';
    const es = m.essai && !m.fin && essaiTxt(m.essai) ? `<p class="vu-fr-essai" role="status" data-frise-essai="${esc(m.essai.quoi)}">${esc(essaiTxt(m.essai))}</p>` : '';
    return es + `<ol class="vu-frise" data-frise="${esc(m.sorte)}" aria-label="${esc(T('r_etapes'))}">${f.map((e) => `<li data-etape="${e.k}" data-etat="${e.etat}" data-preuve="${e.at ? Math.round(e.at) : ''}"><span class="vu-fr-i">${e.etat === 'faite' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 12.5l4 4L18 8"/></svg>' : icone(e.k)}</span><span class="vu-fr-t"><b>${esc(nomEtape(m.sorte, e.k))}</b><small>${e.etat === 'faite' ? esc(heure(e.at)) : e.etat === 'encours' ? esc(T('m3_en_cours')) : e.etat === 'erreur' ? esc(T('m3_a_reprendre')) : e.etat === 'verif' ? esc(T('m3_verif')) : '&nbsp;'}</small></span></li>`).join('')}</ol>`;
  }
  // ── AVANT | APRÈS ─────────────────────────────────────────────────────────────────────────────────────────────
  const euro = (n) => (Number(n) > 0 ? (Math.round(Number(n) * 100) % 100 ? (Math.round(Number(n) * 100) / 100).toLocaleString(LANGUE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(Math.round(Number(n)))) + ' €' : '');
  const STATUTS_MODIF = ['en_vente', 'masque', 'brouillon', 'reserve', 'vendu', 'ferme', 'a_confirmer'];
  const statutTxt = (s) => (STATUTS_MODIF.includes(s) ? T('m3_s_' + s) : '');
  const depuisTxt = (v, maintenant) => {
    if (v === 'maintenant') return T('m3_maintenant');
    const t = Number(v); if (!(t > 0)) return '';
    const j = Math.floor((maintenant - t) / 864e5);
    return j <= 0 ? (maintenant - t < 12 * 36e5 ? `${T('m3_aujourdhui')} · ${heure(t)}` : T('m3_aujourdhui')) : T('m3_il_y_a', { n: j });
  };
  const CHAMPS_MODIF = ['categorie', 'marque', 'taille', 'etat', 'couleurs', 'colis', 'description'];
  // Ce qui change, pour UNE ligne (une annonce) : des valeurs LUES — `avant` (le dressing rangé), `apres` (ce que le geste
  // posera : son nouveau prix, « maintenant », « masquée ») ; aucun champ absent n'est rempli.
  function cellules(l, maintenant) {
    const a = l.avant || {}, p = l.apres || {};
    const v = (x) => (x == null || x === '' ? null : x);
    const lig = [];
    const ajout = (k, av, ap, opts = {}) => { const A = v(av), P = v(ap); lig.push({ k, av: A, ap: P, chg: opts.chg != null ? opts.chg : (A != null && P != null && A !== P), garde: !!opts.garde }); };
    ajout('prix', euro(a.prix), euro(p.prix != null ? p.prix : a.prix));
    ajout('etat', statutTxt(a.statut), statutTxt(p.statut != null ? p.statut : a.statut), l.sorte === 'republier' ? { chg: !!statutTxt(p.statut) } : {});   // republier : une NOUVELLE annonce (même état, autre identifiant)
    ajout('depuis', depuisTxt(a.depuis, maintenant), depuisTxt(p.depuis != null ? p.depuis : a.depuis, maintenant));
    ajout('num', l.num ? String(l.num) : null, l.num ? T('m3_garde', { v: String(l.num) }) : null, { chg: false, garde: true });
    return lig;
  }
  const photoAa = (u) => (/^https:\/\/[\w.-]+\//.test(String(u || '')) ? `<img class="vu-aa-img" src="${esc(u)}" alt="" referrerpolicy="no-referrer" decoding="async" loading="lazy">` : '<span class="vu-aa-img" aria-hidden="true"></span>');
  function tableAaHtml(l, maintenant, opts = {}) {
    const lig = cellules(l, maintenant);
    const val = (x) => (x == null ? '—' : esc(x));
    const etat = (c, cote) => (cote === 'av' ? (c.av == null ? 'inconnu' : 'meme') : (c.ap == null ? 'inconnu' : c.chg ? 'chg' : 'meme'));
    let h = `<div class="vu-aa-t" data-aa-table="${esc(l.id)}"><div class="h"></div><div class="h">${esc(T('m3_avant'))}</div><div class="h">${esc(T('m3_apres'))}</div>`;
    if (opts.photo !== false) h += `<div class="k">${esc(T('m3_photo'))}</div><div data-v="meme">${photoAa(l.photo)}</div><div data-v="meme" data-aa-photo-apres>${photoAa(l.photo)}${l.sorte === 'republier' ? `<small>${esc(T('m3_memes_photos'))}</small>` : ''}</div>`;
    for (const c of lig) {
      if (c.k === 'titre' && opts.titre === false) continue;
      if (opts.compact && c.k === 'etat' && !c.chg) continue;
      if (c.av == null && c.ap == null && c.k !== 'prix') continue;
      h += `<div class="k">${esc(T('m3_' + c.k))}</div><div data-aa="${c.k}" data-cote="avant" data-v="${etat(c, 'av')}">${val(c.av)}</div><div data-aa="${c.k}" data-cote="apres" data-v="${etat(c, 'ap')}">${val(c.ap)}${c.k === 'etat' && l.sorte === 'republier' ? ` · ${esc(T('m3_nouvelle'))}` : ''}</div>`;
    }
    if (l.sorte === 'republier' && !opts.compact) {
      const ch = Array.isArray(l.champs) ? l.champs : null;
      h += `<div class="k">${esc(T('m3_champs'))}</div><div class="plein" data-aa="champs" data-v="${ch ? 'meme' : 'inconnu'}">${ch ? `<ul class="vu-aa-champs">${CHAMPS_MODIF.map((k) => { const c = ch.find((x) => x && x.k === k); const e = c && ['copie', 'corrige', 'manque', 'absent'].includes(c.etat) ? c.etat : null; return `<li data-champ="${k}" data-c="${e || 'inconnu'}">${e === 'copie' ? '✓ ' : ''}${esc(T('m3_c_' + k))}${e === 'corrige' ? ' · ' + esc(T('m3_c_corrige')) : e === 'manque' ? ' · ' + esc(T('m3_c_manque')) : e === 'absent' ? ' · ' + esc(T('m3_c_absent')) : e ? '' : ' · —'}</li>`; }).join('')}</ul>` : esc(T('m3_c_pas_verifie'))}</div>`;
    }
    return h + '</div>';
  }
  // Le résumé d'une ligne (sa rangée repliée) : « 59 € → 53 € », « il y a 12 j → maintenant », « En ligne → Masquée ».
  function resumeLigne(l, maintenant) {
    const a = l.avant || {}, p = l.apres || {};
    if (l.sorte === 'baisse' && Number(a.prix) > 0 && Number(p.prix) > 0) return `${euro(a.prix)} → ${euro(p.prix)}`;
    if (l.sorte === 'baisse' && Number(p.prix) > 0) return `— → ${euro(p.prix)}`;
    if (l.sorte === 'republier') return `${depuisTxt(a.depuis, maintenant) || '—'} → ${T('m3_maintenant')}`;
    if (l.sorte === 'masquer' || l.sorte === 'afficher') return `${statutTxt(a.statut) || '—'} → ${statutTxt(p.statut) || '—'}`;
    return '';
  }
  // Le total d'un lot : « 6 annonces · 4 prix baissés · 2 republiées » (comptés sur les lignes, rien d'autre).
  function totalModifs(lignes) {
    const L = Array.isArray(lignes) ? lignes : [];
    const n = { baisse: 0, hausse: 0, republier: 0, masquer: 0, afficher: 0 };
    for (const l of L) {
      if (l.sorte === 'baisse') { const a = Number(l.avant && l.avant.prix), p = Number(l.apres && l.apres.prix); if (a > 0 && p > a) n.hausse++; else n.baisse++; }
      else if (n[l.sorte] != null) n[l.sorte]++;
    }
    return [Tn('m3_total', L.length), ...['baisse', 'hausse', 'republier', 'masquer', 'afficher'].filter((k) => n[k]).map((k) => Tn('m3_t_' + k, n[k]))].join(' · ');
  }
  // La feuille AVANT | APRÈS, avant de lancer : une rangée repliable par annonce (la 1re ouverte), le total du lot.
  const NOMS_SITE_AA = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
  function avantApresHtml(lignes, opts = {}) {
    const L = (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.id);
    if (!L.length) return '';
    const t = Number(opts.maintenant) || Date.now();
    return `<div class="vu-aa" data-avant-apres="${L.length}"><div class="vu-aa-tot" data-aa-total>${esc(totalModifs(L))}</div><p class="vu-aa-note">${esc(T('m3_vert'))}</p>${L.map((l, i) => {
      const r = resumeLigne(l, t);
      // 5.432 (« prix partout ») : la ligne d'un AUTRE site porte son nom (« Leboncoin ») devant le N°.
      const siteL = l.site && NOMS_SITE_AA[l.site] ? `<span class="vu-aa-site" data-aa-site="${esc(l.site)}">${esc(NOMS_SITE_AA[l.site])}</span> ` : '';
      return `<details class="vu-aa-l" data-aa-ligne="${esc((l.site ? l.site + ':' : '') + l.id)}" data-sorte="${esc(l.sorte)}"${i === 0 || L.length === 1 ? ' open' : ''}><summary>${photoAa(l.photo)}<span class="vu-aa-ti"><b>${esc(l.titre || '—')}</b><small>${siteL}${l.num ? etiquette(l.num) : ''}</small></span>${r ? `<span class="vu-aa-d" data-aa-resume>${esc(r)}</span>` : '<span></span>'}</summary>${tableAaHtml(l, t, { photo: true })}</details>`; }).join('')}</div>`;
  }
  // ── APRÈS : le bilan, annonce par annonce (Avant | Après ; nouveau lien, nouveau prix, nouvelle date ; ce qui a échoué) ──
  //  `b` : une entrée du bilan rangée par le fond (`a.bilan`) — ses valeurs sont celles qu'il a LUES ou PROUVÉES.
  function bilanHtml(bilan, opts = {}) {
    const B = (Array.isArray(bilan) ? bilan : []).filter((b) => b && b.id && ETAPES_MODIF[b.sorte]);
    if (!B.length) return '';
    const t = Number(opts.maintenant) || Date.now();
    const dom = /^[\w.-]*vinted\.(fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(String(opts.domaine || '')) ? String(opts.domaine) : 'www.vinted.fr';
    const nOk = B.filter((b) => b.ok === true).length, nKo = B.length - nOk;
    const lien = (id) => (/^\d{4,15}$/.test(String(id || '')) ? `https://${dom}/items/${id}` : '');
    // Une rangée par annonce : le résumé (ce qui a changé, ou l'étape où elle s'est arrêtée, en ambre) ; dépliée, le
    // tableau Avant | Après (seulement ce qui compte : prix, mise en ligne, état s'il change, N°) ou la frise et SA phrase.
    return `<div class="vu-bl" data-bilan="${B.length}" data-bilan-ok="${nOk}"><div class="vu-bl-tot">${esc(nKo ? T('m3_bilan', { ok: nOk, ko: nKo }) : T('m3_bilan_ok', { ok: nOk }))}</div>${B.map((b) => {
      const av = b.avant || {}, ap = b.apres || {}, ok = b.ok === true;
      const sorte = b.sorte === 'masquer' ? (ap.statut === 'en_vente' ? 'afficher' : 'masquer') : b.sorte;
      const l = { id: b.id, sorte, titre: b.titre, photo: b.photo, num: b.num, avant: av, apres: ok ? ap : { prix: av.prix, statut: av.statut, depuis: av.depuis } };
      const voir = ok ? lien(ap.id || b.id) : lien(b.id);
      const fr = friseModif({ sorte: b.sorte, preuves: b.preuves, erreur: b.erreur || { raison: '' }, fin: 1 });
      const ou = fr.find((e) => e.etat === 'erreur');
      const vf = ok && b.sorte === 'republier' && b.verif === true;   // 18 déc. : acceptée, Vinted vérifie
      const resume = vf ? T('m3_verif_resume') : ok ? (sorte === 'republier' ? `${depuisTxt(av.depuis, t) || '—'} → ${depuisTxt(ap.depuis, t) || '—'}` : resumeLigne(l, t)) : `${ou ? nomEtape(b.sorte, ou.k) + ' · ' : ''}${T('m3_a_reprendre')}`;
      const ouvert = !ok || B.length === 1;
      return `<details class="vu-aa-l vu-bl-l" data-bilan-ligne="${esc(b.id)}" data-ok="${ok ? '1' : '0'}"${vf ? ' data-verif="1"' : ''}${ouvert ? ' open' : ''}><summary>${photoAa(b.photo)}<span class="vu-aa-ti"><b>${esc(b.titre || '—')}</b><small>${b.num ? etiquette(b.num) : ''}${ok && b.sorte === 'republier' && ap.id && String(ap.id) !== String(b.id) ? `<span data-bilan-nouveau="${esc(ap.id)}">${esc(T('m3_lien_nouveau'))} · ${esc(ap.id)}</span>` : ''}</small></span><span class="vu-aa-d"${ok ? '' : ' data-ton="ambre"'} data-bilan-resume>${esc(resume)}</span></summary><div class="vu-bl-c">`
        + (vf ? friseHtml({ sorte: b.sorte, preuves: b.preuves, verif: true, fin: 1 }) + `<p class="vu-bl-r" data-bilan-verif>${esc(T('m3_verif_dit'))}</p>` : ok ? tableAaHtml(l, t, { photo: false, titre: false, compact: true }) : friseHtml({ sorte: b.sorte, preuves: b.preuves, erreur: b.erreur || { raison: '' }, fin: 1 }) + (b.erreur && b.erreur.raison ? `<p class="vu-bl-r" data-bilan-raison>${esc(b.erreur.raison)}</p>` : ''))
        + `<div class="vu-bl-g">${!ok && b.erreur && b.erreur.geste === 'reprendre' ? `<button type="button" class="vu-btn vu-sec" data-modif-reprendre="${esc(b.id)}">${esc(T('m3_reprendre'))}</button>` : ''}${voir ? `<a class="vu-btn vu-sec" href="${esc(voir)}" target="_blank" rel="noopener" data-modif-voir="${esc(ok ? (ap.id || b.id) : b.id)}">${esc(T(ok ? 'm3_voir' : 'm3_ouvrir'))}</a>` : ''}</div></div></details>`; }).join('')}</div>`;
  }
  const MODIF = Object.freeze({ ETAPES: ETAPES_MODIF, frise: friseModif, friseHtml, avantApresHtml, bilanHtml, totalModifs, resumeLigne, euro, essaiTxt });
  // ── 5.430 (choix n° 75) L'ÉTIQUETTE DE NOTE d'un acheteur, depuis ce que la règle <note-acheteur-regle> rend
  //    ({ k: 'note'|'neuf'|'pas-su', etoiles, n, ambre }) : « ★ 4,9 · 132 évaluations », « Compte neuf · 0 évaluation » (ambre).
  const etoilesTxt = (e) => { try { return new Intl.NumberFormat(LANGUE, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(e)); } catch (_) { return String(e); } };
  const noteAcheteur = (et) => {
    if (!et || typeof et !== 'object') return '';
    const txt = et.k === 'neuf' ? T('na_neuf') : et.k === 'note' ? T(et.n === 1 ? 'na_note_1' : 'na_note', { e: etoilesTxt(et.etoiles), n: et.n }) : T('na_pas_su');
    return `<span class="vu-note" data-note-acheteur="${esc(et.k)}"${et.k === 'note' ? ` data-note-etoiles="${esc(et.etoiles)}" data-note-n="${esc(et.n)}"` : ''}${et.ambre ? ' data-k="ambre"' : ''}>${esc(txt)}</span>`;
  };
  // ── 5.430 (choix n° 69) LA TRADUCTION SUR L'APPAREIL : seulement ce que le NAVIGATEUR fait seul — les API intégrées à
  //    Chrome (LanguageDetector, Translator : modèles sur l'appareil). AUCUN appel réseau à un service de traduction, aucune
  //    clé (CLAUDE.md §2.9). Navigateur sans ces API (Orion, Safari, ancien Chrome) ⇒ `presente()` faux : le bouton est
  //    absent et l'écran dit pourquoi.
  const nomLangue = (code) => { try { const n = new Intl.DisplayNames([LANGUE], { type: 'language' }).of(String(code)); return n && n !== code ? n : String(code); } catch (_) { return String(code); } };
  const traduction = Object.freeze({
    presente: () => { try { return typeof self !== 'undefined' && !!self.Translator && typeof self.Translator.create === 'function' && typeof self.Translator.availability === 'function'; } catch (_) { return false; } },
    // La langue d'un texte reconnue par le navigateur (modèle déjà sur l'appareil ; confiance ≥ 0,6) ; sinon null.
    detecter: async (texte) => {
      try {
        const L = self.LanguageDetector;
        if (!L || typeof L.create !== 'function' || !String(texte || '').trim()) return null;
        if (typeof L.availability === 'function' && (await L.availability()) !== 'available') return null;
        const d = await L.create(); const r = await d.detect(String(texte)); try { if (d.destroy) d.destroy(); } catch (_) {}
        const x = Array.isArray(r) ? r[0] : null;
        const c = x && typeof x.detectedLanguage === 'string' ? x.detectedLanguage.slice(0, 2).toLowerCase() : '';
        return c && c !== 'un' && Number(x.confidence) >= 0.6 ? c : null;
      } catch (_) { return null; }
    },
    // Traduire `texte` de `de` vers `vers`, sur l'appareil (le modèle peut se télécharger la première fois : c'est le
    // navigateur qui le fait, sur SON toucher). → { ok: true, texte } · { ok: false, code }.
    traduire: async (texte, de, vers) => {
      try {
        if (!traduction.presente()) return { ok: false, code: 'absente' };
        if (!de || !vers || de === vers) return { ok: false, code: 'meme' };
        const T0 = self.Translator;
        if ((await T0.availability({ sourceLanguage: de, targetLanguage: vers })) === 'unavailable') return { ok: false, code: 'indispo' };
        const t = await T0.create({ sourceLanguage: de, targetLanguage: vers });
        const out = await t.translate(String(texte)); try { if (t.destroy) t.destroy(); } catch (_) {}
        return out && String(out).trim() ? { ok: true, texte: String(out) } : { ok: false, code: 'vide' };
      } catch (_) { return { ok: false, code: 'erreur' }; }
    },
  });
  // ══ 5.437 (`prixminipublier`, Julien 22 nov.) — « PRIX MINIMUM » AVANT DE PUBLIER, la même ligne partout ═══════════
  //  (dépôt de fiches sur Vinted, « Publier sur… », « Publier partout »). Une rangée par article : son N°, le champ
  //  prérempli (déjà connu pour ce N°, sinon ta règle — dit), « Passer » (rien n'est rangé). Le fond range SA réponse
  //  à côté du N° (`prixMiniCarte` · `poser`), jamais par titre. `etat` : { [cle]: { v: texte tapé, passe: bool } }.
  const pmCle = (a) => (a.num ? 'n:' + String(a.num) : 'i:' + String(a.item || ''));
  function prixMiniHtml(articles, props, etat) {
    const l = (Array.isArray(articles) ? articles : []).filter((a) => a && (a.num || a.item));
    if (!l.length) return '';
    const P = (a) => (Array.isArray(props) ? props.find((p) => (a.num && String(p.num) === String(a.num)) || (!a.num && String(p.item) === String(a.item))) : null);
    const rang = l.map((a) => {
      const k = pmCle(a), e = (etat && etat[k]) || {}, p = P(a);
      const pr = p && p.proposition ? p.proposition : null;
      const v = e.v != null ? e.v : pr && pr.valeur != null ? String(pr.valeur).replace('.', ',') : '';
      const note = props === undefined ? T('pm_lecture') : e.passe ? T('pm_passe') : pr && pr.de === 'connu' ? T('pm_connu') : T('pm_sans_base');
      return `<div class="pm7" data-pm-ligne="${esc(k)}" data-pm-de="${esc(e.passe ? 'passe' : (pr && pr.de) || 'rien')}">${a.num ? etiquette(String(a.num)) : ''}<span class="pm7-t"><b>${esc(a.titre || '')}</b><small>${esc(note)}</small></span>`
        + `<input type="text" inputmode="decimal" class="prix6" data-pm-champ="${esc(k)}" value="${esc(e.passe ? '' : v)}" placeholder="€" aria-label="${esc(T('pm_champ', { n: a.num || '' }))}"${e.passe ? ' disabled' : ''}>`
        + `<button type="button" class="vu-btn vu-sec" data-pm-passer="${esc(k)}" aria-pressed="${e.passe ? 'true' : 'false'}">${esc(T(e.passe ? 'pm_reprendre' : 'pm_passer'))}</button></div>`;
    }).join('');
    return `<style data-pm-css>${PM_CSS}</style><section class="pm7-g" data-prix-mini="${l.length}"><h4>${esc(T('pm_titre'))}</h4><p class="note5">${esc(T('pm_note'))}</p>${rang}</section>`;
  }
  // Les champs tapés et « Passer » ⇒ l'état (sans redessiner) ; `apres` est rappelé pour un « Passer ».
  function prixMiniLier(R, etat, apres) {
    R.querySelectorAll('[data-pm-champ]').forEach((c) => c.addEventListener('input', () => { const k = c.getAttribute('data-pm-champ'); etat[k] = Object.assign({}, etat[k] || {}, { v: c.value }); }));
    R.querySelectorAll('[data-pm-passer]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-pm-passer'); const e = etat[k] || {}; etat[k] = Object.assign({}, e, { passe: !e.passe }); if (apres) apres(); }));
  }
  // Ce qui part au fond : une réponse par article NON passé et rempli (vide ⇒ rien, comme « Passer »).
  function prixMiniReponses(articles, props, etat) {
    const out = [];
    for (const a of Array.isArray(articles) ? articles : []) {
      if (!a || !(a.num || a.item)) continue;
      const k = pmCle(a), e = (etat && etat[k]) || {};
      if (e.passe) continue;
      const p = Array.isArray(props) ? props.find((x) => (a.num && String(x.num) === String(a.num)) || (!a.num && String(x.item) === String(a.item))) : null;
      const v = e.v != null ? e.v : p && p.proposition && p.proposition.valeur != null ? String(p.proposition.valeur) : '';
      if (!String(v).trim()) continue;
      // Rien de changé par rapport au prix mini déjà connu ⇒ rien n'est réécrit.
      if (p && p.connu != null && Math.abs(Number(String(v).replace(',', '.')) - Number(p.connu)) < 0.005) continue;
      out.push({ num: a.num || '', item: a.item || '', min: String(v).trim(), prix: Number(a.prix) > 0 ? Number(a.prix) : undefined });
    }
    return out;
  }
  const PM_CSS = '.pm7-g{margin:10px 0;padding:0}.pm7-g h4{margin:0 0 4px;font-size:13px}.pm7{display:flex;align-items:center;gap:8px;min-height:44px;border-top:1px solid var(--vu-filet,rgba(0,0,0,.08));padding:4px 0}.pm7-t{flex:1;min-width:0;display:flex;flex-direction:column}.pm7-t b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}.pm7-t small{color:var(--vu-gris,#6b6b70)}.pm7 .prix6{width:72px;min-height:36px}.pm7 .vu-btn{min-height:44px}';
  // ══ 5.519 (3 déc., popups-beaux — Julien, devant la galerie des douze styles : « Île dynamique je veux que des pop up
  //    comme ça donc applique à tout ») L'ÎLE DYNAMIQUE : LE SEUL MESSAGE PASSAGER DE L'EXTENSION ═════════════════════════
  //  La même île que l'app (src/natif/Ile.jsx) : une pilule NOIRE, une capsule 100 × 30 qui s'ouvre sur un ressort à la taille
  //  mesurée de son contenu, le contenu posé 0,15 s après ; [rond : photo · initiale · icône] petite ligne grise / ligne forte
  //  blanche [montant — vert seulement pour l'argent d'une vente]. Elle se referme en capsule et s'efface. Mouvement réduit :
  //  un fondu. Deux usages : `ile(texte)` pour un message de PAGE (lbc.js, vc-depot.js, ebay.js — en haut au centre, une à la
  //  fois, en file) ; `ileHtml` + `ileOuvrir` / `ileFermer` pour « VRM a capté » (vrm-badge.js, dans son ombre).
  const CSS_ILE = `
  .vrm-ile { position: fixed; z-index: 2147483646; top: 10px; left: 50%; margin-left: -50px; width: 100px; height: 30px; border-radius: 15px; overflow: hidden;
    box-sizing: border-box; display: block; background: #000; color: #fff; pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; cursor: pointer;
    font: 400 15px/20px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: normal; text-align: left;
    box-shadow: 0 0 0 .5px rgb(255 255 255 / .05);
    transition: width .44s var(--vrm-ile-doux, cubic-bezier(.22,1,.36,1)) .1s, height .44s var(--vrm-ile-doux, cubic-bezier(.22,1,.36,1)) .1s, margin-left .44s var(--vrm-ile-doux, cubic-bezier(.22,1,.36,1)) .1s, border-radius .44s ease .1s, opacity .18s linear, transform .3s ease;
    animation: vrm-ile-nait .16s ease-out both; }
  .vrm-ile[hidden] { display: none; }
  @keyframes vrm-ile-nait { from { opacity: 0; transform: scale(.8); } to { opacity: 1; transform: none; } }
  .vrm-ile[data-phase="ouvert"] { width: var(--l); height: var(--h); margin-left: calc(var(--l) / -2); border-radius: var(--r);
    box-shadow: 0 14px 34px -10px rgb(0 0 0 / .62), 0 0 0 .5px rgb(255 255 255 / .07);
    transition: width var(--vrm-ile-rd, .62s) var(--vrm-ile-ressort, cubic-bezier(.2,1.3,.35,1)), height var(--vrm-ile-rd, .62s) var(--vrm-ile-ressort, cubic-bezier(.2,1.3,.35,1)), margin-left var(--vrm-ile-rd, .62s) var(--vrm-ile-ressort, cubic-bezier(.2,1.3,.35,1)), border-radius .45s ease, box-shadow .4s, opacity .18s linear, transform .3s ease; }
  .vrm-ile[data-phase="parti"] { opacity: 0; transform: scale(.85); }
  .vrm-ile[data-place="logo"] { position: absolute; left: auto; margin-left: 0 !important; }
  .vrm-ile .vrm-ile-c { position: absolute; top: 0; left: 50%; width: var(--l, 300px); margin-left: calc(var(--l, 300px) / -2); box-sizing: border-box; display: flex; align-items: center; gap: 12px;
    min-height: 44px; padding: 12px 18px 12px 12px; opacity: 0; transform: scale(.9); filter: blur(3px); transition: opacity .12s, transform .2s, filter .12s; }
  .vrm-ile[data-place="logo"] .vrm-ile-c { left: 0; margin-left: 0; }
  .vrm-ile[data-phase="ouvert"] .vrm-ile-c { opacity: 1; transform: none; filter: none; transition: opacity .28s .17s, transform .45s var(--vrm-ile-doux, cubic-bezier(.22,1,.36,1)) .14s, filter .3s .17s; }
  .vrm-ile .vrm-ile-rond { flex: none; width: 40px; height: 40px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; background: #2C2C30; color: #fff; font: 600 16px/1 inherit; margin: 0; }
  .vrm-ile .vrm-ile-rond img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .vrm-ile .vrm-ile-rond svg { width: 20px; height: 20px; display: block; }
  .vrm-ile .vrm-ile-col { flex: 1; min-width: 0; max-width: 280px; display: flex; flex-direction: column; gap: 1px; margin: 0; }
  .vrm-ile .vrm-ile-t0 { display: block; margin: 0; font-size: 12.5px; line-height: 16px; font-weight: 400; color: rgb(255 255 255 / .58); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vrm-ile .vrm-ile-t1 { display: block; margin: 0; font-size: 15px; line-height: 20px; font-weight: 600; letter-spacing: -.01em; color: #fff; overflow-wrap: anywhere; }
  .vrm-ile .vrm-ile-d { flex: none; margin: 0 0 0 4px; font-size: 18px; line-height: 22px; font-weight: 600; letter-spacing: -.02em; color: #fff; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .vrm-ile .vrm-ile-d[data-ton="vert"] { color: #9ED7B5; }   /* 23 déc. : la sauge de l'app (fait / gagné) */
  .vrm-ile:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) {
    .vrm-ile, .vrm-ile[data-phase="ouvert"] { width: var(--l); height: var(--h); margin-left: calc(var(--l) / -2); border-radius: var(--r); animation: vrm-ile-fondu .2s linear both; transition: opacity .2s linear; transform: none !important; }
    .vrm-ile .vrm-ile-c, .vrm-ile[data-phase="ouvert"] .vrm-ile-c { opacity: 1; transform: none; filter: none; transition: none; }
    .vrm-ile[data-phase="parti"] { opacity: 0; }
  }
  @keyframes vrm-ile-fondu { from { opacity: 0; } to { opacity: 1; } }
  `;
  // Les icônes du rond (aucune marque, aucun objet dessiné : des signes neutres).
  const ILE_GLYPHES = {
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5.5M12 7.6v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    alerte: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 21 19.5H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4.2M12 16.8v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cloche: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const RE_ILE_PHOTO = /^https:\/\/[^\s"'<>]{8,600}$/i;
  // Le contenu (HTML échappé ici) : { t0, t1, droite, vert, photo, initiale, icone ('info' · 'alerte' · 'ok' · 'cloche') }.
  function ileHtml(o) {
    const x = o || {};
    const ini = String(x.initiale || '').trim().slice(0, 1).toUpperCase();
    const rond = RE_ILE_PHOTO.test(String(x.photo || '')) ? `<img src="${esc(x.photo)}" alt="" width="40" height="40" referrerpolicy="no-referrer" draggable="false">`
      : ini ? esc(ini) : (ILE_GLYPHES[x.icone] || ILE_GLYPHES.cloche);
    return `<span class="vrm-ile-c"><span class="vrm-ile-rond" aria-hidden="true">${rond}</span><span class="vrm-ile-col">${x.t0 ? `<span class="vrm-ile-t0">${esc(x.t0)}</span>` : ''}<span class="vrm-ile-t1">${esc(x.t1 || '')}</span></span>${x.droite ? `<span class="vrm-ile-d" data-ile-montant${x.vert ? ' data-ton="vert"' : ''}>${esc(x.droite)}</span>` : ''}</span>`;
  }
  // Le ressort de la galerie (style 2) : une courbe `linear()` d'un oscillateur amorti, posée sur l'île quand le moteur la sait.
  function ressortIle(z, w, n) {
    n = n || 56; const T = -Math.log(0.0015) / (z * w), wd = w * Math.sqrt(1 - z * z), p = [];
    for (let i = 0; i <= n; i++) { const t = T * i / n; p.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4)); }
    p[n] = '1'; return { e: `linear(${p.join(',')})`, d: T };
  }
  let ILE_COURBES = null;
  const ileReduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
  // Mesure le contenu (`--l`, `--h`, `--r` posés sur l'île) ; rend { l, h }.
  function ileMesurer(el) {
    const c = el && el.querySelector('.vrm-ile-c'); if (!c) return { l: 0, h: 0 };
    if (ILE_COURBES === null) { ILE_COURBES = false; try { if (window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')) { const r = ressortIle(0.68, 15), d = ressortIle(0.95, 17); ILE_COURBES = { r: r.e, rd: r.d.toFixed(2) + 's', d: d.e }; } } catch (_) {} }
    if (ILE_COURBES) { el.style.setProperty('--vrm-ile-ressort', ILE_COURBES.r); el.style.setProperty('--vrm-ile-rd', ILE_COURBES.rd); el.style.setProperty('--vrm-ile-doux', ILE_COURBES.d); }
    c.style.width = 'max-content';
    const max = Math.min(380, Math.max(200, (window.innerWidth || 390) - 24));
    const l = Math.round(Math.min(max, Math.max(232, c.offsetWidth + 1)));
    c.style.width = l + 'px';
    const h = Math.round(c.offsetHeight);
    el.style.setProperty('--l', l + 'px'); el.style.setProperty('--h', h + 'px'); el.style.setProperty('--r', (h <= 80 ? h / 2 : 30) + 'px');
    c.style.width = '';
    return { l, h };
  }
  // Ouvre (capsule ⇒ île) ; `fin()` est rappelée quand elle a fini de se refermer (ileFermer).
  function ileOuvrir(el) {
    if (!el) return;
    el.hidden = false; el.setAttribute('data-phase', 'capsule');
    ileMesurer(el);
    if (ileReduit()) { el.setAttribute('data-phase', 'ouvert'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { if (el.getAttribute('data-phase') === 'capsule') el.setAttribute('data-phase', 'ouvert'); }, 60)));
  }
  function ileFermer(el, fin, vite) {
    if (!el) { if (fin) fin(); return; }
    const parti = () => { el.setAttribute('data-phase', 'parti'); setTimeout(() => { el.hidden = true; el.removeAttribute('data-phase'); if (fin) fin(); }, 180); };
    if (vite || ileReduit()) { parti(); return; }
    el.setAttribute('data-phase', 'ferme'); setTimeout(parti, 440);
  }
  // Un message de PAGE : en haut au centre, en file (une à la fois). Le temps s'arrête sous la souris ; un toucher la referme.
  // Texte « ⚠️ … » ⇒ icône d'alerte ; « ✓ … » ⇒ coche ; l'emoji de tête est retiré (l'icône le dit).
  const ileFile = [];
  let ileEl = null, ileEnCours = false;
  function ileSuivante() {
    if (ileEnCours || !ileFile.length) return;
    const o = ileFile.shift(); ileEnCours = true;
    try {
      if (!document.getElementById('vrm-ui-page')) { const st = document.createElement('style'); st.id = 'vrm-ui-page'; st.textContent = CSS_PAGE + CSS_ILE; (document.head || document.documentElement).appendChild(st); }
      if (!ileEl || !ileEl.isConnected) {
        ileEl = document.createElement('div'); ileEl.id = 'vrm-ile'; ileEl.className = 'vrm-ile'; ileEl.setAttribute('data-vrm-ui', 'ile'); ileEl.setAttribute('data-vrm', 'toast');
        ileEl.setAttribute('role', 'status'); ileEl.setAttribute('aria-live', 'polite'); ileEl.hidden = true;
        document.documentElement.appendChild(ileEl);
      }
      const el = ileEl;
      el.innerHTML = ileHtml(o);
      el.setAttribute('data-ile-icone', o.icone || '');
      let reste = o.duree, depuis = 0, t = 0, sur = false, fini = false;
      const fermer = (vite) => { if (fini) return; fini = true; clearTimeout(t); ileFermer(el, () => { ileEnCours = false; setTimeout(ileSuivante, 120); }, vite); };
      const lancer = () => { if (sur || fini) return; depuis = Date.now(); t = setTimeout(() => fermer(false), Math.max(800, reste)); };
      el.onpointerenter = (e) => { if (e.pointerType === 'mouse') { sur = true; clearTimeout(t); reste -= Date.now() - depuis; } };
      el.onpointerleave = (e) => { if (e.pointerType === 'mouse') { sur = false; lancer(); } };
      el.onclick = () => fermer(false);
      ileOuvrir(el);
      lancer();
    } catch (_) { ileEnCours = false; }
  }
  function ile(texte, opts) {
    try {
      let t = String(texte == null ? '' : texte).trim(); if (!t) return;
      const o = Object.assign({}, opts || {});
      if (!o.icone) o.icone = /^(⚠|❌)/u.test(t) ? 'alerte' : /^(✓|✅)/u.test(t) ? 'ok' : 'info';
      t = t.replace(/^[\p{Extended_Pictographic}✓✔️‍\s]+/u, '').replace(/^[→›]\s*/, '') || t;
      o.t1 = t;
      if (!(Number(o.duree) > 0)) o.duree = Math.min(10000, Math.max(o.icone === 'alerte' ? 5000 : 2800, 1200 + t.length * 65));
      // Le même message encore en file : il n'est pas redit.
      if (ileFile.some((x) => x.t1 === t)) return;
      ileFile.push(o); ileSuivante();
    } catch (_) {}
  }
  const PRIX_MINI = Object.freeze({ html: prixMiniHtml, lier: prixMiniLier, reponses: prixMiniReponses, cle: pmCle });
  // 10 déc. soir (Julien : « l'extension iPhone doit donc être différente ») — L'IPHONE, MESURÉ PAR LE PAQUET : le paquet Orion
  //    (iPhone, iPad) pose `__vrmOrionCompat` avant tout script (scripts/extension-orion/compat-orion.js) ; sur Mac, Orion prend le
  //    paquet Chrome. Là : fond NON persistant (manifeste MV2 `persistent: false`, iOS gèle l'arrière-plan), ni `scripting`, ni
  //    `power`, ni `downloads` (scripts/zip-extension.cjs, manifesteOrion) ⇒ les séries longues (favoris, republication, gestes
  //    en masse) ne peuvent pas aboutir : le panneau les montre en LECTURE et les laisse à l'ordinateur. `__vrmTelephone` : bancs.
  const telephone = () => { try { return globalThis.__vrmOrionCompat === true || globalThis.__vrmTelephone === true; } catch (_) { return false; } };
  // ══ 5.599 — LES MOTS D'UN RETOUR (une seule composition : la page, le panneau, l'app — recopiée telle quelle dans l'app) ══
  //    3 lignes au plus : `quoi` (ce qui n'a pas marché, et pourquoi) · `phrase` (l'état RÉEL d'après) · `geste` (UN bouton).
  //    Réussi : `quoi` seul (court, il s'efface). `T(cle, vars)` et `f` ({ heure(ms), euros(n) }) viennent de l'appelant.
  // <retour-textes>
  function retourTextes(r, T, f) {
    const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
    if (!r || typeof r !== 'object' || r.v !== 1) return null;
    const v = r.vars && typeof r.vars === 'object' ? r.vars : {};
    const noms = (l) => String(l || '').split(',').filter(Boolean).map((s) => SITES[s] || '').filter(Boolean).join(', ');
    const vars = { site: SITES[v.site] || 'Vinted', ok: noms(v.ok), ko: noms(v.ko), n: Number(v.n) || 0, m: Number(v.m) || 0, s: Number(v.s) || 0, k: Number(v.k) || 0, total: Number(v.total) || 0,
      prix: Number(v.prix) > 0 ? f.euros(Number(v.prix)) : '', heure: Number(v.heure) > 0 ? f.heure(Number(v.heure)) : '', etape: v.etape ? T('rt_e_' + v.etape) : '' };
    if (r.issue === 'ok') {
      const cle = r.action === 'republier' && vars.n > 1 && vars.heure ? 'rt_ok_republier_n' : 'rt_' + r.phrase;
      return { issue: 'ok', humeur: 'content', quoi: T(cle, vars), phrase: '', geste: '', fermer: T('rt_g_fermer'), robot: T('rt_robot') };
    }
    if (r.issue === 'cours') return { issue: 'cours', humeur: 'regarde', quoi: T('rt_' + r.phrase, vars), phrase: '', geste: '', fermer: T('rt_g_fermer'), robot: T('rt_robot') };
    const quoi = T('rt_a_' + r.action) + (r.cause ? ' ' + T('rt_c_' + r.cause) : '');
    return { issue: 'echec', etat: r.etat, humeur: r.etat === 'inconnu' ? 'doute' : 'souci', quoi, phrase: T('rt_' + r.phrase, vars),
      geste: r.geste && r.geste !== 'aucun' ? T('rt_g_' + r.geste, vars) : '', cleGeste: r.geste && r.geste !== 'aucun' ? r.geste : '', fermer: T('rt_g_fermer'), robot: T('rt_robot') };
  }
  // </retour-textes>
  const heureRetour = (ms) => { try { return new Date(Number(ms)).toLocaleTimeString(LANGUE, { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const eurosRetour = (n) => { try { return Number(n).toLocaleString(LANGUE, { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }); } catch (_) { return n + ' €'; } };
  const retour = (r) => retourTextes(r, T, { heure: heureRetour, euros: eurosRetour });
  // 15 déc. (`robotfavoris`) : une phrase de la série de l'agent des favoris ({ cle, v }, règle src/robotFavoris.js recopiée dans
  //    le fond) dans la langue de l'écran ; l'heure de reprise (`h`, en ms) s'écrit « 14:05 » aujourd'hui, « mar. 08:00 » un autre
  //    jour. Une clé inconnue ⇒ '' (jamais une phrase inventée).
  const rfTexte = (p) => {
    if (!p || !MOTS['rf_' + String(p.cle || '')]) return '';
    const v = Object.assign({}, p.v || {});
    if (v.h != null) {
      const d = new Date(Number(v.h));
      if (!Number.isFinite(d.getTime())) return '';
      const auj = new Date().toDateString() === d.toDateString();
      try { v.h = new Intl.DateTimeFormat(LANGUE, auj ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(d); } catch (_) { v.h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    }
    // (revue) `d` : l'heure prévue du premier message ⇒ « dans N min », compté à l'instant où le robot parle (au moins 1).
    if (v.d != null) { const x = Number(v.d) - Date.now(); if (!Number.isFinite(x)) return ''; v.d = Math.max(1, Math.ceil(x / 60000)); }
    return T('rf_' + p.cle, v);
  };
  // <aide-extension-donnees> — COPIE de src/aideExtension/aide.js, des clés `aidext.*` de src/i18n/langues/*/conseils.js et de
  // src/contact.js (lien Discord), refabriquée par `node scripts/audit-ext-conseils.cjs --recopie` (23 déc., 5.777). Ne pas modifier ici.
  const AIDE_EXT = {"delai":24,"discord":"","questions":["arret","captcha","ralentir","plafonds","compte","republier","programmer","favoris","offres","baisse","passu","importer"],"textes":{"fr":{"lib":"Aide de l’extension","desc":"Arrêts, captcha, plafonds, republier","chercher":"Chercher dans l’aide","exemple":"captcha, plafond, programmer…","vide":"Aucune réponse pour ces mots.","delai":"Réponse sous {h} h","discord":"Le salon d’aide sur Discord","arret.q":"Pourquoi l’extension s’est arrêtée ?","arret.r":"Elle s’arrête seule pour protéger ton compte : vérification demandée par Vinted, Vinted qui demande de ralentir, plafond de l’heure ou du jour atteint, onglet vinted.fr fermé ou ouvert sur un autre compte, ou session Vinted expirée. La raison est écrite dans « Maintenant » du panneau et dans Mes comptes de VRM. Rien n’est parti pendant l’arrêt.","captcha.q":"Vinted demande une vérification (captcha)","captcha.r":"VRM arrête aussitôt tous les gestes automatiques de ce compte et passe en prudence 24 h (20 actions par heure, délais doublés). Ouvre vinted.fr dans cet onglet, ouvre une annonce et réponds à la vérification : VRM reprend seul dès que Vinted répond normalement.","ralentir.q":"« Vinted demande de ralentir »","ralentir.r":"Quand Vinted répond 429 ou 403, plus aucune requête ne part, pas même un clic : 15 min, puis 30 min, 1 h, 2 h et 4 h si Vinted recommence dans les 6 h. L’heure de reprise est affichée.","plafonds.q":"Les plafonds : combien par heure ?","plafonds.r":"Par compte : 50 actions par heure par défaut (de 10 à 100), 15 messages aux favoris par heure au plus, un plafond par jour (200 par défaut), une pause tirée au hasard entre 20 et 60 s entre deux messages (de 20 s à 4 min). Tout se règle dans le panneau de l’extension : Paramètres → Ce compte → Rythme de ce compte ; aller plus vite demande ta confirmation. Jamais réglables : l’arrêt au captcha, la pause 429/403, un compte et une requête à la fois.","compte.q":"Au nom de quel compte agit-elle ?","compte.r":"Seulement au nom du compte Vinted connecté dans l’onglet vinted.fr. Un autre compte attend : ouvre-le dans l’onglet. Deux comptes ne travaillent jamais en même temps sur un ordinateur.","republier.q":"Comment marche « Republier » ?","republier.r":"Pour chaque article : VRM l’enregistre (photos, description), crée un brouillon, retire l’ancienne annonce, puis met le brouillon en ligne après ton délai (15 min par défaut). Favoris et vues ne suivent pas. Tu choisis les articles, l’ordre et l’espacement. Si Vinted refuse de retirer l’annonce, rien d’autre n’est fait. Garde l’onglet vinted.fr ouvert.","programmer.q":"Ma republication programmée n’est pas partie","programmer.r":"À l’heure dite, il faut ce navigateur ouvert, l’extension connectée et l’onglet vinted.fr du même compte. Sinon rien ne part : le panneau dit « Pas partie » avec la raison, et propose « Relancer maintenant » ou « Effacer ».","favoris.q":"Messages aux favoris","favoris.r":"Ils partent sur ton clic, depuis l’onglet vinted.fr, un par un, avec une pause de 20 à 60 s au hasard et 15 au plus par heure. L’offre jointe est une vraie offre Vinted. « Envoyé » n’est dit qu’une fois le message relu. Leboncoin ne dit pas qui a mis en favori : personne n’y reçoit de message.","offres.q":"Accepter les offres automatiquement","offres.r":"Éteint par défaut. Allumé, il accepte une offre au moins égale à ton prix mini, après un délai tiré au hasard de 3 à 20 min, une offre à la fois. Sans prix mini, rien n’est accepté.","baisse.q":"Baisse de prix automatique","baisse.r":"Éteinte par défaut, réglée par compte (−5, −10 ou −15 % après 7, 14 ou 30 jours sans vente). Jamais sous ton prix mini, sinon sous ta règle générale ; sans l’un ni l’autre, aucune baisse.","passu.q":"« — » au lieu d’un chiffre","passu.r":"« — » veut dire « pas lu » : la lecture n’a pas pu se faire (onglet fermé, session expirée…). Ce n’est jamais zéro. La raison est à côté ; ouvre vinted.fr pour relire.","importer.q":"Venir d’un autre outil","importer.r":"Dans VRM : Paramètres → Automatisations → Venir d’un autre outil. Colle tes messages types, ou donne un fichier CSV ou JSON. Un prix mini ne vise que l’annonce désignée par son identifiant Vinted, jamais par le titre. Tu vois tout avant d’écrire ; rien de déjà posé n’est remplacé sans ton choix."},"en":{"lib":"Extension help","desc":"Stops, captcha, caps, relisting","chercher":"Search the help","exemple":"captcha, cap, schedule…","vide":"No answer for these words.","delai":"Reply within {h} h","discord":"The help channel on Discord","arret.q":"Why did the extension stop?","arret.r":"It stops on its own to protect your account: a check asked by Vinted, Vinted asking to slow down, hourly or daily cap reached, vinted.fr tab closed or open on another account, or Vinted session expired. The reason is written in “Now” in the panel and in My accounts in VRM. Nothing was sent during the stop.","captcha.q":"Vinted asks for a check (captcha)","captcha.r":"VRM immediately stops all automatic actions of this account and goes into caution for 24 h (20 actions per hour, delays doubled). Open vinted.fr in this tab, open a listing and answer the check: VRM resumes on its own as soon as Vinted answers normally.","ralentir.q":"“Vinted asks to slow down”","ralentir.r":"When Vinted answers 429 or 403, no request leaves at all, not even a click: 15 min, then 30 min, 1 h, 2 h and 4 h if Vinted does it again within 6 h. The resume time is shown.","plafonds.q":"Caps: how many per hour?","plafonds.r":"Per account: 50 actions per hour by default (10 to 100), at most 15 messages to favourites per hour, a daily cap (200 by default), a random pause of 20 to 60 s between two messages (20 s to 4 min). Everything is set in the panel: Settings → This account → Pace for this account; going faster asks for your confirmation. Never adjustable: the stop on captcha, the 429/403 pause, one account and one request at a time.","compte.q":"On behalf of which account does it act?","compte.r":"Only on behalf of the Vinted account logged in to the vinted.fr tab. Another account waits: open it in the tab. Two accounts never work at the same time on one computer.","republier.q":"How does “Relist” work?","republier.r":"For each item: VRM saves it (photos, description), creates a draft, removes the old listing, then puts the draft online after your delay (15 min by default). Favourites and views don’t follow. You choose the items, the order and the spacing. If Vinted refuses to remove the listing, nothing else is done. Keep the vinted.fr tab open.","programmer.q":"My scheduled relist didn’t start","programmer.r":"At the set time, this browser must be open, the extension connected and the vinted.fr tab on the same account. Otherwise nothing leaves: the panel says “Didn’t start” with the reason, and offers “Restart now” or “Clear”.","favoris.q":"Messages to favourites","favoris.r":"They leave on your click, from the vinted.fr tab, one by one, with a random pause of 20 to 60 s and at most 15 per hour. The attached offer is a real Vinted offer. “Sent” is only said once the message is read back. Leboncoin doesn’t say who favourited: nobody gets a message there.","offres.q":"Accept offers automatically","offres.r":"Off by default. When on, it accepts an offer at least equal to your minimum price, after a random delay of 3 to 20 min, one offer at a time. Without a minimum price, nothing is accepted.","baisse.q":"Automatic price drop","baisse.r":"Off by default, set per account (−5, −10 or −15 % after 7, 14 or 30 days without a sale). Never below your minimum price, otherwise below your general rule; with neither, no drop.","passu.q":"“—” instead of a number","passu.r":"“—” means “not read”: the reading couldn’t happen (tab closed, session expired…). It is never zero. The reason is next to it; open vinted.fr to read again.","importer.q":"Coming from another tool","importer.r":"In VRM: Settings → Automations → Coming from another tool. Paste your message templates, or give a CSV or JSON file. A minimum price only targets the listing named by its Vinted ID, never by title. You see everything before writing; nothing already set is replaced without your choice."},"es":{"lib":"Ayuda de la extensión","desc":"Paradas, captcha, topes, republicar","chercher":"Buscar en la ayuda","exemple":"captcha, tope, programar…","vide":"Ninguna respuesta para estas palabras.","delai":"Respuesta en {h} h","discord":"El canal de ayuda en Discord","arret.q":"¿Por qué se ha parado la extensión?","arret.r":"Se para sola para proteger tu cuenta: verificación pedida por Vinted, Vinted que pide ir más despacio, tope por hora o por día alcanzado, pestaña vinted.fr cerrada o abierta en otra cuenta, o sesión de Vinted caducada. El motivo aparece en «Ahora» del panel y en Mis cuentas de VRM. No salió nada durante la parada.","captcha.q":"Vinted pide una verificación (captcha)","captcha.r":"VRM para enseguida todos los gestos automáticos de esta cuenta y pasa a prudencia 24 h (20 acciones por hora, retrasos dobles). Abre vinted.fr en esta pestaña, abre un anuncio y responde a la verificación: VRM sigue solo en cuanto Vinted responde con normalidad.","ralentir.q":"«Vinted pide ir más despacio»","ralentir.r":"Cuando Vinted responde 429 o 403, no sale ninguna petición, ni siquiera un clic: 15 min, luego 30 min, 1 h, 2 h y 4 h si Vinted repite en 6 h. Se muestra la hora de reanudación.","plafonds.q":"Los topes: ¿cuántos por hora?","plafonds.r":"Por cuenta: 50 acciones por hora por defecto (de 10 a 100), 15 mensajes a favoritos por hora como máximo, un tope diario (200 por defecto), una pausa al azar de 20 a 60 s entre dos mensajes (de 20 s a 4 min). Todo se ajusta en el panel: Ajustes → Esta cuenta → Ritmo de esta cuenta; ir más rápido pide tu confirmación. Nunca ajustables: la parada por captcha, la pausa 429/403, una cuenta y una petición a la vez.","compte.q":"¿En nombre de qué cuenta actúa?","compte.r":"Solo en nombre de la cuenta de Vinted conectada en la pestaña vinted.fr. Otra cuenta espera: ábrela en la pestaña. Dos cuentas nunca trabajan a la vez en un ordenador.","republier.q":"¿Cómo funciona «Republicar»?","republier.r":"Para cada artículo: VRM lo guarda (fotos, descripción), crea un borrador, retira el anuncio antiguo y luego publica el borrador tras tu retraso (15 min por defecto). Favoritos y visitas no siguen. Tú eliges los artículos, el orden y el espaciado. Si Vinted rechaza retirar el anuncio, no se hace nada más. Mantén abierta la pestaña vinted.fr.","programmer.q":"Mi republicación programada no ha salido","programmer.r":"A la hora fijada, hace falta este navegador abierto, la extensión conectada y la pestaña vinted.fr de la misma cuenta. Si no, no sale nada: el panel dice «No salió» con el motivo y propone «Relanzar ahora» o «Borrar».","favoris.q":"Mensajes a favoritos","favoris.r":"Salen con tu clic, desde la pestaña vinted.fr, uno a uno, con una pausa al azar de 20 a 60 s y 15 como máximo por hora. La oferta adjunta es una oferta real de Vinted. «Enviado» solo se dice tras releer el mensaje. Leboncoin no dice quién marcó favorito: allí nadie recibe mensajes.","offres.q":"Aceptar ofertas automáticamente","offres.r":"Apagado por defecto. Encendido, acepta una oferta al menos igual a tu precio mínimo, tras un retraso al azar de 3 a 20 min, una oferta a la vez. Sin precio mínimo, no se acepta nada.","baisse.q":"Bajada de precio automática","baisse.r":"Apagada por defecto, ajustada por cuenta (−5, −10 o −15 % tras 7, 14 o 30 días sin venta). Nunca por debajo de tu precio mínimo, si no, tu regla general; sin ninguno de los dos, ninguna bajada.","passu.q":"«—» en lugar de una cifra","passu.r":"«—» quiere decir «no leído»: la lectura no se pudo hacer (pestaña cerrada, sesión caducada…). Nunca es cero. El motivo está al lado; abre vinted.fr para volver a leer.","importer.q":"Venir de otra herramienta","importer.r":"En VRM: Ajustes → Automatizaciones → Venir de otra herramienta. Pega tus mensajes tipo, o da un archivo CSV o JSON. Un precio mínimo solo apunta al anuncio indicado por su identificador de Vinted, nunca por el título. Lo ves todo antes de escribir; nada ya puesto se reemplaza sin tu elección."},"it":{"lib":"Aiuto dell’estensione","desc":"Arresti, captcha, limiti, ripubblicare","chercher":"Cerca nell’aiuto","exemple":"captcha, limite, programmare…","vide":"Nessuna risposta per queste parole.","delai":"Risposta entro {h} h","discord":"Il canale di aiuto su Discord","arret.q":"Perché l’estensione si è fermata?","arret.r":"Si ferma da sola per proteggere il tuo account: verifica chiesta da Vinted, Vinted che chiede di rallentare, limite orario o giornaliero raggiunto, scheda vinted.fr chiusa o aperta su un altro account, o sessione Vinted scaduta. Il motivo è scritto in «Adesso» del pannello e in I miei account di VRM. Niente è partito durante l’arresto.","captcha.q":"Vinted chiede una verifica (captcha)","captcha.r":"VRM ferma subito tutti i gesti automatici di questo account e passa in prudenza per 24 h (20 azioni all’ora, ritardi raddoppiati). Apri vinted.fr in questa scheda, apri un annuncio e rispondi alla verifica: VRM riprende da solo appena Vinted risponde normalmente.","ralentir.q":"«Vinted chiede di rallentare»","ralentir.r":"Quando Vinted risponde 429 o 403, non parte nessuna richiesta, nemmeno un clic: 15 min, poi 30 min, 1 h, 2 h e 4 h se Vinted ricomincia entro 6 h. L’ora di ripresa è mostrata.","plafonds.q":"I limiti: quanti all’ora?","plafonds.r":"Per account: 50 azioni all’ora di base (da 10 a 100), al massimo 15 messaggi ai preferiti all’ora, un limite giornaliero (200 di base), una pausa casuale da 20 a 60 s tra due messaggi (da 20 s a 4 min). Tutto si regola nel pannello: Impostazioni → Questo account → Ritmo di questo account; andare più veloce chiede la tua conferma. Mai regolabili: l’arresto al captcha, la pausa 429/403, un account e una richiesta alla volta.","compte.q":"A nome di quale account agisce?","compte.r":"Solo a nome dell’account Vinted connesso nella scheda vinted.fr. Un altro account aspetta: aprilo nella scheda. Due account non lavorano mai insieme su un computer.","republier.q":"Come funziona «Ripubblica»?","republier.r":"Per ogni articolo: VRM lo salva (foto, descrizione), crea una bozza, ritira il vecchio annuncio, poi mette online la bozza dopo il tuo ritardo (15 min di base). Preferiti e visualizzazioni non seguono. Scegli tu articoli, ordine e intervallo. Se Vinted rifiuta di ritirare l’annuncio, non si fa altro. Tieni aperta la scheda vinted.fr.","programmer.q":"La mia ripubblicazione programmata non è partita","programmer.r":"All’ora stabilita servono questo browser aperto, l’estensione connessa e la scheda vinted.fr dello stesso account. Altrimenti non parte niente: il pannello dice «Non partita» con il motivo e propone «Rilancia ora» o «Cancella».","favoris.q":"Messaggi ai preferiti","favoris.r":"Partono al tuo clic, dalla scheda vinted.fr, uno alla volta, con una pausa casuale da 20 a 60 s e al massimo 15 all’ora. L’offerta allegata è una vera offerta Vinted. «Inviato» si dice solo dopo aver riletto il messaggio. Leboncoin non dice chi ha messo nei preferiti: lì nessuno riceve messaggi.","offres.q":"Accettare le offerte automaticamente","offres.r":"Spento di base. Acceso, accetta un’offerta almeno pari al tuo prezzo minimo, dopo un ritardo casuale da 3 a 20 min, un’offerta alla volta. Senza prezzo minimo, non si accetta niente.","baisse.q":"Ribasso automatico del prezzo","baisse.r":"Spento di base, regolato per account (−5, −10 o −15 % dopo 7, 14 o 30 giorni senza vendita). Mai sotto il tuo prezzo minimo, altrimenti sotto la tua regola generale; senza nessuno dei due, nessun ribasso.","passu.q":"«—» al posto di un numero","passu.r":"«—» vuol dire «non letto»: la lettura non è riuscita (scheda chiusa, sessione scaduta…). Non è mai zero. Il motivo è accanto; apri vinted.fr per rileggere.","importer.q":"Arrivare da un altro strumento","importer.r":"In VRM: Impostazioni → Automazioni → Arrivare da un altro strumento. Incolla i tuoi messaggi tipo, o dai un file CSV o JSON. Un prezzo minimo vale solo per l’annuncio indicato dal suo identificativo Vinted, mai dal titolo. Vedi tutto prima di scrivere; niente di già impostato viene sostituito senza la tua scelta."},"de":{"lib":"Hilfe zur Erweiterung","desc":"Stopps, Captcha, Limits, neu einstellen","chercher":"In der Hilfe suchen","exemple":"Captcha, Limit, planen…","vide":"Keine Antwort für diese Wörter.","delai":"Antwort innerhalb von {h} Std.","discord":"Der Hilfe-Kanal auf Discord","arret.q":"Warum hat die Erweiterung angehalten?","arret.r":"Sie hält von selbst an, um dein Konto zu schützen: Prüfung durch Vinted verlangt, Vinted bittet um langsameres Tempo, Stunden- oder Tageslimit erreicht, vinted.fr-Tab geschlossen oder mit einem anderen Konto offen, oder Vinted-Sitzung abgelaufen. Der Grund steht unter „Jetzt“ im Panel und in Meine Konten in VRM. Während des Stopps wurde nichts gesendet.","captcha.q":"Vinted verlangt eine Prüfung (Captcha)","captcha.r":"VRM stoppt sofort alle automatischen Aktionen dieses Kontos und geht 24 Std. in den Vorsichtsmodus (20 Aktionen pro Stunde, doppelte Wartezeiten). Öffne vinted.fr in diesem Tab, öffne eine Anzeige und beantworte die Prüfung: VRM macht von selbst weiter, sobald Vinted normal antwortet.","ralentir.q":"„Vinted bittet um langsameres Tempo“","ralentir.r":"Antwortet Vinted mit 429 oder 403, geht keine Anfrage mehr raus, nicht einmal ein Klick: 15 Min., dann 30 Min., 1 Std., 2 Std. und 4 Std., wenn Vinted es innerhalb von 6 Std. wiederholt. Die Uhrzeit der Wiederaufnahme wird angezeigt.","plafonds.q":"Die Limits: wie viele pro Stunde?","plafonds.r":"Pro Konto: standardmäßig 50 Aktionen pro Stunde (10 bis 100), höchstens 15 Nachrichten an Favoriten pro Stunde, ein Tageslimit (standardmäßig 200), eine zufällige Pause von 20 bis 60 s zwischen zwei Nachrichten (20 s bis 4 Min.). Alles wird im Panel eingestellt: Einstellungen → Dieses Konto → Tempo dieses Kontos; schneller verlangt deine Bestätigung. Nie einstellbar: der Stopp beim Captcha, die 429/403-Pause, ein Konto und eine Anfrage zugleich.","compte.q":"Im Namen welches Kontos handelt sie?","compte.r":"Nur im Namen des Vinted-Kontos, das im vinted.fr-Tab angemeldet ist. Ein anderes Konto wartet: öffne es im Tab. Zwei Konten arbeiten nie gleichzeitig auf einem Computer.","republier.q":"Wie funktioniert „Neu einstellen“?","republier.r":"Für jeden Artikel: VRM sichert ihn (Fotos, Beschreibung), legt einen Entwurf an, entfernt die alte Anzeige und stellt den Entwurf nach deiner Wartezeit online (standardmäßig 15 Min.). Favoriten und Aufrufe gehen nicht mit. Du wählst Artikel, Reihenfolge und Abstand. Lehnt Vinted das Entfernen ab, passiert nichts weiter. Lass den vinted.fr-Tab offen.","programmer.q":"Mein geplantes Neueinstellen ist nicht gestartet","programmer.r":"Zur geplanten Zeit müssen dieser Browser offen, die Erweiterung verbunden und der vinted.fr-Tab desselben Kontos da sein. Sonst geht nichts raus: das Panel sagt „Nicht gestartet“ mit dem Grund und bietet „Jetzt neu starten“ oder „Löschen“ an.","favoris.q":"Nachrichten an Favoriten","favoris.r":"Sie gehen auf deinen Klick raus, aus dem vinted.fr-Tab, einzeln, mit einer zufälligen Pause von 20 bis 60 s und höchstens 15 pro Stunde. Das beigefügte Angebot ist ein echtes Vinted-Angebot. „Gesendet“ heißt es erst, wenn die Nachricht zurückgelesen ist. Leboncoin sagt nicht, wer favorisiert hat: dort bekommt niemand eine Nachricht.","offres.q":"Angebote automatisch annehmen","offres.r":"Standardmäßig aus. Eingeschaltet nimmt es ein Angebot an, das mindestens deinem Mindestpreis entspricht, nach einer zufälligen Wartezeit von 3 bis 20 Min., ein Angebot nach dem anderen. Ohne Mindestpreis wird nichts angenommen.","baisse.q":"Automatische Preissenkung","baisse.r":"Standardmäßig aus, pro Konto eingestellt (−5, −10 oder −15 % nach 7, 14 oder 30 Tagen ohne Verkauf). Nie unter deinem Mindestpreis, sonst unter deiner allgemeinen Regel; ohne beides keine Senkung.","passu.q":"„—“ statt einer Zahl","passu.r":"„—“ heißt „nicht gelesen“: das Lesen hat nicht geklappt (Tab geschlossen, Sitzung abgelaufen…). Es ist nie null. Der Grund steht daneben; öffne vinted.fr, um neu zu lesen.","importer.q":"Von einem anderen Tool kommen","importer.r":"In VRM: Einstellungen → Automatisierungen → Von einem anderen Tool kommen. Füge deine Nachrichtenvorlagen ein oder gib eine CSV- oder JSON-Datei. Ein Mindestpreis zielt nur auf die Anzeige, die mit ihrer Vinted-ID genannt ist, nie über den Titel. Du siehst alles vor dem Schreiben; nichts bereits Gesetztes wird ohne deine Wahl ersetzt."}}};
  const aideNormaliser = (t) => String(t == null ? '' : t).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function aideChercher(entrees, texte) {
    const L = Array.isArray(entrees) ? entrees : [];
    const mots = aideNormaliser(texte).split(' ').filter((m) => m.length >= 2);
    if (!mots.length) return L.slice();
    const out = [];
    L.forEach((e, i) => {
      const q = ' ' + aideNormaliser(e.q) + ' ', r = ' ' + aideNormaliser(e.r) + ' ';
      let score = 0;
      for (const m of mots) { if (q.includes(' ' + m)) score += 3; else if (r.includes(' ' + m)) score += 1; else return; }
      out.push({ e, score, i });
    });
    return out.sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.e);
  }
  // </aide-extension-donnees>
  const aideExt = () => { const t = AIDE_EXT.textes[LANGUE] || AIDE_EXT.textes.fr; return { delai: AIDE_EXT.delai, discord: AIDE_EXT.discord, t, entrees: AIDE_EXT.questions.map((id) => ({ id, q: t[id + '.q'] || '', r: t[id + '.r'] || '' })), chercher: aideChercher }; };
  globalThis.VRM_UI = Object.freeze({ aideExt, telephone, retour, rfTexte, segs, ile, ileHtml, ileOuvrir, ileFermer, ileMesurer, CSS_ILE, T, raisonFileFav, MOTS, LANGUES, langue: () => LANGUE, duree, esc, CSS, CSS_PAGE, CSS_COULEURS_APP, CSS_TOUCHES, STATUTS_TOUCHE, APP_CLAIR, APP_SOMBRE, couleursApp, monter, police, habiller, etiquette, barre, logoTransp, nomTransp, MODIF, noteAcheteur, nomLangue, traduction, PRIX_MINI });
})();
