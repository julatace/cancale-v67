// ═══════════════════════════════════════════════════════════════════════════
// « QUOI DE NEUF » DANS LES QUATRE AUTRES LANGUES (7 déc., lot fix-popups-app, revue n° 47)
// ═══════════════════════════════════════════════════════════════════════════
// Par id de src/nouveautes.js : { en: [titre, phrase], es: […], it: […], de: […] }. Hors français, une nouveauté sans
// sa ligne ici ne se montre pas (`dansSaLangue`) — jamais du français au milieu d'une autre langue. Dès le 2026-12-06
// (`SITES_DEPUIS`), chaque nouveauté DOIT avoir ses quatre traductions (scripts/audit-quoi-de-neuf.cjs).
// Chargé avec src/nouveautes.js (à la demande), jamais au démarrage.
export const TRADUCTIONS_NOUVEAUTES = Object.freeze({
  'fenetres-claires': {
    en: ['Offers and printing: clearer windows', 'A confirmed offer goes through; “It’s written” isn’t asked again.'],
    es: ['Ofertas e impresión: ventanas más claras', 'Una oferta confirmada sale; «Está escrito» ya no se repite.'],
    it: ['Offerte e stampa: finestre più chiare', 'Un’offerta confermata parte; «È scritto» non viene più richiesto.'],
    de: ['Angebote und Druck: klarere Fenster', 'Ein bestätigtes Angebot geht raus; „Ist notiert“ kommt nicht wieder.'],
  },
  'extension-revue-5564': {
    en: ['Extension 5.564.0: seventeen fixes', 'Relisting, favourites and panel safer, in your language.'],
    es: ['Extensión 5.564.0: diecisiete correcciones', 'Republicar, favoritos y panel más seguros, en tu idioma.'],
    it: ['Estensione 5.564.0: diciassette correzioni', 'Ripubblica, preferiti e pannello più sicuri, nella tua lingua.'],
    de: ['Erweiterung 5.564.0: siebzehn Korrekturen', 'Neu einstellen, Favoriten und Panel sicherer, in deiner Sprache.'],
  },
  'ventes-chargement-propre': {
    en: ['Sales: a clean load', 'No more overlapping figures when it opens.'],
    es: ['Ventas: una carga limpia', 'Se acabaron las cifras superpuestas al abrir.'],
    it: ['Vendite: un caricamento pulito', 'Niente più cifre sovrapposte all’apertura.'],
    de: ['Verkäufe: sauberes Laden', 'Keine überlappenden Zahlen mehr beim Öffnen.'],
  },
  'vestiaire-aimes-5562': {
    en: ['Vestiaire: messages to likes now go out', 'Extension 5.562.0: sending to people who like your items.'],
    es: ['Vestiaire: los mensajes a los «me gusta» salen', 'Extensión 5.562.0: el envío a quienes les gustan tus artículos.'],
    it: ['Vestiaire: i messaggi ai «mi piace» partono', 'Estensione 5.562.0: l’invio a chi ama i tuoi articoli.'],
    de: ['Vestiaire: Nachrichten an Likes gehen raus', 'Erweiterung 5.562.0: Versand an Leute, die deine Artikel mögen.'],
  },
  'favoris-sas-veille-5561': {
    en: ['Favourites: nothing reloads Vinted while sending', 'Extension 5.561.0: the watch waits for messages to finish.'],
    es: ['Favoritos: nada recarga Vinted durante el envío', 'Extensión 5.561.0: la vigilancia espera al final de los mensajes.'],
    it: ['Preferiti: niente ricarica Vinted durante l’invio', 'Estensione 5.561.0: la veglia attende la fine dei messaggi.'],
    de: ['Favoriten: nichts lädt Vinted beim Senden neu', 'Erweiterung 5.561.0: die Überwachung wartet auf das Ende.'],
  },
  'parametres-haut': {
    en: ['Settings: your account at the top', 'Then “All good?”, and three clear sections.'],
    es: ['Ajustes: tu cuenta arriba', 'Luego «¿Todo bien?» y tres apartados claros.'],
    it: ['Impostazioni: il tuo account in alto', 'Poi «Tutto bene?» e tre sezioni chiare.'],
    de: ['Einstellungen: dein Konto oben', 'Dann „Alles gut?“ und drei klare Bereiche.'],
  },
  'parametres-noms-clairs': {
    en: ['Settings: clear names, one line each', 'Each setting says what it does, in eight words max.'],
    es: ['Ajustes: nombres claros, una línea cada uno', 'Cada ajuste dice lo que hace, en ocho palabras como mucho.'],
    it: ['Impostazioni: nomi chiari, una riga ciascuno', 'Ogni impostazione dice cosa fa, in otto parole al massimo.'],
    de: ['Einstellungen: klare Namen, je eine Zeile', 'Jede Einstellung sagt, was sie tut, in höchstens acht Wörtern.'],
  },
  'parametres-huit-categories': {
    en: ['Settings sorted into eight categories', 'Accounts, extension, sales, money: every setting in its place.'],
    es: ['Ajustes ordenados en ocho categorías', 'Cuentas, extensión, ventas, dinero: cada ajuste en su sitio.'],
    it: ['Impostazioni in otto categorie', 'Account, estensione, vendite, soldi: ogni impostazione al suo posto.'],
    de: ['Einstellungen in acht Kategorien', 'Konten, Erweiterung, Verkäufe, Geld: alles an seinem Platz.'],
  },
  'achats-photos-liste': {
    en: ['Purchases: Photos or List, at the top', 'Switch from one view to the other, and back.'],
    es: ['Compras: Fotos o Lista, arriba', 'Pasa de una vista a otra, y vuelve.'],
    it: ['Acquisti: Foto o Elenco, in alto', 'Passa da una vista all’altra, e torna indietro.'],
    de: ['Einkäufe: Fotos oder Liste, oben', 'Wechsle zwischen den Ansichten hin und her.'],
  },
  'favoris-sas-5557': {
    en: ['Favourites: fewer refusals from Vinted', 'Extension 5.557.0: nothing else on Vinted while sending.'],
    es: ['Favoritos: menos rechazos de Vinted', 'Extensión 5.557.0: nada más en Vinted durante el envío.'],
    it: ['Preferiti: meno rifiuti da Vinted', 'Estensione 5.557.0: nient’altro su Vinted durante l’invio.'],
    de: ['Favoriten: weniger Ablehnungen von Vinted', 'Erweiterung 5.557.0: sonst nichts auf Vinted beim Senden.'],
  },
  'ebay-parite': {
    en: ['eBay in Listings, like Vinted', 'Live, removed and sold; Sales says “To send”.'],
    es: ['eBay en Anuncios, como Vinted', 'En línea, retirados y vendidos; Ventas dice «Por enviar».'],
    it: ['eBay negli Annunci, come Vinted', 'Online, ritirati e venduti; Vendite dice «Da spedire».'],
    de: ['eBay in Anzeigen, wie Vinted', 'Online, entfernt und verkauft; Verkäufe zeigt „Zu versenden“.'],
  },
  'agir-connecte-partout': {
    en: ['Account not connected: buttons greyed out', 'A short line says why; everything stays visible.'],
    es: ['Cuenta sin conectar: botones apagados', 'Una línea corta dice por qué; todo sigue visible.'],
    it: ['Account non collegato: pulsanti spenti', 'Una riga breve dice perché; tutto resta visibile.'],
    de: ['Konto nicht verbunden: Tasten ausgegraut', 'Eine kurze Zeile sagt warum; alles bleibt sichtbar.'],
  },
  'achats-points-relais': {
    en: ['Purchases: pickup points and money to come back', 'Each purchase shows its carrier; an uncollected parcel, its refund.'],
    es: ['Compras: puntos de recogida y dinero por volver', 'Cada compra dice su transportista; un paquete no recogido, su reembolso.'],
    it: ['Acquisti: punti di ritiro e soldi da recuperare', 'Ogni acquisto dice il corriere; un pacco non ritirato, il rimborso.'],
    de: ['Einkäufe: Abholstellen und Geld zurück', 'Jeder Kauf nennt den Versanddienst; ein nicht abgeholtes Paket, die Erstattung.'],
  },
  'favoris-depuis-vrm': {
    en: ['Favourites: run the sending from VRM', 'Choose, send, follow live, pause, stop everything.'],
    es: ['Favoritos: dirige el envío desde VRM', 'Elegir, enviar, seguir en directo, pausar, parar todo.'],
    it: ['Preferiti: gestisci l’invio da VRM', 'Scegli, invia, segui dal vivo, metti in pausa, ferma tutto.'],
    de: ['Favoriten: den Versand aus VRM steuern', 'Auswählen, senden, live verfolgen, pausieren, alles stoppen.'],
  },
  'import-achats-csv': {
    en: ['Import purchases from another tool', 'Purchases → menu → Import: your CSV file, no duplicates.'],
    es: ['Importar las compras de otra herramienta', 'Compras → menú → Importar: tu archivo CSV, sin duplicados.'],
    it: ['Importa gli acquisti da un altro strumento', 'Acquisti → menu → Importa: il tuo file CSV, senza doppioni.'],
    de: ['Einkäufe aus einem anderen Tool importieren', 'Einkäufe → Menü → Importieren: deine CSV-Datei, ohne Dubletten.'],
  },
});
