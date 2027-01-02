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
//  (icônes + libellés) quand elle est SÛRE : celle que l'app a dessinée la dernière fois, pour SES barres d'aujourd'hui
//  (`vrm_barres`). Ce qui dépend des données reste gris : les lignes, les chiffres, les pastilles.
//
//  Contrôles (exécutés, aucun libellé jugé) :
//   E1 · le fichier servi est celui que fabriquent les dictionnaires d'aujourd'hui (une clé changée ⇒ rouge) ;
//   E2 · chaque texte de la table existe dans les 5 langues (aucun repli inventé) ;
//   E3 · exécuté (bac à sable) : ?tab=ventes, session, français ⇒ titre « Ventes », 3 ronds ; rien de noté ⇒ la barre GRISE
//        (24 déc. : la barre par défaut dépend des sites prouvés, inconnus avant l'app — plus de barre écrite en dur) ;
//   E4 · sans forme posée (pas de session, autre lien) ⇒ rien n'est écrit ;
//   E5 · langue choisie (`vrm_langue` = "de") ⇒ le titre allemand ; langue notée (`vrm_langue_detectee`) ⇒ la sienne ;
//   E6 · (24 déc., navigation « comme Boursorama ») la barre notée ne vaut que pour SES barres d'aujourd'hui : notée sous d'autres
//        barres du téléphone (`vrm_barres`.tel changé ici ou ailleurs, « Rétablir ») ou notée avant la navigation à deux niveaux
//        (copie v1 : l'ancienne barre Annonces · Ventes · Achats) ⇒ grise, jamais l'ancienne barre qui clignote ; l'ancien choix
//        `vrm_onglets_barre` n'est plus lu ;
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
//       gauche à droite ; e : les mêmes DANS l'espace d'un site (sa tête `‹ ⋯` est au-dessus, src/navigation/EspaceUI.jsx) ; a : le « ? »
//       de l'écran suit le titre (`plus` = le « ⋯ » de la coque, `data-n-coque-plus`, dessiné à 34 px ; `grille` = le Menu des onglets) ; o : à l'ordinateur, le haut du texte du
//       titre et sa colonne (largeur max c, centrée dans la coque ; p retrait, d/e décalage de la page — Aujourd'hui) ;
//       mesuré à 1100, 1280 et 1512. E-mails : son titre porte sa phrase d'aide (une donnée de mise en page à part), non posé.
const ECRANS = {
  journee: { k: 'nav.journee.court', a: 1, s: 1, b: ['scan', 'grille'], o: 1 },   // s : le titre garde sa taille (28) même avec un rond de moins (31 déc.)
  // (28 déc., v18-visuel2) Ventes au niveau 1 : loupe, « ⋯ », Menu ; (31 déc., v19) plus de rond Messages nulle part ;
  // dans l'espace Vinted, Ventes et Achats portent aussi le « ⋯ » de leur feuille (App.jsx `rondMenu`, posé dès l'attente de l'espace).
  ventes: { k: 'nav.ventes', a: 1, b: ['loupe', 'plus', 'grille'], e: ['loupe', 'plus'], o: 1 },
  achats: { k: 'nav.achats', a: 1, b: ['scan', 'plus', 'grille'], e: ['scan', 'plus'], o: 1 },
  annonces: { k: 'nav.annonces', a: 1, b: ['ordi', 'plus', 'grille'], e: ['ordi', 'plus'], o: 1 },
  compta: { k: 'nav.compta', a: 1, b: ['plus', 'grille'], u: 1, o: 1 },
  messages: { k: 'nav.messages', d: 70, b: ['loupe', 'points'], e: ['loupe', 'points'], o: 1 },
  favoris: { k: 'menu.favorisCourt', d: 70, b: ['points'], e: ['points'], o: 1 },
  emails: { k: 'nav.emails', d: 70, b: ['points'], u: 1, o: null },
  garage: { k: 'nav.garage', b: ['loupe', 'plus'], u: 1, o: 1 },
};
// Les traceIcones des ronds de la tête v3 (src/natif/v3.jsx TRACES_V3). La barre du bas, elle, n'est redessinée que d'après SA copie
// notée (src/barreDessin.js) : aucune icône de barre écrite ici.
const TRACES = {
  retour: '<path d="M15 5l-7 7 7 7"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  points: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M12 9v6M16 9v6"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  entonnoir: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
  filtre: '<path d="M4 7h16M7 12h10M10 17h4"/>',   // le rond « Filtres » d'Annonces (à côté de sa recherche, `data-ad-v4-rond-filtres`)
  // (26 déc., chargement à sa place) les tracés des boutons des écrans d'un site (src/natif/v3.jsx, src/icones) : dessinés pour de vrai
  ordi: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  croix: '<path d="M12 5v14M5 12h14"/>',
  vueLignes: '<path d="M4 6h16M4 12h16M4 18h16"/>', vueGrille: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',   // src/natif/ecrans/AnnoncesV4.jsx IcoV4
  tri: '<path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  imprimante: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>', photo: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',   // Aujourd'hui : les icônes de ses deux gestes (`printer`, `camera`)
  imprimer: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  alerte: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  suite: '<path d="m9 18 6-6-6-6"/>',
  vinted: 'M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.99 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.63 0 19.317 0z',   // src/plateformes/marques.js (le tracé du V, dans la puce « Vinted ⌄ »)
  grille: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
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
// (26 déc., chargement à sa place) + les boutons des écrans d'un site : LEURS clés, dessinés pour de vrai par `formes` (plus bas).
const ONGLETS_ETAT = ['vq.expedier', 'vv.seg.route', 'vq.terminees', 'vq.retours', 'vq.annulees', 'vq.toutes', 'vv.seg.label', 'v4.imprimer', 'a3.o.retirer', 'a3.o.route', 'a3.o.confirmer', 'a3.o.finalisee',
  'egalite.etat.enligne', 'v4a.brouillons', 'v4a.toutes', 'v4a.chercher', 'ea.nouveau', 'v4a.tri.recent', 'va.regrouperCourt', 'fsc.toutesCourt', 'onglets.site.vinted', 'onglets.site.ebay',
  'esp.o.commandes', 'verre2.msg.toutes', 'verre2.msg.aRepondre', 'verre2.msg.nonLues',
  'v4.vendu.semaine', 'v2.creerAnnonce', 'v2.dv.titre'];
function cles() { return [...new Set([...Object.values(ECRANS).map((e) => e.k), ...ONGLETS_ETAT])].sort(); }

// (26 déc., Julien : « Au chargement, c'est pas possible, les boutons ont une place précise ») LA FORME DES ÉCRANS D'UN SITE (Annonces,
// Ventes, Achats, Messages, Favoris) au téléphone : UNE source pour la forme d'avant l'app (posée par `corps`) ET pour le squelette de
// l'app (src/Squelette.jsx lit `window.__vrmFormeEcran`) — entre les deux, rien ne peut bouger. Les boutons, les noms d'onglets et
// les titres sont écrits pour de vrai (les clés de l'écran, sa langue) ; les nombres et les lignes restent gris, jamais un faux
// chiffre. Places relevées à 390 sur l'écran vrai (banc squelette-a-sa-place, ± 4 px) ; y relatifs au haut du contenu.
// Où commence la liste dépend de SES données : la dernière place vue sur cet appareil (src/attente/formesVues.js) la dit, sinon le défaut.
function formes() {
  /* global TEXTES, TRACES, D, L, lire */
  var ech = function (x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var T = function (k) { return ech(D[k] || TEXTES.fr[k] || ''); };
  var js = function (k) { try { var o = JSON.parse(lire(k) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var px = function (o) { var s = ''; for (var k in o) s += k + ':' + o[k] + (typeof o[k] === 'number' ? 'px' : '') + ';'; return s; };
  var bloc = function (cl, repere, o, dedans) { return '<div class="' + cl + '"' + (repere ? ' data-sq-repere="' + repere + '"' : '') + ' style="' + px(o) + '">' + (dedans || '') + '</div>'; };
  var os = function (repere, x, y, w, h, r) { return '<i' + (repere ? ' data-sq-repere="' + repere + '"' : '') + ' style="' + px({ left: x, top: y, width: w, height: h, 'border-radius': r }) + '"></i>'; };
  // Une pilule : son nom écrit, la place de son nombre (en chiffres vus la dernière fois) grise.
  var pilule = function (repere, nom, ch, on, avant, apres) { return '<span class="fe-p' + (on ? ' fe-on' : '') + '" data-sq-repere="' + repere + '">' + (avant || '') + '<em>' + nom + '</em>' + (ch ? '<b style="width:' + (typeof ch === 'string' ? ch : ch + 'ch') + '"></b>' : '') + (apres || '') + '</span>'; };
  var nb = function (v, d, min) { v = Number(v); return v > 0 && v < 8 ? Math.max(min || 1, v) : d; };
  // Plusieurs comptes liés, ou pas encore su ⇒ la puce des sites est là (la règle de src/natif/FiltrePlateformes.jsx `fusion`).
  var plusieurs = function () { var c = js('vrm_comptes_lies'); return !(c.uids && c.uids.length !== undefined) || c.uids.length > 1; };
  // (27 déc.) La réponse de la première image vaut pour toute la page : l'écran vrai garde la puce que la forme a montrée (il sait, lui,
  // une seconde plus tard, qu'il n'y a qu'un compte : la rangée reculait de 80 px).
  var puceSites = plusieurs(); plusieurs = function () { return puceSites; }; try { window.__vrmPuceSites = puceSites; } catch (e) {}
  var vue = function (tab) { var v = js('vrm_formes_vues')[tab]; return v && typeof v === 'object' ? v : {}; };
  // Les rangées de la liste : à la dernière place vue ([y, h] de chacune), sinon au défaut mesuré ; la suite au même pas.
  /* une rangée ajoutée commence au-dessus de la barre du bas (64 de titre, 88 de barre) : dessous elle ne se voit pas, et un en-tête de groupe la déplace */ var bas = Math.max(480, (window.innerHeight || 844) - 152);
  var liste = function (V, def, rangee) {
    var l = [], q = V.r && V.r.length ? V.r : def, i;
    for (i = 0; i < q.length && i < 9; i++) { var y = Number(q[i][0]), h = Number(q[i][1]); if (!(y >= 0 && y < 1200 && h > 20 && h < 600)) return ''; l.push([y, h]); }
    var d = l[l.length - 1], pas = l.length > 1 ? d[0] - l[l.length - 2][0] : d[1] + 8;
    while (pas > 20 && l.length < 9 && l[l.length - 1][0] + pas < bas) l.push([l[l.length - 1][0] + pas, d[1]]);
    var s = ''; for (i = 0; i < l.length; i++) s += rangee(l[i][0], l[i][1], i); return s;
  };
  var labs = function (V, def) { var l = V.l && V.l.length !== undefined ? V.l : def, s = ''; for (var i = 0; i < l.length && i < 4; i++) { var y = Number(l[i]); if (y >= 0 && y < 900) s += os('lab', 16, y + 3, i % 2 ? 110 : 120, 12, 6); } return s; };
  var F = {};
  // (26 déc., refonte du téléphone) Les places de src/natif/refonte-tel.css : une marge de 16, des cadres carrés, le contenu à 64 px du haut.
  F.annonces = function (site) {
    var C = js('vrm_annonces_pilules_ch'), V = vue('annonces'), s = '';
    s += bloc('fe-ch', 'recherche', { top: 8, left: 16, right: 68, height: 44 }, svg('loupe', 17, 1.6) + '<em>' + T('v4a.chercher') + '</em>');
    s += bloc('fe-rd', 'rfiltre', { top: 8, right: 16 }, svg('filtre', 18, 1.8));
    s += bloc('fe-plein fe-15', 'creer', { top: 60, left: 16, right: 16, height: 44 }, svg('croix', 18, 1.7) + '<em>' + T('ea.nouveau') + '</em>');
    // La puce des sites : « Tous ⌄ » hors d'un espace. Sans elle : trois cases, toute la largeur.
    // (28 déc., banc reperes-fixes sous WebKit) DANS L'ESPACE d'un site, l'écran ne la pose plus (src/natif/ecrans/Annonces.jsx `dansEspace`,
    // 27 déc.) : la forme non plus — sinon les trois cases, posées 125 px à droite, sautaient à gauche à l'arrivée de l'écran.
    // (28 déc., v18-visuel2) la case du nombre d'En ligne et de Toutes : quatre chiffres au moins, séparateur compris (Annonces.jsx `pilV4`)
    var quatre = function (n) { n = Math.max(4, n); return 'calc(' + n + 'ch + .2em)'; };
    var puce = plusieurs() && !site ? pilule('spuce', T('fsc.toutesCourt'), 0, 0, '', svg('chevron', 12, 2.4)) : '';
    s += '<div class="fe-l fe-seg' + (puce ? '' : ' fe-toute') + '" data-sq-onglets="" style="top:112px">' + puce + pilule('segment', T('egalite.etat.enligne'), quatre(nb(C.enligne, 3, 2)), 1) + pilule('segment', T('v4a.brouillons'), nb(C.apublier, 2, 2)) + pilule('segment', T('v4a.toutes'), quatre(nb(C.toutes, 3, 2))) + '</div>';
    // (31 déc.) la vue d'ensemble (deux rangées de trois chiffres et « Détail »), puis « Regrouper », le tri et la bascule liste / photos.
    s += bloc('fe-c', 'ens', { top: 164, height: 88 });
    for (var q = 0; q < 6; q++) { var ex = 27 + 101 * (q % 3), ey = 174 + 44 * (q > 2 ? 1 : 0); s += os('ensos', ex, ey, 48, 11, 4) + os('ensos', ex, ey + 18, 38, 8, 4); }
    s += bloc('fe-rg', 'ranger', { top: 256, left: 16, height: 44 }, '<span><em>' + T('va.regrouperCourt') + '</em>' + svg('chevron', 12, 2.4) + '</span>');
    s += bloc('fe-tri', 'tri', { top: 256, right: 50, padding: '0 4px' }, svg('tri', 16, 1.8) + '<em>' + T('v4a.tri.recent') + '</em>');
    // (1er janv. 2027) « Liste / grille » est là d'office : elle surgissait à droite du tri quand l'écran vrai arrivait.
    s += bloc('fe-tri', 'bascule', { top: 256, right: 6, width: 44, 'justify-content': 'center', color: 'var(--n-encre, currentColor)' }, svg(lire('vrm_annonces_vue_tel') === 'grille' ? 'vueLignes' : 'vueGrille', 20, 1.7));
    if (lire('vrm_annonces_vue_tel') === 'grille') { for (var g = 0; g < 9; g++) s += bloc('fe-c', '', { top: 304 + 166 * Math.floor(g / 3), left: 16 + 122 * (g % 3), right: 'auto', width: 114, height: 114 }); return s; }
    var def = []; for (var k = 0; k < 7; k++) def.push([302 + 76 * k, 68]);
    // La liste suit la rangée des filtres (jamais une place d'avant sous une autre rangée).
    return s + liste(V.r && V.r.length && V.r[0][0] === 302 ? V : {}, def, function (y0, h) { return bloc('fe-c', 'rangee', { top: y0, height: h }) + os('vignette', 17, y0 + 1, 68, h - 2, '9px 0 0 9px') + os('rtitre', 97, y0 + 15, 140, 12, 4) + os('rsous', 97, y0 + 36, 40, 22, 5) + os('', 145, y0 + 42, 52, 10, 4) + '<i style="' + px({ right: 31, top: y0 + 28, width: 56, height: 12, 'border-radius': 4 }) + '"></i>'; });
  };
  // (27 déc., capture de Julien : « tu dois être fixe ») LA CASE de Ventes choisie la dernière fois (src/ventes/caseVentes.js) est celle qui
  // s'allume dès la première image : « En cours » s'allumait, puis « Terminées ». Hors d'« En cours » : ni bouton d'impression ni en-têtes,
  // la liste commence sous « Toutes » — SA place, notée par case (src/attente/formesVues.js).
  F.ventes = function () {
    var C = js('vrm_stc_chiffres')[D['vv.seg.label'] || TEXTES.fr['vv.seg.label']] || {}, s = '', c = document.documentElement.getAttribute('data-vrm-boot-colis') || lire('vrm_ventes_case');
    if (c === 'litiges') c = 'retours';
    if (!/^(envoyes|toutes|terminees|annulees|retours)$/.test(c || '')) c = '';
    var on = c;
    var V = vue(c ? 'ventes:' + c : 'ventes');
    var P = [['', 'vq.expedier', C.envoyer], ['envoyes', 'vv.seg.route', C.envoyes], ['terminees', 'vq.terminees', C.terminees], ['retours', 'vq.retours', C.retours], ['annulees', 'vq.annulees', C.annulees]];
    s += '<div class="fe-l fe-stc' + (/^(retours|annulees)$/.test(c) || (c === 'terminees' && plusieurs()) ? ' fe-fin' : '') + '" data-sq-onglets="" data-sq-repere="statuts" style="top:8px">' + (plusieurs() ? pilule('spuce', T('fsc.toutesCourt'), 0, 0, '', svg('chevron', 10, 2.4)) : '');
    // (1er janv.) La ligne vraie défile juste assez pour montrer la puce CHOISIE en entier (StatutsChoix) : ici aussi, la choisie finit au bord, les
    // suivantes ne prennent pas de place (`fe-apres`). Avant, c'était la DERNIÈRE puce qui finissait au bord : Litiges et Retours glissaient de 110 à 208 px.
    for (var i = 0; i < P.length; i++) s += pilule('spuce', T(P[i][1]), nb(P[i][2], 3), P[i][0] === on ? 1 : 0) + (P[i][0] === on ? '<span class="fe-apres">' : '');
    s += (c === 'toutes' ? '' : '</span>') + '</div>' + bloc('fe-t', 'filtre', { top: 65, left: 16 }, '<em>' + T('vq.toutes') + '</em>');
    // (1er janv.) La tête de la case, au-dessus de sa liste (31 déc., v19-ventes) : « Terminées », la bande des chiffres (68 + 10) ; « En route », la ligne
    // des étapes et de l'argent attendu (44 + 10). La liste commençait 54 et 78 px trop haut. « Toutes » : le choix du statut.
    var haut0 = c === 'toutes' ? 154 : c === 'terminees' ? 174 : c === 'envoyes' ? 150 : 96;
    if (c === 'terminees') { s += bloc('fe-c fe-tete', '', { top: 96, height: 68 }); for (var t0 = 0; t0 < 4; t0++) s += '<i class="fe-tete" style="' + px({ left: 27 + 88 * t0, top: 108, width: 44, height: 10, 'border-radius': 4 }) + '"></i><i class="fe-tete" style="' + px({ left: 27 + 88 * t0, top: 125, width: 56, height: 14, 'border-radius': 4 }) + '"></i>'; }
    if (c === 'envoyes') s += bloc('fe-c', '', { top: 96, right: 'auto', width: 104, height: 44 }) + '<i style="' + px({ right: 16, top: 103, width: 56, height: 14, 'border-radius': 4 }) + '"></i><i style="' + px({ right: 16, top: 123, width: 60, height: 10, 'border-radius': 4 }) + '"></i>';
    var def = [[233, 115], [356, 115], [479, 115]];
    if (c) { def = []; for (var k = 0; k < 7; k++) def.push([haut0 + 92 * k, 84]); }
    // Rien à imprimer la dernière fois : le bouton est là pendant la lecture (l'écran vrai le montre aussi), comme lui.
    else s += bloc('fe-plein', 'plein', { top: 96, left: 16, right: 16 }, svg('imprimer', 19, 1.7) + '<em>' + T('v4.imprimer') + '</em>');
    // Un souvenir qui passerait sous le bouton (une autre case, une version d'avant) ne vaut rien : la place par défaut.
    if (V.r && V.r.length && !(Number(V.r[0][0]) >= (c ? haut0 - 8 : 150))) V = {};
    return s + labs(V, c ? [] : [164, 204]) + liste(V, def, function (y0, h) { return bloc('fe-c', 'rangee', { top: y0, height: h }) + os('vignette', 17, y0 + 1, 84, h - 2, '9px 0 0 9px') + os('rtitre', 113, y0 + 17, 150, 12, 4) + (h > 100 ? os('', 113, y0 + 38, 120, 18, 5) + os('', 113, y0 + h - 34, 100, 14, 4) : os('', 113, y0 + h - 40, 150, 18, 5)); });
  };
  // (27 déc.) L'écran d'Achats du 26 déc. : la carte des relais, UNE ligne de quatre cases (« Retours » compris, le nombre dessous) et le bouton des filtres, puis les colis par point — la
  // forme de son attente à lui (src/natif/ecrans/AchatsTel.jsx `AttenteCartes`), à sa place. Avant : cinq cases et deux boutons d'un autre écran.
  F.achats = function () {
    // (28 déc., v18-visuel2) La place de la ligne des cases PAR CASE (`achats:retirer`, `achats:route` ; src/attente/formesVues.js `carteAchatsAttendue`,
    // la même règle) : jamais vue ⇒ la ligne des cases en haut, la carte n'est tenue que si elle a été vue.
    var route = lire('vrm_achats_onglet_vu') === 'route', V = vue(route ? 'achats:route' : 'achats:retirer'), s = '', N = [['a3.o.route', route], ['a3.o.retirer', !route], ['a3.o.confirmer'], ['a3.o.finalisee']];   // (1er janv.) l'ordre de src/achats/ongletsAchats.js : plus de « Tous » depuis le 30 déc.
    if (!(Number(V.o) >= 0) && !route) V = vue('achats');
    // (31 déc.) La bande « Dépensé » (src/natif/ecrans/DepensesBande.jsx) : 62 px et 10 de marge, toujours en tête.
    // (1er janv.) Les onglets TOUJOURS sous la bande ; la carte des relais, si cette case l'avait (`c` ; noté avant : les cases à plus de 132 px), dessous.
    var h0 = 80, carte = V.c === undefined ? Number(V.o) > 132 && Number(V.o) < 500 : V.c === 1;
    s += bloc('fe-c', 'abande', { top: 8, height: 62 });
    if (carte) s += bloc('fe-c', 'acarte', { top: 142, height: 180 });
    s += '<div class="fe-l fe-ac" data-sq-onglets="" style="top:' + h0 + 'px">'; for (var i = 0; i < N.length; i++) s += '<span class="fe-p' + (N[i][1] ? ' fe-on' : '') + '" data-sq-repere="acase"><em>' + T(N[i][0]) + '</em><b></b></span>'; s += '</div>';
    s += bloc('fe-rd fe-haut', 'afiltre', { top: h0, right: 16 }, svg('entonnoir', 18, 1.5));
    for (var y = carte ? 338 : 148; y < 700; y += 350) s += os('', 16, y, 36, 36, 8) + os('', 64, y + 4, 165, 16, 5) + os('', 64, y + 24, 60, 14, 5) + bloc('fe-c', 'rangee', { top: y + 78, height: 240 }) + '<div class="fe-ap" style="top:' + (y + 79) + 'px"><i></i><i></i><i></i></div>' + os('', 27, y + 266, 110, 16, 5);
    return s;
  };
  var alertes = bloc('fe-c fe-al', 'alertes', { top: 4, left: 16, right: 16, height: 44 }, svg('alerte', 22, 1.5) + '<i></i>' + svg('suite', 16, 1.5));
  // (28 déc., v18-visuel2) la case du nombre de chaque vue : trois chiffres au moins comme l'écran (src/ecrans/FilsTous.jsx `caseNombre`)
  F.messages = function () {
    var V = vue('messages'), C = js('vrm_msg_pilules_ch'), s = alertes;
    s += '<div class="fe-l fe-vues" style="top:74px">' + pilule('vues', T('verre2.msg.toutes'), 0, 1) + pilule('vues', T('verre2.msg.aRepondre'), Math.max(3, nb(C.arepondre, 0))) + pilule('vues', T('verre2.msg.nonLues'), Math.max(3, nb(C.nonlues, 0))) + '</div>';
    s += os('', 16, 131, 22, 22, 5) + os('', 45, 136, 96, 11, 4);
    s += '<div class="fe-c fe-fond" style="top:161px;height:640px"></div>';
    return s + liste(V, [[161, 82], [243, 83], [326, 83], [409, 83], [492, 83], [575, 83]], function (y0, h) { var m = y0 + h / 2; return bloc('fe-nu', 'mrangee', { top: y0, height: h }) + os('', 29, m - 22, 44, 44, 8) + os('', 85, m - 19, 130, 12, 4) + os('', 85, m + 6, 190, 11, 4) + '<i style="' + px({ right: 29, top: m - 23, width: 46, height: 46, 'border-radius': 6 }) + '"></i>'; });
  };
  // (27 déc.) Argent et E-mails : leur place relevée sur l'écran refait (la rangée des vues, le graphique, la liste des chiffres ; les familles,
  // les codes). Aucun nom : l'écran vrai porte les siens, à la même place.
  // (28 déc., v18-visuel2 — Julien : « ça bouge dans tous les sens ») Relevée sur l'écran d'un compte qui a des ventes (390, le vrai écran) :
  // la rangée des vues (Mois · Année · Depuis le début · Déclarer), le mois, le côté Vinted · eBay · les deux s'il était là la dernière fois
  // (`vrm_argent_cote_vu`, src/natif/ecrans/ArgentV4.jsx `CLE_COTE_VU`), les QUATRE carrés, puis le cadre des points « Vendu et reçu ». Avant :
  // un graphique et une liste d'un autre écran ; tout changeait à l'arrivée de l'écran.
  // (2 janv., ouverture au téléphone) AUJOURD'HUI n'avait que des os : 300 à 780 ms après la barre du bas, l'écran n'avait encore aucun mot. Ses
  // mots FIXES (le titre du vendu, ses deux gestes, « Dernières ventes ») sont écrits dès la première image, aux places de l'écran vrai ; tout
  // ce qui se lit (montants, courbe, photos) reste gris — jamais un chiffre, même ancien. Le bouton est gris aussi : il ne se touche pas encore (banc chargement-couleurs C4). `retraits` : la rangée « Retirée partout » est
  // réservée, tout descend de 84 px (src/Squelette.jsx). Les mêmes os que `V4.journee`, qui reste le secours si ce script manque.
  F.journee = function (retraits) {
    var d = retraits ? 84 : 0, g = T('v2.creerAnnonce'), s = retraits ? os('retraits', 22, 24, 346, 72, 22) : '', i;
    var mot = function (repere, y, k, o) { o.top = y + d; o.left = 22; return bloc('fe-m', repere, o, '<em>' + T(k) + '</em>'); };
    s += mot('lab', 23.5, 'v4.vendu.semaine', { font: 'var(--fe-m)', color: 'var(--fe-doux)', 'letter-spacing': '.065px' });
    s += os('gros', 22, 59 + d, 150, 52, 12) + os('sous', 22, 129 + d, 130, 14, 7) + os('graphe', 0, 149 + d, 390, 131, 0);
    s += bloc('fe-plein', 'plein', { top: 336 + d, left: 22, right: 22, height: 54, 'border-radius': 12, background: 'var(--bs-os)', color: 'var(--fe-gris)' }, svg('imprimante', 19, 1.5) + '<em>' + T('v4.imprimer') + '</em>');
    s += bloc('fe-jc', 'jcreer', { top: 424 + d, left: 38, right: 38, height: 50 }, svg('photo', 15, 1.5) + '<em>' + g + '</em>' + svg('suite', 16, 1.5));
    for (i = 0; i < 2; i++) s += os('case', 22 + 179 * i, 502 + d, 167, 97, 12);
    s += mot('lab', 632.5, 'v2.dv.titre', { font: 'var(--fe-d)', 'letter-spacing': '-.15px' });
    for (i = 0; i < 4; i++) s += os('photo', [22, 111, 199, 288][i], 659 + d, 81, 81, 14);
    return s + os('indseg', 22, 795 + d, 346, 38, 19);
  };
  F.compta = function () {
    var s = '', P = [[16, 56], [76, 66], [146, 125], [275, 79]], i;
    // (31 déc., v18-fluide) La rangée des vues mesure 36 de haut, 4 plus bas (reperes-fixes R3 : « os 56×44 ∉ vrai 338×36 »).
    for (i = 0; i < P.length; i++) s += os(i ? '' : 'segment', P[i][0], 16, P[i][1], 36, 8);
    s += os('', 20, 86, 130, 20, 6);
    var y = 128;
    if (lire('vrm_argent_cote_vu') === '1') { s += '<div class="fe-l" style="top:' + (y - 2) + 'px"><span class="fe-p" style="flex:1 1 0"></span><span class="fe-p" style="flex:1 1 0"></span><span class="fe-p" style="flex:1 1 0"></span></div>'; y += 56; }
    var carre = function (g, t, h) { return bloc('fe-c', 'carre', g ? { top: t, left: 'auto', right: 16, width: 'calc(50% - 21px)', height: h } : { top: t, right: 'auto', width: 'calc(50% - 21px)', height: h }) + '<i style="' + px({ top: t + 15, height: 12, width: 56, 'border-radius': 4 }) + (g ? 'left:calc(50% + 19px)' : 'left:31px') + '"></i>'; };
    s += carre(0, y, 125) + carre(1, y, 125) + carre(0, y + 135, 104) + carre(1, y + 135, 104);
    y += 255;
    s += bloc('fe-c', 'graphe', { top: y, height: 324 }) + os('', 33, y + 17, 150, 14, 5);
    return s;
  };
  F.emails = function () {
    var s = os('', 16, 4, 107, 44, 8) + os('', 131, 4, 99, 44, 8) + os('', 238, 4, 91, 44, 8) + os('', 16, 68, 130, 14, 5) + bloc('fe-c', '', { top: 96, height: 620 });
    for (var y = 96; y < 660; y += 133) s += (y > 96 ? '<div class="fe-nu" style="top:' + y + 'px;height:132px"></div>' : '') + os('', 31, y + 24, 30, 30, 8) + os('', 75, y + 22, 230, 13, 5) + os('', 75, y + 46, 130, 11, 5) + os('', 89, y + 77, 78, 44, 8);
    return s;
  };
  // Favoris : ce qui suit dépend de l'extension (branchée ou pas) — le fond gris seulement, aucun bouton promis.
  // (1er janv., banc squelette-a-sa-place) L'écran du 31 déc. (src/messages/FilFavoris.jsx) : la ligne d'état, « lecture seule », la recherche, les cinq filtres,
  // puis les personnes par jour. La ligne des alertes n'est EN HAUT que si elle en comptait la dernière fois (`vrm_alertes_vue`) ; sinon elle est au pied.
  F.favoris = function () {
    var haut = lire('vrm_alertes_vue') === '1', y = haut ? 58 : 4, cx = lire('vrm_favoris_choix'), deux = cx ? cx === '1' : plusieurs(), s = haut ? alertes : '';
    s += bloc('fe-c', 'fetat', { top: y, height: 48 }) + os('', 31, y + 20, 8, 8, 4) + os('', 49, y + 18, 190, 12, 4) + os('', 40, y + 64, 210, 11, 4);
    y += 96; if (Number(lire('vrm_favoris_offres_n')) > 0) { s += os('', 16, y - 2, 70, 12, 4) + bloc('fe-c', '', { top: y + 24, height: 152 }); y += 200; }
    s += bloc('fe-ch', 'fcherche', { top: y, left: 16, right: deux ? 207 : 16, height: 44 }, svg('loupe', 17, 1.6)) + (deux ? bloc('fe-c', '', { top: y, left: 191, right: 16, height: 44 }) : '');
    for (var f = 0; f < 5; f++) s += '<i style="' + px({ left: 'calc(16px + ' + f + ' * (100% - 26px) / 5)', top: y + 52, width: 'calc((100% - 56px) / 5)', height: 48, 'border-radius': 8 }) + '"></i>';
    s += os('', 16, y + 120, 80, 12, 4) + bloc('fe-c', '', { top: y + 148, height: 360 });
    for (var g = 0; g < 5; g++) { var gy = y + 148 + 72 * g; s += os('', 31, gy + 8, 56, 56, 8) + os('', 99, gy + 20, 120, 12, 4) + os('', 99, gy + 42, 190, 10, 4); }
    return s;
  };
  return function (tab, site) { try { return Object.prototype.hasOwnProperty.call(F, tab) ? '<div class="fe"' + (tab === 'journee' ? ' style="height:850px"' : '') + '>' + F[tab](site || '') + '</div>' : ''; } catch (e) { return ''; } };
}

// La langue de l'app et la lecture de l'appareil (copiées telles quelles en tête du fichier servi) : `corps` et `formes` s'en servent.
function langueDepart() {
  /* global TEXTES */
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
}

// La partie EXÉCUTÉE (copiée telle quelle dans le fichier servi) : aucune dépendance, ES5, rien d'écrit dans le stockage.
function corps() {
  /* global TEXTES, ECRANS, TRACES, ORDI, D, L, lire, forme */
  var h = document.documentElement;
  if (!h.hasAttribute('data-vrm-boot-forme')) return;
  var sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
  if (!sq) return;
  var q; try { q = new URLSearchParams(location.search || ''); } catch (e) { return; }
  // L'écran du lien, ou celui de la reprise (public/demarrage-theme.js le pose avant le premier dessin).
  var tab = h.getAttribute('data-vrm-boot-ecran') || q.get('tab') || 'journee';
  var E = ECRANS[tab]; if (!E) return;
  var mm = function (m) { try { return !!(window.matchMedia && window.matchMedia(m).matches); } catch (e) { return false; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var tete = document.createElement('div');
  tete.className = 'bs-entete';
  var titre = document.createElement('span');
  titre.className = 'bs-t';
  // (1er janv.) Ventes ouvertes SUR eBay s'appellent « Commandes », sans « ⋯ » (src/navigation/espaces.js `titreOngletEspace`) : dès la première image.
  var surEbay = tab === 'ventes' && /^ebay($|\.(ventes|tableau|clients|argent|chiffres|agent)$)/.test(h.getAttribute('data-vrm-boot-sub') || '');
  var cleTitre = surEbay ? 'esp.o.commandes' : E.k;
  titre.textContent = D[cleTitre] || TEXTES.fr[cleTitre];
  if (mm('(max-width: 759px)')) {
    // (26 déc., chargement à sa place) DANS L'ESPACE D'UN SITE, la tête « ‹ … ⋯ » (60 px, src/navigation/espaces.css) est AU-DESSUS du
    // titre : la dernière tête vue de CET écran sur cet appareil (src/navigation/tetesVues.js) ; jamais vue ⇒ sa place et ses ronds, sans
    // couleur de site (la coque fait pareil, `attenteEsp`).
    var esp = null;
    if (E.e) {
      esp = '?';
      try {
        var sub = h.getAttribute('data-vrm-boot-sub') || '', s0 = sub.split('.')[0];
        var site0 = /^(vinted|ebay|leboncoin|vestiaire)$/.test(s0) ? s0 : (s0 === 'toutes' && (tab === 'ventes' || tab === 'messages')) || tab === 'ventes' || tab === 'messages' ? 'toutes' : 'vinted';
        var tv = JSON.parse(lire('vrm_tetes_vues') || 'null'), v0 = tv ? tv[tab === 'favoris' ? 'favoris' : tab + ':' + site0] : null;
        if (typeof v0 === 'string' && /^(|vinted|ebay|leboncoin|vestiaire)$/.test(v0)) esp = v0;
      } catch (e) {}
    }
    // (26 déc., refonte du téléphone) UNE ligne de 60 px pour les écrans d'un site (src/navigation/espaces.css) : « ‹ », titre, « ? », icônes.
    var une = !!(E.u || (E.e && (esp || tab !== 'achats')));   // (27 déc.) `u` : Argent, Stock, E-mails portent leur titre sur une ligne aussi
    var html = '';
    if (esp) html += '<span class="bs-egauche" data-sq-repere="espretour"><svg width="12" height="20" viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="bs-edroite" data-sq-repere="espplus">' + '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' + '</span><span class="bs-efilet" data-bs-site="' + (esp === '?' ? '' : esp) + '"></span>';
    var rond = function (pos, nom) { return '<span class="bs-rond" data-sq-repere="rond" style="' + pos + '">' + (une ? svg(nom === 'plus' ? 'points' : nom, nom === 'retour' ? 15 : 20, 1.5) : nom === 'plus' ? svg('points', 34, 1.5) : svg(nom, nom === 'retour' ? 15 : 18, 1.5)) + '</span>'; };
    if (E.d && !esp) html += rond(une ? 'left:8px' : 'left:19px', 'retour');
    if (surEbay && !esp) titre.textContent = D[E.k] || TEXTES.fr[E.k];   // pas d'espace eBay la dernière fois : « Ventes »
    var ronds = esp ? (surEbay ? ['loupe'] : E.e) : E.b;
    for (var j = 0; j < ronds.length; j++) html += rond('right:' + (une ? (esp ? 52 : 6) + 44 * (ronds.length - 1 - j) : 19 + 48 * (ronds.length - 1 - j)) + 'px', ronds[j]);
    tete.innerHTML = html;
    if (une) { titre.style.top = '16px'; titre.style.left = (esp || E.d ? 54 : 16) + 'px'; h.setAttribute('data-vrm-boot-une', ''); } else titre.style.top = (E.d ? E.d : 21) + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    // Le titre qui ne tient pas à côté de ses ronds se resserre AVANT d'être peint (28 puis 21 px), la règle de la tête vraie
    // (src/natif/Page.jsx `ajuster`) : « Aujourd’hui » s'écrivait en 34 puis rapetissait à l'arrivée de l'écran.
    if (!E.d) {
      var place = (window.innerWidth || 390) - 19 - 48 * ronds.length + 4 - 22 - (E.a ? 44 : 0);
      if (E.s || titre.offsetWidth > place) { titre.style.fontSize = '28px'; titre.style.letterSpacing = '-.6px'; if (titre.offsetWidth > place) { titre.style.fontSize = '21px'; titre.style.letterSpacing = '-.4px'; } }
    }
    titre.innerHTML = '<span data-sq-repere="titre">' + titre.innerHTML + '</span>';
    if (E.a) { titre.innerHTML += '<svg class="bs-aide" data-sq-repere="aide" width="20" height="20" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.4 8.6a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="11" cy="15.7" r="1.05" fill="currentColor"/></svg>'; }
    h.setAttribute('data-vrm-boot-entete', E.d ? 'd' : 'o');
    if (esp) h.setAttribute('data-vrm-boot-espace', esp === '?' ? 'attente' : esp);
    // La forme de l'écran (`formes`, la même que le squelette de l'app) à la place de la liste générique.
    var fe = tab === 'journee' ? forme(tab, h.hasAttribute('data-vrm-boot-retraits') ? '1' : '') : E.e || E.u ? forme(tab, esp === '?' ? 'vinted' : esp) : '', boite = fe && sq.querySelector('.bs-corps');
    if (boite) { var fb = document.createElement('div'); fb.className = 'bs-fe'; fb.innerHTML = fe; boite.appendChild(fb); h.setAttribute('data-vrm-boot-fe', ''); }
    // La barre d'onglets (24 déc., navigation « comme Boursorama ») : SÛRE seulement d'après la copie que l'app a notée, et pour SES
    // barres du téléphone d'aujourd'hui (`vrm_barres`.tel, src/navigation/espaces.js `CLE_BARRES` ; la même lecture que
    // src/barreDessin.js `signatureBarres`). Sans copie juste : grise (« pas su ») — la barre par défaut dépend des sites prouvés.
    var sigBarres = 'null';
    try { var bx = JSON.parse(lire('vrm_barres') || 'null'); sigBarres = JSON.stringify(bx && typeof bx === 'object' && bx.v === 1 && bx.tel && typeof bx.tel === 'object' ? bx.tel : null); } catch (e) { sigBarres = ''; }
    var cases = sq.querySelectorAll('.bs-onglets > span');
    // SA barre telle que l'app l'a dessinée la dernière fois sur cet appareil (src/barreDessin.js, `vrm_barre_dessin`) : la même
    // langue, de 2 à 6 onglets, chaque libellé un texte ; le traceIcone de chaque icône relu par une liste blanche (balises et
    // attributs de dessin, valeurs sans guillemet ni parenthèse ni deux-points), jamais injecté tel quel — sinon l'icône reste grise.
    var vue = null;
    try { var dv = JSON.parse(lire('vrm_barre_dessin' + (esp && esp !== '?' ? ':' + esp : '')) || 'null'); if (esp !== '?' && dv && dv.v === 2 && dv.L === L && sigBarres && dv.b === sigBarres && Array.isArray(dv.cases) && dv.cases.length >= 2 && dv.cases.length <= 6) { vue = dv.cases; for (var q0 = 0; q0 < vue.length; q0++) { var c0 = vue[q0]; if (!c0 || typeof c0.l !== 'string' || !c0.l || c0.l.length > 40) { vue = null; break; } } } } catch (e) { vue = null; }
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
          if (vue[v1].t && (vue[v1].t === tab || (tab === 'ventes' && vue[v1].t === 'commandes'))) cases[v1].setAttribute('data-bs-actif', '');
        }
        h.setAttribute('data-vrm-boot-barre', 'vue');
      }
    }
  } else if (E.o && mm(ORDI)) {
    // (27 déc.) La refonte de l'ordinateur pose tous les titres au même endroit (272, ligne de 24 à 18 du haut), quelle que soit la largeur.
    titre.style.left = '272px';
    titre.style.top = '18px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', 'ordi');
  }
}

function fabriquer(D) {
  const textes = {};
  for (const l of LANGUES) { textes[l] = {}; for (const k of cles()) textes[l][k] = D[l][k]; }
  const nu = (f) => f.toString().replace(/^function \w+\([^)]*\) \{\n/, '').replace(/\n\}$/, '').replace(/^ {2}\/\* global[^\n]*\n/, '').split('\n').filter((x) => !/^\s*\/\//.test(x)).join('\n');   // les commentaires restent ici, pas dans ce que le téléphone télécharge
  const src = nu(corps);
  return `// public/demarrage-titres.js — FABRIQUÉ par scripts/audit-demarrage-titres.cjs --ecrire : NE PAS MODIFIER À LA MAIN.
// (17 déc., Julien : « Pourquoi tu mets pas les choses qui sont là d'office ? ») La forme d'attente (index.html \`.vrm-boot-sq\`)
// reçoit, avant le premier dessin, le VRAI titre de l'écran du lien, ses ronds et la barre d'onglets du téléphone (quand elle
// est sûre). Les textes viennent des dictionnaires de l'app (mêmes clés que la tête et la barre). Rien n'est lu de la session.
(function () {
  var TEXTES = ${JSON.stringify(textes)};
  var ECRANS = ${JSON.stringify(ECRANS)};
  var TRACES = ${JSON.stringify(TRACES)};
  var ORDI = ${JSON.stringify(ORDI)};
${nu(langueDepart)}
  // La forme des écrans d'un site : posée ci-dessous avant l'app, puis lue par le squelette de l'app (src/Squelette.jsx).
  var forme = (function () {
${nu(formes)}
  })();
  try { window.__vrmFormeEcran = forme; } catch (e) {}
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
function executer(code, { ls = {}, search = '', forme = 'liste', largeur = 390, nav = ['fr-FR'], tard = false, poses = {} } = {}) {
  const attrs = forme ? { 'data-vrm-boot-forme': forme, ...poses } : {};
  const fait = (tag) => ({ tag, style: {}, attrs: {}, enfants: [], className: '', _html: '', textContent: '', setAttribute(k, v) { this.attrs[k] = String(v); }, appendChild(e) { this.enfants.push(e); return e; }, get lastChild() { return this._dernier; }, set innerHTML(v) { this._html = v; this._dernier = { textContent: '' }; }, get innerHTML() { return this._html; } });
  let cases = [0, 1, 2, 3, 4].map(() => fait('span'));
  const barre = { style: {}, removeChild: (e) => { cases = cases.filter((c) => c !== e); }, appendChild: (e) => { cases.push(e); return e; } };
  const corpsSq = fait('div');
  const sq = fait('div'); sq.querySelectorAll = (s) => (s === '.bs-onglets > span' ? cases : []);
  sq.querySelector = (s) => (s === '.bs-onglets' ? barre : s === '.bs-corps' ? corpsSq : null);
  const store = { ...ls };
  const stockage = { getItem: (k) => (k in store ? store[k] : null), key: (i) => Object.keys(store)[i] || null, get length() { return Object.keys(store).length; } };
  const doc = {
    documentElement: { hasAttribute: (k) => k in attrs, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); }, clientWidth: largeur },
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
  const forme0 = corpsSq.enfants[0] ? corpsSq.enfants[0]._html : '';
  return { attendAvant, avantForme, formeEcran: win.__vrmFormeEcran || null, formeHtml: forme0, tete0: tete ? tete._html : '', attrs, tete, titre: titre ? titre.textContent : null, top: titre ? titre.style.top : null, left: titre ? titre.style.left : null, ronds: tete ? (tete._html.match(/class="bs-rond"/g) || []).length : 0, cases: cases.map((c) => ({ txt: c._dernier ? c._dernier.textContent : '', html: c._html, actif: 'data-bs-actif' in c.attrs })), colonnes: barre.style.gridTemplateColumns || '' };
}

(async () => {
  const D = await dictionnaires();
  const { signatureBarres } = await import(path.join(R, 'src/barreDessin.js'));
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
  const n1 = { ...session, vrm_tetes_vues: JSON.stringify({ 'ventes:toutes': '', 'annonces:vinted': '', 'achats:vinted': '', 'messages:toutes': '' }) };   // la dernière fois, ces écrans n'avaient pas de tête d'espace
  const v1 = executer(code, { ls: n1, search: '?tab=ventes' });
  const va = executer(code, { ls: session, search: '?tab=achats' });
  dit(v1.titre === D.fr['nav.ventes'] && v1.ronds === 3 && !/bs-egauche/.test(v1.tete0) && v.titre === D.fr['nav.ventes'] && v.ronds === 2 && /bs-egauche/.test(v.tete0) && v.attrs['data-vrm-boot-espace'] === 'attente'
    && va.titre === D.fr['nav.achats'] && va.ronds === 2 && /bs-egauche/.test(va.tete0) && va.attrs['data-vrm-boot-espace'] === 'attente'
    && v.attrs['data-vrm-boot-entete'] === 'o' && !('data-vrm-boot-barre' in v.attrs) && v.cases.length === 5 && v.cases.every((c) => !c.txt && !c.actif),
    'E3 ?tab=ventes ⇒ « Ventes » ; au niveau 1, 3 ronds (loupe, « ⋯ », Menu ; plus de rond Messages, 31 déc.) ; jamais vu, la place de la tête d’espace et 2 ronds (la loupe, « ⋯ ») ; Achats jamais vu ⇒ la place de la tête d’espace et 2 ronds (le scanner, « ⋯ ») ; rien de noté ⇒ la barre grise (aucun libellé inventé, aucun onglet allumé)', { v, va });
  const rien = executer(code, { ls: session, search: '?tab=ventes', forme: null });
  dit(!rien.tete && !('data-vrm-boot-entete' in rien.attrs), 'E4 sans forme posée ⇒ rien n’est écrit', rien.attrs);
  const de = executer(code, { ls: { ...session, vrm_langue: '"de"' }, search: '?tab=ventes' });
  const it = executer(code, { ls: { ...session, vrm_langue_detectee: '{"l":"it"}' }, search: '?tab=achats', nav: ['en-US'] });
  dit(de.titre === D.de['nav.ventes'] && it.titre === D.it['nav.achats'], 'E5 la langue choisie, puis notée', { de: de.titre, it: it.titre });
  // E6 · (24 déc.) SES barres d'aujourd'hui (`vrm_barres`.tel) décident si la copie notée vaut encore.
  const telJ = { n1: { ids: ['journee', 'vinted', 'ebay', 'garage', 'compta'], connus: ['vinted', 'ebay'] } };
  const barresJ = JSON.stringify({ v: 1, tel: telJ, ordi: {}, rev: 3, at: 1 });
  const casesJ = [{ l: 'Ma journée', t: 'journee' }, { l: 'Vinted', t: 'espace:vinted' }, { l: 'eBay', t: 'espace:ebay' }, { l: 'Stock', t: 'garage' }, { l: 'Argent', t: 'compta' }];
  const copie = (b, v = 2, cases = casesJ) => JSON.stringify({ v, L: 'fr', b, cases });
  const e6 = {
    juste: executer(code, { ls: { ...session, vrm_barres: barresJ, vrm_barre_dessin: copie(JSON.stringify(telJ)) }, search: '?tab=garage' }),
    sansChoix: executer(code, { ls: { ...session, vrm_barre_dessin: copie('null') }, search: '?tab=garage' }),
    changee: executer(code, { ls: { ...session, vrm_barres: JSON.stringify({ v: 1, tel: { n1: { ids: ['journee', 'messages', 'garage'], connus: [] } }, rev: 4, at: 2 }), vrm_barre_dessin: copie(JSON.stringify(telJ)) }, search: '?tab=garage' }),
    retablie: executer(code, { ls: { ...session, vrm_barres: JSON.stringify({ v: 1, tel: {}, rev: 5, at: 3 }), vrm_barre_dessin: copie(JSON.stringify(telJ)) }, search: '?tab=garage' }),
    posee: executer(code, { ls: { ...session, vrm_barres: barresJ, vrm_barre_dessin: copie('null') }, search: '?tab=garage' }),
    illisible: executer(code, { ls: { ...session, vrm_barres: '{', vrm_barre_dessin: copie('') }, search: '?tab=garage' }),
    versionAvant: executer(code, { ls: { ...session, vrm_barre_dessin: copie('null', 1) }, search: '?tab=garage' }),
    sansB: executer(code, { ls: { ...session, vrm_barre_dessin: JSON.stringify({ v: 2, L: 'fr', cases: casesJ }) }, search: '?tab=garage' }),
    // la copie notée AVANT la navigation à deux niveaux (v1, l'ancienne barre) : jamais redessinée, même sans choix
    ancienne: executer(code, { ls: { ...session, vrm_barre_dessin: JSON.stringify({ v: 1, L: 'fr', cases: [{ l: 'Aujourd’hui', t: 'journee' }, { l: 'Annonces', t: 'annonces' }, { l: 'Ventes', t: 'ventes' }, { l: 'Achats', t: 'achats' }, { l: 'Argent', t: 'compta' }] }) }, search: '?tab=ventes' }),
    // l'ancien choix (`vrm_onglets_barre`) n'est plus lu : il ne grise ni ne dessine rien
    ancienChoix: executer(code, { ls: { ...session, vrm_onglets_barre: JSON.stringify({ v: 1, barre: ['journee', 'messages', 'ventes'] }), vrm_barre_dessin: copie('null') }, search: '?tab=garage' }),
    ancienSeul: executer(code, { ls: { ...session, vrm_onglets_barre: JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'achats', 'compta'] }) }, search: '?tab=ventes' }),
  };
  const dessinee = (r) => r.attrs['data-vrm-boot-barre'] === 'vue' && r.cases.map((c) => c.txt).join('|') === casesJ.map((c) => c.l).join('|') && r.cases.findIndex((c) => c.actif) === 3;
  const grise = (r) => !('data-vrm-boot-barre' in r.attrs) && r.cases.every((c) => !c.txt) && r.titre === D.fr[r === e6.ancienne || r === e6.ancienSeul ? 'nav.ventes' : 'nav.garage'];
  // La lecture de l'app (src/barreDessin.js `signatureBarres`) et celle de la forme d'attente sont la MÊME : une copie notée par l'app
  // sous des barres données est redessinée sous ces mêmes barres (ordre des clés, valeurs absentes, autre version, illisible).
  const parite = [null, barresJ, JSON.stringify({ tel: telJ, v: 1 }), JSON.stringify({ v: 1, tel: { ebay: { ids: ['annonces', 'offres', 'commandes'] }, n1: { ids: ['journee', 'compta', 'garage'] } }, rev: 1 }), JSON.stringify({ v: 2, tel: telJ }), JSON.stringify({ v: 1, tel: [] }), '"x"', '{'].map((brut) => {
    const st = brut == null ? {} : { vrm_barres: brut };
    const sig = signatureBarres({ getItem: (k) => (k in st ? st[k] : null) });
    const r = executer(code, { ls: { ...session, ...st, vrm_barre_dessin: copie(sig) }, search: '?tab=garage' });
    return { brut, sig, ok: sig ? dessinee(r) : grise(r) };
  }).filter((x) => !x.ok);
  dit(dessinee(e6.juste) && dessinee(e6.sansChoix) && dessinee(e6.ancienChoix) && grise(e6.changee) && grise(e6.retablie) && grise(e6.posee) && grise(e6.illisible) && grise(e6.sansB) && grise(e6.versionAvant) && grise(e6.ancienne) && grise(e6.ancienSeul) && !parite.length,
    'E6 la copie notée ne vaut que sous SES barres d’aujourd’hui (`vrm_barres`) : changées, rétablies, illisibles ou copie d’avant ⇒ grise ; l’ancien choix n’est plus lu ; même lecture que l’app',
    { ...Object.fromEntries(Object.entries(e6).map(([k, r]) => [k, r.attrs['data-vrm-boot-barre'] === undefined ? 'grise' : r.cases.map((c) => c.txt + (c.actif ? '*' : '')).join('|')])), parite });
  const reg = executer(code, { ls: session, search: '?tab=settings' });
  const msg = executer(code, { ls: n1, search: '?tab=messages' });
  dit(!reg.tete && msg.titre === D.fr['nav.messages'] && msg.attrs['data-vrm-boot-entete'] === 'd' && msg.top === '16px' && 'data-vrm-boot-une' in msg.attrs && msg.ronds === 3 && !msg.cases.some((c) => c.actif),
    'E7 écran sans forme ⇒ rien ; Messages ⇒ le titre sur la ligne de la barre (une seule ligne, refonte du téléphone), retour + 2 ronds, aucun onglet allumé', { reg: !!reg.tete, msg });
  const ordi = executer(code, { ls: session, search: '?tab=achats', largeur: 1512 });
  const places = [['achats', 1280, '272px'], ['journee', 1512, '272px'], ['journee', 1100, '272px'], ['ventes', 1512, '272px'], ['messages', 1280, '272px'], ['garage', 1100, '272px']].map(([t, w, x]) => { const r = executer(code, { ls: session, search: '?tab=' + t, largeur: w }); return { t, w, x, vu: r.left }; }).filter((r) => r.vu !== r.x);
  const mail = executer(code, { ls: session, search: '?tab=emails', largeur: 1512 });
  dit(ordi.titre === D.fr['nav.achats'] && ordi.left === '272px' && ordi.top === '18px' && !('data-vrm-boot-barre' in ordi.attrs) && !places.length && !mail.tete,
    'E7b ordinateur ⇒ le titre à sa place mesurée (1100, 1280, 1512) ; E-mails non posé', { ordi, places, mail: !!mail.tete });
  // E9 · (26 déc., chargement à sa place) LA FORME DES ÉCRANS D'UN SITE : leurs boutons et leurs onglets, écrits dans la langue de l'app,
  //      au téléphone seulement ; la même fonction pour l'app (`window.__vrmFormeEcran`) ; aucun chiffre ; un souvenir abîmé ne casse rien.
  const sansBalise = (h) => String(h).replace(/<[^>]*>/g, '|');
  const NOMS = { ventes: ['vq.expedier', 'vv.seg.route', 'vq.terminees', 'vq.retours', 'vq.annulees', 'vq.toutes', 'v4.imprimer'], annonces: ['v4a.chercher', 'ea.nouveau', 'egalite.etat.enligne', 'v4a.brouillons', 'v4a.toutes', 'v4a.tri.recent'],
    achats: ['a3.o.route', 'a3.o.retirer', 'a3.o.confirmer', 'a3.o.finalisee'], messages: ['verre2.msg.toutes', 'verre2.msg.aRepondre', 'verre2.msg.nonLues'],
    journee: ['v4.vendu.semaine', 'v4.imprimer', 'v2.creerAnnonce', 'v2.dv.titre'] };
  const e9 = [];
  for (const [t, ks] of Object.entries(NOMS)) for (const L of ['fr', 'de']) {
    const r = executer(code, { ls: { ...session, vrm_langue: JSON.stringify(L) }, search: '?tab=' + t }), x = sansBalise(r.formeHtml);
    for (const k of ks) if (!x.includes('|' + D[L][k] + '|')) e9.push(t + ':' + L + ':' + k);
    if (/\d/.test(x)) e9.push(t + ' : un chiffre écrit');
    if (r.formeHtml !== '' && r.formeEcran(t, t === 'journee' ? '' : 'vinted') !== r.formeHtml) e9.push(t + ' : l’app ne dessine pas la même');
  }
  const abime = executer(code, { ls: { ...session, vrm_formes_vues: '{"ventes":{"r":[["x",9]],"l":"<b>"}}', vrm_annonces_pilules_ch: '[]', vrm_tetes_vues: '{"ventes:toutes":"<i>"}' }, search: '?tab=ventes' });
  dit(!e9.length && !ordi.formeHtml && abime.attrs['data-vrm-boot-espace'] === 'attente' && abime.formeHtml && !/<b>"|NaN|<i>"/.test(abime.formeHtml), 'E9 la forme des écrans d’un site : les vrais noms dans la langue de l’app (téléphone), aucun chiffre, la même pour l’app ; un souvenir abîmé ⇒ le défaut', { e9, abime: abime.attrs });
  // E9b · la tête de l'espace : la même clé que la coque (src/navigation/tetesVues.js), le site de la reprise compris.
  const { cleTete } = await import(path.join(R, 'src/navigation/tetesVues.js'));
  const e9b = [];
  for (const [t, sub] of [['annonces', ''], ['annonces', 'ebay'], ['achats', ''], ['ventes', ''], ['ventes', 'toutes'], ['ventes', 'vinted'], ['ventes', 'ebay.offres'], ['messages', ''], ['messages', 'vinted'], ['messages', 'toutes']])
    for (const site of ['vinted', 'ebay', '']) {
      const r = executer(code, { ls: { ...session, vrm_tetes_vues: JSON.stringify({ [cleTete(t, sub || 'ventes')]: site }) }, search: '', poses: { 'data-vrm-boot-ecran': t, ...(sub ? { 'data-vrm-boot-sub': sub } : {}) } });
      if ((r.attrs['data-vrm-boot-espace'] || '') !== site || /bs-egauche/.test(r.tete0) !== !!site) e9b.push([t, sub, site, r.attrs['data-vrm-boot-espace']]);
    }
  dit(!e9b.length, 'E9b la tête « ‹ … ⋯ » : celle de la dernière fois, par la même clé que la coque', e9b);
  // E10 · SA barre dessinée la dernière fois (src/barreDessin.js `vrm_barre_dessin`) : redessinée dès la première image ; une icône
  //       hors liste blanche reste grise (son libellé écrit) ; une autre langue ou rien de noté ⇒ la règle d'avant.
  const icone = (d) => ({ a: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' }, s: '<path d="' + d + '"></path><circle cx="8" cy="21" r="1"></circle>' });
  const julien = { v: 2, L: 'fr', b: 'null', cases: [
    { l: 'Aujourd’hui', t: 'journee', ...icone('M12 2v8') }, { l: 'Annonces', t: 'annonces', ...icone('M3 6h18') }, { l: 'Ventes', t: 'ventes', ...icone('M6 2 3 6v14') },
    { l: 'Vinted', t: 'espace_vinted', a: { viewBox: '0 0 24 24' }, s: '<path d="M1 1" onload="alert(1)"></path>' }, { l: 'Plus', t: '', a: { viewBox: '0 0 24 24' }, s: '<script>alert(1)</script>' }] };
  const vu = executer(code, { ls: { ...n1, vrm_barre_dessin: JSON.stringify(julien) }, search: '?tab=ventes', tard: true });
  const sansCopie = executer(code, { ls: { ...n1 }, search: '?tab=ventes' });
  const autreL = executer(code, { ls: { ...n1, vrm_langue: '"de"', vrm_barre_dessin: JSON.stringify(julien) }, search: '?tab=ventes' });
  const quatre = executer(code, { ls: { ...n1, vrm_barre_dessin: JSON.stringify({ ...julien, cases: julien.cases.slice(0, 4) }) }, search: '?tab=annonces' });
  // (26 déc.) dans l'espace d'un site, SA barre (sa propre copie), jamais celle du niveau 1
  const enEsp = executer(code, { ls: { ...session, vrm_tetes_vues: '{"ventes:toutes":"vinted"}', vrm_barre_dessin: JSON.stringify(julien), 'vrm_barre_dessin:vinted': JSON.stringify({ ...julien, cases: julien.cases.slice(1, 4) }) }, search: '?tab=ventes' });
  const enEspSans = executer(code, { ls: { ...session, vrm_tetes_vues: '{"ventes:toutes":"vinted"}', vrm_barre_dessin: JSON.stringify(julien) }, search: '?tab=ventes' });
  const toutHtml = vu.cases.map((c) => c.html).join('');
  dit(vu.attrs['data-vrm-boot-barre'] === 'vue' && vu.cases.map((c) => c.txt).join('|') === julien.cases.map((c) => c.l).join('|') && vu.cases.findIndex((c) => c.actif) === 2 && vu.cases.filter((c) => c.actif).length === 1
    && /<svg[^>]*viewBox="0 0 24 24"[^>]*><path d="M6 2 3 6v14"><\/path><circle cx="8" cy="21" r="1"><\/circle><\/svg>/.test(vu.cases[2].html)
    && !/onload|script|alert/i.test(toutHtml) && vu.cases[3].html.startsWith('<i>') && vu.cases[4].html.startsWith('<i>')
    && enEsp.cases.map((c) => c.txt).join('|') === 'Annonces|Ventes|Vinted' && enEsp.cases[1].actif && !('data-vrm-boot-barre' in enEspSans.attrs)
    && !('data-vrm-boot-barre' in sansCopie.attrs) && !('data-vrm-boot-barre' in autreL.attrs)
    && quatre.cases.length === 4 && quatre.colonnes === 'repeat(4,1fr)' && quatre.cases.findIndex((c) => c.actif) === 1,
    'E10 SA barre notée sur l’appareil ⇒ redessinée dès la première image (libellés, onglet allumé, tracés relus par liste blanche) ; sans copie ou autre langue ⇒ grise', { vu: vu.cases.map((c) => c.txt + (c.actif ? '*' : '')), html: toutHtml.slice(0, 300), sansCopie: sansCopie.attrs['data-vrm-boot-barre'], autreL: autreL.attrs['data-vrm-boot-barre'], quatre: { n: quatre.cases.length, col: quatre.colonnes } });
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  const iTh = html.indexOf('src="/demarrage-theme.js"'), iT = html.indexOf('src="/demarrage-titres.js"'), iBody = html.indexOf('<body'), iSq = html.indexOf('data-boot-squelette');
  const tard = executer(code, { ls: session, search: '?tab=ventes', tard: true });
  const cache = /html\[data-vrm-boot-attend\]:not\(\[data-vrm-boot-pose\]\) #vrm-demarrage \.vrm-boot-sq\s*\{\s*visibility:\s*hidden/.test(html);
  dit(iTh > 0 && iT > iTh && iT < iBody && iBody < iSq && tard.avantForme === 0 && tard.titre === D.fr['nav.ventes'] && tard.formeHtml
    && tard.attendAvant && 'data-vrm-boot-pose' in tard.attrs && cache && !('data-vrm-boot-attend' in rien.attrs)
    && !/getItem\('vrm_session'\)\s*\)\s*\./.test(code) && !/JSON\.parse\(lire\('vrm_session'/.test(code),
    'E8 index.html charge le script dans <head>, après le thème : la forme est posée dès que l’analyseur l’écrit (jamais peinte sans son titre) ; la session n’est jamais lue', { iTh, iT, iBody, iSq, cache, tard: { avant: tard.avantForme, attend: tard.attendAvant, titre: tard.titre } });
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
