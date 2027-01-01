// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES CASES FIXES » (8 déc. — Julien : « quand je charge les onglets, quand les cases chargent elles changent
//  de taille et se déforment, elles ne sont pas fixes et ça me dérange »).
//
//    node scripts/bancs/cases-fixes.cjs [<dist>] [port]
//    ECRANS=journee,annonces,… · LARGEURS=390,1512 · CAPTURES=<dossier> (planche d'images par écran) · JSON=<fichier>
//    SEUIL_CLS=<x> (0 : la somme doit être NULLE) · SEUIL_PX=<n> (1) · DETAIL=1 (les sauts et les cases qui bougent, avec leur élément)
//    SCENARIOS=froid,onglet,chaud · THEME=clair|sombre (défaut : celui de l'app, sombre) · NAVIGATEUR=webkit (l'iPhone)
//    EVAL=<expression> (évaluée dans la page au calme, pour chercher une cause)
//
//  Vrai `dist/`, base INVENTÉE au volume de Julien (`_base-volume`, rien de réel), thème par défaut (sombre). Chaque
//  lecture de la base est TENUE 300 à 1 500 ms (une durée fixe par adresse, étalée : les blocs arrivent l'un après
//  l'autre, comme chez lui) ; les photos arrivent elles aussi en retard, à leur vraie taille (600 × 800).
//  Téléphone (390 × 844, tactile) puis ordinateur (1512 × 945). Un premier tour visite chaque écran (l'appareil de tous
//  les jours : les places mesurées, `vrm_place_*`, sont rangées) ; puis chaque écran est ouvert de page, seul, et on
//  regarde, dans la page, de la fin de l'écran de démarrage (la première image de l'app) jusqu'au calme :
//    C1 · CLS : la somme des décalages (`layout-shift`, hors geste) vus après la première image de l'app ;
//    C2 · cases : chaque case visible à la PREMIÈRE image où l'écran a du contenu (carte, tuile, rangée, groupe, héros,
//         section, image…) est relevée (place dans la page, largeur, hauteur visible) ; au calme, la même case, si elle
//         est encore là, ne doit pas avoir bougé ni changé de taille de plus de SEUIL_PX ;
//         (le conteneur de l'écran lui-même n'est jugé que sur sa place et sa largeur : qu'il s'allonge quand la liste arrive
//         dessous ne déplace rien de peint ; ce qu'il contient est jugé case par case) ;
//    C3 · aucune erreur JS.
//  Juge : C1 ≤ SEUIL_CLS (0 : aucune somme), C2 = 0, C3 = 0, par écran et par largeur. Il rapporte tout et sort en erreur (code 1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// Le design que Julien voit (VRM natif) : sans ça, la garde des bancs sert le DOM d'avant le 17 nov. (_garde-reseau.cjs).
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const { lancer, estWebkit } = require('./_navigateur.cjs');   // `NAVIGATEUR=webkit` : l'iPhone (Safari)
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true });
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const ECRANS = String(process.env.ECRANS || 'journee,annonces,garage,achats,ventes,compta,messages,settings').split(',');
const SCENARIOS = String(process.env.SCENARIOS || 'froid,onglet,chaud').split(',');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const SEUIL_CLS = +(process.env.SEUIL_CLS || 0);
const SEUIL_PX = +(process.env.SEUIL_PX || 1);
const CAPTURES = process.env.CAPTURES ? path.resolve(process.env.CAPTURES) : '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Le délai d'une lecture : 300 à 1 500 ms, le même pour la même adresse (d'un passage à l'autre : pas de hasard) ──
const delaiDe = (u) => { let h = 2166136261; for (let i = 0; i < u.length; i++) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 300 + (h % 1201); };

// ── Une photo de 600 × 800 (PNG uni, fabriqué ici) ──
function png(w, h) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ligne = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { ligne[1 + x * 3] = 120; ligne[2 + x * 3] = 128; ligne[3 + x * 3] = 140; }
  const brut = Buffer.concat(Array.from({ length: h }, () => ligne));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const PHOTO = png(600, 800);

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': 'no-cache' }); return r.end(gz.get(p));
  }
  r.writeHead(200, { 'content-type': t, 'cache-control': 'no-cache' }); r.end(fs.readFileSync(p));
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(2); });

// ── Dans la page, avant tout script ──
function sonde() {
  const S = window.__cases = { shifts: [], t0: null, premiere: null, cases: null, vise: null, images: [], prec: null };
  // un défilement (le banc ne défile pas ; l'app peut remonter en haut à l'ouverture d'un écran) : on repart de l'image d'après
  addEventListener('scroll', () => { S.prec = new Map(); }, { capture: true, passive: true });
  // (onglet) `__casesViser(id)` : la mesure repart au toucher de l'onglet ; la 1re image est celle où l'écran visé est posé
  window.__casesViser = (id) => { S.vise = id; S.t0 = null; S.cases = null; S.premiere = null; S.images = []; S.reperes = null; S.depuis = Math.round(performance.now()); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.shifts.push({ t: Math.round(e.startTime), v: e.value, src: (e.sources || []).slice(0, 3).map((s) => { const n = s.node; const el = n && (n.nodeType === 1 ? n : n.parentElement); if (!el) return '?'; const d = [...el.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 1).map((a) => '[' + a.name + ']').join(''); return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + d + ' ' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y) + ' h' + Math.round(s.previousRect.height) + '→' + Math.round(s.currentRect.height); }) }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  // (8 déc., cases-fixes-2) Les CASES : les briques natives, les boutons (une rangée-bouton, un choix de segment), et chaque
  // `ul` et `div` — un `div` ou un `ul` qui n'est pas une brique est une BOÎTE : jugée comme un conteneur, sur sa place
  // (haut, gauche, largeur) ; qu'elle s'allonge par le bas quand son contenu arrive ne déplace rien de peint (ce qu'elle
  // pousse dessous est jugé, case par case). Ainsi un bloc qui naît au-dessus, une barre d'icônes qui change de largeur,
  // une liste poussée hors de l'écran ne peuvent plus revenir sans rougir.
  const SEL_CASES = '.n-groupe,.n-tuile,.n-tuile-paire,.n-tuiles,.n-rangee,.n-heros,.n-carte,.n-faits,.n-fait,.n-graphe,.n-courbe,.n-vignette,.n-segmente,.n-recherche,.n-page-contenu > *,[data-fiche-ligne],section,article,img,h1,h2,button';
  const SEL = SEL_CASES + ',ul,div';
  const nom = (el) => { const d = [...el.attributes].filter((a) => /^data-/.test(a.name)).slice(0, 1).map((a) => '[' + a.name + ']').join(''); const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30); return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + d + (txt ? ' « ' + txt + ' »' : ''); };
  // (8 déc., cases-fixes-2) `section.achv` est la PAGE d'Achats (la vitrine entière, comme `.n-page-contenu`) : ses rangées d'attente
  // laissent la place à la barre et aux rangées quand « À retirer » est lu — elle s'allonge par le bas ; ses cases restent jugées une à une.
  // (1er janv. 2027) `section.v4st[data-v4st-vue]` est de même la PAGE du Stock au téléphone : elle s'allonge par le bas quand les tailles sont lues.
  const CONTENEURS = 'section.vrm-tache[data-tache], section.vrm-market-space, section.vrm-colis-section[data-colis-hote], section.achv[data-av], section.v4st[data-v4st-vue], .n-page-contenu, .vrm-main';
  const boites = new WeakMap();
  const conteneur = (el) => { let v = boites.get(el); if (v === undefined) { v = el.matches(CONTENEURS) || ((el.localName === 'div' || el.localName === 'ul') && !el.matches(SEL_CASES)); boites.set(el, v); } return v; };
  const releve = () => {
    const main = document.querySelector('.vrm-main') || document.body; const m = new Map(); const H = innerHeight, W = innerWidth;
    for (const el of main.querySelectorAll(SEL)) {
      if (m.size > 2500) break;
      if (el.closest('.vrm-attente-cache, [hidden], [data-ecran-cache], #vrm-demarrage, .n-feuille, [role="dialog"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
      // une case NON PEINTE (visibility: hidden — un segmenté qui attend ses comptes) n'est pas une case qu'on voit bouger
      if (el.checkVisibility ? !el.checkVisibility({ visibilityProperty: true }) : getComputedStyle(el).visibility === 'hidden') continue;
      m.set(el, [r.left, r.top + scrollY, r.width, Math.min(r.bottom, H) - Math.max(r.top, 0)]);
    }
    return m;
  };
  // L'ENTRÉE VOULUE d'un écran (5 déc., décision de Julien : src/natif/mouvement.js — une montée de 10 px en 220 ms, transform
  // seulement, que `layout-shift` ne compte pas non plus) n'est pas une case qui bouge : tant qu'elle joue, on ne relève rien
  // (la référence repart à l'image d'après). Même chose pour la cascade `n-revele` des cases qui ARRIVENT (src/natif/Jeu.jsx,
  // 3 px en 160 ms, transform seulement).
  const entreeJoue = () => { try { return document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.hasAttribute && (a.effect.target.hasAttribute('data-vrm-entree') || a.animationName === 'n-revele')); } catch (_) { return false; } };
  const tour = () => {
    try {
      if (entreeJoue()) { if (S.cases) S.prec = null; requestAnimationFrame(tour); return; }
      if (S.cases && !S.prec) S.prec = releve();
      if (S.t0 == null && window.__vrmDemarrage && !document.getElementById('vrm-demarrage')) {
        const ecr = [...document.querySelectorAll('[data-attente-ecran]')].find((x) => !x.closest('[hidden],[data-ecran-cache]') && x.getClientRects().length);
        if (!S.vise || (ecr && ecr.getAttribute('data-attente-ecran') === S.vise)) S.t0 = Math.round(performance.now());
      }
      if (S.t0 != null && S.cases == null) {
        const m = releve(); const main = document.querySelector('.vrm-main');
        // la première image où l'écran a du contenu (un texte visible hors briques d'attente)
        if (main && [...m.keys()].some((el) => /\S/.test(el.textContent || '') && el.closest('[data-attente-ecran]') && !el.closest('.n-os,.vrm-sq-barre,.vrm-skeleton,.vrm-squelette') && !el.querySelector('.vrm-squelette'))) { S.cases = m; S.premiere = Math.round(performance.now()); S.prec = m; }
      } else if (S.cases && !S.defile) {
        // C2b · image après image (la mesure qui marche aussi sous WebKit, qui n'a pas `layout-shift`) : une case déjà peinte
        // qui change de place ou de taille de plus de SEUIL_PX ; on ne compte que la plus haute (un parent entraîne ses enfants).
        const m = releve(); const px = S.px || 1;
        for (const [el, r] of m) {
          const p = S.prec.get(el); if (!p) continue;
          if (!r.some((v, i) => Math.abs(v - p[i]) > px)) continue;
          // L'ÉCRAN LUI-MÊME (le conteneur de l'onglet) n'est pas une case : qu'il s'allonge quand la liste arrive DESSOUS ne déplace
          // rien de peint. Sa place (haut, gauche, largeur) compte toujours, et tout ce qu'il contient est jugé case par case.
          if (conteneur(el) && [0, 1, 2].every((i) => Math.abs(r[i] - p[i]) <= px)) continue;
          let q = el.parentElement, couvert = false;
          while (q) { const a = S.prec.get(q), b = m.get(q); if (a && b && b.some((v, i) => Math.abs(v - a[i]) > px) && !(conteneur(q) && [0, 1, 2].every((i) => Math.abs(b[i] - a[i]) <= px))) { couvert = true; break; } q = q.parentElement; }
          if (!couvert && S.images.length < 60) {
            // la CAUSE (rapportée) : ce qui est apparu, parti ou a changé de taille AU-DESSUS de la case, à cette image
            const y = p[1]; const cause = [];
            for (const [e2, r2] of m) if (!S.prec.has(e2) && r2[1] < y + 2 && !e2.contains(el) && cause.length < 3) cause.push('+' + nom(e2).slice(0, 50) + ' h' + Math.round(r2[3]));
            for (const [e2, p2] of S.prec) if (!m.has(e2) && p2[1] < y + 2 && !e2.contains(el) && cause.length < 5) cause.push('−' + nom(e2).slice(0, 50) + (e2.isConnected ? '' : ' (retiré)') + ' h' + Math.round(p2[3]));
            for (const [e2, r2] of m) { const p2 = S.prec.get(e2); if (p2 && p2[1] < y - 2 && !e2.contains(el) && Math.abs(r2[3] - p2[3]) > px && cause.length < 7) cause.push('↕' + nom(e2).slice(0, 50) + ' h' + Math.round(p2[3]) + '→' + Math.round(r2[3])); }
            // une case qui change de TAILLE : ce qui est né ou parti DEDANS (la cause est souvent là)
            if (Math.abs(r[3] - p[3]) > px && !cause.length) {
              for (const [e2, r2] of m) if (!S.prec.has(e2) && el.contains(e2) && e2 !== el && cause.length < 4) cause.push('dedans +' + nom(e2).slice(0, 50) + ' h' + Math.round(r2[3]));
              for (const [e2, p2] of S.prec) if (!m.has(e2) && el.contains(e2) && e2 !== el && cause.length < 8) cause.push('dedans −' + nom(e2).slice(0, 50) + ' h' + Math.round(p2[3]));
              for (const [e2, r2] of m) { const p2 = S.prec.get(e2); if (p2 && e2 !== el && el.contains(e2) && Math.abs(r2[3] - p2[3]) > px && e2.parentElement === el && cause.length < 10) cause.push('dedans ↕' + nom(e2).slice(0, 50) + ' h' + Math.round(p2[3]) + '→' + Math.round(r2[3])); }
            }
            // et, pour une carte qui change de taille, le TEXTE qui a changé (le premier écart, avant → après)
            if (Math.abs(r[3] - p[3]) > px && S.txt && S.txt.has(el)) {
              const t0 = S.txt.get(el), t1 = (el.textContent || '').replace(/\s+/g, ' ');
              if (t0 !== t1) { let i = 0; while (i < t0.length && t0[i] === t1[i]) i++; cause.push('texte « ' + t0.slice(Math.max(0, i - 12), i + 28) + ' » → « ' + t1.slice(Math.max(0, i - 12), i + 28) + ' »'); }
              else cause.push('texte inchangé (style ou image)');
            }
            S.images.push({ t: Math.round(performance.now()), el: nom(el), d: r.map((v, i) => Math.round(v - p[i])), cause });
          }
        }
        // C2c · LES REPÈRES, par ce qu'ils DISENT et non par leur nœud (8 déc., cases-fixes-2) : la copie d'un écran (src/copieEcran.js)
        // laisse la place à l'écran vrai — des nœuds NEUFS, que C2b ne compare pas. Un titre, un segmenté, une recherche au même texte,
        // seul de son espèce aux deux images, qui n'est plus à la même place = l'écran a sauté (Messages au chaud : +40 px à 6 s).
        { const reperes = new Map(), doubles = new Set();
          for (const el of document.querySelectorAll('.vrm-main h1, .vrm-main h2, .vrm-main .n-segmente, .vrm-main .n-recherche')) {
            if (el.closest('.vrm-attente-cache, [hidden], [data-ecran-cache], .n-feuille, [role="dialog"]')) continue;
            const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight) continue;
            if (el.checkVisibility ? !el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : getComputedStyle(el).visibility === 'hidden') continue;
            const k = el.localName + '|' + (typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter((c) => /^n-|^vrm-/.test(c)).sort().join('.') : '') + '|' + (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
            if (reperes.has(k)) doubles.add(k); else reperes.set(k, [r.left, r.top + scrollY, r.width, el]);
          }
          for (const k of doubles) reperes.delete(k);
          if (S.reperes) for (const [k, r] of reperes) { const p = S.reperes.get(k); if (!p || p[3] === r[3]) continue;   // même nœud : C2b juge
            if ([0, 1, 2].some((i) => Math.abs(r[i] - p[i]) > px) && S.images.length < 60) S.images.push({ t: Math.round(performance.now()), el: 'repère ' + nom(r[3]), d: [0, 1, 2].map((i) => Math.round(r[i] - p[i])).concat(0), cause: ['nœud remplacé (copie → écran vrai, ou remonté) à une autre place'] }); }
          S.reperes = reperes; }
        S.prec = m;
        S.txt = new Map(); for (const el of m.keys()) if (el.localName === 'section' || /\b(n-carte|n-heros|n-groupe)\b/.test(typeof el.className === 'string' ? el.className : '')) S.txt.set(el, (el.textContent || '').replace(/\s+/g, ' '));
      }
    } catch (_) {}
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
  // Aujourd'hui (8 déc., captures iPhone de Julien) — A1 aucune carte « N° à écrire » ; A2 UNE rangée de gestes ronds, dans le
  // flux (ni `fixed` ni `sticky` : elle ne couvre jamais le contenu) ; A3 la case d'un geste rond ne se peint pas (ni allumée
  // ni éteinte : le carré gris derrière « Imprimer »), le reflet de toucher est transparent.
  const journee = () => {
    const e = document.querySelector('[data-v2-ecran="aujourdhui"]'); if (!e || !e.getClientRects().length) return null;
    const vide = (c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
    const rangees = [...document.querySelectorAll('.n-actions-rondes')].filter((x) => x.getClientRects().length && !x.closest('[hidden],[data-ecran-cache],.n-feuille,[role="dialog"]'));
    const flottantes = rangees.filter((x) => { for (let q = x; q && q !== document.body; q = q.parentElement) { const p = getComputedStyle(q).position; if (p === 'fixed' || p === 'sticky') return true; } return false; }).length;
    const peintes = [];
    for (const b of document.querySelectorAll('[data-v2-ecran="aujourdhui"] .n-action-ronde')) {
      for (const eteint of [false, true]) {
        const avant = b.disabled; b.disabled = eteint;
        const cs = getComputedStyle(b);
        if (!vide(cs.backgroundColor) || cs.backgroundImage !== 'none' || (cs.boxShadow && cs.boxShadow !== 'none') || (cs.webkitTapHighlightColor && !vide(cs.webkitTapHighlightColor))) peintes.push({ geste: (b.textContent || '').trim().slice(0, 16), eteint, fond: cs.backgroundColor, ombre: cs.boxShadow.slice(0, 40), reflet: cs.webkitTapHighlightColor });
        b.disabled = avant;
      }
    }
    // A3 bis · la RÈGLE, pas seulement le rendu du banc : une feuille de style qui peindrait la case d'un geste rond
    // éteint, appuyé, survolé ou focalisé (la valeur peut dépendre d'une variable que le banc ne pose pas, `--vrm-card2`).
    const b0 = document.querySelector('[data-v2-ecran="aujourdhui"] .n-action-ronde');
    if (b0) {
      const avant = b0.disabled; b0.disabled = true;
      const neutre = (v) => !v || /^(transparent|none|initial|unset|inherit|rgba\(0, 0, 0, 0\))(\s*!important)?$/i.test(v.trim());
      const voir = (regles) => { for (const r of regles) {
        if (r.cssRules && !r.selectorText) { try { voir(r.cssRules); } catch (_) {} }
        if (!r.selectorText || !r.style) continue;
        const v = r.style.getPropertyValue('background-color') || r.style.getPropertyValue('background') || r.style.getPropertyValue('background-image');
        if (neutre(v)) continue;
        for (const sel of r.selectorText.split(',')) {
          if (!/:(disabled|active|focus|hover)|\[(aria-)?disabled|\[aria-pressed/.test(sel)) continue;
          try { if (b0.matches(sel.replace(/:(active|focus-visible|focus-within|focus|hover)/g, '').trim())) peintes.push({ regle: sel.trim().slice(0, 120), fond: v.slice(0, 50) }); } catch (_) {}
        }
      } };
      for (const f of document.styleSheets) { try { voir(f.cssRules); } catch (_) {} }
      b0.disabled = avant;
    }
    return { aEcrire: document.querySelectorAll('[data-v2-ecran="aujourdhui"] :is([data-numeros-a-ecrire-journee],[data-numero-a-ecrire],[data-numeros-puces])').length, rangees: rangees.length, flottantes, peintes };
  };
  window.__casesBilan = (px) => {
    const apres = releve(); const bouges = [];
    if (S.cases) for (const [el, a] of S.cases) {
      if (!el.isConnected) continue; const b = apres.get(el); if (!b) continue;
      const d = b.map((v, i) => Math.round(v - a[i]));
      if (conteneur(el) && [0, 1, 2].every((i) => Math.abs(d[i]) <= px)) continue;   // l'écran qui s'allonge n'est pas une case
      if (d.some((v) => Math.abs(v) > px)) {
        // un parent qui bouge entraîne ses enfants : on ne compte que le plus haut
        let p = el.parentElement, couvert = false;
        while (p) { const pa = S.cases.get(p), pb = apres.get(p); if (pa && pb && pb.some((v, i) => Math.abs(v - pa[i]) > px) && !(conteneur(p) && [0, 1, 2].every((i) => Math.abs(pb[i] - pa[i]) <= px))) { couvert = true; break; } p = p.parentElement; }
        if (!couvert) bouges.push({ el: nom(el), dx: d[0], dy: d[1], dw: d[2], dh: d[3], y: Math.round(a[1]) });
      }
    }
    // C4 (rapporté) : les FORMES — chaque case de la première image (squelette compris : son nœud a pu partir) a-t-elle,
    // au calme, une case à la même place et de la même taille ? (la « case qui se déforme » de Julien, même remplacée)
    const finales = [...apres.values()];
    const formes = [];
    if (S.cases) for (const [el, a] of S.cases) {
      if (!/n-groupe|n-tuile|n-rangee|n-heros|n-carte|sb-tuile|vg-carte|ak-carte|n-tt/.test(typeof el.className === 'string' ? el.className : '')) continue;
      if (!finales.some((b) => b.every((v, i) => Math.abs(v - a[i]) <= px))) formes.push({ el: nom(el).slice(0, 60), x: Math.round(a[0]), y: Math.round(a[1]), w: Math.round(a[2]), h: Math.round(a[3]) });
    }
    const t0 = S.t0 == null ? Infinity : (S.depuis != null ? S.depuis : S.t0 - 1);
    // (1er janv. 2027) « onglet » : le banc change d'écran par un événement, sans vrai doigt ; le REMPLACEMENT d'un écran par l'autre (sa seule image, 34 ms au
    // plus après qu'il est posé) n'est pas un saut au chargement — après un vrai toucher, le navigateur l'écarte lui-même (500 ms). Tout ce qui bouge après compte,
    // et C2b / C2c jugent dès cette image, case par case.
    const vus = S.shifts.filter((s) => s.t >= t0 && !(S.depuis != null && S.t0 != null && s.t <= S.t0 + 34));
    return { depuis: S.depuis, dbg: { d: window.__vrmDemarrage || null, el: !!document.getElementById('vrm-demarrage'), main: !!document.querySelector('.vrm-main') }, t0: S.t0, premiere: S.premiere, nCases: S.cases ? S.cases.size : 0, cls: Math.round(vus.reduce((a, s) => a + s.v, 0) * 1e6) / 1e6, clsMesurable: typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes || []).includes('layout-shift'), sauts: vus.filter((s) => s.v > 0).map((s) => ({ t: s.t, v: Math.round(s.v * 1e6) / 1e6, src: s.src })), bouges, formes, images: S.images, journee: journee() };
  };
}

async function preparer(ctx, suivi) {
  await ctx.addInitScript((theme) => { try { if (theme) localStorage.setItem('vrm_apparence', theme); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {} }, process.env.THEME || '');
  await ctx.addInitScript(sonde);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request();
    if (rq.resourceType() === 'image') { await attendre(delaiDe(rq.url())); return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }).catch(() => {}); }
    return r.abort();
  });
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(300); return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }).catch(() => {}); }
    suivi.en++; suivi.der = Date.now();
    try {
      const h = await rq.allHeaders();
      const rep = repondre(rq.url(), h.range, base);
      await attendre(delaiDe(rq.url() + '|' + (h.range || '')));
      await route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
    } finally { suivi.en--; suivi.der = Date.now(); }
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
}

// le calme : l'écran dit « prêt » (`data-attente`), aucune lecture en cours depuis 2,5 s, au moins 6 s après l'ouverture,
// 45 s au plus
const pretDe = (pg) => pg.evaluate(() => { if (document.getElementById('vrm-demarrage')) return false; const e = [...document.querySelectorAll('[data-attente-ecran]')].find((x) => !x.closest('[hidden],[data-ecran-cache]') && x.getClientRects().length); return !e || /pret|plafond/.test(e.getAttribute('data-attente') || ''); }).catch(() => false);
async function calme(suivi, t0, pg) {
  while (Date.now() - t0 < 45000) { await attendre(250); if (Date.now() - t0 > 6000 && suivi.en === 0 && Date.now() - suivi.der > 2500 && await pretDe(pg)) return; }
}

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await lancer(pw, { executablePath: process.env.PW_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const rapport = {}; const fautes = [];
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  console.log(`CASES FIXES — ${path.relative(process.cwd(), DIST) || DIST} · lectures tenues 300–1 500 ms · seuils CLS ≤ ${SEUIL_CLS}, cases ≤ ${SEUIL_PX} px · ${estWebkit ? 'WebKit : pas de `layout-shift` (somme 0 par construction), les RECTANGLES jugent' : 'Chromium : somme `layout-shift` du PerformanceObserver'}`);
  try {
    for (const L of LARGEURS) {
      const tel = L < 600;
      const suivi = { en: 0, der: 0 };
      const iphone = tel ? { userAgent: (pw.devices['iPhone 13'] || {}).userAgent } : {};
      const contexte = async () => { const ctx = await nav.newContext({ viewport: { width: L, height: tel ? 844 : 945 }, deviceScaleFactor: tel ? 2 : 1, ...(estWebkit && tel ? iphone : {}), isMobile: tel, hasTouch: tel, locale: 'fr-FR', colorScheme: 'dark', serviceWorkers: 'block' }); await preparer(ctx, suivi); return ctx; };
      // une mesure : `ouvrir(pg)` lance l'écran ; on attend le calme et on juge
      const mesurer = async (sc, id, ctx, pg, ouvrir) => {
        const erreurs = []; const surErr = (e) => erreurs.push(e.message.slice(0, 160)); pg.on('pageerror', surErr);
        // les images : une capture toutes les 500 ms pendant 12 s depuis l'ouverture (ou le toucher)
        const images = []; let filme = !!CAPTURES;
        const film = CAPTURES ? (async () => { const d = Date.now(); for (let t = 0; t <= 12000 && filme; t += 500) { const r = t - (Date.now() - d); if (r > 0) await attendre(r); const data = await pg.screenshot({ type: 'jpeg', quality: 45, scale: 'css' }).catch(() => null); if (data) images.push({ t, data: data.toString('base64') }); } })() : null;
        const t0 = Date.now(); suivi.der = t0; const tNav = t0 / 1000;
        await ouvrir();
        // EVAL0 (outil de recherche) : évalué T0 ms après l'ouverture, pendant le chargement
        const ev0 = process.env.EVAL0 ? attendre(+(process.env.T0 || 1500) - (Date.now() - t0)).then(() => pg.evaluate(process.env.EVAL0)).then((v) => console.log('       EVAL0 ' + JSON.stringify(v).slice(0, 6000)), (e) => console.log('       EVAL0 ' + String(e))) : null;
        await calme(suivi, t0, pg);
        if (ev0) await ev0;
        const M = await pg.evaluate((px) => window.__casesBilan(px), SEUIL_PX).catch((e) => ({ erreur: String(e) }));
        if (process.env.EVAL) console.log('       EVAL ' + JSON.stringify(await pg.evaluate(process.env.EVAL).catch((e) => String(e))).slice(0, 4000));
        filme = false; if (film) await film;
        pg.off('pageerror', surErr);
        const cle = `${sc}:${id}@${L}`; rapport[cle] = { ...M, erreurs };
        const f = [];
        if (M.erreur || M.t0 == null) f.push('écran jamais montré ' + JSON.stringify(M.dbg || M.erreur));
        if (M.cls > SEUIL_CLS) f.push(`CLS ${M.cls}`);
        if (M.bouges && M.bouges.length) f.push(`${M.bouges.length} case(s) qui bougent`);
        if (M.images && M.images.length) f.push(`${M.images.length} case(s) déplacée(s) d'une image à l'autre`);
        if (M.cls == null || (M.clsMesurable === false && M.cls === 0)) { /* WebKit : pas de layout-shift, C2b juge */ }
        const J = M.journee;
        if (J) {
          if (J.aEcrire) f.push(`A1 ${J.aEcrire} carte(s) « N° à écrire » sur Aujourd'hui`);
          if (J.rangees > 1) f.push(`A2 ${J.rangees} rangées de gestes`);
          if (J.flottantes) f.push(`A2 la rangée de gestes flotte (fixed/sticky) sur le contenu`);
          if (J.peintes.length) f.push(`A3 case de geste peinte ${JSON.stringify(J.peintes.slice(0, 2))}`);
        }
        if (erreurs.length) f.push(`${erreurs.length} erreur(s) JS`);
        console.log(`${f.length ? '  ❌' : '  ✅'} ${sc.padEnd(6)} ${id.padEnd(9)} ${String(L).padStart(4)} px · CLS ${String(M.cls).padEnd(6)} · ${(M.sauts || []).length} saut(s) · ${M.nCases} cases · ${(M.bouges || []).length}+${(M.images || []).length} bougent · ${(M.formes || []).length} formes changées · contenu à ${M.premiere != null ? M.premiere - (M.depuis || 0) : '—'} ms`);
        if (process.env.DETAIL || f.length) {
          for (const x of (M.sauts || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       saut ${x.v} à ${x.t} ms ← ${x.src.join(' | ')}`);
          for (const x of (M.bouges || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       case ${x.el} (y ${x.y}) · dx ${x.dx} dy ${x.dy} dw ${x.dw} dh ${x.dh}`);
          for (const x of (M.images || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       image ${x.t} ms : ${x.el} · ${x.d.join(' ')}${x.cause && x.cause.length ? ' ⇐ ' + x.cause.join(' | ') : ''}`);
          if (process.env.DETAIL) for (const x of (M.formes || []).slice(0, +(process.env.DETAIL_N || 6))) console.log(`       forme ${x.el} · ${x.x},${x.y} ${x.w}×${x.h}`);
          for (const e of erreurs.slice(0, 3)) console.log('       ✗ ' + e);
          if (M.erreur || M.t0 == null) console.log('       ✗ ' + f[0]);
        }
        if (f.length) fautes.push(`${cle} : ${f.join(', ')}`);
        if (CAPTURES && images.length) {
                    const cases = images.map((x) => ({ t: x.t, data: x.data }));
          { const data = await pg.screenshot({ type: 'jpeg', quality: 45, scale: 'css' }).catch(() => null); if (data) cases.push({ t: 'calme', data: data.toString('base64') }); }
          const w = tel ? 156 : 300, col = tel ? 9 : 5;
          const planche = await ctx.newPage(); await planche.setViewportSize({ width: (w + 4) * col, height: 900 });
          await planche.setContent(`<body style="margin:0;background:#111;font:11px sans-serif;color:#eee;display:grid;grid-template-columns:repeat(${col},${w}px);gap:4px">${cases.map((c) => `<div><img src="data:image/jpeg;base64,${c.data}" style="width:${w}px;display:block"><div>${typeof c.t === 'number' ? '+' + c.t + ' ms' : c.t}</div></div>`).join('')}</body>`);
          await attendre(200); await planche.screenshot({ path: path.join(CAPTURES, `planche-${sc}-${id}-${L}.png`), fullPage: true }); await planche.close();
        }
      };
      // FROID : l'appareil neuf (rien de rangé), chaque écran ouvert de page
      if (SCENARIOS.includes('froid')) for (const id of ECRANS) {
        const ctx = await contexte(); const pg = await ctx.newPage();
        await mesurer('froid', id, ctx, pg, () => pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 }));
        await ctx.close();
      }
      const ctx = await contexte();
      // ONGLET : l'app ouverte sur Aujourd'hui, on passe d'un onglet à l'autre (le geste de Julien)
      { const pg = await ctx.newPage(); const t0 = Date.now();
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await calme(suivi, t0, pg);
        const suite = ECRANS.filter((x) => x !== 'journee').concat(ECRANS.includes('journee') ? ['journee'] : []);
        for (const id of suite) {
          if (!SCENARIOS.includes('onglet')) { const t1 = Date.now(); await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + e })), id).catch(() => {}); await calme(suivi, t1, pg); continue; }
          await mesurer('onglet', id, ctx, pg, () => pg.evaluate((e) => { window.__casesViser(e); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + e })); }, id));
        }
        await pg.close(); }
      // CHAUD : l'appareil de tous les jours (places et copies rangées par le tour d'avant), chaque écran rouvert de page
      if (SCENARIOS.includes('chaud')) for (const id of ECRANS) {
        const pg = await ctx.newPage();
        await mesurer('chaud', id, ctx, pg, () => pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 }));
        await pg.close();
      }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rapport, null, 1));
  console.log('\nCLS (' + LARGEURS.join(' / ') + ' px) :');
  for (const sc of SCENARIOS) console.log('  ' + sc.padEnd(6) + ' ' + ECRANS.map((id) => `${id} ${LARGEURS.map((L) => (rapport[`${sc}:${id}@${L}`] || {}).cls ?? '—').join('/')}`).join(' · '));
  for (const f of fautes) console.log('  ✗ ' + f);
  console.log(fautes.length ? `❌ ${fautes.length} écran(s) dont les cases bougent au chargement` : '✅ chaque case garde sa taille du premier affichage au calme');
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
