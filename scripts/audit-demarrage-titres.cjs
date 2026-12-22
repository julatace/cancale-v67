// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « CE QUI EST LÀ D'OFFICE » DANS LA FORME D'ATTENTE (17 déc. — Julien : « Pourquoi tu mets pas les choses qui
//  sont là d'office ? »). Récit : docs/passation/2026-12-17-squelette-entete.md.
//
//    node scripts/audit-demarrage-titres.cjs            vérifie (rouge si public/demarrage-titres.js n'est pas à jour)
//    node scripts/audit-demarrage-titres.cjs --ecrire   refabrique public/demarrage-titres.js
//
//  public/demarrage-titres.js est FABRIQUÉ ici (jamais modifié à la main) : la table des textes vient des dictionnaires
//  de l'app (src/i18n/langues/<l>.js + <l>-accueil.js, les MÊMES clés que la tête de l'écran et la barre d'onglets).
//  Il tourne juste après la forme d'attente d'index.html (avant le premier dessin) et y écrit ce qui ne dépend d'aucune
//  donnée : le vrai titre de l'écran du lien, ses ronds (retour, chercher, menu…), et la barre d'onglets du téléphone
//  (icônes + libellés) quand elle est SÛRE (rien de choisi, aucun compte eBay gardé sur l'appareil). Ce qui dépend des
//  données reste gris : les lignes, les chiffres, les pastilles.
//
//  Contrôles (exécutés, aucun libellé jugé) :
//   E1 · le fichier servi est celui que fabriquent les dictionnaires d'aujourd'hui (une clé changée ⇒ rouge) ;
//   E2 · chaque texte de la table existe dans les 5 langues (aucun repli inventé) ;
//   E3 · exécuté (bac à sable) : ?tab=ventes, session, français ⇒ titre « Ventes », 3 ronds, barre réelle, Ventes allumé ;
//   E4 · sans forme posée (pas de session, autre lien) ⇒ rien n'est écrit ;
//   E5 · langue choisie (`vrm_langue` = "de") ⇒ le titre allemand ; langue notée (`vrm_langue_detectee`) ⇒ la sienne ;
//   E6 · une barre CHOISIE (`vrm_onglets_barre`) ou un compte eBay gardé (`vrm_barre_ebay:*` = 1) ⇒ la barre reste grise ;
//   E7 · un écran inconnu (?tab=settings : pas de forme) ⇒ rien ; ?tab=messages ⇒ le titre sous la barre (forme « d ») ;
//   E8 · index.html charge le script dans <head> (après le thème) ; il pose la forme dès que l'analyseur l'a écrite (observateur,
//        avant toute peinture : une page peinte à moitié n'a jamais la forme sans son titre) ; il ne lit jamais la session ;
//   E9 · les noms des onglets d'état (Ventes, Achats, Annonces) sont écrits dans la langue de l'app, au téléphone seulement ;
//   E10 · SA barre notée sur l'appareil (src/barreDessin.js) est redessinée dès la première image ; tracés en liste blanche.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const SORTIE = path.join(R, 'public', 'demarrage-titres.js');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Les écrans qu'une forme d'attente couvre (public/demarrage-theme.js `forme`). Mesures : la tête au repos, vrai design,
// 390 et 1512, sombre (scripts/bancs/ouverture-apres-mise-en-ligne.cjs T1 le revérifie à chaque passage).
//   k : la clé du titre (App.jsx : la tête v3 dit `nav.journee.court` pour Aujourd'hui, `nav.compta` pour Argent, sinon
//       `titreEcran`) ; d : le titre est SOUS la barre (`titreDessous`), à cette hauteur ; b : les ronds de droite, de
//       gauche à droite (`plus` = le « ⋯ » de la coque, `data-n-coque-plus`, dessiné à 34 px ; `grille` = le Menu des onglets) ; o : à l'ordinateur, le haut du texte du
//       titre et sa colonne (largeur max c, centrée dans la coque ; p retrait, d/e décalage de la page — Aujourd'hui) ;
//       mesuré à 1100, 1280 et 1512. E-mails : son titre porte sa phrase d'aide (une donnée de mise en page à part), non posé.
const ECRANS = {
  journee: { k: 'nav.journee.court', b: ['scan', 'message', 'grille'], o: { y: 35.5, c: 1180, p: 40, d: -16, e: 32 } },
  ventes: { k: 'nav.ventes', b: ['loupe', 'plus', 'grille'], o: { y: 28, c: 1180 } },
  achats: { k: 'nav.achats', b: ['scan', 'plus', 'grille'], o: { y: 23.5, c: 880 } },
  annonces: { k: 'nav.annonces', b: ['filtre', 'plus', 'grille'], o: { y: 28, c: 1180 } },
  compta: { k: 'nav.compta', b: ['plus', 'grille'], o: { y: 27.5, c: 880 } },
  messages: { k: 'nav.messages', d: 70, b: ['loupe', 'points'], o: { y: 28, c: 1180 } },
  favoris: { k: 'menu.favorisCourt', d: 70, b: ['points'], o: { y: 28, c: 1180 } },
  emails: { k: 'nav.emails', d: 70, b: ['points'], o: null },
  garage: { k: 'nav.garage', d: 68, b: ['loupe', 'plus'], o: { y: 28, c: 880 } },
};
// La barre d'onglets d'aujourd'hui (src/ongletsChoix.js ONGLETS_DEFAUT) : clé du libellé, icône (App.jsx ICON_PATHS).
const BARRE = [
  { id: 'journee', k: 'nav.journee.court', i: 'soleilLevant' },
  { id: 'annonces', k: 'nav.annonces', i: 'box' },
  { id: 'ventes', k: 'nav.ventes', i: 'bag' },
  { id: 'achats', k: 'nav.achats', i: 'cart' },
  { id: 'compta', k: 'nav.compta', i: 'euro' },
];
// Les traceIcones : ceux de la tête v3 (src/natif/v3.jsx TRACES_V3, trait 1,7) et de la barre (App.jsx ICON_PATHS, trait 1,5).
const TRACES = {
  retour: '<path d="M15 5l-7 7 7 7"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  points: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M12 9v6M16 9v6"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  filtre: '<path d="M4 7h16M7 12h10M10 17h4"/>',   // le rond « Filtres » d'Annonces (App.jsx, `data-ad-v4-rond-filtres`)
  grille: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  soleilLevant: '<path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
  box: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  euro: '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
};
// La condition « ordinateur » de la coque (index.html, src/natif/natif.css).
const ORDI = '(min-width: 1024px), (min-width: 768px) and (hover: hover) and (pointer: fine), (min-width: 744px) and (min-height: 600px) and (hover: none), (min-width: 744px) and (min-height: 600px) and (pointer: coarse), (min-width: 744px) and (min-height: 600px) and (pointer: none)';

async function dictionnaires() {
  const out = {};
  for (const l of LANGUES) {
    const a = (await import(path.join(R, 'src/i18n/langues', l + '-accueil.js'))).default;
    const b = (await import(path.join(R, 'src/i18n/langues', l + '.js'))).default;
    out[l] = { ...a, ...b };
  }
  return out;
}

// (17 déc., squelette-a-sa-place) Les noms des onglets d'état, écrits dans la forme d'attente (index.html `data-bs-texte`) : les
// MÊMES clés que l'écran (Ventes.jsx `CASES_V`, AchatsV3.jsx `LIB`, Annonces.jsx `optionsV4`) — leurs nombres restent gris.
const ONGLETS_ETAT = ['vq.cours', 'vq.terminees', 'vq.annulees', 'vq.retours', 'a3.cours', 'a3.finalises', 'a3.annules', 'a3.retoursCourt', 'egalite.etat.enligne', 'v4a.brouillons', 'v4a.toutes', 'fsc.toutesCourt'];
function cles() { return [...new Set([...Object.values(ECRANS).map((e) => e.k), ...BARRE.map((x) => x.k), ...ONGLETS_ETAT])].sort(); }

// La partie EXÉCUTÉE (copiée telle quelle dans le fichier servi) : aucune dépendance, ES5, rien d'écrit dans le stockage.
function corps() {
  /* global TEXTES, ECRANS, BARRE, TRACES, ORDI, ONGLETS_ETAT */
  var h = document.documentElement;
  if (!h.hasAttribute('data-vrm-boot-forme')) return;
  var sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
  if (!sq) return;
  var q; try { q = new URLSearchParams(location.search || ''); } catch (e) { return; }
  var tab = q.get('tab') || 'journee';
  var E = ECRANS[tab]; if (!E) return;
  var ls = null; try { ls = window.localStorage; } catch (e) { ls = null; }
  var lire = function (k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  var ok = { fr: 1, en: 1, es: 1, it: 1, de: 1 };
  // La langue (src/i18n/index.js `langueDepart`, sans jamais rien écrire) : choisie, puis notée, puis celle du navigateur.
  var L = (function () {
    var v = lire('vrm_langue'); if (v != null) { try { v = JSON.parse(v); } catch (e) {} if (ok[v] === 1) return v; }
    try { var d = JSON.parse(lire('vrm_langue_detectee') || 'null'); if (d && ok[d.l] === 1) return d.l; } catch (e) {}
    try { var n = [].concat(navigator.languages || [], navigator.language || []); for (var i = 0; i < n.length; i++) { var x = String(n[i] || '').toLowerCase().split(/[-_]/)[0]; if (ok[x] === 1) return x; } } catch (e) {}
    return 'fr';
  })();
  var D = TEXTES[L] || TEXTES.fr;
  // Les noms des onglets d'état, aussi pour la forme d'attente de l'APP (src/Squelette.jsx) : le dictionnaire de l'app arrive
  // après elle (src/i18n/index.js, `fr.js` avec l'app) — elle les prend ici, dans la même langue.
  try { var et0 = {}; for (var t0 = 0; t0 < ONGLETS_ETAT.length; t0++) et0[ONGLETS_ETAT[t0]] = D[ONGLETS_ETAT[t0]] || TEXTES.fr[ONGLETS_ETAT[t0]]; window.__vrmTextesEtats = et0; } catch (e) {}
  var mm = function (m) { try { return !!(window.matchMedia && window.matchMedia(m).matches); } catch (e) { return false; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var tete = document.createElement('div');
  tete.className = 'bs-entete';
  var titre = document.createElement('span');
  titre.className = 'bs-t';
  titre.textContent = D[E.k] || TEXTES.fr[E.k];
  if (mm('(max-width: 759px)')) {
    // Les noms des onglets d'état (Ventes, Achats, Annonces) : leur texte, dans la langue de l'app.
    var et = sq.querySelectorAll('[data-bs-texte]');
    for (var t = 0; t < et.length; t++) { var kt = et[t].getAttribute('data-bs-texte'); et[t].textContent = D[kt] || TEXTES.fr[kt] || ''; }
    // La rangée reste invisible tant que ses noms ne sont pas écrits (une image peinte avant ce script les montrerait vides, plus
    // étroites) : elle apparaît d'un coup, à sa largeur.
    if (et.length) h.setAttribute('data-vrm-boot-etats', '');
    // (21 déc., niveau Revolut) Ventes : la puce des sites « Tous ⌄ » en tête des statuts, même règle que l'écran (plusieurs comptes
    // liés sur cet appareil, ou pas encore su ⇒ elle est là ; src/natif/FiltrePlateformes.jsx `fusion`).
    try { var cl = JSON.parse(localStorage.getItem('vrm_comptes_lies') || 'null'); if (!(cl && cl.uids && cl.uids.length !== undefined) || cl.uids.length > 1) h.setAttribute('data-vrm-boot-tous', ''); } catch (e) { h.setAttribute('data-vrm-boot-tous', ''); }
    var html = '';
    var rond = function (pos, nom) { return '<span class="bs-rond" style="' + pos + '">' + (nom === 'plus' ? svg('points', 34, 1.5) : svg(nom, nom === 'retour' ? 15 : 18, 1.5)) + '</span>'; };
    if (E.d) html += rond('left:19px', 'retour');
    for (var j = 0; j < E.b.length; j++) html += rond('right:' + (19 + 48 * (E.b.length - 1 - j)) + 'px', E.b[j]);
    tete.innerHTML = html;
    titre.style.top = (E.d ? E.d : 21) + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', E.d ? 'd' : 'o');
    // La barre d'onglets : SÛRE seulement sans choix posé (ou le choix = la barre d'aujourd'hui) et sans compte eBay
    // gardé sur l'appareil (src/ongletsChoix.js `barreDe`, App.jsx `useEbayRelieBarre`). Sinon : grise (« pas su »).
    var sure = true;
    try {
      var c = lire('vrm_onglets_barre');
      if (c) { var o = JSON.parse(c); var l = o && Array.isArray(o.barre) ? o.barre : null; if (l && l.length) { var connus = ['journee', 'paires', 'ventes', 'achats', 'compta', 'garage', 'messages', 'emails', 'ebay', 'leboncoin', 'vestiaire', 'vinted', 'communaute', 'extension', 'adistance'], vus = []; for (var a = 0; a < l.length; a++) { var id = String(l[a] || ''); if (connus.indexOf(id) >= 0 && vus.indexOf(id) < 0) vus.push(id); } if (vus.length && vus.join() !== 'journee,paires,ventes,achats,compta') sure = false; } }
      for (var b = 0; ls && sure && b < ls.length; b++) { var k = ls.key(b); if (k && k.indexOf('vrm_barre_ebay:') === 0 && ls.getItem(k) === '1') sure = false; }
    } catch (e) { sure = false; }
    var cases = sq.querySelectorAll('.bs-onglets > span');
    // SA barre telle que l'app l'a dessinée la dernière fois sur cet appareil (src/barreDessin.js, `vrm_barre_dessin`) : la même
    // langue, de 2 à 6 onglets, chaque libellé un texte ; le traceIcone de chaque icône relu par une liste blanche (balises et
    // attributs de dessin, valeurs sans guillemet ni parenthèse ni deux-points), jamais injecté tel quel — sinon l'icône reste grise.
    var vue = null;
    try { var dv = JSON.parse(lire('vrm_barre_dessin') || 'null'); if (dv && dv.v === 1 && dv.L === L && Array.isArray(dv.cases) && dv.cases.length >= 2 && dv.cases.length <= 6) { vue = dv.cases; for (var q0 = 0; q0 < vue.length; q0++) { var c0 = vue[q0]; if (!c0 || typeof c0.l !== 'string' || !c0.l || c0.l.length > 40) { vue = null; break; } } } } catch (e) { vue = null; }
    var sur = function (v) { return typeof v === 'string' && v.length <= 2000 && /^[-#0-9a-zA-Z .,%]*$/.test(v); };
    var traceIcone = function (c) {
      var ATT = { viewBox: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1 };
      var BAL = { path: 1, circle: 1, rect: 1, line: 1, polyline: 1, polygon: 1, ellipse: 1, g: 1 };
      var ATB = { d: 1, cx: 1, cy: 1, r: 1, rx: 1, ry: 1, x: 1, y: 1, x1: 1, y1: 1, x2: 1, y2: 1, width: 1, height: 1, points: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1, opacity: 1, 'fill-opacity': 1 };
      var src = typeof c.s === 'string' && c.s.length <= 6000 ? c.s : null; if (src == null) return null;
      var tete = '<svg width="23" height="23" aria-hidden="true"';
      var a = c.a && typeof c.a === 'object' ? c.a : {};
      for (var ka in a) { if (Object.prototype.hasOwnProperty.call(a, ka)) { if (ATT[ka] !== 1 || !sur(a[ka])) return null; tete += ' ' + ka + '="' + a[ka] + '"'; } }
      var re = /<(\/?)([a-z]+)((?:\s+[a-zA-Z-]+="[^"]*")*)\s*(\/?)>/g, m, fin = 0, out = '';
      while ((m = re.exec(src))) {
        if (/\S/.test(src.slice(fin, m.index))) return null;
        fin = re.lastIndex;
        if (BAL[m[2]] !== 1) return null;
        if (m[1]) { out += '</' + m[2] + '>'; continue; }
        var ar = /\s+([a-zA-Z-]+)="([^"]*)"/g, n2, attrs = '';
        while ((n2 = ar.exec(m[3]))) { if (ATB[n2[1]] !== 1 || !sur(n2[2])) return null; attrs += ' ' + n2[1] + '="' + n2[2] + '"'; }
        out += '<' + m[2] + attrs + (m[4] ? '/>' : '>');
      }
      if (/\S/.test(src.slice(fin))) return null;
      return tete + '>' + out + '</svg>';
    };
    if (vue) {
      var barre = sq.querySelector('.bs-onglets');
      if (barre && cases.length !== vue.length) {
        for (var r0 = cases.length - 1; r0 >= vue.length; r0--) barre.removeChild(cases[r0]);
        for (var r1 = cases.length; r1 < vue.length; r1++) barre.appendChild(document.createElement('span'));
        barre.style.gridTemplateColumns = 'repeat(' + vue.length + ',1fr)';
        cases = sq.querySelectorAll('.bs-onglets > span');
      }
      if (cases.length === vue.length) {
        for (var v1 = 0; v1 < vue.length; v1++) {
          var dessin = traceIcone(vue[v1]);
          cases[v1].innerHTML = (dessin || '<i></i>') + '<em></em>';
          cases[v1].lastChild.textContent = vue[v1].l;
          if (vue[v1].t && vue[v1].t === tab) cases[v1].setAttribute('data-bs-actif', '');
        }
        h.setAttribute('data-vrm-boot-barre', 'vue');
        sure = false;
      }
    }
    if (sure && cases.length === BARRE.length) {
      for (var m = 0; m < BARRE.length; m++) {
        cases[m].innerHTML = svg(BARRE[m].i, 23, 1.5) + '<em></em>';
        cases[m].lastChild.textContent = D[BARRE[m].k] || TEXTES.fr[BARRE[m].k];
        if (BARRE[m].id === (tab === 'favoris' ? '' : tab)) cases[m].setAttribute('data-bs-actif', '');
      }
      h.setAttribute('data-vrm-boot-barre', '');
    }
  } else if (E.o && mm(ORDI)) {
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    // La colonne de l'écran (barre latérale 240, marges 32 / 28 de la coque) : centrée à sa largeur c, puis son retrait.
    var x = 272 + (E.o.d || 0) + Math.max(0, (vw - 300 + (E.o.e || 0) - E.o.c) / 2) + (E.o.p || 0);
    titre.style.left = x + 'px';
    titre.style.top = E.o.y + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', 'ordi');
  }
}

function fabriquer(D) {
  const textes = {};
  for (const l of LANGUES) { textes[l] = {}; for (const k of cles()) textes[l][k] = D[l][k]; }
  const src = corps.toString().replace(/^function corps\(\) \{\n/, '').replace(/\n\}$/, '').replace(/^ {2}\/\* global[^\n]*\n/, '');
  return `// public/demarrage-titres.js — FABRIQUÉ par scripts/audit-demarrage-titres.cjs --ecrire : NE PAS MODIFIER À LA MAIN.
// (17 déc., Julien : « Pourquoi tu mets pas les choses qui sont là d'office ? ») La forme d'attente (index.html \`.vrm-boot-sq\`)
// reçoit, avant le premier dessin, le VRAI titre de l'écran du lien, ses ronds et la barre d'onglets du téléphone (quand elle
// est sûre). Les textes viennent des dictionnaires de l'app (mêmes clés que la tête et la barre). Rien n'est lu de la session.
(function () {
  var TEXTES = ${JSON.stringify(textes)};
  var ECRANS = ${JSON.stringify(ECRANS)};
  var BARRE = ${JSON.stringify(BARRE)};
  var TRACES = ${JSON.stringify(TRACES)};
  var ORDI = ${JSON.stringify(ORDI)};
  var ONGLETS_ETAT = ${JSON.stringify(ONGLETS_ETAT)};
  var poser = function () {
${src}
  };
  // Chargé dans <head> : la forme d'attente n'existe pas encore. Une page dont l'analyse s'arrête (script à télécharger, réseau
  // lent) peut être PEINTE à moitié : la forme est posée dès que l'analyseur l'a écrite (sa dernière pièce, la barre du bas),
  // par un observateur dont l'appel passe avant toute peinture — jamais une forme grise sans son titre à l'écran.
  // Une forme encore à moitié écrite par l'analyseur reste invisible (index.html : « data-vrm-boot-attend » sans « -pose ») : elle
  // apparaît d'un coup, entière, son titre posé. Script absent ou en erreur ⇒ l'attribut n'est jamais posé, ou « -pose » l'est.
  var h0 = document.documentElement, fait = false;
  var essai = function (fin) {
    if (fait) return true;
    if (!fin && !document.querySelector('#vrm-demarrage .bs-onglets')) return false;
    fait = true;
    try { poser(); } catch (e) { /* la forme grise reste : jamais une erreur au démarrage */ }
    try { h0.setAttribute('data-vrm-boot-pose', ''); } catch (e) {}
    return true;
  };
  if (!essai(false)) {
    if (window.MutationObserver && h0.hasAttribute('data-vrm-boot-forme')) {
      try { h0.setAttribute('data-vrm-boot-attend', ''); } catch (e) {}
      var mo = new window.MutationObserver(function () { if (essai(false)) mo.disconnect(); });
      mo.observe(h0, { childList: true, subtree: true });
    }
    document.addEventListener('DOMContentLoaded', function () { essai(true); if (mo) mo.disconnect(); });
  }
})();
`;
}

// ── Bac à sable : un faux document qui suffit au script ──
function executer(code, { ls = {}, search = '', forme = 'liste', largeur = 390, nav = ['fr-FR'], tard = false } = {}) {
  const attrs = forme ? { 'data-vrm-boot-forme': forme } : {};
  const fait = (tag) => ({ tag, style: {}, attrs: {}, enfants: [], className: '', _html: '', textContent: '', setAttribute(k, v) { this.attrs[k] = String(v); }, appendChild(e) { this.enfants.push(e); return e; }, get lastChild() { return this._dernier; }, set innerHTML(v) { this._html = v; this._dernier = { textContent: '' }; }, get innerHTML() { return this._html; } });
  let cases = [0, 1, 2, 3, 4].map(() => fait('span'));
  const barre = { style: {}, removeChild: (e) => { cases = cases.filter((c) => c !== e); }, appendChild: (e) => { cases.push(e); return e; } };
  const textes = ['vq.cours', 'vq.terminees', 'a3.retoursCourt', 'v4a.brouillons'].map((k) => { const e = fait('em'); e.cle = k; e.getAttribute = () => k; return e; });
  const sq = fait('div'); sq.querySelectorAll = (s) => (s === '.bs-onglets > span' ? cases : s === '[data-bs-texte]' ? textes : []);
  sq.querySelector = (s) => (s === '.bs-onglets' ? barre : null);
  const store = { ...ls };
  const stockage = { getItem: (k) => (k in store ? store[k] : null), key: (i) => Object.keys(store)[i] || null, get length() { return Object.keys(store).length; } };
  const doc = {
    documentElement: { hasAttribute: (k) => k in attrs, setAttribute: (k, v) => { attrs[k] = String(v); }, clientWidth: largeur },
    querySelector: (s) => (!ecrite ? null : s === '#vrm-demarrage .vrm-boot-sq' ? sq : s === '#vrm-demarrage .bs-onglets' ? {} : null),
    createElement: fait,
    addEventListener: () => {},
  };
  // `tard` : le script part avant que l'analyseur ait écrit la forme (il est dans <head>) ; l'observateur la pose ensuite.
  let ecrite = !tard; const obs = [];
  const win = { localStorage: stockage, innerWidth: largeur, matchMedia: (m) => ({ matches: m === '(max-width: 759px)' ? largeur < 760 : largeur >= 1024 }),
    MutationObserver: function (f) { this.observe = () => obs.push(f); this.disconnect = () => { obs.length = 0; }; } };
  vm.runInNewContext(code, { window: win, document: doc, location: { search }, navigator: { languages: nav, language: nav[0] }, URLSearchParams, JSON, String, Math, Array });
  const avantForme = sq.enfants.length; const attendAvant = 'data-vrm-boot-attend' in attrs && !('data-vrm-boot-pose' in attrs);
  if (tard) { ecrite = true; for (const f of obs.slice()) f([]); }
  const tete = sq.enfants[0] || null;
  const titre = tete ? tete.enfants.find((e) => e.className === 'bs-t') : null;
  const etats = textes.map((e) => e.textContent);
  const pourApp = win.__vrmTextesEtats || null;
  return { attendAvant, avantForme, pourApp, etats, attrs, tete, titre: titre ? titre.textContent : null, top: titre ? titre.style.top : null, left: titre ? titre.style.left : null, ronds: tete ? (tete._html.match(/class="bs-rond"/g) || []).length : 0, cases: cases.map((c) => ({ txt: c._dernier ? c._dernier.textContent : '', html: c._html, actif: 'data-bs-actif' in c.attrs })), colonnes: barre.style.gridTemplateColumns || '' };
}

(async () => {
  const D = await dictionnaires();
  const attendu = fabriquer(D);
  if (process.argv.includes('--ecrire')) { fs.writeFileSync(SORTIE, attendu); console.log('écrit', path.relative(R, SORTIE), attendu.length, 'octets'); return; }
  let rouges = 0, verts = 0;
  const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };
  const servi = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, 'utf8') : '';
  dit(servi === attendu, 'E1 public/demarrage-titres.js est celui des dictionnaires d’aujourd’hui (sinon : --ecrire)');
  const manque = []; for (const l of LANGUES) for (const k of cles()) if (typeof D[l][k] !== 'string' || !D[l][k].trim()) manque.push(l + ':' + k);
  dit(!manque.length, 'E2 chaque texte existe dans les 5 langues', manque);
  const code = servi || attendu;
  const session = { vrm_session: '{"x":1}' };
  const v = executer(code, { ls: session, search: '?tab=ventes' });
  dit(v.titre === D.fr['nav.ventes'] && v.ronds === 3 && v.attrs['data-vrm-boot-entete'] === 'o' && 'data-vrm-boot-barre' in v.attrs && v.cases.map((c) => c.txt).join() === BARRE.map((x) => D.fr[x.k]).join() && v.cases.findIndex((c) => c.actif) === 2,
    'E3 ?tab=ventes ⇒ « Ventes », 3 ronds, la barre réelle, Ventes allumé', v);
  const rien = executer(code, { ls: session, search: '?tab=ventes', forme: null });
  dit(!rien.tete && !('data-vrm-boot-entete' in rien.attrs), 'E4 sans forme posée ⇒ rien n’est écrit', rien.attrs);
  const de = executer(code, { ls: { ...session, vrm_langue: '"de"' }, search: '?tab=ventes' });
  const it = executer(code, { ls: { ...session, vrm_langue_detectee: '{"l":"it"}' }, search: '?tab=achats', nav: ['en-US'] });
  dit(de.titre === D.de['nav.ventes'] && it.titre === D.it['nav.achats'], 'E5 la langue choisie, puis notée', { de: de.titre, it: it.titre });
  const choisie = executer(code, { ls: { ...session, vrm_onglets_barre: JSON.stringify({ v: 1, barre: ['journee', 'messages', 'ventes'] }) }, search: '?tab=ventes' });
  const ebay = executer(code, { ls: { ...session, 'vrm_barre_ebay:abc': '1' }, search: '?tab=ventes' });
  const meme = executer(code, { ls: { ...session, vrm_onglets_barre: JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'achats', 'compta'] }) }, search: '?tab=ventes' });
  dit(!('data-vrm-boot-barre' in choisie.attrs) && !('data-vrm-boot-barre' in ebay.attrs) && 'data-vrm-boot-barre' in meme.attrs && choisie.titre === D.fr['nav.ventes'],
    'E6 une barre choisie ou un compte eBay gardé ⇒ la barre reste grise (le titre, lui, s’écrit)', { choisie: choisie.attrs, ebay: ebay.attrs });
  const reg = executer(code, { ls: session, search: '?tab=settings' });
  const msg = executer(code, { ls: session, search: '?tab=messages' });
  dit(!reg.tete && msg.titre === D.fr['nav.messages'] && msg.attrs['data-vrm-boot-entete'] === 'd' && msg.top === '70px' && msg.ronds === 3 && !msg.cases.some((c) => c.actif),
    'E7 écran sans forme ⇒ rien ; Messages ⇒ le titre sous la barre, retour + 2 ronds, aucun onglet allumé', { reg: !!reg.tete, msg });
  const ordi = executer(code, { ls: session, search: '?tab=achats', largeur: 1512 });
  const places = [['achats', 1280, '322px'], ['journee', 1512, '328px'], ['journee', 1100, '296px'], ['ventes', 1512, '288px'], ['messages', 1280, '272px'], ['garage', 1100, '272px']].map(([t, w, x]) => { const r = executer(code, { ls: session, search: '?tab=' + t, largeur: w }); return { t, w, x, vu: r.left }; }).filter((r) => r.vu !== r.x);
  const mail = executer(code, { ls: session, search: '?tab=emails', largeur: 1512 });
  dit(ordi.titre === D.fr['nav.achats'] && ordi.left === '438px' && ordi.top === '23.5px' && !('data-vrm-boot-barre' in ordi.attrs) && !places.length && !mail.tete,
    'E7b ordinateur ⇒ le titre à sa place mesurée (1100, 1280, 1512) ; E-mails non posé', { ordi, places, mail: !!mail.tete });
  const attenduEt = (L) => ['vq.cours', 'vq.terminees', 'a3.retoursCourt', 'v4a.brouillons'].map((k) => D[L][k]).join('|');
  dit('data-vrm-boot-etats' in v.attrs && !('data-vrm-boot-etats' in ordi.attrs) && v.etats.join('|') === attenduEt('fr') && de.etats.join('|') === attenduEt('de') && !ordi.etats.some(Boolean) && de.pourApp && de.pourApp['vq.cours'] === D.de['vq.cours'] && Object.keys(de.pourApp).length === 12,   // (21 déc.) + « Tous » (puce des sites de Ventes)
    'E9 les noms des onglets d’état sont écrits dans la langue de l’app (téléphone) ; leurs nombres restent gris', { fr: v.etats, de: de.etats });
  // E10 · SA barre dessinée la dernière fois (src/barreDessin.js `vrm_barre_dessin`) : redessinée dès la première image ; une icône
  //       hors liste blanche reste grise (son libellé écrit) ; une autre langue ou rien de noté ⇒ la règle d'avant.
  const icone = (d) => ({ a: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' }, s: '<path d="' + d + '"></path><circle cx="8" cy="21" r="1"></circle>' });
  const julien = { v: 1, L: 'fr', cases: [
    { l: 'Aujourd’hui', t: 'journee', ...icone('M12 2v8') }, { l: 'Annonces', t: 'annonces', ...icone('M3 6h18') }, { l: 'Ventes', t: 'ventes', ...icone('M6 2 3 6v14') },
    { l: 'Vinted', t: 'espace_vinted', a: { viewBox: '0 0 24 24' }, s: '<path d="M1 1" onload="alert(1)"></path>' }, { l: 'Plus', t: '', a: { viewBox: '0 0 24 24' }, s: '<script>alert(1)</script>' }] };
  const barreJ = JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'vinted'] });
  const vu = executer(code, { ls: { ...session, vrm_onglets_barre: barreJ, vrm_barre_dessin: JSON.stringify(julien) }, search: '?tab=ventes', tard: true });
  const sansCopie = executer(code, { ls: { ...session, vrm_onglets_barre: barreJ }, search: '?tab=ventes' });
  const autreL = executer(code, { ls: { ...session, vrm_onglets_barre: barreJ, vrm_langue: '"de"', vrm_barre_dessin: JSON.stringify(julien) }, search: '?tab=ventes' });
  const quatre = executer(code, { ls: { ...session, vrm_barre_dessin: JSON.stringify({ ...julien, cases: julien.cases.slice(0, 4) }) }, search: '?tab=annonces' });
  const toutHtml = vu.cases.map((c) => c.html).join('');
  dit(vu.attrs['data-vrm-boot-barre'] === 'vue' && vu.cases.map((c) => c.txt).join('|') === julien.cases.map((c) => c.l).join('|') && vu.cases.findIndex((c) => c.actif) === 2 && vu.cases.filter((c) => c.actif).length === 1
    && /<svg[^>]*viewBox="0 0 24 24"[^>]*><path d="M6 2 3 6v14"><\/path><circle cx="8" cy="21" r="1"><\/circle><\/svg>/.test(vu.cases[2].html)
    && !/onload|script|alert/i.test(toutHtml) && vu.cases[3].html.startsWith('<i>') && vu.cases[4].html.startsWith('<i>')
    && !('data-vrm-boot-barre' in sansCopie.attrs) && !('data-vrm-boot-barre' in autreL.attrs)
    && quatre.cases.length === 4 && quatre.colonnes === 'repeat(4,1fr)' && quatre.cases.findIndex((c) => c.actif) === 1,
    'E10 SA barre notée sur l’appareil ⇒ redessinée dès la première image (libellés, onglet allumé, tracés relus par liste blanche) ; sans copie ou autre langue ⇒ grise', { vu: vu.cases.map((c) => c.txt + (c.actif ? '*' : '')), html: toutHtml.slice(0, 300), sansCopie: sansCopie.attrs['data-vrm-boot-barre'], autreL: autreL.attrs['data-vrm-boot-barre'], quatre: { n: quatre.cases.length, col: quatre.colonnes } });
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  const iTh = html.indexOf('src="/demarrage-theme.js"'), iT = html.indexOf('src="/demarrage-titres.js"'), iBody = html.indexOf('<body'), iSq = html.indexOf('data-boot-squelette');
  const tard = executer(code, { ls: session, search: '?tab=ventes', tard: true });
  const cache = /html\[data-vrm-boot-attend\]:not\(\[data-vrm-boot-pose\]\) #vrm-demarrage \.vrm-boot-sq\s*\{\s*visibility:\s*hidden/.test(html);
  dit(iTh > 0 && iT > iTh && iT < iBody && iBody < iSq && tard.avantForme === 0 && tard.titre === D.fr['nav.ventes'] && 'data-vrm-boot-etats' in tard.attrs
    && tard.attendAvant && 'data-vrm-boot-pose' in tard.attrs && cache && !('data-vrm-boot-attend' in rien.attrs)
    && !/getItem\('vrm_session'\)\s*\)\s*\./.test(code) && !/JSON\.parse\(lire\('vrm_session'/.test(code),
    'E8 index.html charge le script dans <head>, après le thème : la forme est posée dès que l’analyseur l’écrit (jamais peinte sans son titre) ; la session n’est jamais lue', { iTh, iT, iBody, iSq, cache, tard: { avant: tard.avantForme, attend: tard.attendAvant, titre: tard.titre } });
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
