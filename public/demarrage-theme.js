// Thème AVANT le premier rendu (sinon l'app s'affiche en clair puis bascule).
// Lit les MÊMES réglages que React (`vrm_apparence`, sinon `vinted_dark`) et
// estampille la racine.
// ⚠️ Fichier à part, et non plus script en ligne d'index.html : la politique
// de sécurité du contenu (vercel.json) n'autorise aucun script en ligne.
// ⚠️ (8 nov.) La règle des modes « Automatique » et « Le soir » est une COPIE de
// `src/apparence.js` (`apparenceDe` + `sombreEffectif`) : `scripts/audit-apparence.cjs`
// exécute les deux sur les mêmes entrées et exige le même verdict.
(function () {
  // Le haut du dégradé de l'écran de démarrage (clair, bleu-nuit) : `--sv-haut` de src/design/studio-verre.css
  // (16 nov., intégration : l'écran de chargement reprend les valeurs FINALES du verre, plus la proposition 9).
  // (29 déc., revue coque) À l'ordinateur, la page v4 (src/barreEtat.js FOND_V4 : #0B0B0D / #F2F2F7) : la barre de titre ne change
  // plus de teinte quand l'app se monte.
  var BOOT_CLAIR = '#F2F2F7', BOOT_NUIT = '#0B0B0D';   // (26 nov., Julien : « 14 en sombre, 15 en clair »)   // (25 nov.) clair = le gris moyen de l'app (« gris moyen c'est d'accord ») ; (23 nov.) clair = le gris clair de l'app, nuit = le gris de vrm.center   // (22 nov.) les jetons du 2e jet (src/natif/jetons.css)   // (19 nov., « VRM natif ») le fond de la page, `--n-fond` (plus le haut du dégradé bleu)
  function lire(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function sombreAuDemarrage(mode, ancien, heure, systeme) {
    if (mode !== 'clair' && mode !== 'sombre' && mode !== 'auto' && mode !== 'soir') mode = ancien === false ? 'clair' : 'sombre';   // (25 nov.) rien de choisi ⇒ SOMBRE (src/apparence.js, APPARENCE_PAR_DEFAUT)
    if (mode === 'sombre') return true;
    if (mode === 'auto') return systeme === true;
    if (mode === 'soir') return heure >= 19 || heure < 7;
    return false;
  }
  window.__vrmSombreAuDemarrage = sombreAuDemarrage;
  try {
    var sys = false;
    try { sys = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) {}
    var d = sombreAuDemarrage(lire('vrm_apparence'), lire('vinted_dark'), new Date().getHours(), sys);
    document.documentElement.setAttribute('data-theme', d ? 'dark' : 'light');
    // (15 nov., chantier « ouverture ») PENDANT LE DÉMARRAGE, le haut du dégradé « Verre dépoli » de l'écran de
    // chargement (index.html, `--vrm-verre-fond` / `-nuit`) : la barre d'état est déjà bleue sous l'icône, puis
    // l'app pose la sienne (src/App.jsx, `t.haut`). `data-vrm-boot` : le fond du document est ce bleu tant que
    // l'écran de démarrage est là (retiré par src/demarrage.js) — rien de blanc entre deux chargements.
    var m = document.querySelector('meta[name="theme-color"]');
    // (8 déc., onglets v3) au téléphone, la page de la v3 (v4 : #0B0B0D / #F2F2F4, src/natif/v3.css) : la barre d'état ne change pas de teinte au montage
    // (29 déc., revue coque) « Au téléphone » = MQ_TELEPHONE de src/coque.js, recopiée mot pour mot (l'iPhone couché compris).
    var tel = false; try { tel = !!(window.matchMedia && window.matchMedia('(max-width: 743px), (max-width: 767px) and (hover: hover) and (pointer: fine), (max-width: 1023px) and (max-height: 599px) and (hover: none), (max-width: 1023px) and (max-height: 599px) and (pointer: coarse), (max-width: 1023px) and (max-height: 599px) and (pointer: none)').matches); } catch (e) {}
    if (m) m.setAttribute('content', tel ? (d ? '#0B0B0D' : '#F2F2F4') : (d ? BOOT_NUIT : BOOT_CLAIR));
    document.documentElement.setAttribute('data-vrm-boot', '');
    // (24 nov., style-graphite) le STYLE choisi sur cet appareil (`vrm_style`, src/natif/styleChoix.js : même clé, même liste)
    var st = lire('vrm_style');
    if (['graphite', 'ardoise', 'pierre', 'encre', 'papier', 'verre', 'nuit', 'menthe', 'studio', 'arcade', 'monochrome', 'c3doux'].indexOf(st) >= 0) document.documentElement.setAttribute('data-style', st);
  } catch (e) { document.documentElement.setAttribute('data-theme', 'dark'); }   // (25 nov.) le défaut est sombre
  // (31 déc., écran blanc) Le fond d'avant les scripts (index.html) s'efface : `data-vrm-boot` prend la suite, au bon thème. À part : rien d'autre ne doit en dépendre.
  try { document.documentElement.removeAttribute('data-vrm-avant'); } catch (e) {}
  // (1er déc., chargement sans écran vide — Julien : « jamais d'écran blanc ni de Chargement… nu ») UNE SESSION est sur
  // l'appareil et la page est l'app : l'écran de démarrage peint la FORME de la coque (index.html `.vrm-boot-sq`) au lieu du
  // logo seul. La forme suit l'écran du lien (`?tab=`) : Aujourd'hui, Argent, ou une liste ; un autre lien (connexion,
  // e-mail, Discord, impression…) ou une autre page ⇒ rien n'est posé (le logo, comme avant). Ne lit QUE la présence de la
  // session (jamais son contenu) ; la coque montée prend la place (src/demarrage.js).
  try {
    var ls = window.localStorage;
    var session = !!(ls && (ls.getItem('vrm_session') || ls.getItem('vrm_acces_direct') === '1'));
    var chemin = location.pathname || '/';
    var q = new URLSearchParams(location.search || '');
    var t = q.get('tab') || '';
    // (1er janv. 2027) Deux anciens noms d'écran ouvrent Annonces et le Stock (src/App.jsx `ongletLienSimple`) : leur forme d'attente aussi.
    if (t === 'paires') t = 'annonces'; else if (t === 'inventory') t = 'garage';
    // (26 déc., chargement à sa place — Julien : « les boutons ont une place précise ») SANS LIEN, l'app rouvre l'écran de la dernière
    // fois (moins de 12 h : src/repriseSynchro.js `ecranAOuvrir`, le plus frais de l'appareil et du compte) : la forme d'attente est la
    // sienne, plus celle d'Aujourd'hui remplacée d'un bloc. Seulement les écrans qui ont leur forme ; rien de sûr ⇒ Aujourd'hui.
    var sub = '', colis = '';
    if (!t && !(location.search || '')) {
      try {
        var ow = ls.getItem('vrm_local_owner') || '', maint = Date.now(), cand = [];
        try { ow = JSON.parse(ow); } catch (e1) {}
        var loc = ow ? lire('vrm_parcours:' + encodeURIComponent(ow) + ':reprise') : null, car = ow ? lire('vrm_reprise_ecrans') : null;
        if (loc && loc.owner === ow && loc.valeur) cand.push({ tab: loc.valeur.tab, sub: loc.valeur.sub, vue: loc.valeur.vue, at: loc.at });
        if (car && (!car.owner || car.owner === ow) && car.ecran) cand.push(car.ecran);
        cand = cand.filter(function (c) { return typeof c.tab === 'string' && c.at > 0 && c.at <= maint && maint - c.at < 12 * 3600000; }).sort(function (a, b) { return b.at - a.at; });
        // (1er janv.) Les commandes d'eBay (`vue` = le site, `sub` = ses ventes) sont la liste de Ventes : sa forme, plus celle d'Aujourd'hui.
        if (cand[0] && (!cand[0].vue || (cand[0].vue === 'ebay' && cand[0].tab === 'ventes' && cand[0].sub === 'ebay.ventes')) && /^(annonces|ventes|achats|messages|garage|emails|compta)$/.test(cand[0].tab)) { t = cand[0].tab; sub = typeof cand[0].sub === 'string' && /^[a-z_]{2,20}(\.[a-z_]{2,20})?$/.test(cand[0].sub) ? cand[0].sub : ''; colis = loc && loc.owner === ow && loc.valeur && /^(envoyer|envoyes|toutes|annulees)$/.test(loc.valeur.colis || '') ? loc.valeur.colis : ''; }
      } catch (e2) {}
    }
    var autresLiens = /[?&](connexion|inscription|code|error|error_description|type|lier-extension|confirmer-adresse|parrain|film|exemple|print|achat|ebay|discord)(=|&|$)/.test(location.search || '');
    var forme = !t || t === 'journee' ? 'journee' : t === 'compta' ? 'compta' : /^(annonces|ventes|achats|messages|favoris|garage|emails)$/.test(t) ? 'liste' : '';
    if (session && forme && !autresLiens && (chemin === '/' || chemin === '/index.html')) document.documentElement.setAttribute('data-vrm-boot-forme', forme);
    // (17 déc., squelette-entete) L'écran du lien, AVANT le premier dessin : la forme d'attente réserve la place de son vrai titre
    // (index.html), que public/demarrage-titres.js écrit ensuite — rien ne bouge quand il arrive (CLS 0).
    if (session && forme && !autresLiens && (chemin === '/' || chemin === '/index.html')) document.documentElement.setAttribute('data-vrm-boot-ecran', t || 'journee');
    if (session && forme && sub && !autresLiens) document.documentElement.setAttribute('data-vrm-boot-sub', sub);
    // (27 déc.) La liste de Ventes reprise (« Toutes », « En route ») : la forme d'attente allume le même onglet que l'écran.
    if (session && t === 'ventes' && colis && !autresLiens) document.documentElement.setAttribute('data-vrm-boot-colis', colis);
    if (session && forme === 'liste' && /^(ventes|achats|annonces)$/.test(t)) document.documentElement.setAttribute('data-vrm-boot-tab', t);   // (10 déc.) leur forme v4
    // (10 déc., chargement-rapide) Aujourd'hui réserve la rangée « Retirée partout » quand une liste est rangée sur l'appareil
    // (src/ecrans/Comptabilite.jsx `CarteRetraits`) : la forme d'attente la réserve aussi (index.html `.bs-v4-retraits`).
    try { var lr = JSON.parse(localStorage.getItem('vrm_retirer_partout') || 'null'); if (forme === 'journee' && lr && ((lr.items && lr.items.length) || (lr.pasSurs && lr.pasSurs.length))) document.documentElement.setAttribute('data-vrm-boot-retraits', ''); } catch (e) {}
  } catch (e) {}
  // « Recharger » de l'écran de démarrage (au-delà de 8 s) : avant tout JavaScript de l'app (c'est quand
  // elle ne vient pas qu'on le touche). Il OUBLIE la coquille gardée par le service worker (la page `/`,
  // jamais les fichiers ni les réserves du hors ligne) puis relit : une coquille d'une ancienne version
  // ne peut pas le ramener sur elle-même. Même règle que src/chargementSur.js (`oublierCoquille`).
  try {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('[data-vrm-boot-recharger]') : null;
      if (!a) return;
      e.preventDefault();
      var relire = function () { try { location.reload(); } catch (x) { location.href = '/'; } };
      try {
        if (!window.caches || navigator.onLine === false) return relire();
        var fini = false, fin = function () { if (!fini) { fini = true; relire(); } };
        setTimeout(fin, 1500);
        caches.keys().then(function (ks) {
          return Promise.all(ks.filter(function (k) { return /^vrm-shell/.test(k); }).map(function (k) {
            return caches.open(k).then(function (c) { return Promise.all([c.delete('/'), c.delete('/index.html')]); });
          }));
        }).then(fin, fin);
      } catch (x) { relire(); }
    });
  } catch (e) {}
})();
