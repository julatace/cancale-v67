// (8 nov., démarrage léger) LE MORCEAU DE L'APP DEMANDÉ TOUT DE SUITE.
// Sans ce fichier, le téléphone attend que src/main.jsx soit téléchargé, compilé
// et exécuté avant de DEMANDER le morceau App (≈ 300 ms à 4G sur un iPhone moyen,
// mesuré au banc : la requête partait à 470 ms au lieu de 150 ms). Ici, dès la
// lecture d'index.html, si l'app va s'ouvrir (même règle que `versApp` de
// src/main.jsx), on pose `modulepreload` (le JS) et `preload` (sa feuille).
// Rien n'est exécuté : le navigateur télécharge seulement plus tôt ce que
// main.jsx demandera de toute façon. Un visiteur de la page d'accueil ne
// télécharge rien de plus.
// Les noms des fichiers (empreintes du build) sont posés par vite.config.js
// (`prechargerApp`) dans `data-js` / `data-css` de la balise qui charge ce fichier.
// ⚠️ Fichier à part, pas un script en ligne : la politique de sécurité du contenu
// (vercel.json) refuse tout script en ligne.
// ⚠️ La règle « l'app va s'ouvrir » est celle de src/main.jsx (`aUneSession`,
// `veutLApp`, `?film`) : les garder identiques.
try {
  var s = document.currentScript;
  var q = location.search || '', h = location.hash || '';
  var session = !!localStorage.getItem('vrm_session') || localStorage.getItem('vrm_acces_direct') === '1';
  var lien = /[?&](connexion|inscription|tab|code|error|error_description|type|lier-extension|confirmer-adresse)(=|&|$)/.test(q) || /(access_token|error|type)=/.test(h);
  var film = /[?&]film(=|&|$)/.test(q);
  if (s && !film && (session || lien)) {
    var poser = function (rel, href, as, basse) {
      if (!href) return null;
      var l = document.createElement('link');
      l.rel = rel; l.href = href;
      if (as) l.as = as;
      if (basse) { try { l.fetchPriority = 'low'; l.setAttribute('fetchpriority', 'low'); } catch (e) {} }
      // même mode que le chargeur de Vite (crossOrigin = '') : sinon le navigateur retélécharge
      l.crossOrigin = '';
      document.head.appendChild(l);
      return l;
    };
    // (5 déc., vitesse-ouverture) LES PRÉCHARGEMENTS EN BASSE PRIORITÉ ATTENDENT LE MORCEAU App. Mesuré au banc ouverture.cjs 11
    // (4G lente, à froid) : posés tout de suite, ~60 petits morceaux et Comptabilite (≈ 600 Ko) partageaient la bande avec le
    // morceau App (≈ 970 Ko) — App arrivait à 11,1 s au lieu de ~6 s, et rien ne s'affiche sans lui. « Basse priorité » ne
    // suffit pas (HTTP/1.1, ou un serveur qui ne l'honore pas). Ils partent maintenant quand les morceaux de `data-js` sont
    // arrivés (ou en échec) : les mêmes fichiers, dans le même ordre, juste après. Un navigateur sans `modulepreload` : comme avant.
    var ensuite = [];
    var lancerEnsuite = function () { var l = ensuite; ensuite = null; if (l) l.forEach(function (f) { f(); }); };
    var plusTard = function (f) { if (ensuite) ensuite.push(f); else f(); };
    var attendus = 0;
    var arrive = function () { attendus--; if (attendus <= 0) lancerEnsuite(); };
    var sait = false;
    try { var t = document.createElement('link'); sait = !!(t.relList && t.relList.supports && t.relList.supports('modulepreload')); } catch (e) { sait = false; }
    (s.getAttribute('data-js') || '').split(',').forEach(function (u) {
      var l = poser('modulepreload', u);
      if (l && sait) { attendus++; l.addEventListener('load', arrive, { once: true }); l.addEventListener('error', arrive, { once: true }); }
    });
    if (attendus <= 0) lancerEnsuite();
    (s.getAttribute('data-css') || '').split(',').forEach(function (u) { poser('preload', u, 'style'); });
    // (27 nov., budget-vitesse) Les sections de Comptabilite que montre l'écran d'ouverture (`?tab=…`, Aujourd'hui sans
    // lien) : demandées avec lui, en basse priorité (vite.config.js, `data-js-ouverture` : « ecran=/a.js,/b.js;… »).
    var ecran = (/[?&]tab=([^&#]*)/.exec(q) || [])[1] || 'journee';
    // (21 nov.) Le morceau de Comptabilite (Aujourd'hui) : demandé aussi, en BASSE priorité, après le morceau App.
    // (11 déc., demarrage-30ko) Pas pour un écran qui ne le rend pas (Stock, Argent, E-mails) — la même liste que
    // src/App.jsx `ECRANS_SANS_COMPTA`.
    var SANS_COMPTA = ['garage', 'compta', 'emails'];
    if (SANS_COMPTA.indexOf(ecran) < 0) (s.getAttribute('data-js-ensuite') || '').split(',').forEach(function (u) { plusTard(function () { poser('modulepreload', u, null, true); }); });
    // (28 nov.) les anciens noms qui ouvrent Ventes ou Achats (src/App.jsx, table des onglets déplacés : cat_bord, colis…)
    var ALIAS = { cat_bord: 'ventes', colis: 'ventes', cat_expedition: 'ventes', cat_achats: 'achats', retraits: 'achats' };
    if (ALIAS[ecran]) ecran = ALIAS[ecran];
    // (31 déc., v19) LA COPIE DE CET ÉCRAN EST ANNONCÉE (index de src/copieEcran.js, lu tel quel) : la zone des données de la forme grise se
    // tait en l'attendant (~0,3 s). Filmé : « À expédier » dessiné par la forme, puis 80 px plus à droite par la copie. La tête et la barre,
    // justes toutes les deux, restent. Pas venue au bout de 900 ms : la forme revient.
    try {
      var se = JSON.parse(localStorage.getItem('vrm_session') || 'null'), ui = se && se.user && se.user.id;
      var ix = ui && JSON.parse(localStorage.getItem('vrm_copie_index:' + ui) || 'null'), co = ix && ix.ecrans && ix.ecrans[ecran];
      var j = new Date(), jour = j.getFullYear() + '-' + ('0' + (j.getMonth() + 1)).slice(-2) + '-' + ('0' + j.getDate()).slice(-2);
      if (co && co.coque && co.jour === jour && (Math.abs((co.largeur || 0) - window.innerWidth) <= 2 || Math.abs((co.largeur || 0) - screen.width) <= 2))   // lu avant la balise `viewport` : la fenêtre peut encore se dire large de 980
        {
        var tait = document.createElement('style'); tait.textContent = '.vrm-boot-sq .bs-ecran{visibility:hidden}';
        document.head.appendChild(tait); setTimeout(function () { tait.remove(); }, 900);
      }
    } catch (e) {}
    (s.getAttribute('data-js-ouverture') || '').split(';').forEach(function (bloc) {
      var i = bloc.indexOf('=');
      if (i > 0 && bloc.slice(0, i) === ecran) bloc.slice(i + 1).split(',').forEach(function (u) { var css = /\.css$/.test(u); plusTard(function () { poser(css ? 'preload' : 'modulepreload', u, css ? 'style' : null, true); }); });   // (1er janv.) ses feuilles aussi
    });
  } else if (s && !film && !/^\/(tarifs|combien-je-declare)\/?$/.test(location.pathname || '') && !/[?&](demo-video|comptable|espace-partenaire|aidant)=/.test(q)) {
    // (24 déc., vitesse) Un visiteur (pas de session) : la page d'accueil, morceau à part depuis le 24 déc. (src/main.jsx),
    // demandée dès maintenant — comme avant, quand elle était dans le fichier d'entrée.
    (s.getAttribute('data-js-accueil') || '').split(',').forEach(function (u) {
      if (!u) return;
      var l = document.createElement('link'); var css = /\.css$/.test(u); l.rel = css ? 'preload' : 'modulepreload'; if (css) l.as = 'style'; l.href = u; l.crossOrigin = ''; document.head.appendChild(l);   // (1er janv.) ses feuilles aussi
    });
  }
} catch (e) { /* rien : main.jsx demandera le morceau comme avant */ }
