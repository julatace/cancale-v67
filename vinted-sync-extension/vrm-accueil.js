// vrm-accueil.js — 5.594 (10 déc., `accueiletat`) — L'ACCUEIL EN UN COUP D'ŒIL, UN SEUL DESSIN POUR DEUX ENDROITS
//
// Julien, 10 déc. : « Je veux une extension magnifique, vraiment hyper sobre, simple, comme l'application iPhone. Où on
// comprend absolument tout, pas d'ambiguïté possible. Dès qu'on l'allume, dès qu'on se connecte dessus, on voit s'il reste
// des choses à capter, si tout est bien capté, qu'est-ce que l'extension a capté depuis la dernière fois. »
//
// Ce fichier DESSINE, il ne lit rien : la réponse `accueilEtat` du fond (background.js) arrive toute faite. Il sert :
//   · la fenêtre de l'icône (popup.html, connectée) ;
//   · l'Accueil du grand panneau (vrm-badge.js, dans sa racine fermée).
// Quatre blocs, toujours dans le même ordre (design v4 : page noire, cartes #17171A, titres de section gris, 44 px) :
//   1. LE LIEN avec VRM — « Connecté à VRM · envoyé à 14:32 » ou « Hors ligne depuis 14:20 », la raison et LE geste ;
//   2. LES SITES de ce navigateur — Vinted, Leboncoin, Vestiaire : le compte connecté, ou « Pas ouvert ici » ; eBay en
//      une ligne discrète (« Se relie dans VRM, pas ici ») ;
//   3. DEPUIS TA DERNIÈRE VISITE — ce que l'extension a RANGÉ dans VRM, par sorte, chacun touchable (la page de VRM) ;
//   4. RESTE À CAPTER — par site et famille, la page du site qui le fait venir (« Ouvrir ») ; tout lu depuis < 24 h ⇒
//      « Tout est à jour », daté ; une lecture ratée ⇒ « Pas su » avec sa raison, jamais « à jour » (§5).
// L'ANIMATION (c) : quand un compteur de « Depuis ta dernière visite » MONTE pendant que l'écran est ouvert, la tuile
//   glisse d'un cran, le chiffre compte jusqu'à sa valeur et une coche s'allume — 520 ms, `transform`/`opacity` seulement,
//   rien d'autre ne bouge ; `prefers-reduced-motion` ⇒ un simple fondu. Au premier dessin, RIEN ne bouge.
(() => {
  'use strict';
  const G = typeof globalThis !== 'undefined' ? globalThis : window;
  if (G.VRM_ACCUEIL) return;

  const MOTS = {
    lien_ok: { fr: 'Connecté', en: 'Connected', es: 'Conectado', it: 'Connesso', de: 'Verbunden' },
    lien_renouv: { fr: 'Connecté · reconnexion…', en: 'Connected · reconnecting…', es: 'Conectado · reconectando…', it: 'Connesso · riconnessione…', de: 'Verbunden · verbindet neu…' },
    lien_pause: { fr: 'VRM ne répond pas', en: 'VRM not answering', es: 'VRM no responde', it: 'VRM non risponde', de: 'VRM antwortet nicht' },
    lien_hors: { fr: 'Pas connecté', en: 'Not connected', es: 'Sin conexión', it: 'Non connesso', de: 'Nicht verbunden' },
    lien_expiree: { fr: 'Connexion expirée', en: 'Connection expired', es: 'Conexión caducada', it: 'Connessione scaduta', de: 'Verbindung abgelaufen' },
    lien_passu: { fr: 'État pas lu', en: 'State not read', es: 'Estado no leído', it: 'Stato non letto', de: 'Status nicht gelesen' },
    envoye_instant: { fr: 'envoyé à l’instant', en: 'sent just now', es: 'enviado ahora', it: 'inviato ora', de: 'gerade gesendet' },
    envoye_a: { fr: 'envoyé à {h}', en: 'sent at {h}', es: 'enviado a las {h}', it: 'inviato alle {h}', de: 'gesendet um {h}' },
    envoye_le: { fr: 'envoyé le {d}', en: 'sent on {d}', es: 'enviado el {d}', it: 'inviato il {d}', de: 'gesendet am {d}' },
    envoye_jamais: { fr: 'rien à envoyer', en: 'nothing to send', es: 'nada que enviar', it: 'niente da inviare', de: 'nichts zu senden' },
    refus: { fr: 'Envoi refusé à {h} · réessai seul', en: 'Send refused at {h} · retrying', es: 'Envío rechazado a las {h} · reintento', it: 'Invio rifiutato alle {h} · riprova', de: 'Senden abgelehnt um {h} · neuer Versuch' },
    attente: { fr: '{n} lecture(s) en attente ici', en: '{n} read(s) waiting here', es: '{n} lectura(s) en espera aquí', it: '{n} lettura/e in attesa qui', de: '{n} Abfrage(n) wartet hier' },
    gestes: { fr: '{n} action(s) de VRM en attente', en: '{n} VRM action(s) waiting', es: '{n} acción(es) de VRM en espera', it: '{n} azione/i VRM in attesa', de: '{n} VRM-Aktion(en) warten' },
    en_cours: { fr: 'Une action de VRM en cours', en: 'A VRM action is running', es: 'Una acción de VRM en curso', it: 'Un’azione VRM in corso', de: 'Eine VRM-Aktion läuft' },
    pause_jusqua: { fr: 'Nouvel essai seul à {h}', en: 'Retrying by itself at {h}', es: 'Nuevo intento a las {h}', it: 'Nuovo tentativo alle {h}', de: 'Neuer Versuch um {h}' },
    reessayer: { fr: 'Réessayer', en: 'Try again', es: 'Reintentar', it: 'Riprova', de: 'Erneut versuchen' },
    se_connecter: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },
    t_sites: { fr: 'Sur ce navigateur', en: 'In this browser', es: 'En este navegador', it: 'In questo browser', de: 'In diesem Browser' },
    pas_ouvert: { fr: 'Pas ouvert', en: 'Not open', es: 'No abierto', it: 'Non aperto', de: 'Nicht offen' },
    connecte_nom: { fr: 'Connecté · {c}', en: 'Signed in · {c}', es: 'Conectado · {c}', it: 'Connesso · {c}', de: 'Angemeldet · {c}' },
    ouvert_sans_compte: { fr: 'Ouvert · pas connecté', en: 'Open · not signed in', es: 'Abierto · sin sesión', it: 'Aperto · non connesso', de: 'Offen · nicht angemeldet' },
    compte_vu: { fr: 'Compte connecté', en: 'Account signed in', es: 'Cuenta conectada', it: 'Account connesso', de: 'Konto angemeldet' },
    deux_comptes: { fr: 'Deux comptes ouverts', en: 'Two accounts open', es: 'Dos cuentas abiertas', it: 'Due account aperti', de: 'Zwei Konten offen' },
    pas_su_court: { fr: 'Pas su', en: 'Not known', es: 'No se sabe', it: 'Non noto', de: 'Unbekannt' },
    ebay: { fr: 'eBay : dans VRM', en: 'eBay: in VRM', es: 'eBay: en VRM', it: 'eBay: in VRM', de: 'eBay: in VRM' },
    t_depuis: { fr: 'Depuis ta dernière visite', en: 'Since your last visit', es: 'Desde tu última visita', it: 'Dalla tua ultima visita', de: 'Seit deinem letzten Besuch' },
    visite_le: { fr: 'Dernière visite : {d}', en: 'Last visit: {d}', es: 'Última visita: {d}', it: 'Ultima visita: {d}', de: 'Letzter Besuch: {d}' },
    visite_premiere: { fr: 'Les dernières 24 heures', en: 'The last 24 hours', es: 'Las últimas 24 horas', it: 'Le ultime 24 ore', de: 'Die letzten 24 Stunden' },
    rien_depuis: { fr: 'Rien de nouveau', en: 'Nothing new', es: 'Nada nuevo', it: 'Niente di nuovo', de: 'Nichts Neues' },
    depuis_passu: { fr: 'Pas su', en: 'Not known', es: 'No se sabe', it: 'Non noto', de: 'Unbekannt' },
    s_ventes: { fr: 'Ventes', en: 'Sales', es: 'Ventas', it: 'Vendite', de: 'Verkäufe' },
    s_achats: { fr: 'Achats', en: 'Purchases', es: 'Compras', it: 'Acquisti', de: 'Käufe' },
    s_messages: { fr: 'Messages', en: 'Messages', es: 'Mensajes', it: 'Messaggi', de: 'Nachrichten' },
    s_annonces: { fr: 'Annonces', en: 'Listings', es: 'Anuncios', it: 'Annunci', de: 'Anzeigen' },
    s_codes: { fr: 'Codes de retrait', en: 'Pickup codes', es: 'Códigos de recogida', it: 'Codici di ritiro', de: 'Abholcodes' },
    s_bordereaux: { fr: 'Bordereaux', en: 'Shipping labels', es: 'Etiquetas', it: 'Etichette', de: 'Versandetiketten' },
    s_offres: { fr: 'Offres', en: 'Offers', es: 'Ofertas', it: 'Offerte', de: 'Angebote' },
    s_versements: { fr: 'Versements', en: 'Payouts', es: 'Pagos', it: 'Pagamenti', de: 'Auszahlungen' },
    s_numerotes: { fr: 'Numéros donnés', en: 'Numbers given', es: 'Números asignados', it: 'Numeri assegnati', de: 'Vergebene Nummern' },
    t_reste: { fr: 'Reste à capter', en: 'Still to read', es: 'Falta por leer', it: 'Ancora da leggere', de: 'Noch zu lesen' },
    tout_a_jour: { fr: 'Tout est à jour', en: 'Everything is up to date', es: 'Todo está al día', it: 'Tutto è aggiornato', de: 'Alles ist aktuell' },
    tout_a_jour_sous: { fr: 'Vérifié à {h}', en: 'Checked at {h}', es: 'Comprobado a las {h}', it: 'Verificato alle {h}', de: 'Geprüft um {h}' },
    reste_aucun_site: { fr: 'Ouvre Vinted, Leboncoin ou Vestiaire', en: 'Open Vinted, Leboncoin or Vestiaire', es: 'Abre Vinted, Leboncoin o Vestiaire', it: 'Apri Vinted, Leboncoin o Vestiaire', de: 'Öffne Vinted, Leboncoin oder Vestiaire' },
    reste_hors: { fr: 'Connecte-toi pour voir', en: 'Sign in to see', es: 'Conéctate para ver', it: 'Accedi per vedere', de: 'Melde dich an' },
    reste_passu: { fr: 'Pas su : VRM ne répond pas', en: 'Not known: VRM not answering', es: 'No se sabe: VRM no responde', it: 'Non noto: VRM non risponde', de: 'Unbekannt: VRM antwortet nicht' },
    // 14 déc. (extension sobre) : l'accord suit la famille — ventes, annonces (f.) ; achats, messages (m.). « Tes achats ·
    //    jamais lues » était faux en français, espagnol et italien.
    jamais: { fr: 'jamais lues', en: 'never read', es: 'nunca leídas', it: 'mai lette', de: 'nie gelesen' },
    ancien: { fr: 'lues il y a {n} j', en: 'read {n} d ago', es: 'leídas hace {n} d', it: 'lette {n} g fa', de: 'vor {n} T gelesen' },
    ancien_h: { fr: 'lues il y a {n} h', en: 'read {n} h ago', es: 'leídas hace {n} h', it: 'lette {n} h fa', de: 'vor {n} Std. gelesen' },
    jamais_m: { fr: 'jamais lus', en: 'never read', es: 'nunca leídos', it: 'mai letti', de: 'nie gelesen' },
    ancien_m: { fr: 'lus il y a {n} j', en: 'read {n} d ago', es: 'leídos hace {n} d', it: 'letti {n} g fa', de: 'vor {n} T gelesen' },
    ancien_h_m: { fr: 'lus il y a {n} h', en: 'read {n} h ago', es: 'leídos hace {n} h', it: 'letti {n} h fa', de: 'vor {n} Std. gelesen' },
    // 10 déc. soir (Julien : « à chaque fois on doit voir ce qu'on est capable de faire ») — « Ici, je peux ».
    t_peux: { fr: 'Ici, je peux', en: 'Here I can', es: 'Aquí puedo', it: 'Qui posso', de: 'Hier kann ich' },
    p_lire: { fr: 'Lire tes ventes et messages', en: 'Read your sales and messages', es: 'Leer tus ventas y mensajes', it: 'Leggere vendite e messaggi', de: 'Verkäufe und Nachrichten lesen' },
    p_lire_lbc: { fr: 'Lire tes annonces et messages', en: 'Read your listings and messages', es: 'Leer tus anuncios y mensajes', it: 'Leggere annunci e messaggi', de: 'Anzeigen und Nachrichten lesen' },
    p_repondre: { fr: 'Répondre aux messages', en: 'Reply to messages', es: 'Responder mensajes', it: 'Rispondere ai messaggi', de: 'Nachrichten beantworten' },
    p_favoris: { fr: 'Écrire aux favoris', en: 'Write to favourites', es: 'Escribir a favoritos', it: 'Scrivere ai preferiti', de: 'Favoriten schreiben' },
    p_interesses: { fr: 'Écrire aux intéressés', en: 'Write to interested buyers', es: 'Escribir a interesados', it: 'Scrivere agli interessati', de: 'Interessenten schreiben' },
    p_aimes: { fr: 'Offre aux « J’aime »', en: 'Offer to “likes”', es: 'Oferta a los «Me gusta»', it: 'Offerta ai «Mi piace»', de: 'Angebot an „Likes“' },
    p_republier: { fr: 'Republier', en: 'Relist', es: 'Volver a publicar', it: 'Ripubblicare', de: 'Neu einstellen' },
    p_publier: { fr: 'Publier une annonce', en: 'Post a listing', es: 'Publicar un anuncio', it: 'Pubblicare un annuncio', de: 'Anzeige einstellen' },
    p_imprimer: { fr: 'Imprimer les bordereaux', en: 'Print labels', es: 'Imprimir etiquetas', it: 'Stampare le etichette', de: 'Etiketten drucken' },
    p_ordi: { fr: 'depuis l’ordinateur', en: 'from the computer', es: 'desde el ordenador', it: 'dal computer', de: 'vom Computer' },
    p_oui: { fr: 'Oui', en: 'Yes', es: 'Sí', it: 'Sì', de: 'Ja' },
    ouvrir: { fr: 'Ouvrir', en: 'Open', es: 'Abrir', it: 'Apri', de: 'Öffnen' },
    f_ventes: { fr: 'Tes ventes {s}', en: 'Your {s} sales', es: 'Tus ventas de {s}', it: 'Le tue vendite {s}', de: 'Deine {s}-Verkäufe' },
    f_achats: { fr: 'Tes achats {s}', en: 'Your {s} purchases', es: 'Tus compras de {s}', it: 'I tuoi acquisti {s}', de: 'Deine {s}-Käufe' },
    f_messages: { fr: 'Tes messages {s}', en: 'Your {s} messages', es: 'Tus mensajes de {s}', it: 'I tuoi messaggi {s}', de: 'Deine {s}-Nachrichten' },
    f_annonces: { fr: 'Tes annonces {s}', en: 'Your {s} listings', es: 'Tus anuncios de {s}', it: 'I tuoi annunci {s}', de: 'Deine {s}-Anzeigen' },
    // 17 déc. (robot-accompagne) — le robot en tête, et les premiers pas (4 étapes, chacune ≤ 8 mots).
    rb_passu: { fr: 'Ce que je fais : pas su', en: 'What I’m doing: unknown', es: 'Lo que hago: no se sabe', it: 'Cosa faccio: non noto', de: 'Was ich tue: unbekannt' },
    rb_passu_g: { fr: 'Rouvre cette fenêtre dans un instant', en: 'Reopen this window in a moment', es: 'Vuelve a abrir esta ventana enseguida', it: 'Riapri questa finestra tra poco', de: 'Öffne dieses Fenster gleich erneut' },
    pp_t: { fr: 'Premiers pas', en: 'First steps', es: 'Primeros pasos', it: 'Primi passi', de: 'Erste Schritte' },
    pp_intro: { fr: 'Je lis tes sites et range tout dans VRM', en: 'I read your sites and file everything in VRM', es: 'Leo tus sitios y lo guardo todo en VRM', it: 'Leggo i tuoi siti e metto tutto in VRM', de: 'Ich lese deine Seiten und lege alles in VRM ab' },
    pp_fin: { fr: '{n} sur {m} faits', en: '{n} of {m} done', es: '{n} de {m} hechos', it: '{n} di {m} fatti', de: '{n} von {m} erledigt' },
    pp_1: { fr: 'Connecte-moi à ton compte VRM', en: 'Connect me to your VRM account', es: 'Conéctame a tu cuenta VRM', it: 'Collegami al tuo account VRM', de: 'Verbinde mich mit deinem VRM-Konto' },
    pp_1s: { fr: 'Un toucher, avec ton e-mail VRM', en: 'One tap, with your VRM email', es: 'Un toque, con tu correo de VRM', it: 'Un tocco, con la tua e-mail VRM', de: 'Ein Tipp, mit deiner VRM-E-Mail' },
    pp_2: { fr: 'Ouvre ton site, connecté à ton compte', en: 'Open your site, signed in', es: 'Abre tu sitio, con tu sesión', it: 'Apri il tuo sito, con l’accesso', de: 'Öffne deine Seite, angemeldet' },
    pp_2s: { fr: 'Vinted, Leboncoin ou Vestiaire', en: 'Vinted, Leboncoin or Vestiaire', es: 'Vinted, Leboncoin o Vestiaire', it: 'Vinted, Leboncoin o Vestiaire', de: 'Vinted, Leboncoin oder Vestiaire' },
    pp_3: { fr: 'Laisse l’onglet ouvert : je range tout', en: 'Keep the tab open: I file everything', es: 'Deja la pestaña abierta: lo guardo todo', it: 'Lascia la scheda aperta: metto tutto in ordine', de: 'Lass den Tab offen: ich lege alles ab' },
    pp_3s: { fr: 'Ventes, achats, messages, annonces', en: 'Sales, purchases, messages, listings', es: 'Ventas, compras, mensajes, anuncios', it: 'Vendite, acquisti, messaggi, annunci', de: 'Verkäufe, Käufe, Nachrichten, Anzeigen' },
    pp_4: { fr: 'Ajoute tes autres sites dans VRM', en: 'Add your other sites in VRM', es: 'Añade tus otros sitios en VRM', it: 'Aggiungi gli altri tuoi siti in VRM', de: 'Füge deine anderen Seiten in VRM hinzu' },
    pp_4s: { fr: 'Si tu vends ailleurs', en: 'If you sell elsewhere', es: 'Si vendes en otro sitio', it: 'Se vendi altrove', de: 'Wenn du anderswo verkaufst' },
    pp_connecter: { fr: 'Me connecter', en: 'Sign in', es: 'Conectarme', it: 'Accedi', de: 'Anmelden' },
    pp_maintenant: { fr: 'Maintenant', en: 'Now', es: 'Ahora', it: 'Ora', de: 'Jetzt' },
    pp_fait: { fr: 'Fait', en: 'Done', es: 'Hecho', it: 'Fatto', de: 'Erledigt' },
    pp_passu: { fr: 'Pas su', en: 'Not known', es: 'No se sabe', it: 'Non noto', de: 'Unbekannt' },
    pp_mes_sites: { fr: 'Mes sites', en: 'My sites', es: 'Mis sitios', it: 'I miei siti', de: 'Meine Seiten' },
    pp_fermer: { fr: 'Ranger les premiers pas', en: 'Hide first steps', es: 'Ocultar primeros pasos', it: 'Nascondi primi passi', de: 'Erste Schritte ausblenden' },
    ajoute: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
  };
  // « Mes sites » de VRM (l'écran qui relie chaque site) : un seul endroit à changer quand l'écran change de nom.
  const LIEN_MES_SITES = 'https://vrm.center/?tab=premierspas';
  const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
  // Les logos des sites : les MÊMES tracés que l'app (src/plateformes/marques.js → public/brands/*.svg), en SVG dans la page
  // (aucune image chargée : la CSP des sites n'a rien à refuser), à la couleur du site.
  const LOGOS = {
    vinted: '<svg viewBox="0.005 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.990 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.630 0 19.317 0z"/></svg>',
    leboncoin: '<svg viewBox="2 2 20 20" aria-hidden="true"><path d="M12 21H7.5A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3h9A4.5 4.5 0 0 1 21 7.5V12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 12h9l-9 9z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    vestiaire: '<svg viewBox="0.45 0.55 22.9 22.9" aria-hidden="true"><path d="M1.6 5.6 5.95 18.4 10.3 5.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22.2 7.75A6.4 6.4 0 1 0 22.2 16.25" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ebay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.056 12.132v-4.92h1.2v3.026c.59-.703 1.402-.906 2.202-.906 1.34 0 2.828.904 2.828 2.855 0 .233-.015.457-.06.668.24-.953 1.274-1.305 2.896-1.344.51-.018 1.095-.018 1.56-.018v-.135c0-.885-.556-1.244-1.530-1.244-.72 0-1.245.3-1.305.81h-1.275c.136-1.29 1.5-1.62 2.686-1.62 1.064 0 1.995.27 2.415 1.02l-.436-.84h1.41l2.055 4.125 2.055-4.126H24l-3.72 7.305h-1.346l1.07-2.04-2.33-4.38c.13.255.2.555.2.93v2.46c0 .346.01.69.04 1.005H16.8a6.543 6.543 0 01-.046-.765c-.603.734-1.32.96-2.32.96-1.48 0-2.272-.78-2.272-1.695 0-.15.015-.284.037-.405-.3 1.246-1.36 2.086-2.767 2.086-.87 0-1.694-.315-2.2-.93 0 .24-.015.494-.04.734h-1.18c.02-.39.04-.855.04-1.245v-1.05h-4.83c.065 1.095.818 1.74 1.853 1.74.718 0 1.355-.3 1.568-.93h1.24c-.24 1.29-1.61 1.725-2.79 1.725C.95 15.009 0 13.822 0 12.232c0-1.754.982-2.91 3.116-2.91 1.688 0 2.93.886 2.94 2.806v.005zm9.137.183c-1.095.034-1.770.233-1.770.95 0 .465.36.97 1.305.97 1.26 0 1.935-.69 1.935-1.814v-.13c-.45 0-.99.006-1.484.022h.012zm-6.060 1.875c1.11 0 1.876-.806 1.876-2.020s-.768-2.020-1.893-2.020c-1.11 0-1.890.806-1.890 2.020s.765 2.020 1.875 2.020h.030zm-4.350-2.514c-.044-1.125-.854-1.546-1.725-1.546-.944 0-1.694.474-1.815 1.546z"/></svg>',
  };
  const logo = (site) => `<i class="ac-logo" data-site="${site}" aria-hidden="true">${LOGOS[site] || ''}</i>`;
  const LETTRE = { vinted: 'V', leboncoin: 'L', vestiaire: 'VC', ebay: 'e' };
  const OUVRIR_SITE = { vinted: 'https://www.vinted.fr/', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://fr.vestiairecollective.com/' };
  const PAGE_VRM = { ventes: 'ventes', bordereaux: 'ventes', versements: 'compta', achats: 'achats', codes: 'achats', messages: 'messages', offres: 'messages', annonces: 'annonces', numerotes: 'annonces' };
  const ORDRE = ['ventes', 'achats', 'messages', 'annonces', 'codes', 'bordereaux', 'offres', 'versements', 'numerotes'];

  const langue = () => { try { const l = G.VRM_UI && G.VRM_UI.langue && G.VRM_UI.langue(); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} try { const l = String(navigator.language || 'fr').slice(0, 2); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} return 'fr'; };
  const T = (k, v) => { const m = MOTS[k] || {}; let t = m[langue()] || m.fr || k; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => ({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' })[langue()];
  const heure = (ms) => { try { return new Date(ms).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const jour = (ms) => { try { return new Date(ms).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) + ' ' + heure(ms); } catch (_) { return ''; } };
  const nb = (n) => { try { return Number(n).toLocaleString(loc()); } catch (_) { return String(n); } };
  const memeJour = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };

  const ICO = {
    coche: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    croix: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    // Le visage du robot (le même dessin que le robot des pages, vrm-capte.js, réduit : tête, deux yeux, antenne).
    robot: '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 3.5v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="3.5" r="1.8" fill="currentColor"/><rect x="5" y="8.5" width="22" height="18" rx="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="17" r="2.2" fill="currentColor"/><circle cx="20" cy="17" r="2.2" fill="currentColor"/><path d="M12.5 22h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    suite: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  };

  // ── LE ROBOT EN TÊTE (17 déc.) : « Maintenant » (une phrase) et sa suite (une ligne) — tout vient du fond (`robotAccueil`,
  //    règle src/robotJournal.js) ; rien de lu ⇒ « pas su », jamais « tout va bien ». Hauteur fixe : rien ne bouge en dessous.
  function robotHtml(e) {
    const r = e && e.robot;
    const ton = r ? String(r.ton || '') : 'passu';
    const texte = r ? r.texte : T('rb_passu');
    const suite = r ? (r.geste && r.geste.texte) || '' : T('rb_passu_g');
    return `<section class="ac-robot" data-ac-robot="${esc(r ? r.cle : 'passu')}" data-ac-robot-ton="${esc(ton)}" role="status">
      <i class="ac-robot-ic" aria-hidden="true">${ICO.robot}</i>
      <div class="ac-robot-m"><b data-ac-robot-texte>${esc(texte)}</b>${suite ? `<span class="ac-robot-g" data-ac-robot-geste="${esc(r && r.geste ? r.geste.cle : 'passu')}">${ICO.suite}<span>${esc(suite)}</span></span>` : ''}</div></section>`;
  }
  // ── LES PREMIERS PAS (17 déc.) : 4 étapes, cochées sur ce que l'Accueil a LU — jamais sur un clic.
  //   1 lien avec VRM · 2 un compte connecté sur un site de ce navigateur · 3 une écriture acceptée par VRM (« Depuis ta dernière
  //   visite » > 0, ou tout à jour) · 4 (facultative) un second site. Une étape pas lue ⇒ « Pas su », jamais cochée.
  //   Visibles tant que 1–3 ne sont pas faites et que « × » n'a pas été touché (`premiers.vu`) ; `premiers` illisible ⇒ rien.
  function etapesPremiers(e) {
    const l = e && e.lien, s = Array.isArray(e && e.sites) ? e.sites : [];
    const lien = !l ? null : l.etat === 'connecte' || l.etat === 'renouvellement';
    const comptes = s.filter((x) => x && x.compte).length;
    const site = comptes > 0 ? true : s.some((x) => x && x.onglets == null) ? null : false;
    const d = e && e.depuis, r = e && e.reste;
    const lu = d && Number(d.total) > 0 ? true : Array.isArray(r) && r.length && r.every((x) => x.etat === 'ok') ? true : (!d || (Array.isArray(r) && r.some((x) => x.etat === null))) ? null : false;
    return [
      { k: 1, fait: lien, t: 'pp_1', s: 'pp_1s', geste: lien === false ? 'connecter' : '' },
      { k: 2, fait: site, t: 'pp_2', s: 'pp_2s' },
      { k: 3, fait: lien && site ? lu : false, t: 'pp_3', s: 'pp_3s' },
      { k: 4, fait: comptes > 1, t: 'pp_4', s: 'pp_4s', facultatif: true, lien: LIEN_MES_SITES },
    ];
  }
  function premiersHtml(e) {
    const p = e && e.premiers;
    if (!p || p.vu) return '';
    const et = etapesPremiers(e);
    const oblig = et.filter((x) => !x.facultatif);
    if (oblig.every((x) => x.fait === true)) return '';
    const cour = et.find((x) => x.fait !== true && !x.facultatif);
    const faits = oblig.filter((x) => x.fait === true).length;
    const rang = (x) => {
      const etat = x.fait === true ? 'fait' : x.fait === null ? 'passu' : x === cour ? 'cours' : 'afaire';
      const marque = etat === 'fait' ? `<i class="ac-pp-n" data-etat="fait" role="img" aria-label="${esc(T('pp_fait'))}">${ICO.coche}</i>` : `<i class="ac-pp-n" data-etat="${etat}" aria-hidden="true">${x.k}</i>`;
      const sous = etat === 'cours' ? T('pp_maintenant') + ' · ' + T(x.s) : etat === 'passu' ? T('pp_passu') : T(x.s);
      const fin = x.geste === 'connecter' ? `<button type="button" class="ac-touche ac-petit" data-ac-connecter>${esc(T('pp_connecter'))}</button>`
        : x.lien && etat !== 'fait' ? `<a class="ac-touche ac-petit" href="${esc(x.lien)}" target="_blank" rel="noopener" data-ac-pp-lien>${esc(T('pp_mes_sites'))}</a>` : '';
      return `<li class="ac-pp-r" data-ac-pp="${x.k}" data-etat="${etat}"${x.facultatif ? ' data-facultatif' : ''}>${marque}<span class="ac-rg-m"><b>${esc(T(x.t))}</b><small>${esc(sous)}</small></span>${fin}</li>`;
    };
    return `<section class="ac-sec ac-pp" data-ac-premiers="${faits}"><div class="ac-pp-tete"><h3>${esc(T('pp_t'))} · ${esc(T('pp_fin', { n: faits, m: oblig.length }))}</h3>
      <button type="button" class="ac-pp-x" data-ac-pp-fermer aria-label="${esc(T('pp_fermer'))}" title="${esc(T('pp_fermer'))}">${ICO.croix}</button></div>
      <div class="ac-groupe"><p class="ac-pp-intro"><i aria-hidden="true">${ICO.robot}</i><span>${esc(T('pp_intro'))}</span></p><ol class="ac-pp-l">${et.map(rang).join('')}</ol></div></section>`;
  }
  // ── LE DESSIN ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  function lienHtml(e) {
    const l = e && e.lien;
    if (!l) return `<section class="ac-lien" data-ac-lien="pas-su"><div class="ac-lien-t"><i class="ac-point" data-ton="gris"></i><b>${esc(T('lien_passu'))}</b></div></section>`;
    const ok = l.etat === 'connecte', renouv = l.etat === 'renouvellement';
    const titre = ok ? T('lien_ok') : renouv ? T('lien_renouv') : l.etat === 'pause' ? T('lien_pause') : l.etat === 'expiree' ? T('lien_expiree') : T('lien_hors');
    const t = Number(e.t) || Date.now();
    const env = l.dernierEnvoi ? (t - l.dernierEnvoi < 90000 ? T('envoye_instant') : memeJour(l.dernierEnvoi, t) ? T('envoye_a', { h: heure(l.dernierEnvoi) }) : T('envoye_le', { d: jour(l.dernierEnvoi) })) : T('envoye_jamais');
    const sous = [l.email, (ok || renouv) && !l.envoiPasSu ? env : ''].filter(Boolean).join(' · ');
    const lignes = [];
    if (l.etat === 'pause' && l.pauseJusqua) lignes.push(T('pause_jusqua', { h: heure(l.pauseJusqua) }));
    if ((ok || renouv) && l.refus) lignes.push(T('refus', { h: heure(l.refus.at) }));
    if (l.attente && Number(l.attente.captures) > 0) lignes.push(T('attente', { n: nb(l.attente.captures) }));
    if (l.attente && Number(l.attente.gestes) > 0) lignes.push(T('gestes', { n: nb(l.attente.gestes) }));
    if (e.vrm && e.vrm.enCours) lignes.push(T('en_cours'));
    const geste = l.etat === 'pause' ? `<button type="button" class="ac-touche" data-ac-reessayer>${esc(T('reessayer'))}</button>`
      : (l.etat === 'deconnecte' || l.etat === 'expiree') ? `<button type="button" class="ac-touche" data-ac-connecter>${esc(T('se_connecter'))}</button>` : '';
    return `<section class="ac-lien" data-ac-lien="${ok ? 'connecte' : esc(l.etat)}" role="status">
      <div class="ac-lien-t"><i class="ac-point" data-ton="${ok ? 'ok' : renouv ? 'gris' : 'geste'}"></i><b>${esc(titre)}</b></div>
      ${sous ? `<p class="ac-lien-s" data-ac-envoi>${esc(sous)}</p>` : ''}
      ${lignes.map((x) => `<p class="ac-lien-l">${esc(x)}</p>`).join('')}${geste}</section>`;
  }
  function sitesHtml(e) {
    const s = Array.isArray(e && e.sites) ? e.sites : [];
    const ligne = (x) => {
      const ouvert = x.onglets == null ? null : x.onglets > 0;
      const nom = x.compte ? (x.compte.nom || x.compte.id) : '';
      const sous = x.compte ? T('connecte_nom', { c: nom }) : ouvert === null ? T('pas_su_court') : ouvert ? T('ouvert_sans_compte') : T('pas_ouvert');
      const ton = x.compte ? 'ok' : ouvert ? 'geste' : 'gris';
      const photo = x.compte && /^https:\/\//.test(String(x.compte.photo || '')) ? `<img class="ac-photo" src="${esc(x.compte.photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '';
      return `<a class="ac-rg" href="${esc(OUVRIR_SITE[x.site])}" target="_blank" rel="noopener" data-ac-site="${esc(x.site)}" data-ac-compte="${x.compte ? 'oui' : 'non'}" data-ac-ouvert="${ouvert === null ? 'pas-su' : ouvert ? 'oui' : 'non'}">
        <span class="ac-av-site">${photo}${logo(x.site)}</span>
        <span class="ac-rg-m"><b>${esc(SITES[x.site])}</b><small><i class="ac-point ac-p-petit" data-ton="${ton}"></i><span${x.compte ? ' data-donnee' : ''}>${esc(x.deux ? T('deux_comptes') : sous)}</span></small></span>
        ${ouvert === false && !x.compte ? `<span class="ac-touche ac-petit" aria-hidden="true">${esc(T('ouvrir'))}</span>` : `<span class="ac-ch">${ICO.chevron}</span>`}</a>`;
    };
    return `<section class="ac-sec" data-ac-sites><h3>${esc(T('t_sites'))}</h3><div class="ac-groupe">${s.map(ligne).join('')}
      <a class="ac-rg ac-discret" href="https://vrm.center/?tab=plat_ebay" target="_blank" rel="noopener" data-ac-ebay><span class="ac-av-site">${logo('ebay')}</span><span class="ac-rg-m"><small>${esc(T('ebay'))}</small></span><span class="ac-ch">${ICO.chevron}</span></a></div></section>`;
  }
  // Noms au masculin (l'accord de « lus ») : achats, messages ; le reste (ventes, annonces) au féminin.
  const FAMILLE_M = ['achats', 'messages'];
  function depuisHtml(e, avant) {
    const d = e && e.depuis;
    // 14 déc. (extension sobre) : une première visite n'a pas de « dernière visite » — le titre dit la fenêtre réelle
    //    (« Les dernières 24 heures »), sans un sous-titre qui le contredisait sous « Depuis ta dernière visite ».
    const titre = d && d.premiere ? T('visite_premiere') : T('t_depuis');
    const visite = d && !d.premiere ? T('visite_le', { d: memeJour(d.depuis, (e && e.t) || Date.now()) ? heure(d.depuis) : jour(d.depuis) }) : '';
    const sousTitre = visite ? `<p class="ac-visite" data-ac-visite>${esc(visite)}</p>` : '';
    if (!d) return `<section class="ac-sec" data-ac-depuis="pas-su"><h3>${esc(T('t_depuis'))}</h3><p class="ac-note">${esc(T('depuis_passu'))}</p></section>`;
    const sortes = ORDRE.filter((s) => Number((d.n || {})[s]) > 0);
    if (!sortes.length) return `<section class="ac-sec" data-ac-depuis="0"><h3>${esc(titre)}</h3>${sousTitre}<p class="ac-note">${esc(T('rien_depuis'))}</p></section>`;
    const tuile = (s) => {
      const n = Number(d.n[s]), a = avant && avant.n ? Number(avant.n[s]) || 0 : null;
      const neuf = a !== null && n > a;
      return `<a class="ac-tu" href="https://vrm.center/?tab=${PAGE_VRM[s]}" target="_blank" rel="noopener" data-ac-sorte="${s}" data-ac-n="${n}"${neuf ? ` data-ac-neuf data-ac-de="${a}"` : ''}>
        <b class="ac-tu-n" data-ac-chiffre>${nb(n)}</b><span>${esc(T('s_' + s))}</span>${neuf ? `<i class="ac-coche" aria-hidden="true">${ICO.coche}</i>` : ''}</a>`;
    };
    return `<section class="ac-sec" data-ac-depuis="${d.total}"><h3>${esc(titre)}</h3>${sousTitre}<div class="ac-tuiles">${sortes.map(tuile).join('')}</div></section>`;
  }
  function resteHtml(e) {
    const r = e && e.reste;
    const l = e && e.lien;
    if (!l || l.etat !== 'connecte') return `<section class="ac-sec" data-ac-reste="hors"><h3>${esc(T('t_reste'))}</h3><p class="ac-note">${esc(T('reste_hors'))}</p></section>`;
    if (!Array.isArray(r)) return `<section class="ac-sec" data-ac-reste="pas-su"><h3>${esc(T('t_reste'))}</h3><p class="ac-note">${esc(T('reste_passu'))}</p></section>`;
    if (!r.length) return `<section class="ac-sec" data-ac-reste="aucun-site"><h3>${esc(T('t_reste'))}</h3><p class="ac-note">${esc(T('reste_aucun_site'))}</p></section>`;
    if (r.some((x) => x.etat === null)) return `<section class="ac-sec" data-ac-reste="pas-su"><h3>${esc(T('t_reste'))}</h3><p class="ac-note">${esc(T('reste_passu'))}</p></section>`;
    const manque = r.filter((x) => x.etat !== 'ok');
    if (!manque.length) return `<section class="ac-sec" data-ac-reste="a-jour"><h3>${esc(T('t_reste'))}</h3><div class="ac-groupe"><div class="ac-rg ac-ajour"><i class="ac-ok" aria-hidden="true">${ICO.coche}</i><span class="ac-rg-m"><b>${esc(T('tout_a_jour'))}</b><small>${esc(T('tout_a_jour_sous', { h: heure(e.t || Date.now()) }))}</small></span></div></div></section>`;
    const g = (x) => (FAMILLE_M.includes(x.famille) ? '_m' : '');
    const age = (x) => { const ms = (e.t || Date.now()) - Number(x.lu); return ms >= 864e5 ? T('ancien' + g(x), { n: Math.floor(ms / 864e5) }) : T('ancien_h' + g(x), { n: Math.max(1, Math.floor(ms / 36e5)) }); };
    return `<section class="ac-sec" data-ac-reste="${manque.length}"><h3>${esc(T('t_reste'))}</h3><div class="ac-groupe">${manque.map((x) => `<div class="ac-rg" data-ac-manque="${esc(x.site + ':' + x.famille)}">
      <span class="ac-av-site">${logo(x.site)}</span>
      <span class="ac-rg-m"><b>${esc(T('f_' + x.famille, { s: SITES[x.site] }))}</b><small>${esc(x.etat === 'jamais' ? T('jamais' + g(x)) : age(x))}</small></span>
      <a class="ac-touche ac-petit" href="${esc(x.url)}" target="_blank" rel="noopener" data-ac-ouvrir="${esc(x.url)}">${esc(T('ouvrir'))}</a></div>`).join('')}</div></section>`;
  }
  // ── « ICI, JE PEUX » (10 déc. soir) : ce que l'extension SAIT faire sur CE site et CET appareil — tiré du code, jamais
  //    promis : chaque geste a sa fonction (Vinted : `recreerParFormulaire`, `sequenceFavoriBleam`, `bordereauCarte` ;
  //    Leboncoin : `ecrireInteressesLbc`, `publierFicheSite` ; Vestiaire : `aimesVcCarte`). `ordi` = une série longue ou
  //    un fichier : sur l'iPhone (paquet Orion : fond non persistant que iOS gèle, ni `scripting` ni `downloads`), elle se
  //    fait depuis l'ordinateur — dit, jamais un bouton. Une ligne par geste, une coche ou un tiret, aucun paragraphe.
  const PEUX = {
    vinted: [['p_lire'], ['p_repondre'], ['p_favoris', 1], ['p_republier', 1], ['p_imprimer', 1]],
    leboncoin: [['p_lire_lbc'], ['p_repondre'], ['p_interesses', 1], ['p_publier', 1]],
    vestiaire: [['p_lire'], ['p_repondre'], ['p_aimes', 1], ['p_publier', 1]],
  };
  function peux(site, telephone) {
    return (PEUX[site] || []).map(([k, long]) => ({ k, ici: !(long && telephone) }));
  }
  function peuxHtml(e, ici) {
    if (!ici || !PEUX[ici.site]) return '';
    const l = e && e.lien;
    if (!l || (l.etat !== 'connecte' && l.etat !== 'renouvellement')) return '';
    const g = peux(ici.site, !!ici.telephone);
    return `<section class="ac-sec" data-ac-peux="${esc(ici.site)}" data-ac-appareil="${ici.telephone ? 'telephone' : 'ordinateur'}"><h3>${esc(T('t_peux'))}</h3><ul class="ac-peux">${g.map((x) => `<li data-ac-peut="${x.k}" data-ici="${x.ici ? 'oui' : 'ordi'}"><span>${esc(T(x.k))}</span>${x.ici ? `<i class="ac-v" role="img" aria-label="${esc(T('p_oui'))}">${ICO.coche}</i>` : `<small>— ${esc(T('p_ordi'))}</small>`}</li>`).join('')}</ul></section>`;
  }
  // `avant` : la dernière réponse DESSINÉE dans cette racine (pour l'animation : seulement ce qui MONTE).
  function html(e, avant, ici) {
    return `<div class="ac" data-ac-accueil data-ac-t="${Number(e && e.t) || 0}">${robotHtml(e)}${premiersHtml(e)}${lienHtml(e)}${peuxHtml(e, ici)}${sitesHtml(e)}${depuisHtml(e, avant && avant.depuis)}${resteHtml(e)}</div>`;
  }

  // ── L'ANIMATION : le compteur monte, la tuile glisse d'un cran, la coche s'allume. Seulement ce qui a MONTÉ. ──────────
  const reduit = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  function apres(racine) {
    if (!racine || !racine.querySelectorAll) return;
    for (const el of racine.querySelectorAll('[data-ac-neuf]')) {
      if (el.__acAnime) continue; el.__acAnime = true;
      const ch = el.querySelector('[data-ac-chiffre]');
      const de = Number(el.getAttribute('data-ac-de')) || 0, a = Number(el.getAttribute('data-ac-n')) || 0;
      if (reduit()) { if (el.animate) el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); continue; }
      if (el.animate) el.animate([{ transform: 'translateY(6px) scale(.98)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      const coche = el.querySelector('.ac-coche');
      if (coche && coche.animate) coche.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, delay: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
      if (ch && a > de) {
        const debut = performance.now(), duree = 480;
        const pas = (now) => { const p = Math.min(1, (now - debut) / duree); const v = Math.round(de + (a - de) * (1 - Math.pow(1 - p, 3))); ch.textContent = nb(v); if (p < 1) requestAnimationFrame(pas); };
        ch.textContent = nb(de); requestAnimationFrame(pas);
      }
    }
  }

  // ── LA FEUILLE (jetons v4 de vrm-ui.js : --n-fond, --n-carte, --n-carte-2, --n-encre, --n-encre-2, --n-plein) ─────────
  const CSS = `
.ac{display:flex;flex-direction:column;gap:28px;font-feature-settings:"tnum" 1}
.ac h3{margin:0 0 8px;padding:0 4px;font-size:13px;font-weight:500;color:var(--n-encre-2,#8E8E95);letter-spacing:0}
.ac-lien{background:var(--n-carte,#17171A);border-radius:22px;padding:18px 18px 16px;display:flex;flex-direction:column;gap:6px}
.ac-lien-t{display:flex;align-items:center;gap:10px}
.ac-lien-t b{font-size:17px;font-weight:600;color:var(--n-encre,#F5F5F7);letter-spacing:-.01em}
.ac-point{width:8px;height:8px;border-radius:50%;flex:none;background:var(--n-encre-3,#5C5C63)}
.ac-point[data-ton="ok"]{background:#5BD68F}
.ac-point[data-ton="geste"]{background:var(--n-encre,#F5F5F7)}
.ac-lien-s{margin:0 0 0 18px;font-size:13px;color:var(--n-encre-2,#8E8E95);overflow-wrap:anywhere}
.ac-lien-l{margin:2px 0 0 18px;font-size:13px;line-height:1.4;color:var(--n-encre,#F5F5F7)}
.ac-groupe{background:var(--n-carte,#17171A);border-radius:22px;overflow:hidden}
.ac-rg{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 16px;color:inherit;text-decoration:none;box-sizing:border-box;position:relative}
.ac-rg+.ac-rg::before{content:"";position:absolute;top:0;left:64px;right:0;height:1px;background:var(--n-trait,#26262B)}
a.ac-rg{cursor:pointer;-webkit-tap-highlight-color:transparent}
a.ac-rg:active{background:var(--n-carte-2,#202024)}
.ac-av{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700;background:var(--n-carte-2,#202024);color:var(--n-encre,#F5F5F7)}
.ac-rg-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ac-rg-m b{font-size:15px;font-weight:600;color:var(--n-encre,#F5F5F7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ac-nom{font-weight:500;color:var(--n-encre-2,#8E8E95)}
.ac-rg-m small{font-size:13px;color:var(--n-encre-2,#8E8E95);line-height:1.35}
.ac-ch{color:var(--n-encre-3,#5C5C63);display:flex}
.ac-av-site{position:relative;width:36px;height:36px;flex:none;border-radius:50%;background:var(--n-carte-2,#202024);display:grid;place-items:center}
.ac-photo{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
.ac-photo+.ac-logo{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;border-radius:50%;background:var(--n-carte,#17171A);padding:3px;box-sizing:border-box}
.ac-logo{display:grid;place-items:center;width:18px;height:18px;font-style:normal}
.ac-logo svg{width:100%;height:100%;display:block}
.ac-logo[data-site="vinted"]{color:#2FB4BE}
.ac-logo[data-site="leboncoin"]{color:#FF7A3D}
.ac-logo[data-site="vestiaire"]{color:var(--n-encre,#F5F5F7)}
.ac-logo[data-site="ebay"]{color:var(--n-encre-2,#8E8E95)}
.ac-rg-m small{display:flex;align-items:flex-start;gap:6px}
.ac-rg-m small .ac-point{margin-top:6px}
.ac-p-petit{width:6px;height:6px}
.ac-visite{margin:-4px 4px 10px;font-size:13px;color:var(--n-encre-3,#5C5C63)}
.ac-discret{min-height:48px}
.ac-discret .ac-av{background:transparent;color:var(--n-encre-3,#5C5C63)}
.ac-tuiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.ac-tu{position:relative;display:flex;flex-direction:column;gap:2px;min-height:84px;padding:14px 14px 12px;border-radius:22px;background:var(--n-carte,#17171A);color:inherit;text-decoration:none;box-sizing:border-box;-webkit-tap-highlight-color:transparent;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
.ac-tu:active{transform:scale(.97)}
.ac-tu-n{font-size:28px;font-weight:700;letter-spacing:-.02em;color:var(--n-encre,#F5F5F7);line-height:1.1}
.ac-tu span{font-size:13px;color:var(--n-encre-2,#8E8E95)}
.ac-coche{position:absolute;top:12px;right:12px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--n-plein,#F5F5F7);color:var(--n-sur-plein,#000)}
.ac-note{margin:0;padding:14px 16px;border-radius:22px;background:var(--n-carte,#17171A);font-size:14px;line-height:1.45;color:var(--n-encre-2,#8E8E95)}
.ac-ok{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--n-plein,#F5F5F7);color:var(--n-sur-plein,#000)}
.ac-touche{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--n-carte-2,#202024);color:var(--n-encre,#F5F5F7);font:inherit;font-size:15px;font-weight:600;text-decoration:none;cursor:pointer;align-self:flex-start;margin:8px 0 0 18px;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
.ac-touche:active{transform:scale(.97)}
.ac-touche.ac-petit{margin:0;flex:none;min-width:76px}
.ac-peux{list-style:none;margin:0;padding:4px 0;background:var(--n-carte,#17171A);border-radius:22px}
.ac-peux li{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:0 16px;font-size:15px;color:var(--n-encre,#F5F5F7)}
.ac-peux li+li{border-top:1px solid var(--n-trait,#26262B)}
.ac-peux li[data-ici="ordi"] span{color:var(--n-encre-2,#8E8E95)}
.ac-peux small{flex:none;font-size:13px;color:var(--n-encre-2,#8E8E95);white-space:nowrap}
.ac-v{display:grid;place-items:center;flex:none;width:22px;height:22px;color:var(--n-encre,#F5F5F7)}
@media (min-width: 761px){.ac-peux{display:flex;flex-wrap:wrap;gap:0 4px;padding:6px 8px}.ac-peux li{min-height:40px;padding:0 10px;gap:6px;justify-content:flex-start}.ac-peux li+li{border-top:0}}
.ac-robot{display:flex;align-items:flex-start;gap:12px;min-height:84px;box-sizing:border-box;padding:16px 18px;border-radius:22px;background:var(--n-carte,#17171A)}
.ac-robot-ic{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--n-carte-2,#202024);color:var(--n-encre,#F5F5F7)}
.ac-robot[data-ac-robot-ton="passu"] .ac-robot-ic,.ac-robot[data-ac-robot-ton="repos"] .ac-robot-ic{color:var(--n-encre-2,#8E8E95)}
.ac-robot-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-top:1px}
.ac-robot-m b{font-size:16px;line-height:1.3;font-weight:600;color:var(--n-encre,#F5F5F7);letter-spacing:-.01em;overflow-wrap:anywhere}
.ac-robot-g{display:flex;align-items:flex-start;gap:6px;font-size:14px;line-height:1.35;color:var(--n-encre-2,#8E8E95)}
.ac-robot-g svg{flex:none;margin-top:2px}
.ac-robot[data-ac-robot-ton="geste"] .ac-robot-g{color:var(--n-encre,#F5F5F7);font-weight:600}
.ac-pp-tete{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px}
.ac-pp-tete h3{margin:0}
.ac-pp-x{width:44px;height:44px;margin:-10px -6px -10px 0;border:0;border-radius:50%;background:transparent;color:var(--n-encre-2,#8E8E95);display:grid;place-items:center;cursor:pointer}
.ac-pp-x:active{background:var(--n-carte-2,#202024)}
.ac-pp-intro{display:flex;align-items:center;gap:10px;margin:0;padding:14px 16px 6px;font-size:14px;color:var(--n-encre-2,#8E8E95)}
.ac-pp-intro i{display:grid;place-items:center;color:var(--n-encre-2,#8E8E95)}
.ac-pp-intro svg{width:20px;height:20px}
.ac-pp-l{list-style:none;margin:0;padding:0 0 4px}
.ac-pp-r{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 16px;box-sizing:border-box;position:relative}
.ac-pp-r+.ac-pp-r::before{content:"";position:absolute;top:0;left:56px;right:0;height:1px;background:var(--n-trait,#26262B)}
.ac-pp-n{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:700;box-sizing:border-box;border:1.5px solid var(--n-encre-3,#5C5C63);color:var(--n-encre-2,#8E8E95)}
.ac-pp-n[data-etat="cours"]{border-color:var(--n-encre,#F5F5F7);color:var(--n-encre,#F5F5F7)}
.ac-pp-n[data-etat="fait"]{border:0;background:var(--n-plein,#F5F5F7);color:var(--n-sur-plein,#000)}
.ac-pp-r[data-etat="fait"] b{color:var(--n-encre-2,#8E8E95);font-weight:500}
.ac-pp-r[data-etat="cours"] b{color:var(--n-encre,#F5F5F7)}
.ac-pp-r .ac-rg-m b{white-space:normal}
.ac a:focus-visible,.ac button:focus-visible{outline:2px solid var(--n-encre,#F5F5F7);outline-offset:2px}
@media (prefers-reduced-motion: reduce){.ac-tu,.ac-touche{transition:none}}
`;
  // `lien` seul : la fenêtre le pose AVANT la réponse du fond (l'état de connexion est déjà connu ; le reste se charge).
  const lien = (e) => `<div class="ac" data-ac-accueil data-ac-charge aria-busy="true"><section class="ac-robot" data-ac-robot="charge" aria-hidden="true"></section>${lienHtml(e)}<div style="min-height:300px"></div></div>`;
  G.VRM_ACCUEIL = { html, lien, apres, peux, CSS, T, MOTS, LOGOS, SITES, langue, etapesPremiers, LIEN_MES_SITES };
})();
