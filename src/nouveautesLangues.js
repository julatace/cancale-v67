// ═══════════════════════════════════════════════════════════════════════════
// « QUOI DE NEUF » DANS LES QUATRE AUTRES LANGUES (7 déc., lot fix-popups-app, revue n° 47)
// ═══════════════════════════════════════════════════════════════════════════
// Par id de src/nouveautes.js : { en: [titre, phrase], es: […], it: […], de: […] }. Hors français, une nouveauté sans
// sa ligne ici ne se montre pas (`dansSaLangue`) — jamais du français au milieu d'une autre langue. Dès le 2026-12-06
// (`SITES_DEPUIS`), chaque nouveauté DOIT avoir ses quatre traductions (scripts/audit-quoi-de-neuf.cjs).
// Chargé avec src/nouveautes.js (à la demande), jamais au démarrage.
export const TRADUCTIONS_NOUVEAUTES = Object.freeze({
  'kops-achats': {
    en: ['Kops: everything captured', 'The robot says accounts and purchases added; “Seen only through Kops” in My accounts.'],
    es: ['Kops: todo lo captado', 'El robot dice cuentas y compras añadidas; «Vistas solo a través de Kops» en Mis cuentas.'],
    it: ['Kops: tutto ciò che è rilevato', 'Il robot dice account e acquisti aggiunti; «Visti solo tramite Kops» in I miei account.'],
    de: ['Kops: alles Erfasste', 'Der Roboter sagt Konten und hinzugefügte Käufe; „Nur über Kops gesehen“ in Meine Konten.'],
  },
  'robot-relie': {
    en: ['The robot says what it sends', '“Sale read · No. 234”, “Label sent to VRM”, on every site.'],
    es: ['El robot dice lo que envía', '«Venta leída · N.º 234», «Etiqueta enviada a VRM», en cada sitio.'],
    it: ['Il robot dice cosa invia', '«Vendita letta · N. 234», «Etichetta inviata a VRM», su ogni sito.'],
    de: ['Der Roboter sagt, was er sendet', '„Verkauf gelesen · Nr. 234“, „Etikett an VRM gesendet“, auf jeder Seite.'],
  },
  'retour-rassurant': {
    en: ['Failed action: VRM says what is left', 'The robot rereads your listing and offers Retry or Resume.'],
    es: ['Acción fallida: VRM dice lo que queda', 'El robot relee tu anuncio y propone Reintentar o Reanudar.'],
    it: ['Azione non riuscita: VRM dice cosa resta', 'Il robot rilegge il tuo annuncio e propone Riprova o Riprendi.'],
    de: ['Aktion fehlgeschlagen: VRM sagt, was bleibt', 'Der Roboter liest deine Anzeige neu und bietet Wiederholen oder Fortsetzen an.'],
  },
  'vente-email-marque': {
    en: ['Sale by e-mail: the number found', 'The marked photo in the e-mail links the sale to its folder.'],
    es: ['Venta por e-mail: el N.º encontrado', 'La foto marcada del e-mail une la venta a su carpeta.'],
    it: ['Vendita via e-mail: il N° ritrovato', 'La foto marcata dell’e-mail collega la vendita alla sua cartella.'],
    de: ['Verkauf per E-Mail: die Nr. gefunden', 'Das markierte Foto der E-Mail verknüpft den Verkauf mit seinem Ordner.'],
  },
  'ebay-apres-vente': {
    en: ['eBay: returns and disputes in This morning', 'The date read on eBay; sold elsewhere, removed in one tap.'],
    es: ['eBay: devoluciones y disputas en Esta mañana', 'La fecha leída en eBay; vendido en otro sitio, retirado de un toque.'],
    it: ['eBay: resi e controversie in Stamattina', 'La data letta su eBay; venduto altrove, ritirato con un tocco.'],
    de: ['eBay: Rücksendungen und Fälle in Heute früh', 'Das Datum von eBay gelesen; anderswo verkauft, mit einem Tippen entfernt.'],
  },
  'article-pas-paire': {
    en: ['VRM says “item” everywhere', 'One word for everything you sell, on every screen.'],
    es: ['VRM dice «artículo» en todas partes', 'Una misma palabra para todo lo que vendes, en cada pantalla.'],
    it: ['VRM dice «articolo» ovunque', 'Una sola parola per tutto ciò che vendi, su ogni schermata.'],
    de: ['VRM sagt überall „Artikel“', 'Ein Wort für alles, was du verkaufst, auf jedem Bildschirm.'],
  },
  'entete-fixe': {
    en: ['The title stays put when you scroll', 'No more bounce under the top bar, on every screen.'],
    es: ['El título se queda en su sitio al deslizar', 'Sin rebote bajo la barra superior, en cada pantalla.'],
    it: ['Il titolo resta fermo quando scorri', 'Niente più rimbalzo sotto la barra in alto, su ogni schermata.'],
    de: ['Der Titel bleibt beim Scrollen stehen', 'Kein Nachfedern mehr unter der oberen Leiste, auf jedem Bildschirm.'],
  },
  'vestiaire-tout': {
    en: ['Vestiaire: your whole account', 'Username, photo, details, messages, offers, sales and purchases.'],
    es: ['Vestiaire: tu cuenta entera', 'Seudónimo, foto, datos, mensajes, ofertas, ventas y compras.'],
    it: ['Vestiaire: il tuo account per intero', 'Nome utente, foto, dati, messaggi, offerte, vendite e acquisti.'],
    de: ['Vestiaire: dein ganzes Konto', 'Name, Foto, Angaben, Nachrichten, Angebote, Verkäufe und Käufe.'],
  },
  'favoris-raison-en-haut': {
    en: ['Favourites: the reason and the step at the top', 'Nobody to write to? The figures and a button first.'],
    es: ['Favoritos: el motivo y el gesto arriba', '¿Nadie a quien escribir? Primero las cifras y un botón.'],
    it: ['Preferiti: il motivo e il gesto in alto', 'Nessuno a cui scrivere? Prima i numeri e un pulsante.'],
    de: ['Favoriten: Grund und Schritt oben', 'Niemand zum Anschreiben? Zuerst die Zahlen und ein Knopf.'],
  },
  'vestiaire-a-envoyer': {
    en: ['Vestiaire sales to ship, with their label', 'Photo, number, price and a printable label, like a Vinted sale.'],
    es: ['Ventas de Vestiaire por enviar, con su etiqueta', 'Foto, N.º, precio y etiqueta imprimible, como una venta de Vinted.'],
    it: ['Vendite Vestiaire da spedire, con l’etichetta', 'Foto, N°, prezzo ed etichetta stampabile, come una vendita Vinted.'],
    de: ['Vestiaire-Verkäufe zum Versand, mit Etikett', 'Foto, Nr., Preis und druckbares Etikett, wie ein Vinted-Verkauf.'],
  },
  'numeros-sans-suggestion': {
    en: ['No more “number to write”', 'VRM numbers on its own; the number shows on the item.'],
    es: ['Se acabó el «N.º por escribir»', 'VRM numera solo; el N.º aparece en el artículo.'],
    it: ['Basta «N° da scrivere»', 'VRM numera da solo; il N° compare sull’articolo.'],
    de: ['Kein „Nr. aufschreiben“ mehr', 'VRM nummeriert selbst; die Nr. steht am Artikel.'],
  },
  'stock-400-v4': {
    en: ['Stock: a duplicate number circled in red', 'The magnifier says how many items it finds and shows them all.'],
    es: ['Stock: un N.º duplicado rodeado de rojo', 'La lupa dice cuántos artículos encuentra y los muestra todos.'],
    it: ['Stock: un N° doppio cerchiato di rosso', 'La lente dice quanti articoli trova e li mostra tutti.'],
    de: ['Lager: eine doppelte Nr. rot eingekreist', 'Die Lupe sagt, wie viele Artikel sie findet, und zeigt alle.'],
  },
  'factures-pro-email': {
    en: ['Pro invoices sent as soon as the sale e-mail arrives', 'Automatic or “Ask me”, account by account.'],
    es: ['Facturas Pro enviadas en cuanto llega el e-mail de venta', 'Automático o «Preguntarme», cuenta por cuenta.'],
    it: ['Fatture Pro inviate appena arriva l’e-mail di vendita', 'Automatico o «Chiedimelo», account per account.'],
    de: ['Pro-Rechnungen gleich bei der Verkaufs-E-Mail verschickt', 'Automatisch oder „Mich fragen“, Konto für Konto.'],
  },
  'robot-conseiller': {
    en: ['The little robot gives you advice', 'At the top of each screen: the urgent step, then the others.'],
    es: ['El pequeño robot te aconseja', 'Arriba de cada pantalla: el gesto urgente, luego los demás.'],
    it: ['Il piccolo robot ti consiglia', 'In cima a ogni schermata: il gesto urgente, poi gli altri.'],
    de: ['Der kleine Roboter berät dich', 'Oben auf jedem Bildschirm: der dringende Schritt, dann die anderen.'],
  },
  'ouverture-pourcentage': {
    en: ['Opening: the VRM word and a percentage', 'The bar shows how far loading has got, with no extra wait.'],
    es: ['La apertura: la palabra VRM y un porcentaje', 'La barra dice cuánto lleva la carga, sin esperar más.'],
    it: ['L’apertura: la parola VRM e una percentuale', 'La barra dice a che punto è il caricamento, senza attese in più.'],
    de: ['Der Start: das Wort VRM und ein Prozentwert', 'Der Balken zeigt den Ladestand, ohne längeres Warten.'],
  },
  'icones-minimales': {
    en: ['Sharper icons, everywhere', 'One family with a fine stroke, and a crisp VRM logo.'],
    es: ['Iconos más nítidos, en todas partes', 'Una sola familia de trazo fino y el logo VRM nítido.'],
    it: ['Icone più nitide, ovunque', 'Una sola famiglia a tratto sottile e il logo VRM nitido.'],
    de: ['Schärfere Symbole, überall', 'Eine Familie mit feiner Linie und ein klares VRM-Logo.'],
  },
  'nouveautes-surbrillance': {
    en: ['What’s new now appears at the top', 'Tap it: its screen opens, the addition outlined.'],
    es: ['Las novedades aparecen arriba', 'Tócala: se abre su pantalla, con lo nuevo resaltado.'],
    it: ['Le novità arrivano in alto', 'Toccala: si apre la sua schermata, la novità evidenziata.'],
    de: ['Neuigkeiten erscheinen oben', 'Antippen: der Bildschirm öffnet sich, das Neue umrandet.'],
  },
  'imprimer-retiree': {
    en: ['Printing works, “sold on” is unambiguous', 'The Print button responds; the sheet says where it sold.'],
    es: ['Imprimir funciona, «vendido en» sin ambigüedad', 'El botón Imprimir responde; la hoja dice dónde se vendió.'],
    it: ['La stampa funziona, «venduto su» senza ambiguità', 'Il pulsante Stampa risponde; il foglio dice dove è venduto.'],
    de: ['Drucken klappt, „verkauft auf“ ist eindeutig', 'Der Drucken-Knopf reagiert; das Blatt sagt, wo verkauft wurde.'],
  },
  'ebay-relie-v4': {
    en: ['eBay connected: readings and money in rows', 'An eBay sale seen just now is removed elsewhere.'],
    es: ['eBay conectado: lecturas y dinero en filas', 'Una venta de eBay vista al instante se retira en otros sitios.'],
    it: ['eBay collegato: letture e soldi in righe', 'Una vendita eBay vista subito viene ritirata altrove.'],
    de: ['eBay verbunden: Abrufe und Geld in Zeilen', 'Ein gerade gesehener eBay-Verkauf wird anderswo entfernt.'],
  },
  'tete-un-modele': {
    en: ['The bell next to the title, everywhere', 'No more empty strip at the top; Money has a single navigation.'],
    es: ['La campana junto al título, en todas partes', 'Sin franja vacía arriba; Dinero tiene una sola navegación.'],
    it: ['La campanella accanto al titolo, ovunque', 'Niente più fascia vuota in alto; Soldi ha una sola navigazione.'],
    de: ['Die Glocke neben dem Titel, überall', 'Kein leerer Streifen mehr oben; Geld hat nur eine Navigation.'],
  },
  'accueil-parfait': {
    en: ['Sign-in and password in your language', 'Clear errors, expired link explained, payment translated.'],
    es: ['Inicio de sesión y contraseña en tu idioma', 'Errores claros, enlace caducado explicado, pago traducido.'],
    it: ['Accesso e password nella tua lingua', 'Errori chiari, link scaduto spiegato, pagamento tradotto.'],
    de: ['Anmeldung und Passwort in deiner Sprache', 'Klare Fehler, abgelaufener Link erklärt, Zahlung übersetzt.'],
  },
  'compte-tout-supprimer': {
    en: ['Delete everything for one Vinted account', 'Two steps, a copy first; your numbers and accounts stay.'],
    es: ['Borrar todo de una cuenta de Vinted', 'Dos pasos, una copia antes; tus números y tu contabilidad se quedan.'],
    it: ['Elimina tutto per un account Vinted', 'Due passaggi, prima una copia; numeri e contabilità restano.'],
    de: ['Alles für ein Vinted-Konto löschen', 'Zwei Schritte, vorher eine Kopie; Nummern und Buchhaltung bleiben.'],
  },
  'premiere-connexion-langue': {
    en: ['Sign-up: your language and first name stay', 'The referral link too; sign-in errors translated.'],
    es: ['Registro: tu idioma y tu nombre se quedan', 'El enlace de padrino también; errores de acceso traducidos.'],
    it: ['Iscrizione: lingua e nome restano', 'Anche il link di invito; errori di accesso tradotti.'],
    de: ['Anmeldung: Sprache und Vorname bleiben', 'Der Empfehlungslink auch; Anmeldefehler übersetzt.'],
  },
  'emails-premium': {
    en: ['Emails: type and number visible', 'A badge per type, the tracking number stands out.'],
    es: ['Correos: el tipo y el número visibles', 'Una insignia por tipo, el número de seguimiento destacado.'],
    it: ['E-mail: tipo e numero visibili', 'Un badge per tipo, il numero di tracciamento in evidenza.'],
    de: ['E-Mails: Art und Nummer sichtbar', 'Ein Abzeichen je Art, die Sendungsnummer hervorgehoben.'],
  },
  'achats-outil-tiers-forme': {
    en: ['Purchases from another tool: VRM learns', 'Extension 5.565.0: turn it on in the panel, open its Purchases pages.'],
    es: ['Compras de otra herramienta: VRM aprende', 'Extensión 5.565.0: actívalo en el panel, abre sus páginas de Compras.'],
    it: ['Acquisti da un altro strumento: VRM impara', 'Estensione 5.565.0: attivalo nel pannello, apri le sue pagine Acquisti.'],
    de: ['Einkäufe aus einem anderen Tool: VRM lernt', 'Erweiterung 5.565.0: im Panel einschalten, seine Einkaufsseiten öffnen.'],
  },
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
