// ── LA PAGE D'ÉTAT PUBLIQUE — vrm.center/etat (6 nov. ; 13 nov., lot 52) ────
// Lit /api/sante (api/compte.js, `etat` : base · e-mails · notifications, et
// l'heure de la vérification) et /etat-version.json (la version de l'extension
// servie, posée au build par vite.config.js). Rafraîchie toutes les 60 s, et
// SEULEMENT quand la page est visible (un onglet oublié ne sonde rien).
// Trois états par morceau : 'ok' · 'panne' · 'inconnu' — « pas vérifié » n'est
// ni une panne ni un feu vert.
// (13 nov., lot 52) PAS DE RÉPONSE ⇒ « ÉTAT INCONNU », jamais « tout va bien » —
// et pas « VRM est en panne » non plus : depuis cette page, une absence de
// réponse peut venir de la connexion du visiteur. Pareil pour une réponse dont
// la vérification a plus de `PERIME_MS` (une copie figée quelque part ne dit rien
// de maintenant). « Dernière vérification » est celle qui a RÉPONDU ; un essai
// sans réponse est dit à part, avec son heure. Plus de « nous sommes prévenus » :
// la page ne peut pas le savoir.
// Aucune donnée d'un vendeur n'est lue ni affichée ; des champs de /api/sante,
// seul `etat` (base, e-mails, notifications, heure) est lu.
// Fichier à part : la CSP de vercel.json n'autorise aucun script en ligne.
(function () {
  // Le thème AVANT le premier rendu : le choix fait dans l'app (`vinted_dark`,
  // même origine) s'il existe, sinon celui du système.
  var racine = document.documentElement;
  var sombre = null;
  try { var v = localStorage.getItem('vinted_dark'); if (v != null) sombre = JSON.parse(v) === true; } catch (_) {}
  var mq = null;
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (_) {}
  var poserTheme = function () { racine.setAttribute('data-theme', (sombre != null ? sombre : !!(mq && mq.matches)) ? 'dark' : 'light'); };
  poserTheme();
  if (sombre == null && mq && mq.addEventListener) mq.addEventListener('change', poserTheme);

  // (11 déc.) LA PAGE EN CINQ LANGUES — la langue choisie dans l'app
  // (`vrm_langue`, même origine, JSON ou brute), sinon celle du navigateur,
  // sinon le français. Seuls les TEXTES changent : la règle `juger` est la même.
  var LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  var langue = (function () {
    var v = null;
    try { v = localStorage.getItem('vrm_langue'); if (v != null) { try { v = JSON.parse(v); } catch (_) {} } } catch (_) {}
    if (LANGUES.indexOf(v) >= 0) return v;
    var nav = [];
    try { nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) || []; } catch (_) {}
    for (var i = 0; i < nav.length; i++) { var l = String(nav[i] || '').toLowerCase().split(/[-_]/)[0]; if (LANGUES.indexOf(l) >= 0) return l; }
    return 'fr';
  })();
  var T = {
    fr: { titrePage: 'État de VRM', verif: 'Vérification…', demande: 'On demande à VRM s’il va bien.', base: 'Base de données', baseSous: 'Tes annonces, ventes et réglages', emails: 'Réception des e-mails', emailsSous: 'Ventes, bordereaux, codes de retrait', notifs: 'Notifications', notifsSous: 'Sur ton téléphone', ext: 'Extension', extSous: 'Version à installer', derniere: 'Dernière vérification : ', chaque: ' · revérifié chaque minute tant que la page est ouverte.', ouvrir: 'Ouvrir VRM', confiance: 'Ce que VRM fait — et ne fait jamais', mentions: 'Mentions légales',
      nomBase: 'la base de données', nomEmails: 'la réception des e-mails', nomNotifs: 'les notifications', ok: 'Fonctionne', panne: 'En panne', inconnu: 'Pas vérifié', et: ' et ', essai: ' · essai sans réponse à ', version: 'Version ',
      tInconnu: 'État inconnu', pPerime: 'La dernière vérification reçue date de plus de 10 minutes : elle ne dit rien de maintenant. Nouvel essai dans une minute.', pMuet: 'VRM n’a pas répondu à cette page. Ça peut venir de ta connexion comme de VRM : on ne sait pas. Nouvel essai dans une minute.',
      tPanne: 'Panne en cours sur ', pPanne: 'Cette page se remet à jour toute seule, chaque minute.', tPartiel: 'Vérification incomplète', pPartiel: 'Aucune panne vue, mais pas vérifié pour l’instant : ', tOk: 'Tout fonctionne', pOk: 'La base, la réception des e-mails et les notifications répondent normalement.', locale: 'fr-FR' },
    en: { titrePage: 'VRM status', verif: 'Checking…', demande: 'Asking VRM whether it is well.', base: 'Database', baseSous: 'Your listings, sales and settings', emails: 'Email intake', emailsSous: 'Sales, shipping labels, pickup codes', notifs: 'Notifications', notifsSous: 'On your phone', ext: 'Extension', extSous: 'Version to install', derniere: 'Last check: ', chaque: ' · checked again every minute while this page is open.', ouvrir: 'Open VRM', confiance: 'What VRM does — and never does', mentions: 'Legal notice',
      nomBase: 'the database', nomEmails: 'email intake', nomNotifs: 'notifications', ok: 'Working', panne: 'Down', inconnu: 'Not checked', et: ' and ', essai: ' · no answer to the attempt at ', version: 'Version ',
      tInconnu: 'Status unknown', pPerime: 'The last check received is more than 10 minutes old: it says nothing about now. Trying again in a minute.', pMuet: 'VRM did not answer this page. It may come from your connection as well as from VRM: we do not know. Trying again in a minute.',
      tPanne: 'Outage in progress on ', pPanne: 'This page updates itself every minute.', tPartiel: 'Incomplete check', pPartiel: 'No outage seen, but not checked yet: ', tOk: 'Everything works', pOk: 'The database, email intake and notifications are answering normally.', locale: 'en-GB' },
    es: { titrePage: 'Estado de VRM', verif: 'Comprobando…', demande: 'Preguntamos a VRM si funciona bien.', base: 'Base de datos', baseSous: 'Tus anuncios, ventas y ajustes', emails: 'Recepción de correos', emailsSous: 'Ventas, etiquetas de envío, códigos de recogida', notifs: 'Notificaciones', notifsSous: 'En tu teléfono', ext: 'Extensión', extSous: 'Versión que instalar', derniere: 'Última comprobación: ', chaque: ' · se vuelve a comprobar cada minuto mientras la página esté abierta.', ouvrir: 'Abrir VRM', confiance: 'Lo que VRM hace — y nunca hace', mentions: 'Aviso legal',
      nomBase: 'la base de datos', nomEmails: 'la recepción de correos', nomNotifs: 'las notificaciones', ok: 'Funciona', panne: 'Caído', inconnu: 'Sin comprobar', et: ' y ', essai: ' · intento sin respuesta a las ', version: 'Versión ',
      tInconnu: 'Estado desconocido', pPerime: 'La última comprobación recibida tiene más de 10 minutos: no dice nada de ahora. Nuevo intento en un minuto.', pMuet: 'VRM no ha respondido a esta página. Puede venir de tu conexión o de VRM: no lo sabemos. Nuevo intento en un minuto.',
      tPanne: 'Avería en curso en ', pPanne: 'Esta página se actualiza sola cada minuto.', tPartiel: 'Comprobación incompleta', pPartiel: 'Ninguna avería vista, pero aún sin comprobar: ', tOk: 'Todo funciona', pOk: 'La base de datos, la recepción de correos y las notificaciones responden con normalidad.', locale: 'es-ES' },
    it: { titrePage: 'Stato di VRM', verif: 'Verifica…', demande: 'Chiediamo a VRM se sta bene.', base: 'Database', baseSous: 'I tuoi annunci, vendite e impostazioni', emails: 'Ricezione delle e-mail', emailsSous: 'Vendite, etichette di spedizione, codici di ritiro', notifs: 'Notifiche', notifsSous: 'Sul tuo telefono', ext: 'Estensione', extSous: 'Versione da installare', derniere: 'Ultima verifica: ', chaque: ' · riverificato ogni minuto finché la pagina è aperta.', ouvrir: 'Apri VRM', confiance: 'Cosa fa VRM — e cosa non fa mai', mentions: 'Note legali',
      nomBase: 'il database', nomEmails: 'la ricezione delle e-mail', nomNotifs: 'le notifiche', ok: 'Funziona', panne: 'Guasto', inconnu: 'Non verificato', et: ' e ', essai: ' · tentativo senza risposta alle ', version: 'Versione ',
      tInconnu: 'Stato sconosciuto', pPerime: 'L’ultima verifica ricevuta ha più di 10 minuti: non dice nulla di adesso. Nuovo tentativo tra un minuto.', pMuet: 'VRM non ha risposto a questa pagina. Può dipendere dalla tua connessione come da VRM: non lo sappiamo. Nuovo tentativo tra un minuto.',
      tPanne: 'Guasto in corso su ', pPanne: 'Questa pagina si aggiorna da sola ogni minuto.', tPartiel: 'Verifica incompleta', pPartiel: 'Nessun guasto visto, ma non ancora verificato: ', tOk: 'Tutto funziona', pOk: 'Il database, la ricezione delle e-mail e le notifiche rispondono normalmente.', locale: 'it-IT' },
    de: { titrePage: 'VRM-Status', verif: 'Prüfung…', demande: 'Wir fragen VRM, ob alles läuft.', base: 'Datenbank', baseSous: 'Deine Anzeigen, Verkäufe und Einstellungen', emails: 'E-Mail-Empfang', emailsSous: 'Verkäufe, Versandetiketten, Abholcodes', notifs: 'Benachrichtigungen', notifsSous: 'Auf deinem Telefon', ext: 'Erweiterung', extSous: 'Zu installierende Version', derniere: 'Letzte Prüfung: ', chaque: ' · jede Minute neu geprüft, solange die Seite offen ist.', ouvrir: 'VRM öffnen', confiance: 'Was VRM tut — und niemals tut', mentions: 'Impressum',
      nomBase: 'der Datenbank', nomEmails: 'dem E-Mail-Empfang', nomNotifs: 'den Benachrichtigungen', ok: 'Funktioniert', panne: 'Ausgefallen', inconnu: 'Nicht geprüft', et: ' und ', essai: ' · Versuch ohne Antwort um ', version: 'Version ',
      tInconnu: 'Status unbekannt', pPerime: 'Die letzte erhaltene Prüfung ist älter als 10 Minuten: Sie sagt nichts über jetzt. Neuer Versuch in einer Minute.', pMuet: 'VRM hat dieser Seite nicht geantwortet. Das kann an deiner Verbindung wie an VRM liegen: Wir wissen es nicht. Neuer Versuch in einer Minute.',
      tPanne: 'Laufende Störung bei ', pPanne: 'Diese Seite aktualisiert sich jede Minute von selbst.', tPartiel: 'Unvollständige Prüfung', pPartiel: 'Keine Störung gesehen, aber noch nicht geprüft: ', tOk: 'Alles funktioniert', pOk: 'Datenbank, E-Mail-Empfang und Benachrichtigungen antworten normal.', locale: 'de-DE' },
  };
  var D = T[langue];
  var NOMS = { base: D.nomBase, emails: D.nomEmails, notifications: D.nomNotifs };
  var MOTS = { ok: D.ok, panne: D.panne, inconnu: D.inconnu };
  // Les libellés fixes de etat.html portent `data-t` : le français y reste écrit
  // (page lisible même sans script), les autres langues le remplacent.
  var traduireFixes = function () {
    racine.setAttribute('lang', langue);
    document.title = D.titrePage;
    var fx = document.querySelectorAll('[data-t]');
    for (var i = 0; i < fx.length; i++) { var k = fx[i].getAttribute('data-t'); if (D[k] != null) fx[i].textContent = D[k]; }
  };
  var MORCEAUX = ['base', 'emails', 'notifications'];
  var PERIODE = 60000, DELAI = 8000, PERIME_MS = 10 * 60000;
  var derniere = 0, enCours = false, derniereReussie = null;

  var liste = function (noms) {
    if (noms.length < 2) return noms.join('');
    return noms.slice(0, -1).join(', ') + D.et + noms[noms.length - 1];
  };
  var heure = function (iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try { return d.toLocaleTimeString(D.locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (_) { return d.toISOString().slice(11, 19); }
  };
  var lire = function (url) {
    var c = typeof AbortController === 'function' ? new AbortController() : null;
    var t = c ? setTimeout(function () { c.abort(); }, DELAI) : null;
    return fetch(url, { cache: 'no-store', signal: c ? c.signal : undefined, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(function () { if (t) clearTimeout(t); });
  };

  var poserMorceau = function (id, etat, mot) {
    var li = document.querySelector('[data-etat-morceau="' + id + '"]');
    if (!li) return;
    li.setAttribute('data-etat', etat);
    li.querySelector('.mot').textContent = mot || MOTS[etat] || MOTS.inconnu;
  };
  var poserHeures = function (essaiSansReponse) {
    var h = document.getElementById('heure'), e = document.getElementById('essai');
    h.textContent = derniereReussie ? heure(derniereReussie) : '—';
    h.setAttribute('datetime', derniereReussie || '');
    if (e) e.textContent = essaiSansReponse ? D.essai + heure(new Date().toISOString()) : '';
  };

  // La réponse de /api/sante → l'état de la page. PURE (l'audit l'exécute).
  //   { global: 'ok' | 'panne' | 'partiel' | 'inconnu', morceaux, raison }
  var juger = function (sante, maintenant) {
    var e = sante && sante.ok === true && sante.etat && typeof sante.etat === 'object' && !Array.isArray(sante.etat) ? sante.etat : null;
    var inconnus = { base: 'inconnu', emails: 'inconnu', notifications: 'inconnu' };
    if (!e) return { global: 'inconnu', morceaux: inconnus, raison: 'muet' };
    var t = Date.parse(String(e.verifieA || ''));
    if (!isFinite(t)) return { global: 'inconnu', morceaux: inconnus, raison: 'sans-heure' };
    if (maintenant - t > PERIME_MS) return { global: 'inconnu', morceaux: inconnus, raison: 'perime', verifieA: e.verifieA };
    var m = {};
    MORCEAUX.forEach(function (k) { m[k] = e[k] === 'ok' || e[k] === 'panne' ? e[k] : 'inconnu'; });
    var pannes = MORCEAUX.filter(function (k) { return m[k] === 'panne'; });
    var pasSu = MORCEAUX.filter(function (k) { return m[k] === 'inconnu'; });
    return { global: pannes.length ? 'panne' : pasSu.length ? 'partiel' : 'ok', morceaux: m, pannes: pannes, inconnus: pasSu, verifieA: e.verifieA };
  };

  var afficher = function (sante, version) {
    var main = document.querySelector('main');
    var titre = document.getElementById('titre'), phrase = document.getElementById('phrase');
    var j = juger(sante, Date.now());
    MORCEAUX.forEach(function (k) { poserMorceau(k, j.morceaux[k]); });
    poserMorceau('extension', version ? 'ok' : 'inconnu', version ? D.version + version : MOTS.inconnu);
    main.setAttribute('data-etat-global', j.global);
    if (j.global === 'inconnu') {
      titre.textContent = D.tInconnu;
      phrase.textContent = j.raison === 'perime'
        ? D.pPerime
        : D.pMuet;
      poserHeures(j.raison !== 'perime');
      return;
    }
    if (j.global === 'panne') {
      titre.textContent = D.tPanne + liste(j.pannes.map(function (k) { return NOMS[k]; }));
      phrase.textContent = D.pPanne;
    } else if (j.global === 'partiel') {
      titre.textContent = D.tPartiel;
      phrase.textContent = D.pPartiel + liste(j.inconnus.map(function (k) { return NOMS[k]; })) + '.';
    } else {
      titre.textContent = D.tOk;
      phrase.textContent = D.pOk;
    }
    derniereReussie = String(j.verifieA);
    poserHeures(false);
  };

  var verifier = function () {
    if (enCours) return;
    enCours = true; derniere = Date.now();
    Promise.all([
      lire('/api/sante').catch(function () { return null; }),
      lire('/etat-version.json').then(function (j) { return j && /^\d+\.\d+\.\d+$/.test(String(j.extension || '')) ? String(j.extension) : null; }).catch(function () { return null; }),
    ]).then(function (r) { afficher(r[0], r[1]); }).finally(function () { enCours = false; });
  };

  window.VRM_ETAT = { juger: juger, PERIME_MS: PERIME_MS, langue: langue, TEXTES: T };
  var demarrer = function () {
    traduireFixes();
    verifier();
    setInterval(function () { if (document.visibilityState === 'visible' && Date.now() - derniere >= PERIODE - 500) verifier(); }, 5000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - derniere >= PERIODE) verifier(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
