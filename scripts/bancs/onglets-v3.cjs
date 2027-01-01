// ════════════════════════════════════════════════════════════════════════════
//  BANC « ONGLETS v3 » (8 déc.) — la maquette v3 VALIDÉE par Julien, mesurée sur l'app RENDUE.
//
//  Julien (8 déc.) : « Tu appliques exactement ce que j'ai validé, je ne tolère pas autre chose » ; « il ne doit pas y avoir
//  de bug visuel, que ça ne bouge pas au chargement ». Ses captures iPhone (390 pt, sombre) montraient du contenu peint
//  AU-DESSUS de la barre du haut, sous la barre d'état. La maquette : v3.html (src/natif/v3.css en recopie chaque mesure).
//
//    node scripts/bancs/onglets-v3.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · ONGLETS=journee,… · VUES=390-sombre,…)
//    NAVIGATEUR=webkit : WebKit (le moteur de Safari) avec l'appareil « iPhone 13 » de Playwright ; Chromium par défaut,
//    même appareil émulé (390 × 844, tactile, échelle 3) avec la zone du haut de l'iPhone (47 px en haut, 34 en bas).
//
//  Vrai `dist/`, base INVENTÉE (design-passe + `_base-messages-stock`, rien de réel). Vues : 390 sombre, 390 clair, 1512
//  sombre, 1512 clair. Onglets : Aujourd'hui, Annonces, Ventes, Achats, Achats · À retirer, Argent. On juge par la GÉOMÉTRIE et des
//  attributs (jamais un libellé) :
//    V1 · rien ne bouge au chargement : la lecture de la base est TENUE ; les rectangles de la tête (barre, titre, icônes),
//         de la barre d'onglets et de la première rangée de pilules / capsule sont relevés pendant l'attente, puis après la
//         lecture — aucun n'a bougé (> 0,5 px) ; et la somme des `layout-shift` (PerformanceObserver, hors geste) vaut 0
//         (Chromium ; WebKit ne publie pas cette mesure : les rectangles image par image la remplacent) ;
//    V2 · rien n'est peint au-dessus du bas de la barre du haut, page défilée (`elementFromPoint` sur une grille) — la
//         barre et la zone du haut (`env(safe-area-inset-top)`) sont UN bloc opaque ;
//    V3 · aucun débordement de côté, aucun texte rogné dans une pilule, une tuile, une ligne (scrollWidth > clientWidth
//         sans points de suspension) ;
//    V4 · la gouttière de 16 px (390) ;  (9 déc. : 22, maquette v4)
//    V5 · cibles ≥ 44 × 44 au doigt (le dessin + sa zone ::after) : pilules, choix de capsule, icônes de la barre, onglets ;
//    V6 · aucune transformation laissée par une animation (translate / scale ≠ 1) une fois l'écran posé ;
//    V14 · aucun reste de code écrit à l’écran (« : null} », « undefined », « NaN », « [object Object] »).
//    V13 · en sombre, aucune grande surface d'ardoise BLEUTÉE (B − R ≥ 6) : chaque surface est sur les gris `--n-v3-*` ;
//    V1T · (vrai téléphone) une copie d'écran d'une version d'avant rangée, la base en trois vagues : chaque bloc à sa place finale dès sa première image ;
//    V12 · le thème choisi tient du premier rendu à la fin (la racine ne porte jamais l'autre ; le fond de la page le suit) ;
//    V7 · la pilule ou le choix ACTIF est une tuile éclaircie + diode (20 déc. ; avant : plein d'encre), texte ≥ 4,5:1 ; la barre
//         d'Argent (21 déc.) : sa tuile à diode, rayon ≤ 12, graisse ≥ 600, jamais un aplat (sa propre règle, voir la boucle) ;
//    V8 · la géométrie de la v3 : barre (titre 32/700 s’il tient, sinon 26 puis 21, jamais coupé, à 16 px, SUR la ligne des icônes de 36, écart 8, dernière à 16 px du
//         bord) ; pilules 32 de haut, rondes, 6 px entre deux ; capsule 40 (choix 32) ; héros rayon 20 ; tuiles rayon 18 ;
//         liste groupée rayon 18 à 16 px des bords ; barre d'onglets 84 (50 + la zone du bas), icône active dans 56 × 34 ;
//    V9 · (8 déc., Julien sur Ventes : « l'écriture tu peux la mettre en pop up mais là ça gâche la vue ») une alerte est UNE ligne
//         de 44 au plus ; aucun paragraphe de plus de deux lignes posé sur l'écran (l'explication va dans la feuille) ;
//    V10 · aucun bloc peint ou cerclé ne sort de la gouttière de 16 (sauf les barres pleine largeur et ce qui défile de côté) ;
//    V11 · des cartes régulières : dans une liste groupée, les rangées à photo ont TOUTES la même hauteur ; les tuiles d'une rangée aussi.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_milieu-de-mois.cjs');   // (1er janv.) le 1er du mois, Argent n'a aucune vente : « Aucune vente », pas de graphique à juger (V16)
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';   // (9 déc.) les photos inventées de la maquette v4
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
// (9 déc.) DEMO=1 : la base de démonstration INVENTÉE qui reproduit le contenu des maquettes v4 (captures côte à côte).
const DEMO = process.env.DEMO === '1';
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer, estWebkit } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
// (9 déc.) Les écrans refaits en v4 et mis en ligne : Aujourd'hui, Ventes, Achats (+ À retirer), Argent. Annonces n'est pas encore
// refaite (groupe v4-annonces) : elle reste jugeable par ONGLETS=annonces, et rejoindra cette liste avec sa refonte.
const ONGLETS = String(process.env.ONGLETS || 'journee,ventes,achats,retirer,argent').split(',').filter(Boolean);
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const HAUT = estWebkit ? 0 : 47, BAS = estWebkit ? 0 : 34;
const URL_ONGLET = { journee: 'journee', annonces: 'annonces', ventes: 'ventes', achats: 'achats', retirer: 'achats', argent: 'compta', messages: 'messages' };   // (10 déc.) messages : ONGLETS=messages, la liste v4 chargée avec son écran
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};

// ── Avant tout script : la mesure du chargement (layout-shift et rectangles image par image) ──
function sonde() {
  const S = window.__v3 = { cls: 0, sources: [], sauts: [], prec: null, fini: false };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue;
      // (11 déc., decisions-expliquees) L'ÎLE du haut (position fixe, elle ne pousse rien) s'ouvre en grandissant : comme ses rectangles
      // (V1, `.n-ile-zone` écartée plus bas), ses décalages se comptent À PART (`clsIle`) ; un décalage qui touche AUSSI autre chose compte.
      const src = e.sources || []; if (src.length && src.every((x) => x.node && x.node.nodeType === 1 && x.node.closest && x.node.closest('.n-ile-zone'))) { S.clsIle = (S.clsIle || 0) + e.value; continue; }
      // (1er janv.) Artefact de Chrome, pas un mouvement : quand l'ancêtre d'une barre FIXE passe de caché à montré, il donne le rectangle
      // « d'avant » dans le repère de la barre elle-même (« Comptes » 8,8 → 468,8 alors que, relevé à CHAQUE image, il est resté à 468).
      // Écarté seulement si le rectangle d'avant est EXACTEMENT la place du nœud dans SA barre fixe ; un vrai glissement ne l'est pas.
      const dansFixe = (x) => { let f = x.node && x.node.nodeType === 1 ? x.node : null; while (f && getComputedStyle(f).position !== 'fixed') f = f.parentElement; if (!f) return false;
        const b = f.getBoundingClientRect(); if (b.x < 24 && b.y < 24) return false; return Math.abs(x.previousRect.x - (x.currentRect.x - b.x)) < 1 && Math.abs(x.previousRect.y - (x.currentRect.y - b.y)) < 1 && x.previousRect.width === x.currentRect.width; };
      if (src.length && src.every(dansFixe)) { S.clsFixe = (S.clsFixe || 0) + e.value; continue; }
      S.cls += e.value;
      if (S.sources.length < 8) for (const s of e.sources || []) { const n = s.node; S.sources.push((n && n.nodeType === 1 ? (n.className && typeof n.className === 'string' ? n.tagName.toLowerCase() + '.' + n.className.split(' ')[0] : n.tagName.toLowerCase()) : n ? '#texte' : '?') + ` ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}` + (Math.round(s.previousRect.x) !== Math.round(s.currentRect.x) || Math.round(s.previousRect.width) !== Math.round(s.currentRect.width) ? ` (x ${Math.round(s.previousRect.x)}→${Math.round(s.currentRect.x)}, l ${Math.round(s.previousRect.width)}→${Math.round(s.currentRect.width)})` : '') + (n && n.nodeType === 1 && n.textContent ? ` « ${n.textContent.trim().slice(0, 20)} »` : '') + ` @${Math.round(e.startTime)} ms`); } } })
      .observe({ type: 'layout-shift', buffered: true });
    S.mesure = true;
  } catch (_) { S.mesure = false; }
  // V12 · le thème : chaque valeur que la racine a portée depuis le premier octet (un thème posé APRÈS la peinture,
  // ou repris par une lecture du nuage, s'y voit — « clair » rendu sombre à 1512, 8 déc.)
  S.themes = [];
  try { const noter = () => { const v = document.documentElement.getAttribute('data-theme'); if (v && S.themes[S.themes.length - 1] !== v) S.themes.push(v); };
    new MutationObserver(noter).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); noter(); } catch (_) {}
  const SEL = '.n-barre-titre, .n-barre-titre h1, .n-onglets, [data-n-rangee-pilules], .n-v3-capsule, .n-segmente';
  const tour = () => {
    if (S.fini) return;
    try {
      const m = new Map();
      for (const el of document.querySelectorAll(SEL)) { if (!el.getClientRects().length || el.closest('[hidden],[data-ecran-cache],.n-feuille,[inert]')) continue;
        const r = el.getBoundingClientRect(); m.set(el, [r.left, r.top + scrollY, r.width, r.height].map(Math.round)); }
      if (S.prec) for (const [el, v] of m) { const p = S.prec.get(el); if (p && v.some((x, i) => Math.abs(x - p[i]) > 0.5) && S.sauts.length < 20) S.sauts.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} Δ${v.map((x, i) => x - p[i]).join(',')}`); }
      S.prec = m;
    } catch (_) {}
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

// ── Les rectangles qui ne doivent pas bouger entre l'attente et la lecture ──
function rectsStables() {
  const out = {};
  const vu = (e) => e && e.getClientRects().length && !e.closest('[hidden],[data-ecran-cache],.n-feuille,[inert],.vrm-attente-cache') && getComputedStyle(e).visibility !== 'hidden';
  const poser = (cle, e) => { if (!vu(e)) return; const r = e.getBoundingClientRect(); out[cle] = [r.left, r.top, r.width, r.height].map((x) => Math.round(x * 2) / 2); };
  const barre = [...document.querySelectorAll('.n-barre-titre')].find(vu);
  poser('barre', barre);
  if (barre) { poser('titre', barre.querySelector('h1')); [...barre.querySelectorAll('.n-barre-droite button')].filter(vu).forEach((b, i) => poser('icone' + i, b)); }
  poser('onglets', document.querySelector('.n-onglets'));
  const main = document.querySelector('.vrm-main') || document.body;
  [...main.querySelectorAll('[data-n-rangee-pilules], .n-v3-capsule')].filter(vu).slice(0, 2).forEach((e, i) => poser('rangee' + i, e));
  return out;
}

// ── Dans la page : la mesure de l'écran posé ──
function juger({ W, sombre, onglet }) {
  // (9 déc., maquette v4 validée) la gouttière du téléphone : 22 ; (26 déc., refonte du téléphone) 16 pour les écrans d'un site refaits.
  const REFAIT = W < 768 && ['annonces', 'ventes', 'messages', 'achats', 'retirer', 'argent'].includes(onglet);
  const G4 = REFAIT ? 16 : 22;
  const out = { recouvre: [], dessus: [], deborde: [], rogne: [], gouttiere: [], cibles: [], transfo: [], encre: [], geo: [], alerte: [], bord: [], hauteurs: [], vus: { pilules: 0, blocs: 0, v4: !!document.querySelector('[data-v4-journee] .n-v4-heros [data-v4-vendu], [data-v4-journee] [data-v4-vendu]') } };
  // V20 · (1er janv., Achats 1512 : « Comptes » posé sur « Vinted lu à 15:01 ») à l'ordinateur, rien ne se recouvre sur la ligne du titre
  if (W > 1000 ) { const vu = (e) => { const b = e.getBoundingClientRect(); return b.width > 4 && b.height > 4 && b.top < 64 && getComputedStyle(e).visibility !== 'hidden'; };
    const L = [...document.querySelectorAll('.vrm-main h1, .vrm-main .vrm-aide-bouton, .vrm-main .av3-puce, .vrm-main .vms-tuile, .vrm-main .n-fsc-colle button')].filter(vu).map((e) => { let b = e.getBoundingClientRect(); if (e.tagName === 'H1') { const r = document.createRange(); r.selectNodeContents(e); b = r.getBoundingClientRect(); } return { e, b }; });
    out.vus.ligneTitre = L.length;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j]; if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
      const x = Math.min(A.b.right, B.b.right) - Math.max(A.b.left, B.b.left), y = Math.min(A.b.bottom, B.b.bottom) - Math.max(A.b.top, B.b.top); if (x > 2 && y > 2) out.recouvre.push(`« ${A.e.textContent.trim().slice(0, 24)} » et « ${B.e.textContent.trim().slice(0, 24)} » sur ${Math.round(x)} px`); } }
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.closest('[hidden],[inert],[data-ecran-cache],.vrm-sr-only,.sr-only,.n-lu-seul,.n-feuille,[role="dialog"]')) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.top < innerHeight; };
  const nom = (el) => { const c = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 1).map((a) => `[${a.name}]`).join('');
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''}${d} « ${(el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 26)} »`; };
  const rgba = (s) => { const t = String(s || ''); const c = t.match(/color\(srgb ([^)]+)\)/); if (c) { const p = c[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    const m = t.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const peint = (cs) => { const b = rgba(cs.backgroundColor); return (b && b.a > 0.05) || (cs.backgroundImage !== 'none' && !/url\(/.test(cs.backgroundImage)); };
  const borde = (cs) => ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0 && (rgba(cs['border' + k + 'Color']) || { a: 0 }).a > 0.05) || /inset 0px 0px 0px 1px/.test(cs.boxShadow);
  const main = document.querySelector('.vrm-main') || document.body;
  const barre = [...document.querySelectorAll('.n-barre-titre')].find(vis) || null;
  const rb = barre ? barre.getBoundingClientRect() : null;
  const tel = W < 600;
  const defileCote = (el) => { for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (/(auto|scroll)/.test(cs.overflowX) && q.scrollWidth > q.clientWidth + 1) return q; } return null; };
  // (1er janv. 2027, la ligne de la semaine) Un TRAIT (le dessin d'un <svg>, jamais un texte ni une boîte) qui part d'avant le bord et que SON graphique COUPE dans l'écran ne
  // dépasse de rien : rien n'est peint dehors. Le cadre lui-même reste jugé comme tout le reste.
  const traitCoupe = (el) => { if (!/^(path|line|polyline)$/i.test(el.tagName)) return false; const fig = el.closest('[role="img"], figure'); if (!fig) return false; for (let q = el.parentElement; q && fig.contains(q); q = q.parentElement) { if (!/(hidden|clip)/.test(getComputedStyle(q).overflowX) || q.ownerSVGElement || q.tagName.toLowerCase() === 'svg') continue; const c = q.getBoundingClientRect(); return c.left >= -1 && c.right <= innerWidth + 1; } return false; };
  const zone = (el) => { // la zone touchée : le rectangle, agrandi par un ::after positionné (inset négatif)
    const r = el.getBoundingClientRect(); const a = getComputedStyle(el, '::after');
    if (!a || a.content === 'none' || a.content === 'normal' || a.position !== 'absolute') return { l: r.width, h: r.height };
    const v = (x) => (x === 'auto' ? 0 : -Math.min(0, parseFloat(x) || 0));
    return { l: r.width + v(a.left) + v(a.right), h: r.height + v(a.top) + v(a.bottom) };
  };

  // V2 · au-dessus du bas de la barre : seulement la barre
  // (23 déc., navigation « comme Boursorama ») Dans l'ESPACE d'un site, le bloc du haut est la tête de l'espace (« ‹ · Vinted · ⋯ »,
  // collée à 0, opaque, elle porte la zone du haut) PUIS la barre du titre, collée juste dessous.
  const bandeauV2 = tel ? [...document.querySelectorAll('[data-esp-bandeau]')].find((b) => { const r = b.getBoundingClientRect(), c = getComputedStyle(b); return r.height > 0 && c.visibility !== 'hidden' && !b.closest('[aria-hidden="true"]'); }) || null : null;
  if (tel && rb) {
    for (const y of [1, 12, 30, 46, Math.max(2, (rb.top + rb.bottom) / 2), Math.max(2, rb.bottom - 2)]) {
      if (y > rb.bottom - 1) continue;
      for (const x of [4, 60, 140, 200, 260, 330, W - 4]) {
        const e = document.elementFromPoint(x, y); if (!e) { out.dessus.push({ x, y, quoi: 'rien (trou)' }); continue; }
        if (e.closest('.n-barre-titre')) continue;
        if (bandeauV2 && bandeauV2.contains(e)) continue;   // (23 déc.) dans un espace, la tête de l'espace fait partie du bloc du haut
        if (e.closest('.n-ile-zone,.vrm-toasts,.vrm-neuf-hote')) continue;
        out.dessus.push({ x, y: Math.round(y), quoi: nom(e) });
      }
    }
    const cs = getComputedStyle((REFAIT && barre.closest('.n-v3-bloc')) || barre); const fond = rgba(cs.backgroundColor);
    if (!fond || fond.a < 0.999) out.dessus.push({ x: 0, y: 0, quoi: `barre pas opaque (${cs.backgroundColor})` });
    if (bandeauV2) {
      const rbd = bandeauV2.getBoundingClientRect(); const fb = rgba(getComputedStyle(bandeauV2).backgroundColor);
      if (rbd.top > 0.5) out.dessus.push({ x: 0, y: Math.round(rbd.top), quoi: 'tête de l’espace pas collée en haut' });
      // (26 déc., refonte du téléphone) UNE ligne : la tête de l'espace (transparente) est posée SUR la barre du titre, opaque, à la même place.
      const uneLigne = REFAIT && Math.abs(rb.top - rbd.top) <= 0.5;
      if (uneLigne) { const fo = rgba(getComputedStyle(barre.closest('.n-v3-bloc') || barre).backgroundColor); if (!fo || fo.a < 0.999) out.dessus.push({ x: 0, y: 0, quoi: 'la ligne du haut n’est pas opaque' }); }
      else if (!fb || fb.a < 0.999) out.dessus.push({ x: 0, y: 0, quoi: `tête de l’espace pas opaque (${getComputedStyle(bandeauV2).backgroundColor})` });
      if (!uneLigne && Math.abs(rb.top - rbd.bottom) > 0.5) out.dessus.push({ x: 0, y: Math.round(rb.top), quoi: `barre pas collée sous la tête de l’espace (${Math.round(rb.top)} ≠ ${Math.round(rbd.bottom)})` });
    } else if (rb.top > 0.5) out.dessus.push({ x: 0, y: Math.round(rb.top), quoi: 'barre pas collée en haut' });
  }
  // V3 · débordement, textes rognés
  if (document.scrollingElement.scrollWidth > innerWidth + 1) out.deborde.push({ quoi: 'la page défile de côté', de: document.scrollingElement.scrollWidth - innerWidth });
  for (const el of main.querySelectorAll('*')) {
    if (out.deborde.length > 12) break;
    const r = el.getBoundingClientRect(); if (r.right <= innerWidth + 1 && r.left >= -1) continue;
    if (!vis(el) || defileCote(el) || traitCoupe(el)) continue;
    out.deborde.push({ quoi: nom(el), de: Math.round(Math.max(r.right - innerWidth, -r.left)) });
  }
  for (const el of main.querySelectorAll('.n-v3-pilule, .n-v3-capsule-choix, .n-v3-tuile-valeur, .n-v3-heros-valeur, .n-v3-ligne-valeur, .n-v3-alerte-lien, .n-v3-entete-action, .n-barre-titre h1')) {
    if (!vis(el) || defileCote(el)) continue;
    const cs = getComputedStyle(el); if (cs.textOverflow === 'ellipsis' && el.matches('.n-barre-titre h1')) continue;
    // (8 déc.) le TEXTE rogné : l'étendue du texte contre la boîte de contenu (scrollWidth comptait aussi la zone au doigt ::after
    // de WebKit, qui déborde de 3 px par construction et ne rogne rien)
    const rg = document.createRange(); rg.selectNodeContents(el.querySelector(':scope > .n-v3-pilule-texte') && el.querySelector(':scope > select') ? el.querySelector(':scope > .n-v3-pilule-texte') : el); const tx = rg.getBoundingClientRect(); const bx = el.getBoundingClientRect();   // une pilule à menu : son libellé (le <select> transparent n'est pas du texte montré)
    const pg = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), pd = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth);
    const de = Math.max(tx.right - (bx.right - pd), (bx.left + pg) - tx.left);
    if (tx.width && de > 1 && cs.textOverflow !== 'ellipsis') out.rogne.push({ quoi: nom(el), de: Math.round(de) });
  }
  if (barre) { const h = barre.querySelector('h1'); if (h && vis(h) && h.scrollWidth > h.clientWidth + 1) out.rogne.push({ quoi: 'titre coupé ' + nom(h), de: h.scrollWidth - h.clientWidth }); }
  // V4 · gouttière
  if (tel) {
    for (const el of main.querySelectorAll('.n-v3-liste, .n-v3-tuiles, .n-v3-heros, .n-v3-alerte, .n-v3-capsule, .n-groupe-carte, .n-carte, section, article')) {
      if (out.gouttiere.length > 12) break;
      if (!vis(el) || defileCote(el)) continue;
      // (14 déc., intégration) une bande qui défile ELLE-MÊME de côté (les statuts de Ventes sur une ligne, 13 déc.) va d'un bord à l'autre
      // exprès (une case coupée l'est AU bord) ; sa première case est à la gouttière par son padding — comme V10, ce qui défile de côté est à part.
      { const cx = getComputedStyle(el); if (/(auto|scroll)/.test(cx.overflowX) && el.scrollWidth > el.clientWidth + 1) continue; }
      const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 20) continue;
      const cs = getComputedStyle(el); if (!peint(cs) && !borde(cs) && !el.matches('.n-v3-tuiles')) continue;
      let dans = false; for (let q = el.parentElement; q && q !== main; q = q.parentElement) { const c2 = getComputedStyle(q); if ((peint(c2) || borde(c2)) && q.getBoundingClientRect().width < innerWidth - 1) { dans = true; break; } } if (dans) continue;
      out.vus.blocs++;
      if (Math.abs(r.left - G4) > 0.6 || Math.abs(innerWidth - r.right - G4) > 0.6) out.gouttiere.push({ quoi: nom(el), g: Math.round(r.left), d: Math.round(innerWidth - r.right) });
    }
  }
  // V5 · cibles, V7 · encre
  const min = tel ? 43.5 : 31.5;
  const controles = [...main.querySelectorAll('.n-v3-pilule, .n-v3-capsule-choix, .n-v3-lien, button.n-v3-alerte, button.n-v3-tuile, [data-n-pilule], .n-segmente-choix')].filter(vis);
  if (barre) controles.push(...[...barre.querySelectorAll('.n-barre-droite button')].filter(vis));
  controles.push(...[...document.querySelectorAll('.n-onglets .n-onglet')].filter(vis));
  const vusC = new Set(), pleinsRepos = [];
  for (const p of controles) {
    if (vusC.has(p)) continue; vusC.add(p);
    const r = p.getBoundingClientRect(); const coupee = r.right > innerWidth - 2 || r.left < 2;
    const z = zone(p);
    if (z.h < min || (!coupee && z.l < min)) out.cibles.push({ quoi: nom(p), l: Math.round(z.l), h: Math.round(z.h) });
    if (!p.matches('.n-v3-pilule, .n-v3-capsule-choix, [data-n-pilule], .n-segmente-choix')) continue;
    out.vus.pilules++;
    const actif = p.getAttribute('aria-pressed') === 'true' || p.getAttribute('aria-checked') === 'true' || p.classList.contains('is-actif');
    const cs = getComputedStyle(p); const b = rgba(cs.backgroundColor), c = rgba(cs.color);
    const plein = b && b.a > 0.5;
    // ⚠️ (30 déc.) À L'ORDINATEUR, la refonte du 26 déc. (maquette validée par Julien) : « Onglets d'une page (segmentés et pilules de
    // navigation) : un mot souligné » (src/natif/refonte-ordi.css §94, refonte-argent.css, refonte-ventes.css). La case prise est un MOT
    // SOULIGNÉ (trait de 2 px de la couleur, sans aplat, texte ≥ 4,5:1 sur la page) ; une case au repos n'a ni trait ni aplat. La puce
    // du site (`.n-fsc-fusion`) ouvre une feuille : ce n'est pas un état (la même exception qu'au téléphone, plus bas).
    if (!tel && actif && p.matches('.n-fsc-fusion')) continue;
    if (!tel && p.matches('.n-segmente-choix, [data-arg-pilules] [data-section]')) {
      const trait = parseFloat(cs.borderBottomWidth) >= 2 && (rgba(cs.borderBottomColor) || { a: 0 }).a > 0.5, aplat = b && b.a > 0.05;
      const fpS = (() => { for (const x of [main, document.body, document.documentElement]) { const f = x && rgba(getComputedStyle(x).backgroundColor); if (f && f.a > 0.5) return f; } return sombre ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }; })();
      const rS = c ? (Math.max(lum(fpS), lum(c)) + 0.05) / (Math.min(lum(fpS), lum(c)) + 0.05) : 0;
      if (actif ? (!trait || aplat || rS < 4.5) : (trait || aplat)) out.encre.push({ quoi: nom(p), fond: actif ? `mot souligné attendu : trait ${cs.borderBottomWidth} ${cs.borderBottomColor}, fond ${cs.backgroundColor}, texte ${rS.toFixed(2)}:1` : `case au repos : trait ${trait}, fond ${cs.backgroundColor}` });
      continue;
    }
    // ⚠️ (21 déc., décision de Julien : « les boutons arrondis comme ça, j'aime pas trop » ; décision 2 du coordinateur) V7 « plein
    // d'encre » RETIRÉ le 21 déc. pour la SEULE barre d'Argent (`data-arg-pilules`, `data-arg-nav-large`) : elle est devenue une tuile à
    // diode (ordi-sobre.css 5b). À sa place, plus strict que le plein : la page prise est une tuile (rayon ≤ 12, jamais un aplat blanc
    // ni un aplat d'encre), porte une DIODE visible (6 px, opaque), son texte est en graisse ≥ 600 et lisible (≥ 4,5:1 sur le fond de
    // la page) ; une page au repos n'a ni diode ni aplat.
    if (p.closest('[data-arg-pilules], [data-arg-nav-large]') && !p.matches('.n-v3-grand')) {
      // Le rayon PEINT : B21 (boutons-parfaits.css, 20 déc.) pose 14 avec un bord transparent de 4 (la cible de 44) ⇒ 10 à l'œil ;
      // le fond est coupé au bord intérieur (background-clip: padding-box), son rayon = rayon − bord.
      const bordT = /rgba?\([^)]*,\s*0\)|transparent/.test(cs.borderTopColor) ? parseFloat(cs.borderTopWidth) || 0 : 0;
      const av = getComputedStyle(p, '::before'); const rad = Math.max(0, (parseFloat(cs.borderTopLeftRadius) || 0) - (cs.backgroundClip === 'padding-box' ? bordT : 0));
      // (30 déc.) Au téléphone, la diode de la page prise est un FOND (radial-gradient, boutons-parfaits.css B21) et le ::before est
      // retiré exprès (ordi-sobre.css, « 26 déc., capture iPhone de Julien : un seul point ») : l'un OU l'autre est la diode.
      const diode = (av && av.content !== 'none' && parseFloat(av.width) >= 5 && parseFloat(av.width) <= 8 && Number(av.opacity) === 1 && (rgba(av.backgroundColor) || { a: 0 }).a > 0.5)
        || (tel && /radial-gradient/.test(cs.backgroundImage));
      let fondPage = null; for (let x = p.parentElement; x && !fondPage; x = x.parentElement) { const f = rgba(getComputedStyle(x).backgroundColor); if (f && f.a > 0.5) fondPage = f; }
      fondPage = fondPage || { r: 255, g: 255, b: 255, a: 1 };
      const ratio = c ? (Math.max(lum(fondPage), lum(c)) + 0.05) / (Math.min(lum(fondPage), lum(c)) + 0.05) : 0;
      if (actif) {
        const blanc = b && b.a > 0.5 && lum(b) > 0.85, encre = b && b.a > 0.5 && lum(b) < 0.02;
        if (rad > 12 || blanc || encre || !diode || Number(cs.fontWeight) < 600 || ratio < 4.5) out.encre.push({ quoi: nom(p), fond: `tuile à diode attendue : rayon ${rad}, fond ${cs.backgroundColor}, diode ${diode}, graisse ${cs.fontWeight}, texte ${ratio.toFixed(2)}:1` });
      } else if (diode || plein || rad > 12) out.encre.push({ quoi: nom(p), fond: `page au repos : diode ${diode}, fond ${cs.backgroundColor}, rayon ${rad}` });
      continue;
    }
    if (actif && REFAIT) {
      // (26 déc.) la case choisie : la teinte de la couleur, un filet de la couleur, un texte lisible (≥ 4,5:1 sur le fond de la page).
      if (p.matches('.n-fsc-fusion')) continue;   // la puce du site ouvre une feuille : ce n'est pas un état
      const f0 = rgba(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0 }, fs = b && b.a < 1 ? { r: b.r * b.a + f0.r * (1 - b.a), g: b.g * b.a + f0.g * (1 - b.a), b: b.b * b.a + f0.b * (1 - b.a) } : b || f0;
      const rt = c ? (Math.max(lum(fs), lum(c)) + 0.05) / (Math.min(lum(fs), lum(c)) + 0.05) : 0; const bt = rgba(cs.borderTopColor);
      if (!(b && b.a >= 0.08) || !(parseFloat(cs.borderTopWidth) >= 1 && bt && bt.a > 0.5) || rt < 4.5) out.encre.push({ quoi: nom(p), fond: `case choisie : fond ${cs.backgroundColor}, filet ${cs.borderTopColor}, texte ${rt.toFixed(2)}:1` });
      continue;
    }
    if (actif && !p.matches('.n-v3-grand')) {
      // (20 déc., logo-extension-sites — Julien : plus de capsule pleine) l'actif est UNE TUILE ÉCLAIRCIE d'un cran (l'encre à 8–35 %
      // sur le fond) portant une DIODE (radial-gradient du fond) ; avant : pleine d'encre. Le texte reste lisible : ≥ 4,5:1 sur la tuile
      // posée sur le fond de la page.
      const fp = (() => { for (const x of [main, document.body, document.documentElement]) { const f = x && rgba(getComputedStyle(x).backgroundColor); if (f && f.a > 0.5) return f; } return sombre ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }; })();
      const tuile = b && b.a >= 0.08 && b.a <= 0.35 && /radial-gradient/.test(cs.backgroundImage);
      const vu = tuile ? { r: b.r * b.a + fp.r * (1 - b.a), g: b.g * b.a + fp.g * (1 - b.a), b: b.b * b.a + fp.b * (1 - b.a), a: 1 } : b;
      const ratioT = vu && c ? (Math.max(lum(vu), lum(c)) + 0.05) / (Math.min(lum(vu), lum(c)) + 0.05) : 0;
      const ok = tuile && ratioT >= 4.5;
      if (!ok) out.encre.push({ quoi: nom(p), fond: tuile ? `tuile, texte ${ratioT.toFixed(2)}:1` : (plein ? 'plein ' + cs.backgroundColor : 'aucun') });
      // (8 déc., revue de Julien) le TEXTE de l'actif, pas seulement le bouton : un libellé qui garde l'encre d'un autre calque
      // (« Toutes » noir sur noir au clair) est illisible. Chaque élément qui porte du texte, contraste ≥ 4,5 sur le plein.
      if (plein) for (const t of [p, ...p.querySelectorAll('*')]) {
        if (![...t.childNodes].some((x) => x.nodeType === 3 && /\S/.test(x.nodeValue)) || !vis(t)) continue;
        const ct = rgba(getComputedStyle(t).color);
        const ratio = ct ? (Math.max(lum(b), lum(ct)) + 0.05) / (Math.min(lum(b), lum(ct)) + 0.05) : 0;
        if (!ct || ratio < 4.5) out.encre.push({ quoi: nom(p) + ' › ' + nom(t), fond: `texte ${getComputedStyle(t).color} sur ${cs.backgroundColor} (${ratio.toFixed(2)}:1)` });
      }
    } else if (!actif && !p.matches('.n-v3-grand') && plein && (sombre ? lum(b) > 0.5 : lum(b) < 0.1)) pleinsRepos.push(p);
  }
  // (30 déc.) §7 : UN bouton plein par écran au plus (« Relier achats et ventes », l'action d'Achats à l'ordinateur, refonte du 26 déc.,
  // src/natif/refonte-achats.css) ; deux pilules pleines au repos, c'est l'encre au repos d'avant (chacune est dite).
  if (pleinsRepos.length > 1) for (const p of pleinsRepos) out.encre.push({ quoi: nom(p), fond: 'encre au repos (' + pleinsRepos.length + ' pleins sur l’écran)' });
  // V6 · transformations laissées
  for (const el of main.querySelectorAll('*')) {
    if (out.transfo.length > 8) break;
    if (el instanceof SVGElement || !vis(el)) continue;
    const t = getComputedStyle(el).transform; if (!t || t === 'none') continue;
    const m = t.match(/matrix\(([^)]+)\)/); if (!m) { out.transfo.push({ quoi: nom(el), t }); continue; }
    const [a, b2, c2, d, e, f] = m[1].split(',').map(Number);
    if (Math.abs(a - 1) > 0.001 || Math.abs(d - 1) > 0.001 || Math.abs(b2) > 0.001 || Math.abs(c2) > 0.001 || Math.abs(e) > 0.5 || Math.abs(f) > 0.5) {
      const r = el.getBoundingClientRect(); if (r.width < 16 && r.height < 16) continue;   // une flèche tournée, un point
      out.transfo.push({ quoi: nom(el), t });
    }
  }
  // V8 · la géométrie de la v3
  // (8 déc.) Le DESSIN d'un contrôle (la géométrie de la v3), pas sa cible au doigt : un rond de 36 tracé par `::before` dans un
  // bouton de 44, une pilule de 32 peinte dans la boîte de remplissage d'un bouton de 44 (bords transparents de 6).
  const dessin = (b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b), sb = getComputedStyle(b, '::before');
    if (sb.content && sb.content !== 'none' && sb.position === 'absolute' && (parseFloat(sb.borderTopWidth) > 0 || !/^rgba\(0, 0, 0, 0\)$|transparent/.test(sb.backgroundColor))) { /* (9 déc., v4) un rond PLEIN (fond carte, sans contour) est un dessin aussi */ const i = (k) => parseFloat(sb[k]) || 0; return { left: r.left + i('left'), right: r.right - i('right'), top: r.top + i('top'), bottom: r.bottom - i('bottom'), width: r.width - i('left') - i('right'), height: r.height - i('top') - i('bottom') }; }
    const w = (k) => (/^rgba\(0, 0, 0, 0\)$|transparent/.test(cs[k + 'Color']) ? parseFloat(cs[k + 'Width']) || 0 : 0);
    const t = w('borderTop'), bo = w('borderBottom'), l = w('borderLeft'), ri = w('borderRight');
    return { left: r.left + l, right: r.right - ri, top: r.top + t, bottom: r.bottom - bo, width: r.width - l - ri, height: r.height - t - bo }; };
  const ecart = (quoi, v, attendu, tol = 1) => { if (v == null || Math.abs(v - attendu) > tol) out.geo.push(`${quoi} ${v == null ? '—' : Math.round(v * 10) / 10} (v4 ${attendu})`); };
  // (23 déc., navigation « comme Boursorama ») Dans l'ESPACE d'un site, la tête de l'espace (« ‹ · Vinted · ⋯ », `data-esp-bandeau`)
  // est AU-DESSUS de la barre du titre : la barre se mesure sous elle (au lieu de la zone du haut), et le Menu est porté par SON « ⋯ »
  // (aucun rond Menu dans la barre du titre). Le reste de la géométrie est le même.
  const bandeau = [...document.querySelectorAll('[data-esp-bandeau]')].find(vis) || null;
  const hautRef = () => (bandeau ? bandeau.getBoundingClientRect().bottom : HAUT_RENDU());
  if (tel && REFAIT) {
    // ── (26 déc., refonte du téléphone, Julien : « sur téléphone, ça gâche un peu tout ») Annonces, Ventes, Messages : UNE ligne de 60 en
    //    haut (« ‹ », le titre de 22, les icônes nues dans des cibles de 44), des contrôles carrés (8), des cartes encadrées (10), 16 au bord.
    const h1 = [...main.querySelectorAll('.n-v3-titre, .n-v3-titre-dessous')].find(vis);
    if (!h1) out.geo.push('titre absent ou caché');
    else {
      const rg = document.createRange(); rg.selectNodeContents(h1); const tx = rg.getBoundingClientRect(), haut = bandeau ? 0 : HAUT_RENDU();
      ecart('titre : taille', parseFloat(getComputedStyle(h1).fontSize), 22, 0.1); ecart('titre : gauche', tx.left, bandeau || main.querySelector('.n-v3-tete .n-barre-gauche > button[data-v3-retour]') ? 54 : 16, 1.5);
      if (h1.scrollWidth > h1.clientWidth + 1) out.geo.push('titre coupé');
      const sous = document.elementFromPoint(tx.left + 4, tx.top + tx.height / 2); if (sous && !sous.closest('.n-v3-tete, .n-v3-bloc, [data-esp-bandeau]')) out.geo.push('titre recouvert par ' + nom(sous));
      if (barre) { const rb2 = barre.getBoundingClientRect(); ecart('tête : une ligne de 60', rb2.height - (bandeau ? HAUT_RENDU() : haut), 60, 1.5);
        const ics = [...barre.querySelectorAll('.n-barre-droite button')].filter(vis).concat(bandeau ? [...bandeau.querySelectorAll('button')].filter(vis) : []);
        for (const b of ics) { const q = b.getBoundingClientRect(); ecart('icône : cible', Math.min(q.width, q.height), 44, 0.6); ecart('icône / titre : même ligne', (q.top + q.bottom) / 2 - (tx.top + tx.bottom) / 2, 0, 2.5); }
        const ord = ics.map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left); for (let i = 1; i < ord.length; i++) if (ord[i].left < ord[i - 1].right - 0.6) out.geo.push('deux icônes se chevauchent'); }
    }
    for (const [sel, ray, quoi] of [['.n-v4a-liste .n-ar-glisse', 10, 'carte d’article'], ['.n-v3-liste > .n-vt-rang', 10, 'carte de vente'], ['.vg-ms-liste', 10, 'cadre de conversations'], ['.n-segmente-choix, .stc-puce', 8, 'case d’état']]) { const e = [...main.querySelectorAll(sel)].find((x) => vis(x) && !x.closest('[data-arg-pilules], [data-arg-nav-large]')); /* (30 déc.) les pages d'Argent ont LEUR règle (V7, 21 déc. : tuile à diode, rayon peint ≤ 12) */ if (e) ecart(quoi + ' : rayon', parseFloat(getComputedStyle(e).borderTopLeftRadius), ray, 0.1); }
  } else if (tel) {
    if (!barre) out.geo.push('aucune barre du haut');
    else {
      // (10 déc., maquette v4 19 « Messages ») Une SOUS-PAGE (`data-v3-titre-dessous` : Messages, Réglages, Stock…) : la barre porte le
      // rond de retour et les ronds d'action, le grand titre est sur SA ligne juste dessous (`.n-v3-titre-ligne`), à la gouttière.
      const dessous = barre.hasAttribute('data-v3-titre-dessous');
      const ligneT = dessous ? barre.nextElementSibling : null;
      const h1 = dessous ? (ligneT && ligneT.matches('.n-v3-titre-ligne') ? ligneT.querySelector('h1') : null) : barre.querySelector('h1');
      // Page défilée : le titre d'une sous-page est parti sous la barre (comme sur iOS) — il a été jugé page en haut.
      const parti = dessous && h1 && h1.isConnected && h1.getBoundingClientRect().top < rb.bottom - 1;
      if (parti) { /* jugé en haut */ }
      else if (!h1 || !vis(h1)) out.geo.push(dessous ? 'titre pas sur sa ligne sous la barre' : 'titre pas dans la barre');
      else {
        const cs = getComputedStyle(h1), r = h1.getBoundingClientRect();
        const rg = document.createRange(); rg.selectNodeContents(h1); const tx = rg.getBoundingClientRect();
        // (8 déc., décision du coordinateur) 32 px quand le titre à 32 TIENT à côté des ronds ; sinon le palier où il tient (26, puis 21),
        // et jamais coupé. Mesuré sur le titre lui-même, à chaque taille (style posé puis retiré) : un titre resserré alors que 32 tenait
        // est ROUGE, un titre coupé aussi.
        const tient = (px, ls) => { const av = h1.getAttribute('data-v3-serre'); h1.removeAttribute('data-v3-serre'); h1.style.setProperty('font-size', px + 'px', 'important'); h1.style.setProperty('letter-spacing', ls, 'important'); const ok = h1.scrollWidth <= h1.clientWidth + 1; h1.style.removeProperty('font-size'); h1.style.removeProperty('letter-spacing'); if (av != null) h1.setAttribute('data-v3-serre', av); return ok; };
        // (1er janv.) Aujourd'hui garde SA mise en page (31 déc., Julien) : son titre était à 28 à côté du rond Messages ; le rond retiré
        // (« enlève le logo avec les messages en haut »), il ne grossit pas (Page.jsx `serre`, 97fb2a25) : 28 exactement, coupé = rouge.
        const plafond = document.querySelector('.vrm-main[data-ecran="journee"]') ? 28 : 34;
        const attendu = plafond === 34 && tient(34, '-.85px') ? 34 : tient(28, '-.6px') ? 28 : 22;   // (9 déc., v4) 34 s'il tient, sinon 28 puis 22
        ecart('titre : taille (34 s’il tient, sinon le palier où il tient)', parseFloat(getComputedStyle(h1).fontSize), attendu, 0.1); ecart('titre : graisse', Number(cs.fontWeight), 700, 0);
        if (h1.scrollWidth > h1.clientWidth + 1) out.geo.push(`titre coupé (${h1.scrollWidth} > ${h1.clientWidth})`);
        ecart('titre : gauche', tx.left, G4, 1.5);
        if (dessous) ecart('titre (sous-page) : haut, 4 sous la barre', r.top - rb.bottom, 4, 1.5);
        else ecart('titre : haut (sous la zone du haut)', r.top - rb.top - (bandeau ? 0 : HAUT_RENDU()), 17, 1.5);
        const ics = [...barre.querySelectorAll('.n-barre-droite button')].filter(vis);
        if (!ics.length) out.geo.push('aucune icône dans la barre');
        else {
          const ri = ics.map(dessin);
          // (10 déc., Julien : « en haut, je n'ai plus l'onglet pour voir tous les onglets ») Un onglet de la barre du bas porte, en DERNIER
          // à droite, le rond qui ouvre le Menu (`data-v4-rond="grille"`) : 3 ronds au plus (les 2 de la maquette + le Menu).
          // (29 déc., revue coque) « Toutes les ventes » (deux sites ou plus) n'est à aucune place de la barre : son rond de RETOUR mène au
          // Menu (`data-v4-hors-place`) — la grille n'y est pas (deux portes vers le même Menu), 3 ronds au plus comme ailleurs.
          const horsPlace = !!barre.querySelector('[data-v4-hors-place]');
          if (horsPlace && ics.some((b) => b.matches('[data-v4-rond="grille"]'))) out.geo.push('hors place : la grille du Menu en double du rond de retour');
          if (!dessous && !bandeau && !horsPlace && !ics[ics.length - 1].matches('[data-v4-rond="grille"]')) out.geo.push('le rond du Menu n’est pas le dernier à droite');
          if (bandeau && ics.some((b) => b.matches('[data-v4-rond="grille"], [data-v4-rond="menu"]'))) out.geo.push('espace : un rond Menu en double du « ⋯ » de la tête');
          if (ri.length > (dessous ? 2 : 3)) out.geo.push(`${ri.length} ronds (${dessous ? 2 : 3} au plus)`);
          for (const q of ri) { ecart('icône : côté', q.width, 38, 0.6); ecart('icône : haut', q.height, 38, 0.6); }
          if (dessous) { const rr = [...barre.querySelectorAll('.n-barre-gauche > button')].filter(vis).map(dessin)[0]; if (!rr) out.geo.push('sous-page : aucun rond de retour'); else { ecart('retour : côté', rr.width, 38, 0.6); ecart('retour : bord gauche', rr.left, G4, 0.6); ecart('retour : centre / icônes', (rr.top + rr.bottom) / 2 - (ri[0].top + ri[0].bottom) / 2, 0, 1); } }
          else ecart('icônes : centre / titre', (ri[0].top + ri[0].bottom) / 2 - (r.top + r.bottom) / 2, 0, 2.5);
          for (let i = 1; i < ri.length; i++) ecart('icônes : écart', ri[i].left - ri[i - 1].right, 10, 0.6);   // (8 déc.) 8, pas 6 : les zones de 44 ne se chevauchent pas
          ecart('dernière icône : bord droit', innerWidth - ri[ri.length - 1].right, G4, 0.6);
        }
        ecart(bandeau ? 'barre : bas (sous la tête de l’espace)' : 'barre : bas (sous la zone du haut)', rb.bottom - hautRef(), 66, 1.5);
      }
    }
    const tb = document.querySelector('.n-onglets');
    if (tb && vis(tb)) { const r = tb.getBoundingClientRect(); ecart('barre d’onglets : haut', r.height - BAS_RENDU(), 54, 1); ecart('barre d’onglets : bas', innerHeight - r.bottom, 0, 0.6);
      const a = tb.querySelector('.n-onglet[aria-current="page"] .n-onglet-icone'); if (a) { const q = a.getBoundingClientRect(); ecart('onglet actif : largeur (sans pastille)', q.width, 23, 1); ecart('onglet actif : haut', q.height, 23, 1);
        // (24 déc., onglet-actif) l'icône reste sans fond : la capsule de l'onglet actif est le ::before du BOUTON (banc onglet-actif).
        const ca = getComputedStyle(a).backgroundColor; if (!/^rgba\(0, 0, 0, 0\)$|transparent/.test(ca)) out.geo.push('onglet actif : pastille de fond ' + ca); } }
    // (21 déc.) la barre d'Argent (`data-arg-pilules`) n'est plus une pilule : son rayon (≤ 12) et sa diode sont jugés en V7 ; sa
    // hauteur peinte (36) reste jugée ici.
    const pil = [...main.querySelectorAll('.n-v3-pilules > .n-v3-pilule')].filter(vis);
    for (const p of pil.filter((x) => x.closest('[data-arg-pilules], [data-arg-nav-large]')).slice(0, 6)) ecart('barre d’Argent : haut', dessin(p).height, 36, 0.6);
    for (const p of pil.filter((x) => !x.closest('[data-arg-pilules], [data-arg-nav-large]')).slice(0, 6)) { const r = dessin(p); ecart('pilule : haut', r.height, 36, 0.6); ecart('pilule : rayon', parseFloat(getComputedStyle(p).borderTopLeftRadius) >= 18 ? 18 : 0, 18, 0); }
    const rg = [...main.querySelectorAll('.n-v3-pilules')].filter(vis)[0];
    if (rg) { const ps = [...rg.children].filter(vis); for (let i = 1; i < Math.min(ps.length, 4); i++) ecart('pilules : écart', dessin(ps[i]).left - dessin(ps[i - 1]).right, 8, 0.6);
      if (ps[0]) ecart('pilules : première à gauche', ps[0].getBoundingClientRect().left + (rg.scrollLeft || 0), G4, 0.6); }
    const cap = [...main.querySelectorAll('.n-v3-capsule')].find(vis);
    if (cap) { ecart('capsule : haut', cap.getBoundingClientRect().height, 40, 0.6); const c = cap.querySelector('[aria-checked="true"]'); if (c) ecart('capsule : choix', c.getBoundingClientRect().height, 32, 0.6); }
    for (const [sel, ray, quoi] of [['.n-v3-heros', 22, 'héros'], ['.n-v3-tuiles:not(.av3-tuiles):not(.n-cases4) .n-v3-tuile', 22, 'tuile'], ['.av3-tuiles:not(.vq-une-ligne) .n-v3-tuile, .n-cases4:not(.vq-une-ligne) .n-v3-tuile', 20, 'case d’Achats ou de Ventes'], ['.n-cases4.vq-une-ligne:not(.av3-tuiles) .n-v3-tuile', 22, 'pilule de statut (13 déc., une ligne)'], ['.av3-tel .av3-tuiles.vq-une-ligne .n-v3-tuile', 24, 'case d’Achats au téléphone (13 déc., Julien : « des boutons plus petits pour que tout rentre » ; 17 déc. : ronde comme les pilules de Ventes)'], ['.n-v3-liste', 22, 'liste groupée'], ['.n-v3-alerte', 22, 'alerte']   /* (18 déc., train #2226, approuvé par le coordinateur) la v4 de src/natif/v4.css : « une rangée carte (rayon 22), sans contour » ; 14 était la v3 */]) {
      const e = [...main.querySelectorAll(sel)].find(vis); if (!e) continue;
      // (21 déc., niveau Revolut — Julien : « c'est ça exactement… c'est carré ») Ventes : les groupes de rangées au rayon 12
      // (src/natif/revolut.css, --rv-r-case) ; ailleurs la v4 (22).
      const rayon = quoi === 'liste groupée' && main.matches('[data-ecran="ventes"]') ? 12 : ray;
      ecart(quoi + ' : rayon', parseFloat(getComputedStyle(e).borderTopLeftRadius), rayon, 0.1);
      const cse = getComputedStyle(e); if (parseFloat(cse.borderTopWidth) > 0 && !/^rgba\(0, 0, 0, 0\)$|transparent/.test(cse.borderTopColor)) out.geo.push(quoi + ' : bordure ' + cse.borderTopColor + ' (la v4 n’en a aucune)');
    }
    // (22 déc., train ext 11 — achats-design) LA CARTE DE RETRAIT d'Achats (`.av3-carte-retrait` : photo 72, talon, anneau « comme
    // Kops », décision de Julien du 21 déc.) n'est plus une rangée de liste : sa géométrie est jugée par le banc achats-design (P4…).
    // Les rangées de liste ordinaires restent jugées ici, à la v4.
    const ligne = [...main.querySelectorAll('.n-v3-liste .n-v3-ligne:not(.av3-carte-retrait) .n-v3-vignette')].find(vis);
    if (ligne) { const r = ligne.getBoundingClientRect(); ecart('vignette : côté', r.width, 56, 0.6);   // (18 déc., train #2226) #2216 plus-vivant : photos des listes 56 (`--n-v3-photo-liste`), la rangée suit (+6) // (13 déc., Julien, capture de Kops) une vente porte sa LIGNE DU TRANSPORT (logo + transporteur · point relais) : 76 + 32.
      const lg = ligne.closest('.n-v3-ligne');
      // (20 déc., train 4) Un titre sur DEUX lignes (« Veste en jean / brut » à côté du code de retrait, jamais coupé en « … ») : la
      // rangée suit ses textes (leurs lignes + le même rembourrage que la v4 autour de la photo de 56), rien d'autre.
      const base = lg.querySelector(':scope .n-v3-ligne-sous2') ? 108 : 82;
      const ti = lg.querySelector(':scope .n-v3-ligne-titre'), tx = lg.querySelector(':scope .n-v3-ligne-textes');
      const lh = ti ? parseFloat(getComputedStyle(ti).lineHeight) : 0;
      const deux = ti && lh > 0 && ti.getBoundingClientRect().height > lh * 1.5;
      ecart('ligne : haut', lg.getBoundingClientRect().height, deux && tx ? Math.max(base, Math.round(tx.getBoundingClientRect().height) + (82 - 56)) : base, 1); }
  }
  if (tel) {
    // V9 · une alerte = une ligne de 44 au plus ; pas de paragraphe de plus de deux lignes
    for (const el of main.querySelectorAll('.n-v3-alerte')) { if (!vis(el)) continue; const r = el.getBoundingClientRect(); const t = el.querySelector('.n-v3-alerte-texte');
      if (r.height > 44.5 || (t && t.getClientRects().length > 1) || (t && t.getBoundingClientRect().height > 22)) out.alerte.push(`${nom(el)} ${Math.round(r.height)} px`); }
    for (const el of main.querySelectorAll('p, [role="note"]')) {
      if (out.alerte.length > 8) break; if (!vis(el) || el.closest('.n-v3-alerte, button, a, label')) continue;
      const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; const r = el.getBoundingClientRect();
      if (r.height > lh * 2.5 && (el.innerText || '').trim().length > 60) out.alerte.push(`paragraphe ${nom(el)} ${Math.round(r.height / lh)} lignes`);
    }
    // V10 · la gouttière, pour TOUT bloc peint ou cerclé
    for (const el of main.querySelectorAll('*')) {
      if (out.bord.length > 8) break; if (!vis(el) || defileCote(el) || el.closest('.n-barre-titre, .n-onglets, [role="dialog"], .n-feuille')) continue;
      const r = dessin(el); if (r.width < 40 || r.height < 20 || r.width >= innerWidth - 1) continue;   // (8 déc.) ce qui est PEINT, pas les bords transparents d'une cible de 44
      const cs = getComputedStyle(el); if (!peint(cs) && !borde(cs)) continue;
      if (r.left < G4 - 0.6 || r.right > innerWidth - G4 + 0.6) out.bord.push(`${nom(el)} ${Math.round(r.left)}/${Math.round(innerWidth - r.right)}`);
    }
    // V11 · des rangées et des tuiles régulières
    for (const l of main.querySelectorAll('.n-v3-liste')) { if (!vis(l)) continue;
      const h = [...l.querySelectorAll(':scope > .n-v3-ligne')].filter((x) => vis(x) && x.querySelector('.n-v3-vignette')).map((x) => Math.round(x.getBoundingClientRect().height));
      if (h.length > 1 && Math.max(...h) - Math.min(...h) > (REFAIT ? 21 : 1)) out.hauteurs.push(`${nom(l)} rangées ${Math.min(...h)}–${Math.max(...h)}`); }
    for (const t of main.querySelectorAll('.n-v3-tuiles')) { if (!vis(t)) continue;
      const h = [...t.children].filter(vis).map((x) => Math.round(x.getBoundingClientRect().height)); if (h.length > 1 && Math.max(...h) - Math.min(...h) > 1) out.hauteurs.push(`${nom(t)} tuiles ${Math.min(...h)}–${Math.max(...h)}`); }
  }
  // V12 · le fond de la PAGE suit le thème choisi (clair ⇒ clair, sombre ⇒ sombre), en bas de l'écran et sur ses deux côtés
  out.theme = [];
  for (const [x, y] of [[innerWidth * 0.6, innerHeight - 24], [innerWidth - 24, innerHeight / 2], [12, innerHeight / 2]]) {
    let fond = null;
    // (14 déc.) Un BOUTON plein largeur (« Imprimer N bordereaux », blanc en sombre par dessin) n'est pas le fond de la page : on le traverse.
    // (1er janv.) La CARTE des relais aussi : sombre dans les deux thèmes, par dessin ; passée sous les onglets, elle est au milieu de l'écran.
    for (const e of document.elementsFromPoint(x, y)) { if (e.closest && e.closest('button, a, [role="button"], .apt-geo')) continue; const c = rgba(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) { fond = c; break; } }
    if (!fond) fond = rgba(getComputedStyle(document.body).backgroundColor) || rgba(getComputedStyle(document.documentElement).backgroundColor);
    const L = fond ? lum(fond) : null;
    if (L == null || (sombre ? L > 0.2 : L < 0.5)) out.theme.push(`fond (${Math.round(x)},${Math.round(y)}) ${fond ? `rgb(${Math.round(fond.r)},${Math.round(fond.g)},${Math.round(fond.b)})` : 'aucun'} en ${sombre ? 'sombre' : 'clair'}`);
  }
  // V13 · (8 déc., coordinateur : Argent 390 sombre ≈ 140 000 px² d'ardoise BLEUTÉE rgb(46,51,57), l'ancienne surface, à côté des
  // gris de la v3) en sombre, aucune grande surface d'ardoise bleutée (B − R ≥ 6, sombre) : chaque surface est sur `--n-v3-*`.
  // Une grille de 8 px sur l'écran : à chaque point, le premier fond opaque (une photo, un graphique, une icône ne comptent pas).
  // V14 · (8 déc., Achats : « : null} » écrit en clair sous la liste — une fin de JSX restée en texte) aucun reste de code dans le texte
  // de l'écran : « : null} », « undefined », « [object Object] », « {/* ». Le texte VISIBLE (innerText), pas le DOM caché.
  out.code = [];
  { const t = (document.querySelector('.vrm-app-shell') || document.body).innerText || '';
    for (const re of [/:\s*null\s*\}/, /\bundefined\b/, /\[object Object\]/, /\{\/\*/, /\bNaN\b/]) { const m = t.match(re); if (m) out.code.push(`« ${t.slice(Math.max(0, m.index - 30), m.index + 20).replace(/\s+/g, ' ')} »`); } }
  out.ardoise = [];
  if (sombre && tel) {   // la v3 est le dessin du TÉLÉPHONE (l'ordinateur garde le sien, pas converti ici)
    const par = new Map(); let aire = 0; const PAS = 8;
    for (let y = 4; y < innerHeight; y += PAS) for (let x = 4; x < innerWidth; x += PAS) {
      const pile = document.elementsFromPoint(x, y); if (!pile.length || /^(img|video|canvas|svg|path|picture)$/i.test(pile[0].tagName)) continue;
      for (const e of pile) { const c = rgba(getComputedStyle(e).backgroundColor); if (!c || c.a <= 0.5) continue;
        if (c.b - c.r >= 6 && lum(c) < 0.2) { aire += PAS * PAS; const k = `${nom(e)} rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`; par.set(k, (par.get(k) || 0) + PAS * PAS); }
        break; }
    }
    if (aire >= 10000) out.ardoise.push(`${aire} px² d'ardoise bleutée : ` + [...par.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k} ${v} px²`).join(' ; '));
  }
  const attendu = sombre ? 'dark' : 'light';
  for (const v of (window.__v3 && window.__v3.themes) || []) if (v !== attendu) out.theme.push(`la racine a porté data-theme="${v}" (attendu ${attendu})`);
  function HAUT_RENDU() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return h; }
  function BAS_RENDU() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-bottom,0px);visibility:hidden'; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return h; }
  return out;
}

// V15 : le geste JOUÉ à la souris (événements pointer réels) sur une ligne qui porte l'action : 1) 50 px à gauche puis relâché (sous
// le seuil) ⇒ rien, la ligne revient ; 2) 70 px vers le BAS ⇒ rien (le défilement reste libre) ; 3) 130 px à gauche ⇒ UNE action, celle
// de CETTE ligne, et le toucher qui suit le glissement n'ouvre pas sa fiche ; 4) seules les lignes qui ont l'action portent le geste.
async function jouerGlisse(pg, onglet) {
  const pb = [];
  const attr = onglet === 'ventes' ? 'data-vn-glisse' : 'data-av-glisse';
  await pg.evaluate(() => { window.__glisse = []; window.addEventListener('vrm:v4-glisse-fait', (e) => window.__glisse.push(String(e.detail || ''))); });
  if (onglet === 'achats') { await pg.click('[data-av3-tuile="retirer"]').catch(() => {}); await pg.waitForTimeout(600); }   // (10 déc.) les colis à retirer en tête d'« En cours »
  const n = await pg.evaluate((a) => document.querySelectorAll('[' + a + ']').length, attr);
  if (!n) return ['aucune ligne avec l’action (' + attr + ')'];
  const tous = await pg.evaluate(() => document.querySelectorAll('[data-v4-glisse]').length);
  if (tous !== n) pb.push(`${tous} lignes portent le geste, ${n} ont l’action`);
  const cible = await pg.evaluate((a) => { const els = [...document.querySelectorAll('[' + a + ']')]; const e = els[Math.min(1, els.length - 1)]; e.scrollIntoView({ block: 'center' }); return e.getAttribute(a); }, attr);
  await pg.waitForTimeout(400);
  const rect = async () => pg.evaluate(([a, c]) => { const e = document.querySelector('[' + a + '="' + c + '"]'); const r = e.getBoundingClientRect(); return { x: r.right - 30, y: r.top + r.height / 2 }; }, [attr, cible]);
  const geste = async (dx, dy) => { const p = await rect(); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); for (let i = 1; i <= 12; i++) await pg.mouse.move(p.x + dx * i / 12, p.y + dy * i / 12); await pg.mouse.up(); await pg.waitForTimeout(700); };
  const faits = () => pg.evaluate(() => window.__glisse.slice());
  await geste(-50, 0);
  if ((await faits()).length) pb.push('une action sous le seuil');
  const t = await pg.evaluate(([a, c]) => { const e = document.querySelector('[' + a + '="' + c + '"] > .n-v3-ligne-corps'); return e ? getComputedStyle(e).transform : 'absent'; }, [attr, cible]);
  if (t !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(t)) pb.push('la ligne n’est pas revenue (' + t + ')');
  await geste(0, 70);
  if ((await faits()).length) pb.push('une action sur un geste vertical');
  await geste(-130, 0);
  const f = await faits();
  if (f.length !== 1) pb.push(`${f.length} action(s) au lieu d’une`);
  else if (!f[0].includes(attr + '=' + cible)) pb.push('l’action d’une autre ligne : ' + f[0]);
  if (onglet === 'ventes') { const ouverte = await pg.evaluate(() => { const d = document.querySelector('[data-vn-detail]'); return d ? d.getAttribute('data-vn-detail') : ''; }); if (ouverte) pb.push('le glissement a ouvert la fiche ' + ouverte); }
  return pb;
}
// (9 déc., V15) Achats « À retirer » : trois colis INVENTÉS arrivés au point (la forme des e-mails de suivi rangés, comme
// retrait-autre-ville.cjs) — sans eux la base du banc n'a rien à retirer et le geste « Retiré » ne peut pas être joué.
function avecRetraits(b) {
  const t0 = Date.now(), iso = (j) => new Date(t0 - j * 86400000).toISOString(), jour = (j) => new Date(t0 + j * 86400000).toISOString().slice(0, 10);
  const track = (suivi, lieu, code) => ({ id: `email_track_mondialrelay_${suivi}`, data: { type: 'suivi', carrier: 'mondialrelay', suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: `Votre colis ${suivi} est disponible`, receivedAt: iso(0.3), emailAt: iso(0.3), arriveLe: iso(0.3), code, lieu, limite: jour(4), consigne: false, account: '' } });
  b.rows.push(track('90000101', 'TABAC CENTRAL, 8 Rue de la Gare, 56000 Vannes', '481516'), track('90000102', 'TABAC CENTRAL, 8 Rue de la Gare, 56000 Vannes', '234201'),
    track('90000103', 'POINT PRESSE, 3 Rue Haute, 56000 Vannes', '771903'));
  return b;
}
// V16 · GRAPHIQUES À TOUCHER (9 déc., validé par Julien) : la souris posée sur la courbe (Aujourd'hui) ou les barres (Argent)
// choisit un point ; la valeur s'écrit au-dessus, dans un emplacement de hauteur fixe ; RIEN ne bouge (les rectangles des blocs
// voisins) ; la barre touchée blanche, les autres grises ; la souris partie ⇒ l'état normal ; les flèches au clavier.
// ⚠️ (30 déc.) Argent au téléphone : les QUATRE CARRÉS (27 déc., décision de Julien) et, dessous, « Vendu et reçu, par jour » en
// points reliés (28 déc., Julien : « des graphiques en points reliés », src/argent/QuatreCarres.jsx `BarresVenduRecu`, Points de
// src/graphes/pieces.jsx) — plus les barres de la v4 (`.n-v4a-gr-zone`). Le même geste, jugé sur CE dessin : la souris posée choisit
// un point (le viseur, la lecture « jour · Vendu … » à la place du titre, `.q4-lu`), glissée à droite un autre ; RIEN ne bouge ; la
// souris partie ⇒ le titre revient ; au clavier, ← choisit un point.
async function jouerGrapheQ4(pg) {
  const pb = [];
  const n = await pg.evaluate(() => { const z = [...document.querySelectorAll('[data-arg-v4-vue] [data-q4-jours] svg[data-gx-points-serie]')].find((e) => e.getClientRects().length && !e.closest('[inert],[hidden],[aria-hidden="true"]'));
    if (!z) return 0; z.setAttribute('data-banc-graphe', ''); z.scrollIntoView({ block: 'center' }); return 1; });
  if (!n) return ['aucun graphique ([data-q4-jours] svg[data-gx-points-serie])'];
  await pg.waitForTimeout(300);
  const etat = () => pg.evaluate(() => { const z = document.querySelector('[data-banc-graphe]'); const q = z.closest('[data-q4-jours]'); const l = q.querySelector('.q4-lu');
    return { lu: l ? l.textContent.trim() : null, viseur: !!z.querySelector('.gx-viseur'), blocs: [...q.parentElement.children].map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top) + ':' + Math.round(r.height); }).join(' ') }; });
  const e0 = await etat(); const titre = e0.lu;
  if (!titre) pb.push('aucune ligne de lecture (.q4-lu)');
  const r = await pg.evaluate(() => { const e = document.querySelector('[data-banc-graphe]').getBoundingClientRect(); return { x: e.left, y: e.top, w: e.width, h: e.height }; });
  await pg.mouse.move(r.x + r.w * 0.12, r.y + r.h / 2); await pg.waitForTimeout(200);
  const e1 = await etat();
  if (!e1.viseur || !e1.lu || e1.lu === titre) pb.push(`la souris posée ne choisit aucun point (${JSON.stringify({ viseur: e1.viseur, lu: e1.lu })})`);
  await pg.mouse.move(r.x + r.w * 0.97, r.y + r.h / 2); await pg.waitForTimeout(200);
  const e2 = await etat();
  if (!e2.viseur || e2.lu === e1.lu) pb.push('le glissement à droite ne choisit pas un autre point');
  if (e1.blocs !== e0.blocs || e2.blocs !== e0.blocs) pb.push('un bloc a bougé pendant le toucher');
  await pg.mouse.move(r.x + r.w / 2, r.y - 200); await pg.waitForTimeout(200);
  const e3 = await etat();
  if (e3.viseur || e3.lu !== titre) pb.push('la souris partie, la lecture reste');
  await pg.focus('[data-banc-graphe]'); await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(150);
  const e4 = await etat();
  if (!e4.viseur || e4.lu === titre) pb.push('les flèches au clavier ne choisissent rien');
  await pg.keyboard.press('Escape');
  return pb;
}
async function jouerGraphe(pg, onglet) {
  if (onglet === 'argent' && !(await pg.evaluate(() => !!document.querySelector('[data-arg-v4-vue] .n-v4a-gr-zone'))) && (await pg.evaluate(() => !!document.querySelector('[data-arg-v4-vue] [data-q4-jours]')))) return jouerGrapheQ4(pg);
  const pb = [];
  // (10 déc. après-midi) Argent : le graphique de ce qui est vendu (`.n-v4a-gr-zone`, src/natif/ecrans/ArgentGraphe.jsx) — le même geste.
  // Le graphique VIVANT (une copie gardée d'un écran, inerte et cachée, porte le même dessin) : marqué pour le banc.
  if (onglet !== 'journee') await pg.evaluate(() => { const z = [...document.querySelectorAll('[data-arg-v4-vue] .n-v4a-gr-zone')].find((e) => e.getClientRects().length && !e.closest('[inert],[hidden],[aria-hidden="true"]')); if (z) z.setAttribute('data-banc-graphe', ''); });
  const sel = onglet === 'journee' ? '.n-v4-graphe' : '[data-banc-graphe]';
  const n = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return 0; e.scrollIntoView({ block: 'center' }); return 1; }, sel);
  if (!n) return ['aucun graphique (' + sel + ')'];
  await pg.waitForTimeout(300);
  const blocs = () => pg.evaluate((s) => { const g = document.querySelector(s); const sec = g.parentElement; return [...sec.children].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)].join(':'); }).join(' '); }, sel);
  const avant = await blocs();
  const r = await pg.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return { x: e.left, y: e.top, w: e.width, h: e.height }; }, sel);
  await pg.mouse.move(r.x + r.w * 0.02, r.y + r.h / 2);
  await pg.waitForTimeout(150);
  const etat = () => pg.evaluate((s) => { const g = document.querySelector(s); const v = g.querySelector('.n-v4-touche-val'); const t = g.querySelector('.n-v4-touche-trait');
    // (1er janv.) la ligne de la semaine : le POINT glisse sur le jour choisi — il compte s'il est sous SA lettre (2 px), pas s'il existe.
    const pt = g.querySelector('[data-v4-dernier] > i'), jr = g.querySelector(`[data-v4-jour="${g.getAttribute('data-v4-touche')}"]`), cx = (e) => { const q = e.getBoundingClientRect(); return q.left + q.width / 2; }, point = !!(pt && jr && Math.abs(cx(pt) - cx(jr)) <= 2);
    const barres = [...g.querySelectorAll(':scope > div i, .n-v4a-gr-barres > span i')].map((i) => getComputedStyle(i).backgroundColor);
    const futur = !!g.querySelector('.n-v4a-gr-barres > span.touche.is-futur');   // (10 déc.) un jour sans donnée (à venir, pas su) n'a pas de barre à blanchir
    return { i: g.getAttribute('data-v4-touche'), val: v && !v.hasAttribute('data-v4-val-defaut') ? v.textContent.trim() : null, h: v ? Math.round(v.getBoundingClientRect().height) : 0, trait: !!t || point, barres, futur }; }, sel);
  if (onglet === 'journee') await pg.waitForTimeout(350);   // le point glisse en 180 ms
  const e0 = await etat();
  if (e0.i !== '0') pb.push(`le premier point n’est pas choisi (data-v4-touche=${e0.i})`);
  if (!e0.val) pb.push('aucune valeur écrite au-dessus');
  if (e0.h !== 18) pb.push(`emplacement de ${e0.h} px au lieu de 18`);
  if (onglet === 'journee' && !e0.trait) pb.push('ni trait ni point sur la courbe');
  if (onglet === 'argent' && !e0.futur) { const blanc = e0.barres.filter((c) => /245, 245, 247|22, 24, 29/.test(c)).length; if (blanc !== 1) pb.push(`${blanc} barres blanches au lieu d’une (la touchée)`); }
  await pg.mouse.move(r.x + r.w * 0.98, r.y + r.h / 2); await pg.waitForTimeout(150);
  const e1 = await etat();
  if (e1.i == null || Number(e1.i) < 5) pb.push(`le glissement à droite ne choisit pas le dernier point (${e1.i})`);
  const pendant = await blocs();
  if (pendant !== avant) pb.push('un bloc a bougé pendant le toucher');
  await pg.mouse.move(r.x + r.w / 2, r.y - 200); await pg.waitForTimeout(150);
  const e2 = await etat();
  // (24 déc., aujourdhui-finitions) Au repos, la courbe d'Aujourd'hui dit la valeur du DERNIER jour connu (`data-v4-val-defaut`) :
  // ce n'est pas la valeur touchée — `val` ne lit que celle-ci.
  if (e2.i !== '' || e2.val) pb.push('la souris partie, la valeur reste');
  if (process.env.BANC_TRACE) console.log('   sonde avant', JSON.stringify(await pg.evaluate((s) => { const z = document.querySelector(s); return z ? { html: z.outerHTML.slice(0, 200), inert: !!z.closest('[inert]') } : null; }, sel)));
  await pg.focus(sel); await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(100);
  if (process.env.BANC_TRACE) console.log('   sonde clavier', JSON.stringify(await pg.evaluate(() => ({ url: location.href, actif: document.activeElement && document.activeElement.outerHTML.slice(0, 160), vue: !!document.querySelector('[data-arg-v4-vue]'), zone: document.querySelectorAll('.n-v4a-gr-zone').length, texte: document.body.innerText.slice(0, 300) }))));
  const e3 = await etat();
  if (e3.i == null || e3.i === '' || !e3.val) pb.push('les flèches au clavier ne choisissent rien');
  await pg.keyboard.press('Escape');
  return pb;
}
async function allerRetirer(pg) {
  // Achats · « À retirer » : la tuile qui porte cette vue (par l'attribut, jamais le libellé) ; (10 déc.) les colis à retirer
  // sont en tête de « En cours » (trois cases, src/achats/troisEtats.js)
  await pg.waitForSelector('[data-achats-case="retirer"],[data-v3-achats="retirer"],[data-v3-achats="cours"],[data-achats-onglet="attente"],[data-achats-carte="attente"]', { timeout: 8000 }).catch(() => {});   // l'écran posé (machine lente)
  const fait = await pg.evaluate(() => { const c = document.querySelector('[data-achats-case="retirer"],[data-v3-achats="retirer"],[data-v3-achats="cours"],[data-achats-onglet="attente"],[data-achats-carte="attente"]'); if (c) { c.click(); return true; } return false; });
  await pg.waitForTimeout(fait ? 1400 : 200);
  return fait;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  const defauts = []; let juges = 0;
  const dire = (ok, l) => console.log(`${ok ? '✅' : '❌'} ${l}`);
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair'; const tel = W < 600;
      for (const onglet of ONGLETS) {
        // « À retirer » est une vue du TÉLÉPHONE dans la v3 (la tuile d'Achats) ; à l'ordinateur, Achats est son tableau de travail.
        if (onglet === 'retirer' && !tel) continue;
        // un contexte NEUF par écran : rien en cache, la lecture tenue est la première
        const contexte = tel ? { userAgent: IPHONE.userAgent, deviceScaleFactor: SHOTS ? 3 : 2 } : null;
        const o = await P.ouvrir(nav, { W, sombre, b: DEMO ? fabriquerDemo() : (onglet === 'achats' || onglet === 'retirer') ? avecRetraits(P.base()) : P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: tel ? 2 : 1, contexte,
          ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });   // le design de l'app (sans lui, _garde-reseau sert le DOM d'avant) ; l'aide « VRM sur ton écran d'accueil » déjà vue
        if (!estWebkit && tel) { try { const s = await o.ctx.newCDPSession(o.pg); await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: HAUT, bottom: BAS, left: 0, right: 0 } }); } catch (e) { console.log('ℹ️ zone du haut non émulée : ' + e.message); } }
        // (9 déc.) DEMO : l'app a déjà tourné sur cet appareil — Ventes ouvert une fois publie ce que les autres écrans lisent
        // (le reçu daté au versement, le bénéfice par jour : `vinted_urssaf_mois`, `vrm_benefice_jours`), comme chez un vendeur.
        if (DEMO) { await o.pg.goto(`${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=ventes`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          await o.pg.waitForFunction(() => { try { return Object.keys(localStorage).some((k) => /vinted_urssaf_mois/.test(k)) && Object.keys(localStorage).some((k) => /vrm_benefice_jours/.test(k)); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
          await o.pg.waitForTimeout(1500); }
        // ⚠️ (30 déc.) Achats au téléphone : la place de la carte des relais n'est tenue pendant la lecture que si CET appareil l'a déjà vue
        // sous cette case (28 déc., v18-visuel2, src/attente/formesVues.js `carteAchatsAttendue` : la réserver d'office faisait remonter les
        // cases de 220 px quand elle ne venait pas — banc boutons-stables-partout S1). Le chargement jugé est donc celui d'un appareil où
        // Achats a déjà été ouvert (comme chez Julien) : une première visite, la forme notée (`vrm_formes_vues`), puis la lecture TENUE.
        if (tel && onglet === 'achats') {
          await o.pg.goto(`${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=achats`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          const note = await o.pg.waitForFunction(() => { try { const t = JSON.parse(localStorage.getItem('vrm_formes_vues') || 'null') || {}; return Object.keys(t).some((k) => /^achats(:|$)/.test(k)); } catch (_) { return false; } }, null, { timeout: 30000 }).then(() => true, () => false);
          if (!note) console.log(`ℹ️ ${onglet} · ${vue} : la forme d'Achats n'a pas été notée en 30 s (première visite)`);
        }
        await o.pg.addInitScript(sonde);
        // LA LECTURE TENUE : chaque lecture de app_data attend le feu vert
        let lacher; const feu = new Promise((r) => { lacher = r; }); let tenues = 0;
        await o.pg.route('**/rest/v1/app_data**', async (route) => { tenues++; await feu; return route.fallback(); });
        await o.pg.goto(`${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${URL_ONGLET[onglet]}`, { waitUntil: 'domcontentloaded' });
        // (8 déc.) À l'ordinateur, ni barre du bas ni barre de titre du téléphone : la coque est la barre latérale. Sans elle, l'attente
        // durait 25 s, lectures TENUES (une base en panne, pas un chargement : le bandeau « Je n'arrive pas à joindre » s'y posait).
        await o.pg.waitForSelector('.n-barre-titre, .n-onglets, .n-laterale', { timeout: 25000 }).catch(() => {});
        await o.pg.waitForTimeout(1500);
        const avant = await o.pg.evaluate(rectsStables);
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-${vue}-attente.png`) }).catch(() => {}); }
        lacher();
        await P.pret(o.pg); await o.pg.waitForTimeout(900);
        if (onglet === 'retirer' && !(await allerRetirer(o.pg))) { dire(false, `${onglet} · ${vue} · la tuile « À retirer » est introuvable`); defauts.push({ onglet, vue, quoi: 'retirer' }); }
        const apres = await o.pg.evaluate(rectsStables);
        const charge = await o.pg.evaluate(() => { const S = window.__v3 || {}; S.fini = true; return { cls: S.cls || 0, mesure: !!S.mesure, sources: S.sources || [], sauts: S.sauts || [] }; });
        const bouge = [];   // (« À retirer » : le grand titre DEVIENT « À retirer » — sa largeur change exprès ; sa place, non. Une rangée de pilules
        //  qui défile s'allonge quand ses nombres arrivent : sa largeur ne déplace rien, sa place et sa hauteur, si)
        for (const k of Object.keys(avant)) { const a = avant[k], b = apres[k]; if (!b) { if (!/^rangee/.test(k)) bouge.push(`${k} disparu`); continue; } if (a.some((x, i) => ((onglet === 'retirer' && k === 'titre' && i === 2) || (/^rangee/.test(k) && i === 2) ? false : Math.abs(x - b[i]) > 0.5))) bouge.push(`${k} [${a.join(',')}]→[${b.join(',')}]`); }
        for (const k of Object.keys(apres)) if (!avant[k] && /^(barre|titre|onglets|icone)/.test(k)) bouge.push(`${k} absent pendant l'attente`);
        if (onglet !== 'retirer') { if (charge.mesure && charge.cls > 0) bouge.push(`layout-shift ${charge.cls.toFixed(4)} (${charge.sources.slice(0, 3).join(' ; ')})`); if (!charge.mesure) for (const s of charge.sauts.slice(0, 3)) bouge.push('saut ' + s); }
        if (!tenues) bouge.push('aucune lecture tenue (la base n’a pas été lue ?)');
        if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-${vue}-haut.png`) }).catch(() => {});
        // (9 déc.) MESURE=<sélecteurs séparés par ;> : imprime les rectangles (comparer avec la maquette au pixel près).
        if (process.env.MESURE) { const r = await o.pg.evaluate((sels) => sels.split(";").map((q) => [q, [...document.querySelectorAll(q)].slice(0, 3).map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(","); }).join(" | ")]), process.env.MESURE).catch(() => []); for (const [q, v] of r) console.log(`   📏 ${onglet} ${vue} ${q} → ${v}`); }
        const r0 = await o.pg.evaluate(juger, { W, sombre, onglet });   // (8 déc.) l'écran EN HAUT est jugé aussi (ce qui défile hors de vue y est vu)
        // page défilée
        await o.pg.evaluate(() => { const els = [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main, .n-coque-ecran, .n-page')].filter(Boolean);
          for (const e of els) if (e.scrollHeight > e.clientHeight + 200) e.scrollTop = 260; window.dispatchEvent(new Event('scroll')); });
        await o.pg.waitForTimeout(700);
        const r = await o.pg.evaluate(juger, { W, sombre, onglet });
        for (const k of Object.keys(r)) if (Array.isArray(r[k]) && k !== 'dessus' && Array.isArray(r0[k])) { const vu = new Set(r[k].map((x) => JSON.stringify(x))); for (const x of r0[k]) if (!vu.has(JSON.stringify(x))) r[k].push(x); }
        r.vus.pilules = Math.max(r.vus.pilules, r0.vus.pilules); r.vus.blocs = Math.max(r.vus.blocs, r0.vus.blocs);
        if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-${vue}-defile.png`) }).catch(() => {});
        // (9 déc.) FEUILLES=<nom>:<sélecteur>[><sélecteur>…];… : une capture par feuille (maquettes 03, 04, 24…), APRÈS le jugement
        // (rien de jugé ne change) ; chaque sélecteur est touché à son tour, puis Échap referme tout.
        if (SHOTS && process.env.FEUILLES) for (const f of String(process.env.FEUILLES).split(';').filter(Boolean)) {
          const [nom, chaine] = [f.slice(0, f.indexOf(':')), f.slice(f.indexOf(':') + 1)];
          await o.pg.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main, .n-coque-ecran, .n-page')].filter(Boolean)) e.scrollTop = 0; });
          for (const q of chaine.split('>')) { await o.pg.locator(q).first().click({ timeout: 5000 }).catch((e) => console.log(`   (feuille ${nom} : ${q} pas touché — ${String(e.message).split('\n')[0]})`)); await o.pg.waitForTimeout(900); }
          await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-${vue}-${nom}.png`) }).catch(() => {});
          for (let i = 0; i < 3; i++) { await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(400); }
        }
        juges++;
        const lignes = [
          ['V1 rien ne bouge au chargement', bouge],
          ['V2 rien au-dessus de la barre', r.dessus.map((x) => `${x.quoi} à (${x.x},${x.y})`)],
          ['V20 rien ne se recouvre sur la ligne du titre', r.recouvre],
          ['V3 aucun débordement ni texte rogné', [...r.deborde.map((x) => `${x.quoi} +${x.de}px`), ...r.rogne.map((x) => `rogné ${x.quoi} +${x.de}px`)]],
          ['V4 gouttière 22 px', r.gouttiere.map((x) => `${x.quoi} ${x.g}/${x.d}`)],
          ['V5 cibles ≥ 44', r.cibles.map((x) => `${x.quoi} ${x.l}×${x.h}`)],
          ['V6 aucune transformation laissée', r.transfo.map((x) => `${x.quoi} ${x.t}`)],
          ['V7 l’actif en tuile + diode', r.encre.map((x) => `${x.quoi} ${x.fond}`)],
          ['V8 géométrie de la v4', r.geo],
          ['V9 une alerte = une ligne, aucun long paragraphe', r.alerte],
          ['V10 rien ne sort de la gouttière de 22', r.bord],
          ['V11 rangées et tuiles régulières', r.hauteurs],
          ['V12 le thème choisi, du premier rendu à la fin', r.theme || ['non mesuré']],
          ['V13 aucune ardoise bleutée en sombre', r.ardoise || ['non mesuré']],
          ['V14 aucun reste de code dans le texte', r.code || ['non mesuré']],
        ];
        for (const [quoi, l] of lignes) {
          const u = [...new Set(l)];
          dire(!u.length, `${onglet} · ${vue} · ${quoi}${u.length ? ' — ' + u.slice(0, 5).join(' ; ') + (u.length > 5 ? ` (+${u.length - 5})` : '') : ''}`);
          if (u.length) defauts.push({ onglet, vue, quoi, n: u.length });
        }
        // (9 déc., v4) Aujourd'hui et Achats n'ont plus de pilules (maquettes 01, 09) : chargé = le grand chiffre / les cases posés.
        // Au téléphone seulement (la v4 n'y est encore que là) ; à l'ordinateur, ses pilules ou ses blocs v4.
        const vuV4 = onglet === 'journee' ? (r.vus.v4 || r0.vus.v4) : onglet === 'achats' || onglet === 'ventes' ? (r.vus.blocs || r0.vus.blocs) : false;   // (10 déc. après-midi) Ventes : les quatre cases (tuiles), plus de pilules
        const vuPil = r.vus.pilules || r0.vus.pilules || onglet === 'retirer';
        // (30 déc.) Ventes au téléphone (refonte du 26 déc.) : les cases d'état sont revenues en tête (« Tous · À expédier 30 · En route… »,
        // `.n-segmente-choix[data-vq-case]`) et les cartes ne sont plus des blocs de la v4 : l'écran est chargé si l'un OU l'autre est vu.
        if (tel ? !(onglet === 'journee' || onglet === 'achats' ? vuV4 : onglet === 'ventes' ? (vuV4 || vuPil) : vuPil) : !(vuV4 || vuPil)) { dire(false, `${onglet} · ${vue} · aucune pilule vue (écran pas chargé ?)`); defauts.push({ onglet, vue, quoi: 'rien vu' }); }
        // V15 · GLISSER POUR AGIR (9 déc., validé par Julien) : Ventes « À envoyer » → Imprimer, Achats « À retirer » → Retiré.
        // (19 déc. soir, Julien : « les gestes de glissement, j'en veux pas ») Achats n'a PLUS de glisser : « Retiré » est le bouton du
        // comptoir. Le contrôle s'inverse pour Achats (aucune ligne ne porte le geste) ; Ventes garde le sien (son écran, son lot).
        // ⚠️ (30 déc.) RÈGLE DU 26 DÉC. (Julien : « retiré, c'est si tu glisses vers la gauche », src/natif/ecrans/AchatsTel.jsx
        // `GlisserRetire`) : le glisser REVIENT, sur les seules cartes « À retirer », jamais l'ancien glisser de la v4 (`data-v4-glisse`) ;
        // chaque carte qui glisse porte SON bouton « Retiré » (clavier, lecteur d'écran), de la même clé. Le geste lui-même (30 % revient,
        // bord et vertical ignorés, 50 % retire, « Annuler ») est joué par scripts/bancs/achats-gestes-retrait.cjs G11.
        if (tel && sombre && onglet === 'achats' && process.env.GLISSE !== '0') {
          const g = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-av-glisse]')];
            return { v4: document.querySelectorAll('[data-v4-glisse]').length, n: l.length, sansBouton: l.filter((e) => { const k = e.getAttribute('data-av-glisse'); return !k || ![...e.querySelectorAll('button[data-av-retire]')].some((b) => b.getAttribute('data-av-retire') === k); }).length }; });
          const pb = [g.v4 ? `${g.v4} ligne(s) au glisser de la v4` : '', g.sansBouton ? `${g.sansBouton} carte(s) qui glissent sans leur « Retiré »` : ''].filter(Boolean);
          dire(!pb.length, `${onglet} · ${vue} · V15 glisser « Retiré » (sa décision du 26 déc.) : ${g.n} carte(s), chacune avec son bouton${pb.length ? ' — ' + pb.join(' ; ') : ''}`);
          if (pb.length) defauts.push({ onglet, vue, quoi: 'V15', n: pb.length });
        }
        if (tel && sombre && onglet === 'ventes' && process.env.GLISSE !== '0') {
          const g = await jouerGlisse(o.pg, onglet);
          dire(!g.length, `${onglet} · ${vue} · V15 glisser pour agir (seuil, vertical libre, une action, la bonne ligne)${g.length ? ' — ' + g.join(' ; ') : ''}`);
          if (g.length) defauts.push({ onglet, vue, quoi: 'V15', n: g.length });
        }
        if ((onglet === 'journee' || onglet === 'argent') && tel && process.env.GRAPHE !== '0') {
          const g = await jouerGraphe(o.pg, onglet);
          dire(!g.length, `${onglet} · ${vue} · V16 graphique à toucher (valeur au-dessus, rien ne bouge, retour, clavier)${g.length ? ' — ' + g.join(' ; ') : ''}`);
          if (g.length) defauts.push({ onglet, vue, quoi: 'V16', n: g.length });
        }
        if (o.erreurs.length) { dire(false, `${onglet} · ${vue} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`); defauts.push({ onglet, vue, quoi: 'erreurs' }); }
        await o.ctx.close().catch(() => {});
      }
    }
    // ── V1 « VRAI TÉLÉPHONE » (8 déc., vidéo de l'iPhone de Julien, production) ──
    // 1) une COPIE d'écran d'une version d'avant (autre disposition) est rangée sur l'appareil ; 2) l'app s'ouvre, les lectures de la
    // base arrivent en TROIS vagues (le nombre d'alertes change, une rangée s'ajoute). Chaque image est relevée : la place de chaque
    // titre de bloc et de la ligne d'alerte. Rien ne doit être peint ailleurs qu'à sa place finale (un bloc de la copie qui disparaît,
    // un bloc qui descend quand une rangée arrive au-dessus = un saut).
    for (const onglet of (process.env.TELEPHONE === '0' ? [] : String(process.env.TELEPHONE_ONGLETS || 'journee').split(','))) {
      const contexte = { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 };
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte,
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      const url = `${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${URL_ONGLET[onglet]}`;
      // 1re visite : l'app range sa copie de l'écran (4 à 12 s après l'écran montré)
      await o.pg.goto(url, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
      const ecranCopie = URL_ONGLET[onglet];
      let rangee = false;
      for (let i = 0; i < 30 && !rangee; i++) { await o.pg.waitForTimeout(1000);
        rangee = await o.pg.evaluate((ec) => new Promise((ok) => { try { const rq = indexedDB.open('vrm-copies-ecrans', 1); rq.onupgradeneeded = () => { try { rq.transaction.abort(); } catch (_) {} };   /* (1er janv.) ouverte AVANT l'app, la base naissait vide, sans son magasin : l'app n'y rangeait plus jamais rien */ rq.onsuccess = () => { try { const t = rq.result.transaction('copies', 'readonly').objectStore('copies').getAll(); t.onsuccess = () => ok((t.result || []).some((c) => c.ecran === ec)); t.onerror = () => ok(false); } catch (_) { ok(false); } }; rq.onerror = () => ok(false); } catch (_) { ok(false); } }), ecranCopie); }
      // … et cette copie devient celle d'une VERSION D'AVANT : son schéma d'alors (1), un autre build, et une autre disposition (les
      // blocs d'hier en tête : « À envoyer », « N° à écrire »).
      const vieillie = rangee && await o.pg.evaluate((ec) => new Promise((ok) => { try { const rq = indexedDB.open('vrm-copies-ecrans', 1); rq.onsuccess = () => { try {
        const st = rq.result.transaction('copies', 'readwrite').objectStore('copies'); const g = st.getAll();
        g.onsuccess = () => { const c = (g.result || []).find((x) => x.ecran === ec); if (!c) return ok(false);
          const hier = '<section class="n-groupe" style="margin:0 16px 12px"><h2 class="n-groupe-titre">À envoyer</h2><div style="height:180px"></div></section><section class="n-groupe" style="margin:0 16px 12px"><h2 class="n-groupe-titre">2 N° à écrire</h2><div style="height:120px"></div></section>';
          const p = st.put({ ...c, v: 1, build: 'version-d-avant', html: hier + c.html }); p.onsuccess = () => ok(true); p.onerror = () => ok(false); };
        g.onerror = () => ok(false); } catch (_) { ok(false); } }; rq.onerror = () => ok(false); } catch (_) { ok(false); } }), ecranCopie);
      if (!vieillie) { dire(false, `${onglet} · 390 · V1 vrai téléphone — la copie de l'écran n'a pas pu être rangée (rien à juger)`); defauts.push({ onglet, vue: '390', quoi: 'V1T' }); await o.ctx.close().catch(() => {}); continue; }
      // 2e ouverture : chaque image relevée, la base en trois vagues
      await o.pg.addInitScript(() => {
        const F = window.__v1t = [];
        const cle = (e) => e.hasAttribute('data-alertes-ouvrir') ? 'alerte' : (e.getAttribute('data-v2-bloc') ? 'bloc:' + e.getAttribute('data-v2-bloc') : 'titre:' + String(e.textContent || '').replace(/\s+/g, ' ').replace(/\d+/g, '#').trim().slice(0, 40));
        const releve = () => {
          const m = document.querySelector('.vrm-main'); const out = {};
          if (m) for (const e of m.querySelectorAll('[data-alertes-ouvrir], [data-v2-bloc], h2, h3, .n-groupe-titre, .n-tuiles-titre, .n-carte-titre')) {
            const r = e.getBoundingClientRect(); if (r.height < 1 || r.width < 1 || r.top > innerHeight) continue;
            let cache = false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) { cache = true; break; } } if (cache) continue;
            const k = cle(e); if (!(k in out)) out[k] = Math.round(r.top); }
          const j = JSON.stringify(out); if (!F.length || F[F.length - 1].j !== j) F.push({ t: Math.round(performance.now()), j, o: out });
          if (!window.__v1tFin) requestAnimationFrame(releve);
        };
        requestAnimationFrame(releve);
      });
      const tenues = []; let vague = 0;
      await o.pg.route('**/rest/v1/app_data**', async (route) => { if (vague >= 3) return route.fallback(); await new Promise((r) => tenues.push(r)); return route.fallback(); });
      await o.pg.goto(url, { waitUntil: 'domcontentloaded' });
      for (vague = 1; vague <= 3; vague++) { await o.pg.waitForTimeout(1500); const l = tenues.splice(0); for (const r of l) r(); }
      await P.pret(o.pg); await o.pg.waitForTimeout(5000);
      const F = await o.pg.evaluate(() => { window.__v1tFin = true; return window.__v1t; });
      const fin = F.length ? F[F.length - 1].o : {};
      juges++;
      const sauts = [];
      for (const f of F) for (const [k, y] of Object.entries(f.o)) {
        if (!(k in fin)) sauts.push(`« ${k} » peint à ${y} px puis disparu (@${f.t} ms)`);
        else if (Math.abs(fin[k] - y) > 1) sauts.push(`« ${k} » à ${y} px puis ${fin[k]} px (@${f.t} ms)`);
      }
      const u = [...new Set(sauts.map((x) => x.replace(/ \(@\d+ ms\)$/, '')))];
      dire(!u.length, `${onglet} · 390 · V1 vrai téléphone (copie d'avant + 3 vagues)${u.length ? ' — ' + u.slice(0, 5).join(' ; ') + (u.length > 5 ? ` (+${u.length - 5})` : '') : ` (${F.length} images)`}`);
      if (u.length) defauts.push({ onglet, vue: '390', quoi: 'V1T', n: u.length });
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-390-telephone-fin.png`) }).catch(() => {});
      await o.ctx.close().catch(() => {});
    }
    // V21 · (1er janv.) la place de « Comptes » ne se mesure jamais sur un titre encore VIDE (il rend 0 : « Comptes » à x = 8, puis 465 px).
    // Un passage chargé sur quelques-uns le voyait : ici, le VRAI `suivreTitre`, un titre vide puis rempli, à coup sûr.
    if (VUES.some((v) => v.startsWith('1512')) && ONGLETS.includes('achats')) {
      const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'natif', 'panneau', 'index.jsx'), 'utf8'), i = src.indexOf('export function suivreTitre('), fn = i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i) + 2).replace('export ', '');
      const c = await nav.newContext({ viewport: { width: 1512, height: 400 } }), pg = await c.newPage();
      await pg.setContent('<div style="display:flex"><nav style="width:240px"></nav><main class="vrm-main" style="flex:1"><h1 style="height:30px"></h1><div id="barre" style="width:90px;height:20px"></div></main></div>');
      const [vide, plein] = await pg.evaluate(async (f) => { const observerTaille = () => () => {}; const suivre = eval('(' + f + ')'); const m = document.querySelector('main'), lu = () => m.style.getPropertyValue('--px-titre-fin'), att = (ms) => new Promise((x) => setTimeout(x, ms));
        suivre(document.getElementById('barre')); await att(150); const a = lu(); m.querySelector('h1').textContent = 'Achats'; await att(250); return [a, lu()]; }, fn).catch((e) => ['erreur ' + e, '']);
      const bon = !vide && parseFloat(plein) > 20; dire(bon, `achats · 1512 · V21 titre encore vide : la place de « Comptes » n'est pas écrite, puis juste (${vide || 'rien'} → ${plein})`); if (!bon) defauts.push({ onglet: 'achats', vue: '1512', quoi: 'V21' });
      await c.close().catch(() => {});
    }
    // V22 · (1er janv.) Achats note « cette case a une carte » aussi quand la carte n'est encore que sa place grise (son morceau arrive) ; sans carte, « non ».
    // Un passage chargé sur quatre le voyait (la liste sautait de 192 px) : ici, le VRAI `lireFormeVue`, à coup sûr.
    if (VUES.some((v) => v.startsWith('390')) && ONGLETS.includes('achats')) {
      const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'attente', 'formesVues.js'), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '');
      const c = await nav.newContext({ viewport: { width: 390, height: 800 } }), pg = await c.newPage(), lus = [];
      for (const carte of ['<div class="apt-geo" style="height:180px"></div>', '<div class="apt-geo-place-gardee" style="height:180px"></div>', '']) {
        await pg.setContent(`<main class="vrm-main" data-ecran="achats"><header class="n-barre-titre n-v3-tete" data-n-tete="" data-v3-tete="" style="height:60px"><h1>Achats</h1></header><section data-av3="retirer"><div class="av3-tel"><div class="apt-barre" style="height:52px;margin-top:30px"></div>${carte}</div></section></main>`);
        lus.push(await pg.evaluate((code) => { try { const v = new Function(code + '\nreturn lireFormeVue("achats");')(); return v ? v.c : 'rien'; } catch (e) { return 'erreur ' + e; } }, src));
      }
      // V23 · la même place grise, la feuille de la carte pas encore arrivée : sombre en sombre, claire en clair.
      const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'natif', 'ecrans', 'achats-tel.css'), 'utf8'), fonds = [];
      for (const th of ['dark', 'light']) { await pg.setContent(`<html data-theme="${th}"><style>${css}</style><div class="apt-geo-place-gardee"></div></html>`); fonds.push(await pg.evaluate(() => getComputedStyle(document.querySelector('.apt-geo-place-gardee')).backgroundColor)); }
      const lum = fonds.map((f) => (/\d+/.exec(f) || [NaN])[0] * 1), bonF = lum[0] < 60 && lum[1] > 200; dire(bonF, `achats · 390 · V23 la place de la carte a la couleur du thème avant même sa feuille (sombre ${fonds[0]}, clair ${fonds[1]})`); if (!bonF) defauts.push({ onglet: 'achats', vue: '390', quoi: 'V23' });
      const bon = lus.join() === '1,1,0'; dire(bon, `achats · 390 · V22 la place de la carte est retenue : carte, place grise, rien (${lus.join(', ')} ; attendu 1, 1, 0)`); if (!bon) defauts.push({ onglet: 'achats', vue: '390', quoi: 'V22' });
      await c.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} onglets v3 : ${juges} écrans jugés, ${defauts.length} défaut(s)${estWebkit ? ' (WebKit, iPhone 13)' : ' (Chromium, iPhone 13 émulé, encoche 47/34)'}`);
  process.exit(defauts.length || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
