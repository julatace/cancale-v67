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
    lien_ok: { fr: 'Connecté à VRM', en: 'Connected to VRM', es: 'Conectado a VRM', it: 'Connesso a VRM', de: 'Mit VRM verbunden' },
    lien_renouv: { fr: 'Connecté à VRM · reconnexion…', en: 'Connected to VRM · reconnecting…', es: 'Conectado a VRM · reconectando…', it: 'Connesso a VRM · riconnessione…', de: 'Mit VRM verbunden · verbindet neu…' },
    lien_pause: { fr: 'VRM ne répond pas', en: 'VRM is not answering', es: 'VRM no responde', it: 'VRM non risponde', de: 'VRM antwortet nicht' },
    lien_hors: { fr: 'Pas connecté à VRM', en: 'Not connected to VRM', es: 'Sin conexión con VRM', it: 'Non connesso a VRM', de: 'Nicht mit VRM verbunden' },
    lien_expiree: { fr: 'Connexion à VRM expirée', en: 'VRM connection expired', es: 'Conexión con VRM caducada', it: 'Connessione a VRM scaduta', de: 'VRM-Verbindung abgelaufen' },
    lien_passu: { fr: 'État de la connexion pas lu', en: 'Connection state not read', es: 'Estado de la conexión no leído', it: 'Stato della connessione non letto', de: 'Verbindungsstatus nicht gelesen' },
    envoye_instant: { fr: 'dernier envoi à l’instant', en: 'last sent just now', es: 'último envío ahora mismo', it: 'ultimo invio adesso', de: 'zuletzt gesendet gerade eben' },
    envoye_a: { fr: 'dernier envoi à {h}', en: 'last sent at {h}', es: 'último envío a las {h}', it: 'ultimo invio alle {h}', de: 'zuletzt gesendet um {h}' },
    envoye_le: { fr: 'dernier envoi le {d}', en: 'last sent on {d}', es: 'último envío el {d}', it: 'ultimo invio il {d}', de: 'zuletzt gesendet am {d}' },
    envoye_jamais: { fr: 'rien envoyé depuis ce navigateur', en: 'nothing sent from this browser', es: 'nada enviado desde este navegador', it: 'niente inviato da questo browser', de: 'nichts von diesem Browser gesendet' },
    refus: { fr: 'VRM a refusé le dernier envoi à {h} : il repart tout seul.', en: 'VRM refused the last send at {h}: it will retry by itself.', es: 'VRM rechazó el último envío a las {h}: se reintenta solo.', it: 'VRM ha rifiutato l’ultimo invio alle {h}: riparte da solo.', de: 'VRM hat das letzte Senden um {h} abgelehnt: es wird selbst wiederholt.' },
    attente: { fr: '{n} lecture(s) gardée(s) ici, envoyée(s) dès que VRM répond. Rien n’est perdu.', en: '{n} read(s) kept here, sent as soon as VRM answers. Nothing is lost.', es: '{n} lectura(s) guardada(s) aquí, enviada(s) en cuanto VRM responda. No se pierde nada.', it: '{n} lettura/e tenuta/e qui, inviata/e appena VRM risponde. Non si perde nulla.', de: '{n} Abfrage(n) hier gespeichert, gesendet sobald VRM antwortet. Nichts geht verloren.' },
    gestes: { fr: '{n} action(s) demandée(s) par VRM en attente ici.', en: '{n} action(s) requested by VRM waiting here.', es: '{n} acción(es) pedida(s) por VRM en espera aquí.', it: '{n} azione/i richiesta/e da VRM in attesa qui.', de: '{n} von VRM angeforderte Aktion(en) warten hier.' },
    en_cours: { fr: 'Une action demandée par VRM est en cours.', en: 'An action requested by VRM is running.', es: 'Una acción pedida por VRM está en curso.', it: 'Un’azione richiesta da VRM è in corso.', de: 'Eine von VRM angeforderte Aktion läuft.' },
    pause_jusqua: { fr: 'L’extension réessaie seule à {h}. Rien n’est perdu.', en: 'The extension retries by itself at {h}. Nothing is lost.', es: 'La extensión lo reintenta sola a las {h}. No se pierde nada.', it: 'L’estensione riprova da sola alle {h}. Non si perde nulla.', de: 'Die Erweiterung versucht es um {h} selbst erneut. Nichts geht verloren.' },
    reessayer: { fr: 'Réessayer', en: 'Try again', es: 'Reintentar', it: 'Riprova', de: 'Erneut versuchen' },
    se_connecter: { fr: 'Se connecter avec VRM', en: 'Sign in with VRM', es: 'Conectarse con VRM', it: 'Accedi con VRM', de: 'Mit VRM anmelden' },
    t_sites: { fr: 'Sur ce navigateur', en: 'In this browser', es: 'En este navegador', it: 'In questo browser', de: 'In diesem Browser' },
    pas_ouvert: { fr: 'Pas ouvert ici', en: 'Not open here', es: 'No abierto aquí', it: 'Non aperto qui', de: 'Hier nicht geöffnet' },
    ouvert_sans_compte: { fr: 'Ouvert · aucun compte connecté', en: 'Open · no account signed in', es: 'Abierto · ninguna cuenta conectada', it: 'Aperto · nessun account connesso', de: 'Geöffnet · kein Konto angemeldet' },
    compte_vu: { fr: 'Compte connecté', en: 'Account signed in', es: 'Cuenta conectada', it: 'Account connesso', de: 'Konto angemeldet' },
    deux_comptes: { fr: 'Deux comptes ouverts : VRM n’agit que pour celui de vinted.fr', en: 'Two accounts open: VRM only acts for the vinted.fr one', es: 'Dos cuentas abiertas: VRM solo actúa para la de vinted.fr', it: 'Due account aperti: VRM agisce solo per quello di vinted.fr', de: 'Zwei Konten offen: VRM handelt nur für das von vinted.fr' },
    pas_su_court: { fr: 'Pas su', en: 'Not known', es: 'No se sabe', it: 'Non noto', de: 'Unbekannt' },
    ebay: { fr: 'eBay se relie dans VRM, pas ici', en: 'eBay is linked in VRM, not here', es: 'eBay se vincula en VRM, no aquí', it: 'eBay si collega in VRM, non qui', de: 'eBay wird in VRM verbunden, nicht hier' },
    t_depuis: { fr: 'Depuis ta dernière visite', en: 'Since your last visit', es: 'Desde tu última visita', it: 'Dalla tua ultima visita', de: 'Seit deinem letzten Besuch' },
    t_depuis_24: { fr: 'Ces dernières 24 heures', en: 'Last 24 hours', es: 'Últimas 24 horas', it: 'Ultime 24 ore', de: 'Letzte 24 Stunden' },
    rien_depuis: { fr: 'Rien de nouveau depuis {h}.', en: 'Nothing new since {h}.', es: 'Nada nuevo desde las {h}.', it: 'Niente di nuovo dalle {h}.', de: 'Nichts Neues seit {h}.' },
    depuis_passu: { fr: 'Pas su : le journal de l’extension n’a pas répondu.', en: 'Not known: the extension log did not answer.', es: 'No se sabe: el registro de la extensión no respondió.', it: 'Non noto: il registro dell’estensione non ha risposto.', de: 'Unbekannt: das Protokoll der Erweiterung hat nicht geantwortet.' },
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
    tout_a_jour_sous: { fr: 'Chaque page lue il y a moins de 24 h · vérifié à {h}', en: 'Every page read less than 24 h ago · checked at {h}', es: 'Cada página leída hace menos de 24 h · comprobado a las {h}', it: 'Ogni pagina letta meno di 24 h fa · verificato alle {h}', de: 'Jede Seite vor weniger als 24 h gelesen · geprüft um {h}' },
    reste_aucun_site: { fr: 'Ouvre Vinted, Leboncoin ou Vestiaire dans ce navigateur : l’extension lit ce qui s’affiche.', en: 'Open Vinted, Leboncoin or Vestiaire in this browser: the extension reads what is shown.', es: 'Abre Vinted, Leboncoin o Vestiaire en este navegador: la extensión lee lo que se muestra.', it: 'Apri Vinted, Leboncoin o Vestiaire in questo browser: l’estensione legge ciò che appare.', de: 'Öffne Vinted, Leboncoin oder Vestiaire in diesem Browser: die Erweiterung liest, was angezeigt wird.' },
    reste_hors: { fr: 'Connecte-toi à VRM pour voir ce qui reste à capter.', en: 'Sign in to VRM to see what is left to read.', es: 'Conéctate a VRM para ver lo que falta por leer.', it: 'Accedi a VRM per vedere cosa resta da leggere.', de: 'Melde dich bei VRM an, um zu sehen, was noch zu lesen ist.' },
    reste_passu: { fr: 'Pas su : VRM n’a pas répondu. Rien n’est dit « à jour » sans preuve.', en: 'Not known: VRM did not answer. Nothing is called “up to date” without proof.', es: 'No se sabe: VRM no respondió. Nada se dice «al día» sin prueba.', it: 'Non noto: VRM non ha risposto. Niente è «aggiornato» senza prova.', de: 'Unbekannt: VRM hat nicht geantwortet. Ohne Beleg heißt nichts „aktuell“.' },
    jamais: { fr: 'jamais lues', en: 'never read', es: 'nunca leídas', it: 'mai lette', de: 'nie gelesen' },
    ancien: { fr: 'lues il y a {n} j', en: 'read {n} d ago', es: 'leídas hace {n} d', it: 'lette {n} g fa', de: 'vor {n} T gelesen' },
    ancien_h: { fr: 'lues il y a {n} h', en: 'read {n} h ago', es: 'leídas hace {n} h', it: 'lette {n} h fa', de: 'vor {n} Std. gelesen' },
    ouvrir: { fr: 'Ouvrir', en: 'Open', es: 'Abrir', it: 'Apri', de: 'Öffnen' },
    f_ventes: { fr: 'Tes ventes {s}', en: 'Your {s} sales', es: 'Tus ventas de {s}', it: 'Le tue vendite {s}', de: 'Deine {s}-Verkäufe' },
    f_achats: { fr: 'Tes achats {s}', en: 'Your {s} purchases', es: 'Tus compras de {s}', it: 'I tuoi acquisti {s}', de: 'Deine {s}-Käufe' },
    f_messages: { fr: 'Tes messages {s}', en: 'Your {s} messages', es: 'Tus mensajes de {s}', it: 'I tuoi messaggi {s}', de: 'Deine {s}-Nachrichten' },
    f_annonces: { fr: 'Tes annonces {s}', en: 'Your {s} listings', es: 'Tus anuncios de {s}', it: 'I tuoi annunci {s}', de: 'Deine {s}-Anzeigen' },
    ajoute: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
  };
  const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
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
    const sous = [l.email, (ok || renouv) ? env : ''].filter(Boolean).join(' · ');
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
      const sous = x.compte ? T('compte_vu') : ouvert === null ? T('pas_su_court') : ouvert ? T('ouvert_sans_compte') : T('pas_ouvert');
      return `<a class="ac-rg" href="${esc(OUVRIR_SITE[x.site])}" target="_blank" rel="noopener" data-ac-site="${esc(x.site)}" data-ac-compte="${x.compte ? 'oui' : 'non'}" data-ac-ouvert="${ouvert === null ? 'pas-su' : ouvert ? 'oui' : 'non'}">
        <i class="ac-av" data-site="${esc(x.site)}" aria-hidden="true">${esc(nom ? nom.charAt(0).toUpperCase() : LETTRE[x.site])}</i>
        <span class="ac-rg-m"><b>${esc(SITES[x.site])}${nom ? ` <span class="ac-nom" data-donnee>· ${esc(nom)}</span>` : ''}</b><small>${esc(x.deux ? T('deux_comptes') : sous)}</small></span>
        <span class="ac-ch">${ICO.chevron}</span></a>`;
    };
    return `<section class="ac-sec" data-ac-sites><h3>${esc(T('t_sites'))}</h3><div class="ac-groupe">${s.map(ligne).join('')}
      <a class="ac-rg ac-discret" href="https://vrm.center/?tab=plat_ebay" target="_blank" rel="noopener" data-ac-ebay><i class="ac-av" data-site="ebay" aria-hidden="true">e</i><span class="ac-rg-m"><small>${esc(T('ebay'))}</small></span><span class="ac-ch">${ICO.chevron}</span></a></div></section>`;
  }
  function depuisHtml(e, avant) {
    const d = e && e.depuis;
    const titre = d && d.premiere ? T('t_depuis_24') : T('t_depuis');
    if (!d) return `<section class="ac-sec" data-ac-depuis="pas-su"><h3>${esc(T('t_depuis'))}</h3><p class="ac-note">${esc(T('depuis_passu'))}</p></section>`;
    const sortes = ORDRE.filter((s) => Number((d.n || {})[s]) > 0);
    if (!sortes.length) return `<section class="ac-sec" data-ac-depuis="0"><h3>${esc(titre)}</h3><p class="ac-note">${esc(T('rien_depuis', { h: memeJour(d.depuis, e.t || Date.now()) ? heure(d.depuis) : jour(d.depuis) }))}</p></section>`;
    const tuile = (s) => {
      const n = Number(d.n[s]), a = avant && avant.n ? Number(avant.n[s]) || 0 : null;
      const neuf = a !== null && n > a;
      return `<a class="ac-tu" href="https://vrm.center/?tab=${PAGE_VRM[s]}" target="_blank" rel="noopener" data-ac-sorte="${s}" data-ac-n="${n}"${neuf ? ` data-ac-neuf data-ac-de="${a}"` : ''}>
        <b class="ac-tu-n" data-ac-chiffre>${nb(n)}</b><span>${esc(T('s_' + s))}</span>${neuf ? `<i class="ac-coche" aria-hidden="true">${ICO.coche}</i>` : ''}</a>`;
    };
    return `<section class="ac-sec" data-ac-depuis="${d.total}"><h3>${esc(titre)}</h3><div class="ac-tuiles">${sortes.map(tuile).join('')}</div></section>`;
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
    const age = (x) => { const ms = (e.t || Date.now()) - Number(x.lu); return ms >= 864e5 ? T('ancien', { n: Math.floor(ms / 864e5) }) : T('ancien_h', { n: Math.max(1, Math.floor(ms / 36e5)) }); };
    return `<section class="ac-sec" data-ac-reste="${manque.length}"><h3>${esc(T('t_reste'))}</h3><div class="ac-groupe">${manque.map((x) => `<div class="ac-rg" data-ac-manque="${esc(x.site + ':' + x.famille)}">
      <i class="ac-av" data-site="${esc(x.site)}" aria-hidden="true">${esc(LETTRE[x.site])}</i>
      <span class="ac-rg-m"><b>${esc(T('f_' + x.famille, { s: SITES[x.site] }))}</b><small>${esc(x.etat === 'jamais' ? T('jamais') : age(x))}</small></span>
      <a class="ac-touche ac-petit" href="${esc(x.url)}" target="_blank" rel="noopener" data-ac-ouvrir="${esc(x.url)}">${esc(T('ouvrir'))}</a></div>`).join('')}</div></section>`;
  }
  // `avant` : la dernière réponse DESSINÉE dans cette racine (pour l'animation : seulement ce qui MONTE).
  function html(e, avant) {
    return `<div class="ac" data-ac-accueil data-ac-t="${Number(e && e.t) || 0}">${lienHtml(e)}${sitesHtml(e)}${depuisHtml(e, avant && avant.depuis)}${resteHtml(e)}</div>`;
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
.ac-rg+.ac-rg::before{content:"";position:absolute;top:0;left:60px;right:0;height:1px;background:var(--n-trait,#26262B)}
a.ac-rg{cursor:pointer;-webkit-tap-highlight-color:transparent}
a.ac-rg:active{background:var(--n-carte-2,#202024)}
.ac-av{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700;background:var(--n-carte-2,#202024);color:var(--n-encre,#F5F5F7)}
.ac-rg-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ac-rg-m b{font-size:15px;font-weight:600;color:var(--n-encre,#F5F5F7);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ac-nom{font-weight:500;color:var(--n-encre-2,#8E8E95)}
.ac-rg-m small{font-size:13px;color:var(--n-encre-2,#8E8E95);line-height:1.35}
.ac-ch{color:var(--n-encre-3,#5C5C63);display:flex}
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
.ac a:focus-visible,.ac button:focus-visible{outline:2px solid var(--n-encre,#F5F5F7);outline-offset:2px}
@media (prefers-reduced-motion: reduce){.ac-tu,.ac-touche{transition:none}}
`;
  G.VRM_ACCUEIL = { html, apres, CSS, T, MOTS };
})();
