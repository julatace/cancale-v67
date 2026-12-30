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
//   2. LES SITES de ce navigateur — Vinted, Leboncoin, Vestiaire : le compte connecté, ou « Pas ouvert ici » (eBay :
//      jamais ici, c'est l'app — Julien, 23 déc.) ;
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
    // 5.793 (`lbcvcoptionnel`) : Leboncoin et Vestiaire sans l'accès de Chrome — rien n'y est lu, « Autoriser » le demande.
    pas_autorise: { fr: 'Pas autorisé · rien n’est lu', en: 'Not allowed · nothing is read', es: 'No autorizado · no se lee nada', it: 'Non autorizzato · nulla viene letto', de: 'Nicht erlaubt · nichts wird gelesen' },
    autoriser: { fr: 'Autoriser', en: 'Allow', es: 'Autorizar', it: 'Consenti', de: 'Erlauben' },
    // (24 déc., `arrivebientot`) un site fermé à ce compte : connexion possible, aucun geste.
    bientot: { fr: 'J’arrive bientôt', en: 'Coming soon', es: 'Llego pronto', it: 'Arrivo presto', de: 'Komme bald' },
    bientot_nom: { fr: 'Connecté · {c} · J’arrive bientôt', en: 'Signed in · {c} · Coming soon', es: 'Conectado · {c} · Llego pronto', it: 'Connesso · {c} · Arrivo presto', de: 'Angemeldet · {c} · Komme bald' },
    bientot_peux: { fr: 'J’arrive bientôt ici. Ton compte peut déjà être connecté ; aucun geste ne part pour l’instant.', en: 'Coming here soon. Your account can already be signed in; no action is sent for now.', es: 'Llego pronto aquí. Tu cuenta ya puede estar conectada; por ahora no se envía ningún gesto.', it: 'Arrivo presto qui. Il tuo account può già essere connesso; per ora non parte nessuna azione.', de: 'Ich komme bald hierher. Dein Konto kann schon angemeldet sein; vorerst wird keine Aktion gesendet.' },
    pas_su_court: { fr: 'Pas su', en: 'Not known', es: 'No se sabe', it: 'Non noto', de: 'Unbekannt' },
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
    ajoute: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
  };
  const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
  // Les logos des sites : les MÊMES tracés que l'app (src/plateformes/marques.js → public/brands/*.svg), en SVG dans la page
  // (aucune image chargée : la CSP des sites n'a rien à refuser), à la couleur du site.
  const LOGOS = {
    vinted: '<svg viewBox="0.005 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.990 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.630 0 19.317 0z"/></svg>',
    // 23 déc. (ext-design) : le mot « lbc » monochrome, la même ressource que l'app (public/brands/leboncoin.svg), en currentColor.
    leboncoin: '<svg viewBox="0.9 1.7 20.4 20.4" aria-hidden="true"><path d="M2.1 7V16.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.6 7V16.7M5.6 13.7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.03 11.4A3 3 0 1 0 20.03 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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
    chevron: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  };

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
      // 5.793 : l'accès refusé (Chrome le DIT : `autorise === false`) passe avant tout — pas de lien vers un site où rien ne tourne.
      if (x.autorise === false) return `<div class="ac-rg" data-ac-site="${esc(x.site)}" data-ac-autorise="non">
        <span class="ac-av-site">${logo(x.site)}</span>
        <span class="ac-rg-m"><b>${esc(SITES[x.site])}</b><small><i class="ac-point ac-p-petit" data-ton="${x.bientot ? 'gris' : 'geste'}"></i><span${x.bientot ? ' data-ac-bientot' : ''}>${esc(T(x.bientot ? 'bientot' : 'pas_autorise'))}</span></small></span>
        <button type="button" class="ac-touche ac-petit" data-ac-autoriser="${esc(x.site)}">${esc(T('autoriser'))}</button></div>`;
      const ouvert = x.onglets == null ? null : x.onglets > 0;
      const nom = x.compte ? (x.compte.nom || x.compte.id) : '';
      const sous = x.bientot ? (x.compte ? T('bientot_nom', { c: nom }) : T('bientot')) : x.compte ? T('connecte_nom', { c: nom }) : ouvert === null ? T('pas_su_court') : ouvert ? T('ouvert_sans_compte') : T('pas_ouvert');
      const ton = x.bientot ? (x.compte ? 'ok' : 'gris') : x.compte ? 'ok' : ouvert ? 'geste' : 'gris';
      const photo = x.compte && /^https:\/\//.test(String(x.compte.photo || '')) ? `<img class="ac-photo" src="${esc(x.compte.photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '';
      return `<a class="ac-rg" href="${esc(OUVRIR_SITE[x.site])}" target="_blank" rel="noopener" data-ac-site="${esc(x.site)}" data-ac-compte="${x.compte ? 'oui' : 'non'}" data-ac-ouvert="${ouvert === null ? 'pas-su' : ouvert ? 'oui' : 'non'}">
        <span class="ac-av-site">${photo}${logo(x.site)}</span>
        <span class="ac-rg-m"><b>${esc(SITES[x.site])}</b><small><i class="ac-point ac-p-petit" data-ton="${ton}"></i><span${x.compte ? ' data-donnee' : ''}${x.bientot ? ' data-ac-bientot' : ''}>${esc(x.deux ? T('deux_comptes') : sous)}</span></small></span>
        ${ouvert === false && !x.compte ? `<span class="ac-touche ac-petit" aria-hidden="true">${esc(T('ouvrir'))}</span>` : `<span class="ac-ch">${ICO.chevron}</span>`}</a>`;
    };
    return `<section class="ac-sec" data-ac-sites><h3>${esc(T('t_sites'))}</h3><div class="ac-groupe">${s.map(ligne).join('')}</div></section>`;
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
    // (24 déc., `arrivebientot`) un site fermé à ce compte : aucun geste promis, le robot dit « J'arrive bientôt ».
    const fiche = (Array.isArray(e && e.sites) ? e.sites : []).find((x) => x && x.site === ici.site);
    if (fiche && fiche.bientot === true) return `<section class="ac-sec" data-ac-peux="${esc(ici.site)}" data-ac-bientot><h3>${esc(T('t_peux'))}</h3><p class="ac-note">${esc(T('bientot_peux'))}</p></section>`;
    const g = peux(ici.site, !!ici.telephone);
    return `<section class="ac-sec" data-ac-peux="${esc(ici.site)}" data-ac-appareil="${ici.telephone ? 'telephone' : 'ordinateur'}"><h3>${esc(T('t_peux'))}</h3><ul class="ac-peux">${g.map((x) => `<li data-ac-peut="${x.k}" data-ici="${x.ici ? 'oui' : 'ordi'}"><span>${esc(T(x.k))}</span>${x.ici ? `<i class="ac-v" role="img" aria-label="${esc(T('p_oui'))}">${ICO.coche}</i>` : `<small>— ${esc(T('p_ordi'))}</small>`}</li>`).join('')}</ul></section>`;
  }
  // `avant` : la dernière réponse DESSINÉE dans cette racine (pour l'animation : seulement ce qui MONTE).
  function html(e, avant, ici) {
    return `<div class="ac" data-ac-accueil data-ac-t="${Number(e && e.t) || 0}">${lienHtml(e)}${peuxHtml(e, ici)}${sitesHtml(e)}${depuisHtml(e, avant && avant.depuis)}${resteHtml(e)}</div>`;
  }

  // ── L'ANIMATION : le compteur monte, la tuile glisse d'un cran, la coche s'allume. Seulement ce qui a MONTÉ. ──────────
  const reduit = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  function apres(racine) {
    // 5.793 (`lbcvcoptionnel`) : « Autoriser » ouvre la carte de l'extension (Chrome n'accepte la demande que là) ; rien d'autre.
    try { racine.querySelectorAll('[data-ac-autoriser]').forEach((b) => { if (b.__vrmAut) return; b.__vrmAut = true; b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); b.disabled = true; try { chrome.runtime.sendMessage({ from: 'vrm-accueil', action: 'autoriserSites', site: b.getAttribute('data-ac-autoriser') }, () => { try { void chrome.runtime.lastError; } catch (_) {} b.disabled = false; }); } catch (_) { b.disabled = false; } }); }); } catch (_) {}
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
  // 23 déc. (ext-design) : les touches de l'app — prêt/fait en sauge, un geste en sable (points et ronds teintés, jamais un aplat),
  //    le logo Leboncoin monochrome, plus de capsule (rayon 12) ; `--t-*` viennent de VRM_UI.CSS_TOUCHES (valeur de repli = sombre).
  const CSS = `
.ac{display:flex;flex-direction:column;gap:28px;font-feature-settings:"tnum" 1}
.ac h3{margin:0 0 8px;padding:0 4px;font-size:13px;font-weight:500;color:var(--n-encre-2,#8E8E95);letter-spacing:0}
.ac-lien{background:var(--n-carte,#17171A);border-radius:22px;padding:18px 18px 16px;display:flex;flex-direction:column;gap:6px}
.ac-lien-t{display:flex;align-items:center;gap:10px}
.ac-lien-t b{font-size:17px;font-weight:600;color:var(--n-encre,#F5F5F7);letter-spacing:-.01em}
.ac-point{width:8px;height:8px;border-radius:50%;flex:none;background:var(--n-encre-3,#5C5C63)}
.ac-point[data-ton="ok"]{background:var(--t-sauge,#9ED7B5)}
.ac-point[data-ton="geste"]{background:var(--t-sable,#DAC593)}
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
.ac-logo[data-site="leboncoin"]{color:var(--n-encre,#F5F5F7)}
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
.ac-tu:active{ filter: brightness(.94) }
.ac-tu-n{font-size:28px;font-weight:700;letter-spacing:-.02em;color:var(--n-encre,#F5F5F7);line-height:1.1}
.ac-tu span{font-size:13px;color:var(--n-encre-2,#8E8E95)}
.ac-coche{position:absolute;top:12px;right:12px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--t-sauge,#9ED7B5) var(--t-fond,16%),transparent);color:var(--t-sauge,#9ED7B5)}
.ac-note{margin:0;padding:14px 16px;border-radius:22px;background:var(--n-carte,#17171A);font-size:14px;line-height:1.45;color:var(--n-encre-2,#8E8E95)}
.ac-ok{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;background:color-mix(in srgb,var(--t-sauge,#9ED7B5) var(--t-fond,16%),transparent);color:var(--t-sauge,#9ED7B5)}
.ac-touche{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border:0;border-radius:12px;background:var(--n-carte-2,#202024);color:var(--n-encre,#F5F5F7);font:inherit;font-size:15px;font-weight:600;text-decoration:none;cursor:pointer;align-self:flex-start;margin:8px 0 0 18px;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
.ac-touche:active{ filter: brightness(.94) }
.ac-touche.ac-petit{margin:0;flex:none;min-width:76px}
.ac-peux{list-style:none;margin:0;padding:4px 0;background:var(--n-carte,#17171A);border-radius:22px}
.ac-peux li{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:0 16px;font-size:15px;color:var(--n-encre,#F5F5F7)}
.ac-peux li+li{border-top:1px solid var(--n-trait,#26262B)}
.ac-peux li[data-ici="ordi"] span{color:var(--n-encre-2,#8E8E95)}
.ac-peux small{flex:none;font-size:13px;color:var(--n-encre-2,#8E8E95);white-space:nowrap}
.ac-v{display:grid;place-items:center;flex:none;width:22px;height:22px;color:var(--n-encre,#F5F5F7)}
@media (min-width: 761px){.ac-peux{display:flex;flex-wrap:wrap;gap:0 4px;padding:6px 8px}.ac-peux li{min-height:40px;padding:0 10px;gap:6px;justify-content:flex-start}.ac-peux li+li{border-top:0}}
.ac a:focus-visible,.ac button:focus-visible{outline:2px solid var(--n-encre,#F5F5F7);outline-offset:2px}
@media (prefers-reduced-motion: reduce){.ac-tu,.ac-touche{transition:none}}
`;
  // `lien` seul : la fenêtre le pose AVANT la réponse du fond (l'état de connexion est déjà connu ; le reste se charge).
  const lien = (e) => `<div class="ac" data-ac-accueil data-ac-charge aria-busy="true">${lienHtml(e)}<div style="min-height:300px"></div></div>`;
  G.VRM_ACCUEIL = { html, lien, apres, peux, CSS, T, MOTS, LOGOS, SITES };
})();

// ══ (26 déc.) LA PAGE D'ACCUEIL DU GRAND PANNEAU ═══════════════════════════════════════════════════════════════════════
// Julien (26 déc.) : « améliore aussi l'accueil de l'extension, c'est beaucoup trop moche » ; une version pour 9,99 €, une pour
// 19,99 €. DESSIN SEUL : tout arrive du panneau (vrm-badge.js), rien n'est lu ni calculé ailleurs qu'ici ; pas lu ⇒ « — ».
// Une grille de 12 colonnes, chaque carreau encadré, bord à bord : les six nombres du jour · les ventes et ce qu'il y a à faire ·
// (19,99 € : bénéfice, stock, achats, acheteurs) · les dernières ventes et les comptes · l'activité · ce que l'extension a lu.
// À 9,99 €, ce qui n'est pas compris tient dans UNE carte en bas de page.
(() => {
  'use strict';
  const A = (typeof globalThis !== 'undefined' ? globalThis : window).VRM_ACCUEIL;
  if (!A || A.page) return;
  const trait = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    ventes: trait('<path d="M4 19V9m5.3 10V5m5.4 14v-7M20 19V8"/>'),
    colis: trait('<path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10"/>'),
    message: trait('<path d="M4 5h16v11H9l-5 4z"/>'),
    offre: trait('<path d="M12.6 3.5H20v7.4l-8.6 8.6a1.4 1.4 0 0 1-2 0l-5.4-5.4a1.4 1.4 0 0 1 0-2z"/><path d="M16 7.6h.01"/>'),
    retirer: trait('<path d="M12 21s7-6 7-11.2A7 7 0 0 0 5 9.800C5 15 12 21 12 21z"/><path d="M9.500 9.800h5"/>'),
    annonce: trait('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'),
    imprimer: trait('<path d="M7 8V3.500h10V8M7 17H4.500V8h15v9H17M7 13.500h10v7H7z"/>'),
    reglage: trait('<path d="M4 7h9m5 0h2M4 17h2m5 0h9M15.500 4.500v5M8.500 14.500v5"/>'),
    fleche: trait('<path d="m9 6 6 6-6 6"/>'),
    verrou: trait('<rect x="5.500" y="10.500" width="13" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>'),
    fait: trait('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
    benefice: trait('<path d="M4 17 10 11l3.500 3.500L20 8M15 8h5v5"/>'),
    acheteurs: trait('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M16 5a3.500 3.500 0 0 1 0 6.500M18 14.800c1.900.700 3 2.500 3 5.200"/>'),
    achats: trait('<path d="M5 8h14l-1 12H6zM9 8V6.500a3 3 0 0 1 6 0V8"/>'),
  };
  const JOUR = 86400000;
  const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };

  // Les ventes par jour, sur les `n` derniers jours (une vente annulée ne compte pas). La liste lue ne remonte pas jusque-là ⇒ `auMoins`.
  function parJour(ventes, n, maintenant) {
    if (!ventes || !Array.isArray(ventes.liste)) return null;
    const fin = minuit(maintenant), jours = [];
    for (let i = n - 1; i >= 0; i--) { const d = new Date(fin); d.setDate(d.getDate() - i); jours.push({ d, n: 0, eur: 0 }); }
    const de = jours[0].d.getTime(); let plusVieille = Infinity, partiel = false;
    for (const x of ventes.liste) {
      const t = Number(x.date); if (!(t > 0)) continue; plusVieille = Math.min(plusVieille, t);
      // (28 déc., v18-stats) Sur Vinted, VENDU est la règle de l'app (`vf`, <vendu-compte-regle> du fond) : comptée et ses euros, ou vendue
      //   sans argent lisible (null ⇒ « au moins »), ou pas une vente. Leboncoin, Vestiaire : l'état de leur ligne (annulée, rendue).
      const compte = x.vf !== undefined ? x.vf === true : !(x.etat === 'annulee' || x.vendue === false);
      if (t >= de && x.vf === null) partiel = true;
      if (t < de || !compte) continue;
      const k = minuit(t).getTime(), j = jours.find((y) => y.d.getTime() === k); if (j) { j.n++; j.eur += Number(x.vf !== undefined ? x.vfEur : x.prix) || 0; }
    }
    // 5.813 : la liste lue s'arrête avant le début de la période ⇒ ces jours-là ne sont PAS à 0, ils ne sont pas lus (`n: null`).
    const auMoins = Number(ventes.total) > ventes.liste.length && plusVieille > de, n2 = jours.reduce((s, j) => s + j.n, 0);
    if (auMoins) { const lim = plusVieille < Infinity ? minuit(plusVieille).getTime() : Infinity; for (const j of jours) if (j.d.getTime() < lim) j.n = null; }
    return { jours, n: n2, eur: jours.reduce((s, j) => s + j.eur, 0), auMoins: auMoins || partiel, coupe: auMoins };
  }

  function page({ TU, esc, d, H }) {
    const T = (k, v) => esc(TU('mz_' + k, v));
    const nb = (n) => (n == null ? '—' : Number(n).toLocaleString(d.langue || 'fr-FR'));
    const eur = (n) => (n == null ? '—' : Number(n).toLocaleString(d.langue || 'fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }));
    const carreau = (cl, titre, droite, corps, attrs = '') => `<section class="mz-c ${cl}" ${attrs}><header><h3>${titre}</h3>${droite || ''}</header>${corps}</section>`;
    const lien = (page2, texte) => `<button type="button" class="mz-lien" data-onglet-b="${page2}">${texte}${I.fleche}</button>`;

    // 1. LES SIX NOMBRES
    const K = d.nombres, B0 = (d.chiffres || {}).benefice;
    const VERS = { v6_ventes_jour: 'ventes:tous', v6_a_expedier: 'ventes:a_expedier', v6_non_lus: 'messages:nonlu', retirer: 'achats:retirer', v6_en_vente: 'annonces:en_vente' };   // (v18) le nombre ouvre SA liste, filtrée
    const nombre = (k, ico, n, page2) => `<button type="button" class="mz-k" data-onglet-b="${page2}"${VERS[k] && n ? ` data-vers12="${VERS[k]}"` : ''} data-accueil="${k}" data-n="${n == null ? '' : n}"><span>${ico}${k === 'v6_non_lus' ? `<i class="mz-l">${esc(TU(k))}</i><i class="mz-c" aria-hidden="true">${esc(TU('v6_non_lus_court'))}</i>` : esc(TU(k.startsWith('v6_') ? k : 'mz_' + k))}</span><b>${((k === 'v6_non_lus' && K.nonLusAuMoins) || (k === 'v6_ventes_jour' && K.ventesJourAuMoins)) && n != null ? nb(n) + '+' : nb(n)}</b>${k === 'retirer' && d.portee ? `<small class="mz-tous" data-mz-portee="tous">${T('portee_tous')}</small>` : ''}</button>`;
    // (28 déc., v18-stats) LA PORTÉE, DITE : ce que montre le panneau est CE compte ; ce qui vient de l'app (colis à retirer, achats, bénéfice)
    //   est le total de tous ses comptes comptés (les écartés et les personnels n'y sont pas) — écrit à côté, jamais deviné.
    const portee = d.portee && d.portee.compte ? `<p class="mz-portee" data-mz-portee="compte">${T('portee_compte', { c: d.portee.compte })}</p>` : '';
    const nombres = `${portee}<div class="mz-ks">${d.vendu === undefined ? nombre('v6_ventes_jour', I.ventes, K.ventesJour, 'ventes') : ''}${nombre('v6_a_expedier', I.colis, K.aExpedier, 'ventes')}${nombre('v6_non_lus', I.message, K.nonLus, 'messages')}${nombre('offres', I.offre, K.offres, globalThis.VRM_OFFRES ? 'offres' : 'messages')}${nombre('retirer', I.retirer, K.aRetirer, 'achats')}${nombre('v6_en_vente', I.annonce, K.enVente, 'annonces')}</div>`;

    // 2. LES VENTES, JOUR PAR JOUR
    const pj = parJour(d.ventes, d.jours, d.maintenant), max = pj ? Math.max(1, ...pj.jours.map((j) => j.n)) : 1;
    const court = (j, i) => (d.jours === 7 ? j.d.toLocaleDateString(d.langue || 'fr-FR', { weekday: 'short' }).replace('.', '') : i % 5 === 4 || i === 0 ? j.d.toLocaleDateString(d.langue || 'fr-FR', { day: 'numeric', month: 'numeric' }) : '');
    const choix = `<span class="mz-choix" role="group" aria-label="${T('periode')}">${[7, 30].map((n) => `<button type="button" data-mz-jours="${n}" aria-pressed="${d.jours === n}">${T('jours', { n })}</button>`).join('')}</span>`;
    // (28 déc., Julien : « l'extension bouge sans cesse ») PAS ENCORE LU ⇒ le MÊME graphe, à sa taille finale : les jours de la période
    //   hachurés (`data-pas-lu`), « — » à la place du nombre ; les listes gardent leur place (`attente`). Les données arrivent DEDANS,
    //   rien en dessous ne descend.
    const attente = (corps, h) => `<div class="mz-att" data-mz-attente style="min-height:${h}px">${corps}</div>`;
    const grapheAttente = () => { const fin = minuit(d.maintenant), l = []; for (let i = d.jours - 1; i >= 0; i--) { const x = new Date(fin); x.setDate(x.getDate() - i); l.push({ d: x }); }
      return `<div class="mz-g" data-mz-graphe="${d.jours}" data-mz-attente data-n=""><p class="mz-gros"><b>—</b> ${T('pas_lu')}</p><div class="mz-barres" role="img" aria-label="${T('pas_lu')}">${l.map((j, i) => `<span class="mz-b" data-pas-lu${i === l.length - 1 ? ' data-auj' : ''}><em></em><i style="height:0%"></i><small>${esc(court(j, i))}</small></span>`).join('')}</div></div>`; };
    const graphe = !pj ? grapheAttente() : `<div class="mz-g" data-mz-graphe="${d.jours}" data-n="${pj.n}"><p class="mz-gros"><b>${pj.auMoins ? T('au_moins', { n: nb(pj.n) }) : nb(pj.n)}</b> ${T(pj.n > 1 ? 'ventes_n' : 'ventes_1')}${d.pro && pj.n ? `<i>${pj.auMoins ? T('au_moins', { n: eur(pj.eur) }) : esc(eur(pj.eur))}</i>` : !d.pro && d.offre ? `<button type="button" class="mz-ca" data-offres-ouvrir="pro" data-mz-verrou="ca" aria-label="${T('ca')}, ${T('avec')}">${T('ca')}${I.verrou}</button>` : ''}</p>
      <div class="mz-barres" role="img" aria-label="${T(pj.n > 1 ? 'ventes_n' : 'ventes_1')}${esc(TU('dp'))}${pj.jours.map((j) => j.n == null ? '—' : j.n).join(', ')}">${pj.jours.map((j, i) => `<span class="mz-b" title="${esc(j.d.toLocaleDateString(d.langue || 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}${esc(TU('dp'))}${j.n == null ? T('pas_lu') : j.n}"${i === pj.jours.length - 1 ? ' data-auj' : ''}${j.n == null ? ' data-pas-lu' : ''}><em>${j.n && (d.jours === 7 || j.n === max) ? j.n : ''}</em><i style="height:${j.n ? Math.max(6, Math.round(j.n / max * 100)) : 0}%"></i><small>${esc(court(j, i))}</small></span>`).join('')}</div></div>`;

    // 3. À FAIRE MAINTENANT
    const F = d.afaire;
    const geste = (k, ico, titre, sous, bouton) => `<li data-mz-faire="${k}">${ico}<span><b>${titre}</b>${sous ? `<small>${sous}</small>` : ''}</span>${bouton}</li>`;
    const voir = (p, vers) => `<button type="button" class="vu-btn" data-onglet-b="${p}"${vers ? ` data-vers12="${vers}"` : ''}>${T('voir')}</button>`;
    const lignes = [
      F.prets.length ? geste('imprimer', I.imprimer, T(F.prets.length > 1 ? 'f_imprimer' : 'f_imprimer_1', { n: F.prets.length }), H.ecrit ? esc(H.ecrit) : '', `<span class="mz-duo"><button type="button" class="vu-btn vu-plein" data-imprimer-n="${esc((F.lot || F.prets.slice(0, 10)).join(','))}"${H.enVol ? ' disabled' : ''}>${F.prets.length > 10 ? T('imprimer_n', { n: (F.lot || F.prets.slice(0, 10)).length }) : T('imprimer')}</button><button type="button" class="mz-ic" data-etq-ouvrir title="${esc(TU('et_reglage'))}" aria-label="${esc(TU('et_reglage'))}">${I.reglage}</button></span>`) : '',
      F.sansBordereau ? geste('bordereau', I.colis, T(F.sansBordereau > 1 ? 'f_bordereau' : 'f_bordereau_1', { n: F.sansBordereau }), F.arretes ? T(F.arretes > 1 ? 'f_arretes' : 'f_arrete', { n: F.arretes }) : H.auto === true ? T('f_auto_oui') : H.auto === false ? T('f_auto_non') : '', voir('ventes', 'ventes:sans_bord')) : '',
      F.offres ? geste('offres', I.offre, T(F.offres > 1 ? 'f_offres' : 'f_offre', { n: F.offres }), F.offreDit ? esc(F.offreDit) : '', voir(globalThis.VRM_OFFRES ? 'offres' : 'messages')) : '',
      F.nonLus ? geste('messages', I.message, T(F.nonLus > 1 ? 'f_messages' : 'f_message', { n: K.nonLusAuMoins ? F.nonLus + '+' : F.nonLus }), F.messageDit ? esc(F.messageDit) : '', voir('messages', 'messages:nonlu')) : '',
      F.aRetirer ? geste('retirer', I.retirer, T(F.aRetirer > 1 ? 'f_retirer' : 'f_retirer_1', { n: F.aRetirer }), F.pointDit ? esc(F.pointDit) : '', voir('achats', 'achats:retirer')) : '',
      ...(F.rappels || []).map((r) => geste('rappel', I.colis, T('f_rappel'), esc(r.titre || ''), voir('ventes'))),
    ].filter(Boolean);
    const aFaire = (lignes.length ? `<ul class="mz-f">${lignes.join('')}</ul>` : `${F.su ? `<p class="mz-vide">${I.fait + T('rien_a_faire')}</p>` : attente(`<p class="mz-vide">— ${T('pas_lu')}</p>`, 174)}${F.su && K.ventesJour === 0 && !(d.ventes && (d.ventes.liste || []).length) && H.publier ? `<div class="mz-lance" data-mz-lance><p>${esc(TU('sx_acc_vendre'))}</p><button type="button" class="vu-btn vu-plein" data-onglet-b="publier">${esc(TU('ann9_creer'))}</button></div>` : ''}`) + (H.etatImpression || '');

    // 4. À 19,99 € ET PLUS : LES CHIFFRES
    const P = d.chiffres || {};
    const pct = (n, sur) => `<i class="mz-j" aria-hidden="true"><i style="width:${sur > 0 ? Math.min(100, Math.round(n / sur * 100)) : 0}%"></i></i>`;
    const chiffre = (k, ico, titre, valeur, sous, bas) => `<section class="mz-c mz-3" data-mz-pro="${k}"><header><h3>${ico}${titre}</h3></header><p class="mz-gros"><b>${valeur}</b></p><p class="mz-s">${sous}</p>${bas || ''}</section>`;
    const b = P.benefice, s = P.stock, ac = P.achats, cl = P.acheteurs;
    // Le bénéfice jour par jour (au-dessus de la ligne : gagné ; en dessous : perdu ; un jour sans prix d'achat connu : rien).
    const fil = (l) => { const h = Math.max(1, ...l.map((x) => Math.abs(x.net || 0))); return `<div class="mz-fil" role="img" aria-label="${T('g_benefice')}">${l.map((x) => `<span title="${esc(/^de/.test(d.langue || '') ? String(x.j).replace(/^(\d+)\/(\d+)$/, '$1.$2.') : x.j)}${esc(TU('dp'))}${x.net == null ? '—' : esc(eur(x.net))}">${x.net ? `<i${x.net < 0 ? ' data-moins' : ''} style="height:${Math.max(4, Math.round(Math.abs(x.net) / h * 100))}%"></i>` : ''}</span>`).join('')}</div>`; };
    const parts = (l, lib) => { const t = Math.max(1, ...l.map((x) => x.n)); return `<ul class="mz-parts" aria-label="${lib}">${l.map((x) => `<li><span>${x.t}</span><i class="mz-j" aria-hidden="true"><i style="width:${Math.round(x.n / t * 100)}%"></i></i><b>${nb(x.n)}</b></li>`).join('')}</ul>`; };
    const pro = !d.pro ? '' : chiffre('benefice', I.benefice, T('benefice'), b && !b.perime && b.nCout && b.net != null ? esc(eur(b.net)) : '—', (d.portee ? T('portee_tous') + ' · ' : '') + (b ? (!b.perime && b.nCout && b.net == null && b.fraisInconnus > 0 ? T('frais_pas_lus', { n: b.fraisInconnus }) : T('benefice_sur', { n: b.nCout, m: b.n })) : T('pas_lu')), (b && b.dit ? `<div class="mz-age" data-mz-age="${b.perime ? 'perime' : 'ancien'}"><span>${esc(b.dit)}</span><button type="button" class="mz-lien" data-mz-calculer${b.enVol ? ' disabled' : ''}>${T(b.enVol ? 'calcul_vol' : 'calculer')}</button></div>` : '') + (b && !b.perime && b.jours && b.jours.length ? fil(b.jours) : ''))
      + chiffre('stock', I.annonce, T('stock'), s ? nb(s.num) : '—', s ? T('stock_sous', { m: nb(s.n) }) + (s.nCout ? ' · ' + T('stock_cout', { v: eur(s.cout), n: s.nCout }) : '') : T('pas_lu'), s ? parts(s.ages.map((n, i) => ({ n, t: ['&lt; ' + T('g_7j'), '&lt; ' + T('g_30j'), '&lt; ' + T('g_60j'), T('g_plus')][i] })), T('g_age')) : '')
      + chiffre('achats', I.achats, T('achats'), ac ? nb(ac.paye + ac.expedie + ac.relais) : '—', (d.portee ? T('portee_tous') + ' · ' : '') + (ac ? T('achats_sous', { k: nb(ac.relies) }) : T('pas_lu')), ac ? parts([{ t: T('e_paye'), n: ac.paye }, { t: T('e_expedie'), n: ac.expedie }, { t: T('e_relais'), n: ac.relais }], T('achats')) : '')
      + `<section class="mz-c mz-3" data-mz-pro="acheteurs"><header><h3>${I.acheteurs}${T('acheteurs')}</h3></header>${cl && cl.length ? `<ul class="mz-a">${cl.slice(0, 5).map((x) => { const c = `${H.avatar(x)}<b>${esc(x.qui || '—')}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}${x.nonlu ? '<i class="mz-pt"></i>' : ''}`; return `<li>${x.ici ? `<button type="button" data-mz-conv="${esc(x.conv)}">${c}</button>` : /^(?:[1-9]\d{0,19}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(String(x.conv || '')) ? `<a href="${esc((typeof location !== 'undefined' && /(^|\.)vinted\./.test(location.hostname) ? location.origin : 'https://www.vinted.fr') + '/inbox/' + x.conv)}" target="_blank" rel="noopener" data-mz-conv-vinted="${esc(x.conv)}">${c}</a>` : `<span>${c}</span>`}</li>`; }).join('')}</ul>` : cl ? `<p class="mz-vide">${T('ach_aucun')}</p>` : `<p class="mz-vide">— ${T('pas_lu')}</p>`}</section>`;

    // 5. LES DERNIÈRES VENTES
    const vs = d.ventes && Array.isArray(d.ventes.liste) ? d.ventes.liste.slice().sort((x, y) => (Number(y.date) || 0) - (Number(x.date) || 0)).slice(0, 5) : null;
    const dernieres = vs === null ? attente(`<p class="mz-vide">— ${T('pas_lu')}</p>`, 300) : !vs.length ? `<p class="mz-vide">${T('aucune_vente')}</p>` : `<ul class="mz-v">${vs.map((x) => `<li data-accueil-vente="${esc(x.tx)}">${H.vignette(x.photo)}<span class="mz-vt"><b>${esc(x.titre || '—')}</b><small>${esc(H.depuis(x.date) || '')}</small></span><span class="mz-vl">${H.transporteur(x)}</span><span class="mz-ve">${H.etat(x)}</span><span class="mz-vp">${esc(H.euros(x.prix))}</span><span class="mz-vb">${H.bouton(x)}</span></li>`).join('')}</ul>`;

    // 6. L'ACTIVITÉ
    const j = d.jauge, ma = d.semaine;
    const mesure = (titre, n, m, moins) => `<div class="mz-m"><span>${titre}</span><b>${n == null || (moins && !n) ? '—' : (moins ? T('au_moins', { n: nb(n) }) : nb(n))}${m ? `<small> / ${nb(m)}</small>` : ''}</b>${pct(n || 0, m || 0)}</div>`;
    const activite = (j ? mesure(T('a_heure'), j.h, j.maxH, !j.complet) + mesure(T('a_jour'), j.j, j.maxJ, !j.complet) : mesure(T('a_heure'), null, 0) + mesure(T('a_jour'), null, 0))
      + (ma ? `<dl class="mz-dl"><div><dt>${T('a_repub')}</dt><dd>${nb(ma.republications)}</dd></div><div><dt>${T('a_msg')}</dt><dd>${nb(ma.messages)}</dd></div></dl>` : '') + (H.sante || '');
    // 7. LES AUTOMATISATIONS ; ce que l'extension a lu
    const autos = Array.isArray(d.automatisations) ? `<ul class="mz-o">${d.automatisations.map((x) => x.verrou ? `<li data-mz-auto="${esc(x.id)}" data-on="offre"><button type="button" data-offres-ouvrir="pro" aria-label="${esc(x.titre)}, ${T('avec_voir')}"><span>${esc(x.titre)}</span><i>${I.verrou}</i></button></li>` : `<li data-mz-auto="${esc(x.id)}" data-on="${x.retenu ? 'retenu' : x.on === true ? 'oui' : x.on === false ? 'non' : 'pas-su'}"><button type="button" data-mz-auto-voir="${esc(x.id)}"><span>${esc(x.titre)}</span><i${x.retenu ? ` data-mz-retenu="${esc(x.retenu)}"` : ''}>${x.retenu ? esc(TU(x.retenu)) : x.on === true ? T('allume') : x.on === false ? T('eteint') : '—'}</i></button></li>`).join('')}</ul>` : attente(`<p class="mz-vide">— ${T('pas_lu')}</p>`, 220);
    const lus = `<ul class="mz-o" data-mz-lus>${d.lus.map((x) => `<li data-mz-lu="${x.k}"><button type="button" data-onglet-b="${x.page}"><span>${esc(TU(x.titre))}</span><i>${x.at ? esc(H.depuis(x.at) || '') : '—'}</i></button></li>`).join('')}</ul>`;

    // 8. SON offre ; et, sous 19,99 €, UNE carte à la place exacte des quatre blocs Pro (mêmes cases, même ordre) : l'offre au-dessus
    //    ouvre ce qu'il voyait fermé, rien d'autre ne bouge (Julien, 26 déc.). Aucun montant n'y est écrit.
    const E = d.offre, cp = E && E.comptes, ia = E && E.ia;
    const offre = !E ? '' : carreau('mz-4', T('t_offre'), `<b class="mz-nom" data-offre-nom>${esc(E.nom)}</b>`, (cp && cp.plafond ? mesure(T('o_comptes'), cp.utilises, cp.plafond) : `<div class="mz-m"><span>${T('o_comptes')}</span><b>${T('o_sans_limite')}</b></div>`)
      + `<div class="mz-m" data-mz-ia="${ia ? ia.reste : 'pas-su'}"><span>${T(d.pro ? 'o_ia_pro' : 'o_ia')}</span><b>${ia ? T('o_reste', { n: nb(ia.reste), m: nb(ia.total) }) : '—'}</b>${ia ? pct(ia.reste, ia.total) : ''}</div>`
      + `<div class="mz-bas"><button type="button" class="mz-pied" ${H.parrainage}>${T('o_parrain')}${I.fleche}</button><button type="button" class="mz-pied" data-offres-ouvrir="">${esc(TU('of8_voir'))}${I.fleche}</button></div>`, `data-offre="${esc(E.plan)}"`);
    const avec = d.pro || !E ? '' : `<section class="mz-c mz-12 mz-avec" data-mz-avec><header><h3>${T('avec')}</h3><button type="button" class="vu-btn" data-offres-ouvrir="pro">${T('avec_voir')}</button></header><ul>${[['benefice', I.benefice], ['stock', I.annonce], ['achats', I.achats], ['acheteurs', I.acheteurs]].map(([k, ico]) => `<li><button type="button" data-offres-ouvrir="pro" data-offres-sujet="${{ benefice: 'comptabilite', stock: 'stock', achats: 'stock', acheteurs: 'historique' }[k]}" data-mz-avec-case="${k}">${ico}<span class="mz-vr">${I.verrou}</span><b>${T('avec_' + k)}</b><small>${T('avec_' + k + '_quoi')}</small></button></li>`).join('')}</ul></section>`;
    return `<div class="mz" data-mz data-mz-offre="${d.pro ? 'pro' : E ? 'starter' : 'autre'}">
      ${H.hero || ''}${H.avis || ''}
      ${carreau('mz-12 mz-af', T('t_afaire') + (lignes.length ? `<span>${lignes.length}</span>` : ''), '', aFaire, 'data-mz-afaire')}
      <h3 class="mz-t">${esc(TU('v6_aujourdhui'))}</h3>${nombres}${H.ia || ''}
      ${carreau('mz-8', T('t_ventes'), choix, graphe)}
      ${carreau('mz-4', T('t_autos'), H.pageOffres ? lien('automatisations', T('regler')) : lien('parametres', T('regler')), autos)}
      ${pro}${avec}
      ${carreau('mz-8', T('t_dernieres'), `<span class="mz-duo">${d.nouvelles ? `<em class="mz-neuf" data-mz-nouvelles="${d.nouvelles}">${T(d.nouvelles > 1 ? 'nouvelles' : 'nouvelle', { n: d.nouvelles })}</em>` : ''}${lien('ventes', T('toutes'))}</span>`, dernieres)}
      ${carreau('mz-4', T('t_activite'), '', activite, 'data-accueil-sante')}
      ${carreau('mz-4', T('t_lus'), '', lus)}
      ${offre}
      ${H.suite || ''}
    </div>`;
  }

  const CSS_PAGE = `
.mz{--mz-a:#5EC8CF;--mz-f:color-mix(in srgb,var(--n-encre) 12%,transparent);--mz-f2:color-mix(in srgb,var(--n-encre) 8%,transparent);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;padding:16px;font:400 13.5px/19px var(--n-police,system-ui);color:var(--n-encre);font-variant-numeric:tabular-nums;container-type:inline-size}
.vx6[data-theme-vu="clair"] .mz,:host([data-theme="clair"]) .mz{--mz-a:#0B7A82}
@media (prefers-color-scheme:light){:host([data-theme="auto"]) .mz{--mz-a:#0B7A82}}
.mz>*{grid-column:1/-1;min-width:0}.mz>.mz-8{grid-column:span 8}.mz>.mz-4{grid-column:span 4}.mz>.mz-3{grid-column:span 3}
.mz-c,.mz-ks{border:1px solid var(--mz-f);border-radius:10px;overflow:hidden}
.mz-c{display:flex;flex-direction:column}
.mz-c>header{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:0 16px;border-bottom:1px solid var(--mz-f2)}
.mz-c h3,.mz .mz-c h3{margin:0!important;padding:0!important;display:flex;align-items:center;gap:8px;font:600 14px/20px var(--n-police,system-ui)!important;color:var(--n-encre)!important;letter-spacing:0!important;text-transform:none!important}
.mz-c h3 svg{color:var(--n-encre-2)}
.mz button{font:inherit;color:inherit}
.mz-ks{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}@media (min-width:761px){.mz-ks:has(>:nth-child(5):last-child){grid-template-columns:repeat(5,minmax(0,1fr))}}
.mz-k{appearance:none;border:0;border-left:1px solid var(--mz-f2);background:transparent;text-align:left;padding:14px 16px 12px;cursor:pointer;min-width:0}
.mz-k:first-child{border-left:0}
.mz-k span>i.mz-l,.mz-k span>i.mz-c{font-style:normal;border:0;padding:0;margin:0;background:none;box-shadow:none;border-radius:0;color:inherit;font:inherit}.mz-k span>i.mz-c{display:none}@media (max-width:760px){.mz-k span>i.mz-l{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.mz-k span>i.mz-c{display:inline}}
.mz-k span{display:flex;align-items:center;gap:8px;color:var(--n-encre-2);font:400 13px/18px var(--n-police,system-ui)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mz-k span svg{flex:none}
.mz-k b{display:block;margin-top:6px;font:600 28px/34px var(--n-police,system-ui);letter-spacing:-.02em}
.mz-portee{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.mz-ks .mz-k{position:relative}.mz-k small.mz-tous{position:absolute;left:0;right:0;padding-left:inherit;padding-right:inherit;bottom:6px;color:var(--n-encre-2);font:400 11.5px/16px var(--n-police,system-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mz-k:hover,.mz-o button:hover,.mz-a li>*:hover{background:var(--mz-f2)}
.mz-k:active,.mz .vu-btn:active,.mz-ic:active,.mz-choix button:active{box-shadow:inset 0 0 0 1.5px var(--mz-a)!important}
.mz :is(button,a):focus-visible{outline:2px solid var(--mz-a);outline-offset:-2px}
.mz-choix{display:inline-flex;border:1px solid var(--mz-f);border-radius:8px;overflow:hidden}
.mz-choix button{appearance:none;border:0;background:transparent;min-height:30px;padding:0 12px;cursor:pointer;color:var(--n-encre-2);font:500 12.5px/16px var(--n-police,system-ui)}
.mz-choix button+button{border-left:1px solid var(--mz-f)}.mz-choix button[aria-pressed="true"]{color:var(--mz-a);background:color-mix(in srgb,var(--mz-a) 12%,transparent)}
.mz-gros{margin:0;color:var(--n-encre-2)}.mz-gros b{font:600 28px/34px var(--n-police,system-ui);letter-spacing:-.02em;color:var(--n-encre)}.mz-gros i{float:right;font:600 16px/34px var(--n-police,system-ui);font-style:normal;color:var(--n-encre)}
.mz-g{flex:1;display:flex;flex-direction:column;padding:14px 16px 12px}
.mz-barres{flex:1;display:flex;gap:clamp(3px,1cqw,12px);min-height:96px;margin-top:10px;background:linear-gradient(var(--mz-f2),var(--mz-f2)) 0 calc(100% - 22px)/100% 1px no-repeat}
.mz-b{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:18px minmax(0,1fr) 22px;justify-items:center}
.mz-b em{font:600 12px/18px var(--n-police,system-ui);font-style:normal;align-self:end}.mz-b i{grid-row:2;align-self:end;width:100%;max-width:44px;border-radius:4px 4px 0 0;background:color-mix(in srgb,var(--mz-a) 45%,transparent)}
.mz-b em{grid-row:1}.mz-b small{grid-row:3;align-self:end;font:400 12px/16px var(--n-police,system-ui);color:var(--n-encre-2);white-space:nowrap}
.mz-b[data-auj] i,.mz-b:hover i{background:var(--mz-a)}.mz-b[data-auj] small{color:var(--n-encre);font-weight:600}
.mz-lance{display:grid;justify-items:start;gap:12px;padding:0 16px 18px}.mz-lance p{margin:0;color:var(--n-encre-2)}.mz-lance .vu-btn{min-height:44px;width:auto!important}.mz-vide{margin:0;padding:22px 16px;color:var(--n-encre-2);display:flex;align-items:center;gap:8px}
.mz ul{list-style:none;margin:0;padding:0}.mz-att{flex:1;box-sizing:border-box}
.mz-f{flex:1;display:flex;flex-direction:column}
.mz-t,.mz .mz-t{margin:8px 2px -4px!important;font:600 13px/18px var(--n-police,system-ui)!important;color:var(--n-encre-2)!important}
.mz>.mz-af{border:0;overflow:visible}.mz-af>header{min-height:0;padding:14px 2px 8px;border:0}.mz-af h3,.mz .mz-af h3{font-size:13px!important;color:var(--n-encre-2)!important}.mz-af h3 span{font-weight:400}
.mz-af .mz-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.mz-af .mz-f li{min-width:0;min-height:76px;padding:14px 14px 14px 16px;border:1px solid color-mix(in srgb,var(--mz-a) 30%,transparent)!important;border-radius:14px;background:var(--n-carte,transparent)}.mz-af .mz-f li>svg{box-sizing:content-box;width:20px;height:20px;padding:9px;border-radius:10px;background:color-mix(in srgb,var(--mz-a) 12%,transparent);color:var(--mz-a)}.mz-af .mz-f b{font-weight:600}.mz-af .mz-vide,.mz-af .mz-att{border:1px solid var(--mz-f);border-radius:14px}
@media (max-width:760px){.mz-ks{grid-template-columns:repeat(3,minmax(0,1fr))}.mz-ks .mz-k:nth-child(3n+1){border-left:0}.mz-ks .mz-k:nth-child(n+4){border-top:1px solid var(--mz-f2)}.mz-af .mz-f{grid-template-columns:minmax(0,1fr)}.mz-af .mz-f li{padding:12px}}
.mz-f li{flex:1 1 0;display:flex;align-items:center;gap:12px;min-height:58px;padding:8px 12px 8px 16px}.mz-f li+li,.mz-v li+li,.mz-o li+li{border-top:1px solid var(--mz-f2)}
.mz-f li>svg{flex:none;color:var(--n-encre-2)}.mz-f li>span:nth-child(2){flex:1;min-width:0}
.mz-f b{display:block;font:500 13.5px/18px var(--n-police,system-ui)}.mz-f small,.mz-vt small{display:block;font:400 12.5px/17px var(--n-police,system-ui);color:var(--n-encre-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mz-f .vu-btn{flex:none;min-width:88px;min-height:36px!important;justify-content:center}
.mz-duo{display:flex;gap:6px;flex:none}.mz-f .mz-duo .vu-btn{width:auto!important}.mz-ic{appearance:none;width:36px;min-height:36px;display:grid;place-items:center;border:1px solid var(--mz-f);border-radius:9px;background:transparent;cursor:pointer}
[data-mz-pro] .mz-gros{padding:12px 16px 0}.mz-s{margin:0;padding:2px 16px 12px;color:var(--n-encre-2);font-size:12.5px;line-height:17px;flex:1}
.mz-j{display:block;height:3px;background:var(--mz-f2)}.mz-j>i{display:block;height:100%;background:var(--mz-a)}
.mz-a{flex:1;display:flex;flex-direction:column}.mz-a li{flex:1;display:flex}.mz-a li+li{border-top:1px solid var(--mz-f2)}.mz-a li>*{appearance:none;color:inherit;text-decoration:none;width:100%;display:flex;align-items:center;gap:10px;min-height:38px;padding:3px 16px;border:0;background:transparent;text-align:left;cursor:pointer}.mz-a b{flex:1;min-width:0;font:500 13px/18px var(--n-police,system-ui);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mz-a small{color:var(--n-encre-2);font-size:12.5px}.mz-a .cpt9-v{width:28px;height:28px;border-radius:7px}
.mz-pt{width:7px;height:7px;border-radius:50%;background:var(--mz-a)}
.mz-v li{display:grid;grid-template-columns:44px minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.1fr) 60px 116px;align-items:center;gap:0 14px;min-height:60px;padding:7px 12px 7px 16px}
.mz-v .vig{width:44px;height:44px;border-radius:7px;object-fit:cover}.mz-vt b{display:block;font:500 13.5px/18px var(--n-police,system-ui);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mz-vl,.mz-ve{color:var(--n-encre-2);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mz-vl .suivi6{display:none}.mz-vp{text-align:right;font-weight:600}.mz-vb{text-align:right}.mz-vb .imp6{margin:0!important}
.mz-age{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0 12px;margin:0 16px 12px;padding:4px 0 4px 10px;border-left:2px solid var(--mz-a);color:var(--n-encre-2);font-size:12.5px;line-height:17px}.mz-age .mz-lien{color:var(--mz-a);font-weight:600}.mz-lien:disabled{opacity:.6;cursor:default}
.mz-b[data-pas-lu]{background:repeating-linear-gradient(135deg,transparent 0 6px,var(--mz-f2) 6px 7px) 0 0/100% calc(100% - 22px) no-repeat}
.mz-lien{appearance:none;border:0;background:transparent;display:inline-flex;align-items:center;gap:2px;min-height:36px;padding:0;color:var(--n-encre-2);cursor:pointer;font:500 13px/18px var(--n-police,system-ui)}.mz-lien:hover{color:var(--mz-a)}.mz-lien svg{width:15px;height:15px}
.mz-m{display:grid;grid-template-columns:1fr auto;gap:8px 12px;padding:14px 16px 0}.mz-m>span{color:var(--n-encre-2)}.mz-m b{font-weight:600}.mz-m b small{font:inherit;font-weight:400;color:var(--n-encre-2)}.mz-m .mz-j{grid-column:1/-1;height:5px;border-radius:3px;overflow:hidden}
.mz-dl{margin:14px 0 0;display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--mz-f2)}.mz-dl>div{padding:11px 16px}.mz-dl>div+div{border-left:1px solid var(--mz-f2)}.mz-dl dt{color:var(--n-encre-2);font-size:12.5px}.mz-dl dd{margin:2px 0 0;font:600 18px/24px var(--n-police,system-ui)}
.mz-o{flex:1;display:flex;flex-direction:column}.mz-o li{flex:1;display:flex}.mz-o button{appearance:none;flex:1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:42px;padding:0 16px;border:0;background:transparent;text-align:left;cursor:pointer}.mz-o span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mz-o i{flex:none;font-style:normal;color:var(--n-encre-2)}.mz-o li[data-on="oui"] i{color:var(--mz-a);font-weight:600}
.mz-fil{display:flex;align-items:flex-end;gap:2px;height:64px;margin:4px 16px 14px;border-bottom:1px solid var(--mz-f2)}.mz-fil span{flex:1;height:100%;display:flex;align-items:flex-end}.mz-fil i{width:100%;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--mz-a) 60%,transparent)}.mz-fil span:hover i{background:var(--mz-a)}.mz-fil i[data-moins]{background:var(--n-encre-2)}
.mz .mz-parts{padding:0 16px 12px}.mz-parts li{display:grid;grid-template-columns:58px minmax(0,1fr) 20px;align-items:center;gap:10px;min-height:20px;font-size:12.5px;color:var(--n-encre-2)}.mz-parts b{text-align:right;font-weight:600;color:var(--n-encre)}.mz-parts .mz-j{height:5px;border-radius:3px;overflow:hidden}
.mz-neuf{font-style:normal;align-self:center;margin-right:8px;color:var(--mz-a);font:600 13px/18px var(--n-police,system-ui)}.mz-bas{margin-top:auto;padding-top:14px}
.mz-barre{display:flex;flex-wrap:wrap;border:1px solid var(--mz-f);border-radius:10px;overflow:hidden;color:var(--n-encre-2);font-size:13px}.mz-barre>span{flex:1 1 auto;padding:11px 16px;box-shadow:-1px 0 0 var(--mz-f2);min-width:0}.mz-barre b{font-weight:600;color:var(--n-encre)}.mz-barre em{font-style:normal}.mz-barre a{color:var(--mz-a);text-decoration:none;display:inline-flex;align-items:center;min-height:32px;margin-block:-8px}.mz-barre a:hover{text-decoration:underline}.mz-barre .mz-pt{display:inline-block;margin:0 8px 1px 0}
.mz-avec ul{flex:1;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))}.mz-avec li{display:flex;border-left:1px solid var(--mz-f2)}.mz-avec li:first-child{border-left:0}.mz-vr{position:absolute;top:14px;right:14px;color:var(--n-encre-2)}.mz .mz-vr svg,.mz-ca svg{width:15px!important;height:15px!important;margin:0!important;color:var(--n-encre-2)!important;stroke-width:1.4}.mz-ca{appearance:none;float:right;min-height:32px;display:inline-flex;align-items:center;gap:8px;padding:0 10px;margin-right:-10px;border:0;border-radius:8px;background:transparent;color:var(--n-encre-2);font:500 13px/18px var(--n-police,system-ui);cursor:pointer;position:relative}.mz-ca::after{content:"";position:absolute;inset:-6px 0}.mz .mz-ca:is(:hover,:focus-visible){background:color-mix(in srgb,var(--mz-a) 9%,transparent);box-shadow:inset 0 0 0 1.5px var(--mz-a)}.mz-avec li button{position:relative;appearance:none;flex:1;min-width:0;padding:16px;border:0;background:transparent;text-align:left;cursor:pointer;transition:background-color .16s ease}.mz :is(.mz-avec li button,[data-on="offre"] button):is(:hover,:focus-visible){background:color-mix(in srgb,var(--mz-a) 9%,transparent);box-shadow:inset 0 0 0 1.5px var(--mz-a)}.mz-avec li button:active{background:color-mix(in srgb,var(--mz-a) 18%,transparent)}.mz-o [data-on="offre"] i{display:flex;color:var(--mz-a)}.mz-avec li svg{display:block;margin-bottom:10px;color:var(--mz-a)}.mz-avec li b{display:block;font:600 13.5px/18px var(--n-police,system-ui)}.mz-avec li small{display:block;margin-top:2px;font:400 12.5px/17px var(--n-police,system-ui);color:var(--n-encre-2)}.mz-avec header .vu-btn{min-height:32px!important;width:auto!important;flex:none}.mz-nom{font:600 13px/18px var(--n-police,system-ui);color:var(--mz-a)}.mz-o1{padding-top:12px}.mz-pied{appearance:none;width:100%;display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 16px;border:0;border-top:1px solid var(--mz-f2);background:transparent;cursor:pointer;text-align:left;font:500 13.5px/18px var(--n-police,system-ui)}.mz-pied:hover{background:var(--mz-f2)}
.mz .imp-etat6{margin:0!important;padding:10px 16px!important;border-top:1px solid var(--mz-f2)!important}
.mz [data-accueil-note]{margin:14px 0 0!important;padding:10px 16px!important;border:0!important;border-top:1px solid var(--mz-f2)!important}.mz [data-accueil-sante] .pq7{padding:0 16px 10px!important;margin:0!important}
.mz .ac{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0;margin:0!important;border:1px solid var(--mz-f);border-radius:10px;overflow:hidden}
.mz .ac>*{padding:14px 16px;box-shadow:0 0 0 .5px var(--mz-f2);border-radius:0;background:transparent}.mz .ac h3{padding:0;margin:0 0 6px;font:600 14px/20px var(--n-police,system-ui)!important;color:var(--n-encre)!important}
.mz .ac :is(.ac-groupe,.ac-note,.ac-tu,.ac-lien){background:transparent;border-radius:0}.mz .ac .ac-note{padding:4px 0;font-size:13px}.mz .ac .ac-rg{padding:8px 0;min-height:44px}.mz .ac .ac-rg+.ac-rg::before{left:0;background:var(--mz-f2)}.mz .ac .ac-rg-m b,.mz .ac-lien-t b{font-size:13.5px;line-height:19px}.mz .ac .ac-av-site{border-radius:8px}.mz .ac .ac-tuiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:0}.mz .ac .ac-tu{min-height:0;padding:6px 0}.mz .ac .ac-tu-n{font-size:20px}.mz .ac .ac-visite{margin:0 0 6px}.mz .ac .ac-rg-m small{line-height:17px;font-size:12.5px}
.mz .ac .ac-touche{min-height:36px;padding:0 16px;border:1px solid var(--mz-f);border-radius:9px;background:transparent;font-size:13.5px}
.mz>.sec6{margin:0!important;border:1px solid var(--mz-f)!important;border-radius:10px!important;padding:0 16px 12px!important;background:transparent!important;box-shadow:none!important}
@media (max-width:1180px){.mz>:is(.mz-8,.mz-4){grid-column:span 6}.mz>.mz-3{grid-column:span 6}.mz>[data-offre]{grid-column:1/-1}.mz-v li{grid-template-columns:44px minmax(0,1fr) auto}.mz-vl,.mz-ve{display:none}.mz-vb{grid-column:3;grid-row:1/3}.mz-vp{grid-column:2;grid-row:2;text-align:left}.mz-v li .vig{grid-row:1/3}.mz-vt small{display:none}.mz-ks{grid-template-columns:repeat(3,minmax(0,1fr))}.mz-k:nth-child(4){border-left:0}.mz-k:nth-child(n+4){border-top:1px solid var(--mz-f2)}}
.mz-barre h3{display:inline;margin:0;font:600 12.5px/18px var(--n-police,system-ui);color:var(--n-encre)}.mz-barre small{font:inherit;color:inherit}@media (pointer:coarse){.mz-barre a{display:inline-flex;align-items:center;min-height:44px}}@media (max-width:760px){.mz{gap:10px;padding:12px}.mz>:is(.mz-8,.mz-4,.mz-3){grid-column:1/-1}.mz-k{padding:12px 10px 10px 12px}.mz-k span{font-size:12px!important;gap:0;white-space:normal;line-height:15px!important;min-height:30px}.mz-k span svg{display:none}.mz-k b{font-size:24px;line-height:28px;margin-top:2px}.mz-barres{min-height:88px}.mz-f .vu-btn,.mz-ic,.mz-o button,.mz-choix button,.mz-lien{min-height:44px!important}.mz-ic{width:44px}.mz-avec ul{grid-template-columns:repeat(2,minmax(0,1fr))}.mz-avec li:nth-child(3){border-left:0}.mz-avec li:nth-child(n+3){border-top:1px solid var(--mz-f2)}.mz-avec header .vu-btn{min-height:44px!important}}
`;
  // L'ÉTAT EN UNE LIGNE (le même contenu que la fenêtre de l'icône, `html`) : relié ou non, ce qui est arrivé, ce qui reste à lire.
  function barre(e, { TU, esc }) {
    const T = (k, v) => esc(TU('mz_' + k, v)), L = e && e.lien;
    if (!L || L.etat !== 'connecte') return '';   // pas relié : la carte entière (`html`) dit pourquoi et quoi faire
    const h = (t) => { try { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
    const dp = e.depuis, n = (dp && dp.n) || {}, sortes = Object.keys(n).filter((k) => Number(n[k]) > 0 && A.MOTS['s_' + k]);
    const r = Array.isArray(e.reste) ? e.reste.filter((x) => x.site === 'vinted') : null, su = r && !r.some((x) => x.etat === null), manque = su ? r.filter((x) => x.etat !== 'ok') : [];
    return `<div class="mz-barre" data-ac-accueil data-ac-barre>
      <span data-ac-lien="connecte"><i class="mz-pt"></i><b>${T('b_connecte')}</b>${L.dernierEnvoi ? ` ${T('b_envoye', { h: h(L.dernierEnvoi) })}` : ''}</span>
      <span data-ac-depuis="${dp ? dp.total : 'pas-su'}"><h3>${esc(A.T(dp && dp.premiere ? 'visite_premiere' : 't_depuis'))}</h3> ${dp && !dp.premiere && dp.depuis ? `<small data-ac-visite>${esc(A.T('visite_le', { d: new Date(dp.depuis).toDateString() === new Date().toDateString() ? h(dp.depuis) : new Date(dp.depuis).toLocaleDateString([], { day: 'numeric', month: 'short' }) }))}</small> ` : ''}${!dp ? '—' : sortes.length ? sortes.map((k) => `<em data-ac-sorte="${k}">${esc(A.T('s_' + k))} ${Number(n[k])}</em>`).join(' · ') : esc(A.T('rien_depuis'))}</span>
      <span data-ac-reste="${su ? (manque.length || 'a-jour') : 'pas-su'}">${!su ? `<b>${esc(A.T('t_reste'))}</b> —` : manque.length ? `<b>${esc(A.T('t_reste'))}</b> ${manque.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener" data-ac-ouvrir="${esc(x.url)}">${esc(A.T('s_' + x.famille))}</a>`).join(', ')}` : `<b>${esc(A.T('tout_a_jour'))}</b>`}</span></div>`;
  }
  A.barre = barre; A.page = page; A.parJour = parJour; A.CSS_PAGE = CSS_PAGE; A.ICO_PAGE = I;
})();

// ══ 26 déc. — LA FEUILLE « CE QUI S'ÉCRIT SUR TES BORDEREAUX », ET LES MOTS QUI ARRÊTENT (dessin seul ; les règles sont dans le fond) ══
(() => {
  const A = (typeof globalThis !== 'undefined' ? globalThis : window).VRM_ACCUEIL;
  if (!A) return;
  const I = A.ICO_PAGE, CHOIX = ['titre', 'mots_titre', 'mots_desc', 'numero', 'rien', 'vrm'];
  const texteDe = (v) => { const a = v.apercu; if (!a) return null; if (v.choix === 'rien') return { grand: '', petit: '', repli: '' }; if (v.choix === 'titre') return a.titreSeul; if (/^mots_/.test(v.choix)) return (a[v.choix] || [])[v.mots - 1] || null; return v.choix === 'vrm' ? a.vrm : a.numero; };
  const REPLI = { 'annonce-pas-lue': 'et_r_annonce', 'numero-pas-trouve': 'et_r_numero', 'numero-ambigu': 'et_r_ambigu', 'numero-vrm-absent': 'et_r_vrm' };
  const inter = (attr, on, lib) => `<button type="button" role="switch" class="etq-int" ${attr} aria-checked="${on}" aria-label="${lib}"><i></i></button>`;
  function feuille(v, { TU, esc }) {
    const T = (k, x) => esc(TU(k, x)), t = texteDe(v), de = (k) => { const x = texteDe(Object.assign({}, v, { choix: k })); return x && !x.repli ? x.grand : ''; };
    const ligne = (k) => {
      const ferme = k === 'vrm' && !v.vrmPermis, on = v.choix === k, ex = k === 'rien' || ferme ? '' : de(k);
      return `<li><button type="button" class="etq-c" role="radio" aria-checked="${on}" ${ferme ? 'data-offres-ouvrir="pro" data-etq-verrou' : `data-etq-choix="${k}"`}><i class="etq-r"></i><span><b>${T('et_c_' + k)}</b>${ex ? `<small>${esc(ex)}</small>` : ''}</span>${ferme ? `<em>${I.verrou}${T('et_avec_pro')}</em>` : ''}</button>${on && /^mots_/.test(k) ? `<div class="etq-n"><span>${T('et_mots')}</span><button type="button" data-etq-mots="-1" aria-label="${T('et_moins')}"${v.mots <= v.bornes.min ? ' disabled' : ''}>−</button><b data-etq-n>${v.mots}</b><button type="button" data-etq-mots="1" aria-label="${T('et_plus')}"${v.mots >= v.bornes.max ? ' disabled' : ''}>+</button></div>` : ''}</li>`;
    };
    const barres = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 4, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3, 1, 1, 2, 3, 1, 4].map((w, i) => `<i style="width:${w * 1.6}px${i % 2 ? ';background:none' : ''}"></i>`).join('');
    const papier = `<div class="etq-p" aria-hidden="true"${t && t.grand ? '' : ' data-brut'}>${t && t.grand ? `<div class="etq-t"><b>${esc(t.grand)}</b>${t.petit ? `<small>${esc(t.petit)}</small>` : ''}</div>` : ''}<div class="etq-cb">${barres}</div><div class="etq-ad"><i></i><i></i><i></i></div><div class="etq-qr"></div></div>`;
    const dit = v.choix === 'rien' ? T('et_brut') : !v.apercu ? T(v.lecture ? 'mz_pas_lu' : 'et_apercu_vide') : t && t.repli && REPLI[t.repli] ? T(REPLI[t.repli]) : v.choix === 'vrm' && !t ? T('et_r_vrm') : T('et_apercu_sur', { t: v.apercu.titre || '—' });
    return `<div class="etq" data-etq data-etq-choisi="${v.choix}"><header><div><h2>${T('et_titre')}</h2><p>${T('et_sous')}</p></div><button type="button" class="mz-ic" data-etq-fermer aria-label="${T('et_fermer')}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="etq-g"><ul role="radiogroup" aria-label="${T('et_titre')}">${CHOIX.map(ligne).join('')}</ul>
      <div class="etq-a"><h3>${T('et_apercu')}</h3>${papier}<p data-etq-dit="${esc((t && t.repli) || '')}" role="status">${dit}</p></div></div>
      <div class="etq-au"><span><b>${T('et_auto')}</b><small>${T('et_auto_sous')}</small></span><button type="button" class="etq-l" data-etq-mots-lien>${T('et_mots_lien')}${I.fleche}</button>${v.auto == null ? '<b>—</b>' : inter('data-etq-auto', v.auto, T('et_auto'))}</div>
      <footer>${v.erreur ? `<p role="alert">${esc(v.erreur)}</p>` : ''}<button type="button" class="vu-btn vu-plein" data-etq-ok${v.enVol ? ' disabled' : ''}>${T(v.attente && v.attente.length ? 'et_enregistrer_imp' : 'et_enregistrer')}</button></footer></div>`;
  }
  // Les familles de mots : une case par famille, ses mots dedans (chacun se retire), les siens à part.
  function mots(m, { TU, esc }) {
    const T = (k, x) => esc(TU(k, x)); if (!m || !m.reglage) return `<p class="note5">— ${T('mz_pas_lu')}</p>`;
    const R = m.reglage, touche = R.coupees.length || R.moins.length || R.plus.length;
    const puce = (x, q, a = x) => `<span class="gb-m">${esc(a)}<button type="button" ${q}="${esc(x)}" aria-label="${T('gb_retirer', { m: a })}">×</button></span>`;
    return `<section class="sec6 gb" data-gb><h3>${T('gb_titre')}</h3><p class="note5">${T('gb_note')}</p>${m.familles.map((f) => { const l = f.mots.filter((x) => !R.moins.includes(x.v)), on = !R.coupees.includes(f.k); return `<details class="gb-f" data-gb-f="${f.k}"${m.ouverte === f.k ? ' open' : ''}><summary><span><b>${T('gb_f_' + f.k)}</b><small>${T('gb_exemples', { n: l.length })}</small></span>${inter(`data-gb-famille="${f.k}"`, on, T('gb_f_' + f.k))}</summary><div class="gb-l">${l.map((x) => puce(x.v, 'data-gb-moins', x.a)).join('')}</div></details>`; }).join('')}
      <div class="gb-f gb-plus"><b>${T('gb_f_plus')}</b><div class="gb-l">${R.plus.map((x) => puce(x, 'data-gb-ote')).join('')}</div><form data-gb-form><input type="text" maxlength="60" data-gb-champ value="${esc(m.tape || '')}" placeholder="${T('gb_champ')}" aria-label="${T('gb_champ')}"><button type="submit" class="vu-btn">${T('gb_ajouter')}</button></form></div>
      ${touche ? `<button type="button" class="etq-l" data-gb-remettre>${T('gb_remettre')}</button>` : ''}</section>`;
  }
  // Sous la vente : ce qui a arrêté SON bordereau, la phrase lue, ses gestes ; ou SON rappel.
  function garde(x, { TU, esc, jour, enVol }) {
    const T = (k, v) => esc(TU(k, v)), g = x.garde, r = x.rappel; if (!g && !r) return '';
    const bt = (a, t, plein) => `<button type="button" class="vu-btn${plein ? ' vu-plein' : ' vu-sec'}" ${a}="${esc(x.tx)}"${enVol ? ' disabled' : ''}>${t}</button>`;
    const conv = /^(?:[1-9]\d{0,19}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(String(x.conv || '')) ? `<a class="vu-btn vu-sec" href="${esc((typeof location !== 'undefined' && /(^|\.)vinted\./.test(location.hostname) ? location.origin : 'https://www.vinted.fr') + '/inbox/' + x.conv)}" target="_top" data-gb-conv>${T('gb_ouvrir')}</a>` : '';
    return `<div class="gb-v" data-ven-garde="${esc(g ? g.etat : 'rappel')}" data-famille="${esc((g && g.famille) || '')}"><p>${g ? `<b>${g.etat === 'arrete' ? T('gb_l_arrete', { m: g.mot }) : T(g.raison === 'vinted-pause' ? 'gb_l_pause' : g.raison === 'autre-compte' ? 'gb_l_compte' : g.raison === 'page' || g.raison === 'vinted-absent' ? 'gb_l_page' : g.raison === 'trop-d-actions' || g.raison === 'discretion' || g.raison === 'tour' ? 'gb_l_plafond' : 'gb_l_passu')}</b>` : ''}${r ? `<b>${r.du ? T('gb_rappel_du') : T('gb_rappel', { d: jour(r.date) })}</b>` : ''}${g && g.texte ? `<span>${g.qui ? T('gb_' + g.qui) + T('dp') : ''}${T('gq_o')}${esc(g.texte)}${T('gq_f')}</span>` : ''}</p><div>${g && g.date && !r ? bt('data-gb-rappeler', T('gb_rappeler', { d: jour(g.date) })) : ''}${conv}${g ? bt('data-gb-forcer', T('gb_forcer')) : ''}</div></div>`;
  }
  const CSS = `
.etq-voile,.gb,.gb-v,.etq-pt{--mz-a:#5EC8CF;--mz-f:color-mix(in srgb,var(--n-encre) 15%,transparent);--mz-f2:color-mix(in srgb,var(--n-encre) 9%,transparent)}
.vx6[data-theme-vu="clair"] :is(.etq-voile,.gb,.gb-v,.etq-pt),:host([data-theme="clair"]) :is(.etq-voile,.gb,.gb-v,.etq-pt){--mz-a:#0B7A82}
@media (prefers-color-scheme:light){:host([data-theme="auto"]) :is(.etq-voile,.gb,.gb-v,.etq-pt){--mz-a:#0B7A82}}
@media (min-width:761px){.etq-voile{align-items:center!important}}.etq-voile{overflow:auto}.etq-voile .vt6-f{width:min(780px,100%);margin:auto 0}
.etq{background:var(--n-page,#0B0B0D);color:var(--n-encre);border:1px solid var(--mz-f);border-radius:12px;overflow:hidden;font:400 14px/20px var(--n-police,system-ui)}
.etq *{box-sizing:border-box}.etq :is(h2,h3,p,ul){margin:0;padding:0;list-style:none}.etq header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 16px 14px 20px;border-bottom:1px solid var(--mz-f2)}.etq h2{font:600 17px/24px var(--n-police,system-ui)}.etq header p{color:var(--n-encre-2);font-size:13px}
.etq .mz-ic{appearance:none;width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--mz-f);border-radius:9px;background:transparent;color:var(--n-encre);cursor:pointer;flex:none}
.etq-g{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}.etq-g>ul{border-right:1px solid var(--mz-f2)}.etq-g li+li{border-top:1px solid var(--mz-f2)}
.etq-c{appearance:none;width:100%;min-height:54px;display:flex;align-items:center;gap:12px;padding:8px 20px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.etq-c>span{flex:1;min-width:0}.etq-c b{display:block;font-weight:500}.etq-c small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--n-encre-2);font-size:12.5px;line-height:17px}.etq-c em{display:flex;align-items:center;gap:6px;font-style:normal;font-size:13px;color:var(--mz-a);flex:none}
.etq-r{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--mz-f);flex:none}.etq-c[aria-checked="true"]{background:color-mix(in srgb,var(--mz-a) 10%,transparent);box-shadow:inset 0 0 0 1.5px var(--mz-a)}.etq-c[aria-checked="true"] .etq-r{border:5.5px solid var(--mz-a)}.etq-c:is(:hover,:focus-visible){background:color-mix(in srgb,var(--mz-a) 8%,transparent)}.etq :focus-visible,.gb :focus-visible,.gb-v :focus-visible{outline:2px solid var(--mz-a);outline-offset:-2px}
.etq-n{display:flex;align-items:center;gap:8px;padding:8px 20px 10px 50px}.etq-n span{flex:1;color:var(--n-encre-2);font-size:13px}.etq-n b{min-width:22px;text-align:center;font-weight:600}.etq-n button{appearance:none;width:44px;height:44px;border:1px solid var(--mz-f);border-radius:9px;background:transparent;color:inherit;font:500 18px/1 var(--n-police,system-ui);cursor:pointer}.etq-n button:disabled{opacity:.35;cursor:default}
.etq-a{padding:16px 20px;display:flex;flex-direction:column;gap:12px;min-width:0}.etq-a h3{font:600 13px/18px var(--n-police,system-ui)}.etq-a>p{color:var(--n-encre-2);font-size:12.5px;line-height:17px;overflow-wrap:anywhere}
.etq-p{position:relative;flex:1;min-height:236px;max-width:232px;width:100%;margin:0 auto;background:#fff;color:#000;border-radius:4px;padding:12px 14px;display:flex;flex-direction:column;gap:12px}.etq-t{text-align:center;padding-bottom:10px;border-bottom:1px dashed #c4c4c8}.etq-t b{display:block;font:700 15px/19px Helvetica,Arial,sans-serif;overflow-wrap:anywhere}.etq-t small{display:block;margin-top:2px;font:400 10px/13px Helvetica,Arial,sans-serif}.etq-cb{display:flex;height:54px;justify-content:center;overflow:hidden}.etq-cb i{background:#1b1b1d;flex:none}.etq-ad i{display:block;height:7px;margin-bottom:6px;background:#dcdce0;width:72%}.etq-ad i:nth-child(2){width:56%}.etq-ad i:nth-child(3){width:40%}.etq-qr{margin-top:auto;width:46px;height:46px;background:conic-gradient(#1b1b1d 25%,#fff 0 50%,#1b1b1d 0 75%,#fff 0) 0 0/9px 9px}
.etq-au{display:flex;align-items:center;gap:14px;padding:12px 20px;border-top:1px solid var(--mz-f2)}.etq-au>span{flex:1;min-width:0}.etq-au b{display:block;font-weight:500}.etq-au small{color:var(--n-encre-2);font-size:12.5px;line-height:17px}
.etq-l{appearance:none;min-height:44px;display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:transparent;color:var(--mz-a);font:500 13px/18px var(--n-police,system-ui);cursor:pointer}
.etq-int{appearance:none;width:55px;height:44px;padding:6px 2px;border:0;background:transparent;cursor:pointer;flex:none}.etq-int i{display:block;width:51px;height:31px;border-radius:16px;background:color-mix(in srgb,var(--n-encre) 22%,transparent);position:relative;transition:background-color .2s ease}.etq-int i::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;transition:transform .2s ease}.etq-int[aria-checked="true"] i{background:var(--n-accent,var(--mz-a))}.etq-int[aria-checked="true"] i::after{transform:translateX(20px)}
.etq footer{display:flex;align-items:center;justify-content:flex-end;gap:14px;padding:14px 20px;border-top:1px solid var(--mz-f2)}.etq footer p{flex:1;font-size:13px}.etq footer .vu-btn{width:auto!important;min-height:44px}
.etq-pt{display:inline-flex;align-items:center;gap:8px}.etq-pt .etq-rg{appearance:none;width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--mz-f);border-radius:9px;background:transparent;color:inherit;cursor:pointer;flex:none}.etq-pt .etq-rg:is(:hover,:focus-visible,:active){border-color:var(--mz-a);color:var(--mz-a)}
.etq-ven{display:flex;align-items:center;gap:12px;min-height:48px;margin:14px 16px 12px;padding:8px 8px 8px 16px;border:1px solid var(--mz-f);border-radius:10px;font:400 13.5px/18px var(--n-police,system-ui)}.etq-ven>span{flex:1;min-width:0}.etq-ven small{display:block;color:var(--n-encre-2);font-size:12.5px}
.gb-f{border-top:1px solid var(--mz-f2)}.gb-f summary{display:flex;align-items:center;gap:12px;min-height:56px;cursor:pointer;list-style:none}.gb-f summary::-webkit-details-marker{display:none}.gb-f summary>span{flex:1;min-width:0}.gb-f b{display:block;font-weight:500}.gb-f small{color:var(--n-encre-2);font-size:12.5px}.gb-l{display:flex;flex-wrap:wrap;gap:8px;padding:4px 0 14px}.gb-l:empty{display:none}.gb-m{display:inline-flex;align-items:center;padding-left:12px;border:1px solid var(--mz-f);border-radius:8px;font-size:13px}.gb-m button{appearance:none;width:36px;height:36px;border:0;background:transparent;color:var(--n-encre-2);font-size:16px;cursor:pointer}.gb-m button:hover{color:var(--mz-a)}.gb-plus{padding:14px 0}.gb-plus .gb-l{padding:10px 0 0}.gb-plus form{display:flex;gap:10px;margin-top:10px}.gb-plus input{flex:1;min-width:0;min-height:44px;padding:0 14px;border:1px solid var(--mz-f);border-radius:9px;background:transparent;color:inherit;font:400 16px/20px var(--n-police,system-ui)}.gb-plus .vu-btn{width:auto!important;flex:none}
.gb-v{display:flex;align-items:center;gap:16px;margin:0 16px 12px;padding:10px 12px 10px 14px;border:1px solid var(--mz-f);border-left:3px solid var(--mz-a);border-radius:8px;font:400 13px/18px var(--n-police,system-ui)}.gb-v p{flex:1;min-width:0;margin:0}.gb-v b{display:block;font-weight:600}.gb-v span{display:block;color:var(--n-encre-2);overflow-wrap:anywhere}.gb-v>div{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.gb-v .vu-btn{width:auto!important;min-height:44px!important;padding:0 14px!important}
.barre6 .etq-pt.impn6-pt{flex:0 0 auto}.vx6 .etq-pt.impn6-pt>.impn6.impn6{margin:0!important;order:0!important}@media (min-width:761px){.barre6 .etq-pt.impn6-pt{order:9;margin-left:auto}}
@media (max-width:760px){.etq-g{grid-template-columns:1fr}.etq-g>ul{border-right:0}.etq-a{border-top:1px solid var(--mz-f2)}.etq-p{min-height:190px;max-width:200px}.etq-au{flex-wrap:wrap}.etq-au>span{flex:1 1 60%}.etq-au .etq-l{order:3;flex-basis:100%}.etq footer .vu-btn{flex:1}.gb-v{flex-direction:column;align-items:stretch;margin:0 0 12px}.gb-v>div{justify-content:stretch}.gb-v .vu-btn{flex:1 1 100%}}
@media (prefers-reduced-motion:reduce){.etq-int i,.etq-int i::after{transition:none}}
`;
  A.etiquette = { feuille, mots, garde, CSS };
})();
