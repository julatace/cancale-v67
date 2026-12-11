// ═══════════════════════════════════════════════════════════════════════════
// « QUOI DE NEUF » DANS LES QUATRE AUTRES LANGUES (7 déc., lot fix-popups-app, revue n° 47)
// ═══════════════════════════════════════════════════════════════════════════
// Par id de src/nouveautes.js : { en: [titre, phrase], es: […], it: […], de: […] }. Hors français, une nouveauté sans
// sa ligne ici ne se montre pas (`dansSaLangue`) — jamais du français au milieu d'une autre langue. Dès le 2026-12-06
// (`SITES_DEPUIS`), chaque nouveauté DOIT avoir ses quatre traductions (scripts/audit-quoi-de-neuf.cjs).
// Chargé avec src/nouveautes.js (à la demande), jamais au démarrage.
export const TRADUCTIONS_NOUVEAUTES = Object.freeze({
  'ebay-accueil': {
    en: ['eBay: everything makes sense at a glance', 'What is online, what to do, Publish.'],
    es: ['eBay: todo se entiende de un vistazo', 'Lo que está en línea, lo que hay que hacer, Publicar.'],
    it: ['eBay: tutto si capisce al primo colpo', 'Cosa è online, cosa fare, Pubblica.'],
    de: ['eBay: alles auf einen Blick verständlich', 'Was online ist, was zu tun ist, Veröffentlichen.'],
  },
  'ebay-photos-vrm': {
    en: ['eBay: your VRM photos first', 'The item’s prepared photos are already selected.'],
    es: ['eBay: primero tus fotos de VRM', 'Las fotos preparadas del artículo ya están elegidas.'],
    it: ['eBay: prima le tue foto VRM', 'Le foto preparate dell’articolo sono già scelte.'],
    de: ['eBay: zuerst deine VRM-Fotos', 'Die vorbereiteten Fotos des Artikels sind schon ausgewählt.'],
  },
  'ebay-publier-recap': {
    en: ['eBay: delivery chosen, all reviewed before publishing', 'The buyer sees your delivery options; nothing goes out incomplete.'],
    es: ['eBay: envío elegido, todo revisado antes de publicar', 'El comprador ve tus formas de envío; nada sale incompleto.'],
    it: ['eBay: spedizione scelta, tutto rivisto prima di pubblicare', 'L’acquirente vede le tue spedizioni; nulla parte incompleto.'],
    de: ['eBay: Versand gewählt, alles vor dem Veröffentlichen geprüft', 'Der Käufer sieht deine Versandarten; nichts geht unvollständig raus.'],
  },
  'ebay-tout-dans-vrm': {
    en: ['eBay: claims and cancellations without opening eBay', 'Send tracking, refund, cancel: reread on eBay.'],
    es: ['eBay: reclamaciones y cancelaciones sin abrir eBay', 'Envía el seguimiento, reembolsa, cancela: releído en eBay.'],
    it: ['eBay: reclami e annullamenti senza aprire eBay', 'Invia il tracciamento, rimborsa, annulla: riletto su eBay.'],
    de: ['eBay: Fälle und Stornos, ohne eBay zu öffnen', 'Sendungsnummer senden, erstatten, stornieren: bei eBay neu gelesen.'],
  },
  'ebay-apres-vente': {
    en: ['eBay: returns and disputes in This morning', 'The date read on eBay; sold elsewhere, removed in one tap.'],
    es: ['eBay: devoluciones y disputas en Esta mañana', 'La fecha leída en eBay; vendido en otro sitio, retirado de un toque.'],
    it: ['eBay: resi e controversie in Stamattina', 'La data letta su eBay; venduto altrove, ritirato con un tocco.'],
    de: ['eBay: Rücksendungen und Fälle in Heute früh', 'Das Datum von eBay gelesen; anderswo verkauft, mit einem Tippen entfernt.'],
  },
  'benefice-par-compte': {
    en: ['Each account’s profit, next to the sites', 'Money shows what each Vinted account earns, coverage included.'],
    es: ['El beneficio de cada cuenta, junto a los sitios', 'Dinero muestra lo que gana cada cuenta de Vinted, con su cobertura.'],
    it: ['Il guadagno di ogni account, accanto ai siti', 'Soldi mostra quanto rende ogni account Vinted, copertura compresa.'],
    de: ['Der Gewinn jedes Kontos, neben den Seiten', 'Geld zeigt, was jedes Vinted-Konto einbringt, mit Abdeckung.'],
  },
  'accueil-vendeurs': {
    en: ['Import your stock by copy and paste', 'Paste your spreadsheet rows; preview, then Undo in one tap.'],
    es: ['Importa tu stock copiando y pegando', 'Pega las filas de tu hoja; vista previa y Deshacer de un toque.'],
    it: ['Importa il tuo stock con copia e incolla', 'Incolla le righe del foglio; anteprima, poi Annulla con un tocco.'],
    de: ['Importiere deinen Bestand per Kopieren und Einfügen', 'Füge die Zeilen deiner Tabelle ein; Vorschau, dann Rückgängig mit einem Tippen.'],
  },
  'recherche-historique': {
    en: ['Tick several Stock items, one action', 'The magnifier finds a buyer; each item shows its result.'],
    es: ['Marca varios artículos del Stock, un gesto', 'La lupa encuentra a un comprador; cada artículo dice su resultado.'],
    it: ['Seleziona più articoli dello Stock, un gesto', 'La lente trova un acquirente; ogni articolo dice il suo risultato.'],
    de: ['Mehrere Lagerartikel ankreuzen, ein Schritt', 'Die Lupe findet einen Käufer; jeder Artikel zeigt sein Ergebnis.'],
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
