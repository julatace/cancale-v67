// ════════════════════════════════════════════════════════════════════════════
// BANC : « RELIER ACHATS ET VENTES » — DEUX COLONNES COMPACTES AU TÉLÉPHONE (8 déc., lot relier-colonnes)
//        node scripts/bancs/relier-colonnes.cjs                  (Chromium, iPhone 13 émulé)
//        NAVIGATEUR=webkit node scripts/bancs/relier-colonnes.cjs (WebKit : le moteur de Safari — la CI)
//        SHOTS=dossier (les captures) · BANC_VUES=390-sombre,390-clair,1512-sombre,1512-clair
// ════════════════════════════════════════════════════════════════════════════
// Julien (capture iPhone, 09:01) : « c'est pas clair c'est moche », puis « Non faut juste des colonnes plus petites
// c'est bien » et « avoir les deux c'est bien ». Ce qu'on voyait : la recherche dans un DOUBLE cadre, des pastilles
// coupées (« …s statuts », « Tou… »), un signe parasite dans « Déjà reliés · 36 », un long paragraphe
// (« 1 940 achats sans taille lue… ») coupé par la barre du clavier, le bas de l'écran caché par le clavier.
// L'ÉCRAN RÉEL (src/RelierGlisser.jsx) avec TOUTES les feuilles de style de l'app, base INVENTÉE (dépôt public) : ~1 900 achats reçus, ~2 400 ventes, 60 annonces, titres longs.
// Exigé à 390 (iPhone 13, tactile), sombre et clair, et à 1512 :
//   A  les DEUX colonnes côte à côte, dans l'écran, aucun débordement de côté (page, colonne, rangée qui défile de côté) ;
//   B  aucune pastille coupée : chacune entière dans sa colonne, son texte entier, rien d'autre posé dessus (le signe parasite) ;
//   C  UN SEUL cadre de recherche (champ actif compris) ;
//   D  lignes compactes : vignette ≤ 40 px, titre sur 2 lignes au plus (« … » propre), une ligne de détails ;
//   E  aucun bloc visible de plus de 8 mots ; la phrase « sans taille lue » derrière « Pourquoi ? » ;
//   F  clavier ouvert (visualViewport réduit, comme Safari) : la feuille tient dans ce qui reste, rien de caché dessous ;
//   G  aucun décalage : la recherche et les titres de colonnes ne bougent pas (toucher, taper, effacer, clavier fermé) ;
//   H  au doigt (390), chaque cible fait au moins 44 px (zone de toucher sondée par elementFromPoint).
// Un banc ne meurt pas, il rapporte.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..', '..');
const NM = path.join(R, 'node_modules');
const pw = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-colonnes');
fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.BANC_VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',');
const W = NAVIGATEUR === 'webkit';
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900))); };

// TOUTES les feuilles de style de l'app, dans l'ordre de la cascade (src/main.jsx, src/stylesApp.js, src/App.jsx) : le double
// cadre de la recherche venait d'une règle globale, un banc qui ne charge que la feuille de l'écran ne le verrait pas.
const cssDe = (f) => { const t = fs.readFileSync(path.join(R, f), 'utf8'); const out = [];
  for (const m of t.matchAll(/^import\s+['"]([^'"]+)['"]/gm)) { const q = m[1]; if (!q.startsWith('.')) continue; const abs = path.join(R, path.dirname(f), q);
    if (/\.css$/.test(q)) out.push(abs); else if (/stylesApp\.js$/.test(q)) out.push(...cssDe(path.relative(R, abs))); }
  return out; };
const CSS = [...new Set([...cssDe('src/main.jsx'), ...cssDe('src/App.jsx'), path.join(R, 'src/natif/jetons.css')])].filter((f) => fs.existsSync(f));
// LA BASE INVENTÉE (dépôt public) : ~1 900 achats reçus, ~2 400 ventes, 60 annonces, quelques fiches « Pas encore en ligne »,
// titres longs, trois comptes, une vignette dessinée (aucune vraie photo).
const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
${CSS.map((f) => `import ${JSON.stringify(f)};`).join('\n')}
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import FR from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
ajouterSourceApp(FR);
import RelierGlisser from ${JSON.stringify(path.join(R, 'src/RelierGlisser.jsx'))};
import marqueBanc from ${JSON.stringify(path.join(__dirname, '_marque-banc.cjs'))};   // (21 déc.) la marque d'un titre inventé, jamais coupée au premier mot
const sombre = new URLSearchParams(location.search).get('theme') === 'sombre';
document.documentElement.setAttribute('data-theme', sombre ? 'dark' : 'light');
const C = sombre ? { bg: '#22262B', card: '#2E3339', text: '#FFFFFF', muted: '#A8B1AC', border: '#474E56', accent: '#C9D6E3', onAccent: '#16181D' }
  : { bg: '#FFFFFF', card: '#F3F3F3', text: '#000000', muted: '#555555', border: '#D6D6D6', accent: '#000000', onAccent: '#FFFFFF' };
document.body.style.background = C.bg; document.body.style.margin = '0';
const Icon = ({ name, size = 16 }) => React.createElement('svg', { width: size, height: size, viewBox: '0 0 16 16', 'data-icone': name, 'aria-hidden': 'true' }, React.createElement('circle', { cx: 8, cy: 8, r: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }));
const VIGNETTE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#9a9a9f"/><ellipse cx="30" cy="38" rx="22" ry="9" fill="#e6e6ea"/></svg>');
const Photo = (p) => React.createElement('img', p);
const MOD = ['Adidas Soezial Pana gomme et daim beige vintage', 'New balance 9060 gris et argent réfléchissant', 'nike p-6000 gris métallisé et blanc cassé',
  'adidas handball spezial bleu marine gomme', 'Salomon XT-6 advanced blanc lunar rock', 'Asics Gel Kayano 14 argent et crème pure silver'];
const COMPTES = [['101', 'vendeurx_k'], ['202', 'vendeurx_f'], ['303', 'compte_au_nom_vraiment_long']];
const STATUTS = ['recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'recu', 'apoint', 'enroute'];
const J = 86400e3, NOW = Date.UTC(2026, 11, 8, 9);
const achats = [], details = {};
for (let i = 0; i < 2120; i++) {
  const tx = String(7100000 + i); const [uid] = COMPTES[i % 3];
  achats.push({ transaction_id: tx, title: MOD[i % 6] + ' taille ' + (36 + (i % 9)), price: { amount: (11 + (i % 60) + 0.12).toFixed(2), currency_code: 'EUR' },
    date: new Date(NOW - (3 + (i % 400)) * J).toISOString(), status: 'Commande finalisée', _acc: { vinted_user_id: uid }, _statut: STATUTS[i % 20], _uid: uid });
  if (i % 40 === 0) details[tx] = { tailles: ['42'], etats: ['Très bon état'], vendeur: 'vendeur_invente_' + (i % 12) };
}
const liens = new Map(achats.filter((_, i) => i % 55 === 0).map((a) => [a.transaction_id, 1]));
const cibles = [];
for (let i = 0; i < 2460; i++) {
  const att = i < 4, ann = !att && i < 64; const genre = att ? 'attente' : ann ? 'annonce' : 'vente'; const [uid, nom] = COMPTES[i % 3];
  cibles.push({ key: (att ? 'ea:' : ann ? 'a:' : 'v:') + i, genre, statut: att ? 'attente' : ann ? 'enligne' : 'vendue', titre: MOD[(i + 1) % 6] + ' taille ' + (37 + (i % 8)), num: ann ? String(200 + i) : 'B' + (300 + i),
    taille: String(37 + (i % 8)), site: 'vinted', marque: marqueBanc(MOD[(i + 1) % 6]), ts: NOW - (2 + (i % 500)) * J, prix: 30 + (i % 70), photo: VIGNETTE,
    // (8 déc., « c'est marqué relié alors que non ») La forme réelle de ciblesGlisser : une vente sur deux a SON annonce (idf),
    // AUCUNE n'a d'achat relié (toutes viennent d'une liste « sans achat relié »).
    ...(genre === 'vente' ? { tx: String(900000 + i), idf: i % 2 ? 'vinted:' + (700000 + i) : null, annonce: i % 2 ? 'reliee' : 'attente' } : {}),
    compte: { cle: 'vinted:' + uid, libelle: nom }, sous: (30 + (i % 70)) + ',00 € · ' + (ann ? 'en ligne depuis 12 j' : 'vendue le 3 déc.') });
}
const couleursDe = (t) => ['gris', 'blanc', 'beige', 'bleu', 'argent'].filter((c) => new RegExp('(^| )' + c + '( |$)').test(String(t).toLowerCase()));
const marqueDe = (t) => String(t).split(' ')[0];
createRoot(document.getElementById('racine')).render(React.createElement(RelierGlisser, { C, achats, liens, cibles, prixDe: (a) => Number(a.price.amount),
  compteDe: (a) => (COMPTES.find((c) => c[0] === a._uid) || [])[1] || '', tailleDe: (a) => String(36 + (Number(a.transaction_id) % 9)), photoDe: (a) => (Number(a.transaction_id) % 4 ? VIGNETTE : ''),
  Photo, Icon, onRelier: async () => true, onFermer: () => {}, zIndex: 18500, details, marqueDe, couleursDe, recuDe: (a) => a._statut === 'recu',
  compteCleDe: (a) => ({ cle: 'vinted:' + a._uid, libelle: (COMPTES.find((c) => c[0] === a._uid) || [])[1] }), statutAchatDe: (a) => a._statut, ciblesPretes: true }));
`;
let DIR = '';
async function construire() {
  DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-relier-colonnes-'));
  fs.writeFileSync(path.join(DIR, 'entree.jsx'), ENTREE);
  const L = { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.jpeg': 'dataurl', '.svg': 'dataurl', '.gif': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.woff': 'dataurl', '.ttf': 'dataurl', '.otf': 'dataurl' };
  await esbuild.build({ entryPoints: [path.join(DIR, 'entree.jsx')], bundle: true, outdir: DIR, format: 'iife', platform: 'browser', jsx: 'automatic', loader: L, nodePaths: [NM], logLevel: 'error',
    plugins: [{ name: 'url-absolues', setup(b) { b.onResolve({ filter: /^\// }, (a) => (a.kind === 'url-token' || a.kind === 'import-rule' ? { path: a.path, external: true } : undefined)); } }],
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"' } });
  fs.writeFileSync(path.join(DIR, 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="entree.css"></head><body><div id="racine"></div><script src="entree.js"></script></body></html>');
}

async function ouvrir(b, larg, theme) {
  const tel = larg < 900;
  // iPhone 13 : 390 × 844, échelle 3, tactile. (WebKit de Playwright refuse `isMobile` : il émule sans.)
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: { width: larg, height: tel ? 844 : 950 }, hasTouch: tel, isMobile: tel && !W, deviceScaleFactor: tel ? 3 : 1, colorScheme: theme === 'sombre' ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  // Le décalage de mise en page (Chromium : PerformanceObserver « layout-shift » ; WebKit ne le donne pas).
  await pg.addInitScript(() => { try { const P = window.VisualViewport && VisualViewport.prototype; const dh = P && Object.getOwnPropertyDescriptor(P, 'height'), dt = P && Object.getOwnPropertyDescriptor(P, 'offsetTop');
    if (dh && dh.get) { window.__vrmClavier = null; Object.defineProperty(P, 'height', { configurable: true, get() { return window.__vrmClavier == null ? dh.get.call(this) : window.__vrmClavier; } });
      Object.defineProperty(P, 'offsetTop', { configurable: true, get() { return window.__vrmClavier == null ? dt.get.call(this) : 0; } }); window.__vrmClavierPose = true; } } catch (_) {}
    window.__vrmDecal = []; try { localStorage.clear(); } catch (_) {} try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__vrmDecal.push({ v: e.value, t: e.startTime, n: (e.sources || []).map((s) => ((s.node && s.node.className) || '') + ' ' + [s.previousRect, s.currentRect].map((r) => r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(',') : '').join('→')).join('|'), etape: window.__vrmEtape || '' }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {} });
  await pg.goto('file://' + path.join(DIR, 'index.html') + '?theme=' + theme);
  await pg.locator('[data-glisser-achat]').first().waitFor({ timeout: 25000 }).catch(() => {});
  await pg.locator('[data-glisser-cible]').first().waitFor({ timeout: 15000 }).catch(() => {});
  if (!(await pg.locator('[data-glisser-achat]').count())) return { ctx, pg, errs, ko: true };
  await pg.waitForTimeout(800);
  return { ctx, pg, errs };
}

// ── Les mesures, dans la page ───────────────────────────────────────────────────────────────────────────
const PASTILLES = '.vrm-rg-filtre, .vrm-rg-facette, .vrm-rf-effacer, [data-rf-filtres], [data-n-pastille]';
const MESURES = (PAST) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const S = document.querySelector('[data-relier-glisser]');
  const cols = [...S.querySelectorAll('.vrm-rg-col')].map((c) => c.getBoundingClientRect());
  const out = { vw: innerWidth, docW: document.documentElement.scrollWidth, cols: cols.map((r) => [Math.round(r.left), Math.round(r.right), Math.round(r.top)]) };
  // A · débordements de côté : colonnes, et tout ce qui défile de côté avec un contenu caché.
  out.debordeCol = [...S.querySelectorAll('.vrm-rg-col')].filter((c) => c.scrollWidth > c.clientWidth + 1).length;
  out.cachesDeCote = [...S.querySelectorAll('*')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1 && /(auto|scroll|hidden)/.test(getComputedStyle(e).overflowX)
    && !e.matches('.vrm-rg-titre, .vrm-rg-sous, .vrm-rg-sous *, .vrm-rg-facette-txt, .vrm-faits, .vrm-faits *, input, select, .vrm-rg-carte, .vrm-rg-carte *'))
    .map((e) => (e.className && e.className.baseVal == null ? e.className : e.tagName) + ':' + e.scrollWidth + '>' + e.clientWidth);
  // B · pastilles coupées.
  const colDe = (e) => { const c = e.closest('.vrm-rg-col'); return c ? c.getBoundingClientRect() : { left: 0, right: innerWidth }; };
  out.coupees = [];
  for (const p of S.querySelectorAll(PAST)) {
    if (!vis(p)) continue;
    const r = p.getBoundingClientRect(), c = colDe(p);
    const lib = (p.innerText || p.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (r.left < c.left - 0.5 || r.right > c.right + 0.5) { out.coupees.push(lib + ' hors colonne'); continue; }
    // un ancêtre qui coupe (overflow ≠ visible) : la pastille doit y tenir entière
    for (let a = p.parentElement; a && a !== S; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible') { const ra = a.getBoundingClientRect(); if (r.left < ra.left - 0.5 || r.right > ra.right + 0.5) { out.coupees.push(lib + ' coupée par ' + a.className); break; } }
      const mi = cs.webkitMaskImage || cs.maskImage || 'none'; if (mi !== 'none') { out.coupees.push(lib + ' sous un fondu ' + a.className); break; }
    }
    for (const t of p.querySelectorAll('.vrm-rg-facette-txt, [data-n-pastille-texte]')) if (t.scrollWidth > t.clientWidth + 1 && !p.matches('[aria-pressed="true"]')) out.coupees.push(lib + ' texte coupé');
    // rien d'autre posé dessus : le point au milieu de chaque tiers rend la pastille (ou un de ses enfants)
    for (const fx of [0.2, 0.5, 0.8]) { const x = r.left + r.width * fx, y = r.top + r.height / 2; const h = document.elementFromPoint(x, y);
      if (h && !(h === p || p.contains(h))) { out.coupees.push(lib + ' couverte par ' + (h.className || h.tagName)); break; } }
    // le signe parasite : un enfant visible qui sort de la pastille
    for (const k of p.querySelectorAll('*')) { if (!vis(k) || k.tagName === 'SELECT' || k.tagName === 'OPTION') continue; const rk = k.getBoundingClientRect(); if (rk.left < r.left - 1 || rk.right > r.right + 1 || rk.top < r.top - 1 || rk.bottom > r.bottom + 1) {
      const cs = getComputedStyle(k); if (k.matches('[data-n-zone]')) continue; out.coupees.push(lib + ' : un signe déborde (' + (k.className.baseVal != null ? 'svg' : k.className) + ')'); break; } }
  }
  // D · lignes compactes
  const cartes = [...S.querySelectorAll('[data-glisser-achat], [data-glisser-cible]')].filter(vis).slice(0, 12);
  out.vignettes = Math.max(0, ...cartes.map((c) => { const ph = c.querySelector('.vrm-rg-photo'); return ph ? Math.round(ph.getBoundingClientRect().width) : 0; }));
  out.titres = cartes.map((c) => { const t = c.querySelector('.vrm-rg-titre'); const cs = getComputedStyle(t); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return { l: Math.round(t.getBoundingClientRect().height / lh * 10) / 10, clamp: cs.webkitLineClamp || cs.lineClamp || 'none', ov: cs.overflow }; });
  out.metas = cartes.map((c) => { const t = c.querySelector('.vrm-rg-sous'); if (!t) return 0; const cs = getComputedStyle(t); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.35; return Math.round(t.getBoundingClientRect().height / lh * 10) / 10; });
  // E · les blocs de texte visibles
  const blocs = [...S.querySelectorAll('p, .vrm-rg-aide, .vrm-faits-note')].filter((e) => vis(e) && !e.closest('details:not([open]) > :not(summary)'));
  out.longs = blocs.map((e) => (e.innerText || '').trim()).filter((t) => t.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length > 8);
  out.noteCachee = (() => { const n = S.querySelector('[data-faits-sans-taille]'); if (!n) return 'absente'; const d = n.closest('details'); return d && !d.open ? 'derriere-pourquoi' : 'visible'; })();
  return out;
};
// C · les cadres autour de la recherche (champ actif) : le label et TOUT ce qu'il contient.
const CADRES = (cote) => {
  const l = document.querySelector(`[data-glisser-cherche="${cote}"]`); if (!l) return { n: -1 };
  const cadre = (e) => { const cs = getComputedStyle(e); const b = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(cs['border' + s + 'Color']));
    const o = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(cs.outlineColor);
    const sh = cs.boxShadow && cs.boxShadow !== 'none' && !/^inset/.test(cs.boxShadow.trim()) && !/rgba\(\d+, \d+, \d+, 0\)/.test(cs.boxShadow);
    return b || o || sh; };
  const qui = [l, ...l.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().width > 0 && cadre(e)).map((e) => e.tagName.toLowerCase() + (e.className && e.className.baseVal == null ? '.' + e.className : ''));
  return { n: qui.length, qui };
};
// F · clavier : Safari réduit le visualViewport, pas la fenêtre. On fait pareil (hauteur réduite + évènement « resize »).
// (Chromium plante sur un `delete` des propriétés posées sur l'instance : le getter du PROTOTYPE est enveloppé une fois, au
// chargement, et lit `window.__vrmClavier` — null = clavier fermé.)
const CLAVIER = (h) => { const vv = window.visualViewport; if (!vv || !window.__vrmClavierPose) return false; window.__vrmClavier = h; vv.dispatchEvent(new Event('resize')); return true; };
const CLAVIER_FERME = () => { const vv = window.visualViewport; if (!vv) return; window.__vrmClavier = null; vv.dispatchEvent(new Event('resize')); };
const SOUS_CLAVIER = (h) => {
  const S = document.querySelector('[data-relier-glisser]');
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const rs = S.getBoundingClientRect();
  // Tout ce qui est visible et pas DANS une liste qui défile (le reste se fait défiler) doit finir au-dessus du clavier ;
  // et chaque liste doit s'arrêter au-dessus du clavier (son dernier élément atteignable en défilant).
  const caches = [...S.querySelectorAll('h2, h3, p, input, button, label, summary, .vrm-rg-liste')].filter((e) => vis(e) && !(e.closest('.vrm-rg-liste') && !e.matches('.vrm-rg-liste')))
    .filter((e) => e.getBoundingClientRect().bottom > h + 1).map((e) => (e.className && e.className.baseVal == null ? e.className : e.tagName).toString().slice(0, 40) + '@' + Math.round(e.getBoundingClientRect().bottom));
  return { feuille: Math.round(rs.bottom), caches };
};
// G · les repères qui ne doivent pas bouger.
const REPERES = () => ['[data-glisser-cherche="achats"]', '[data-glisser-cherche="cibles"]', '.vrm-rg-achats .vrm-rg-h3', '.vrm-rg-cibles .vrm-rg-h3', '[data-glisser-filtre-achats]', '.vrm-rg-tete']
  .map((s) => { const e = document.querySelector(s); if (!e) return s + ':absent'; const r = e.getBoundingClientRect(); return `${s}:${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}`; });
// H · la zone de toucher : sondée à ±21 px du centre (44 px) — la cible (ou ce qu'elle contient) doit répondre.
const PETITES = () => {
  const S = document.querySelector('[data-relier-glisser]');
  const els = [...S.querySelectorAll('button, summary, input, [data-rf-menu], [data-glisser-cherche]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.vrm-rg-carte') ; });
  const lui = (e, x, y) => { const h = document.elementFromPoint(x, y); if (!h) return false; const cible = e.matches('input') ? e.closest('label') || e : e.closest('label[data-rf-menu]') || e; return h === cible || cible.contains(h) || (h.closest && h.closest('label') === cible); };
  const mauvais = [];
  for (const e of els) {
    if (e.matches('input') && e.closest('[data-glisser-cherche]')) continue;   // le cadre de recherche est jugé pour lui-même
    const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const okV = lui(e, cx, cy - 21) && lui(e, cx, cy + 21), okH = lui(e, cx - 21, cy) && lui(e, cx + 21, cy);
    if (!okV || !okH) mauvais.push(((e.getAttribute('aria-label') || e.innerText || e.className) + '').replace(/\s+/g, ' ').slice(0, 24) + ` ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  return mauvais;
};

(async () => {
  try { await construire(); } catch (e) { dit(false, 'l’écran se construit', String(e.message || e).split('\n').slice(0, 6).join(' ')); console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`); process.exit(1); }
  const LANCER = () => lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let b = await LANCER();
  // Une vue = une fonction : si le moteur tombe (mémoire du conteneur), la vue est REJOUÉE une fois dans un moteur neuf ; ses
  // contrôles ne comptent que pour l'essai qui va au bout (un banc ne meurt pas, il rapporte).
  const uneVue = async (vue) => {
      const [larg, theme] = [Number(vue.split('-')[0]), vue.split('-')[1]];
      const tel = larg < 900; const nom = `${vue}-${W ? 'webkit' : 'chromium'}`;
      console.log(`\n── ${nom}`);
      const o = await ouvrir(b, larg, theme);
      if (o.ko) { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-ko.png`) }).catch(() => {}); dit(false, `${nom} · la feuille s'ouvre`); await o.ctx.close(); return; }
      const { pg, ctx, errs } = o;
      const n = await pg.evaluate(() => ({ a: Number(document.querySelector('[data-glisser-achats]').getAttribute('data-glisser-achats')), c: Number(document.querySelector('[data-glisser-cibles]').getAttribute('data-glisser-cibles')) }));
      dit(n.a > 1500 && n.c > 2000, `${nom} · la base réaliste est chargée (≈1 900 achats reçus, ≈2 400 ventes)`, n);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-ouvert.png`) });
      const M = await pg.evaluate(MESURES, PASTILLES);
      // A
      const cote = M.cols.length === 2 && M.cols[0][1] <= M.cols[1][0] + 1 && M.cols[0][0] >= 0 && M.cols[1][1] <= M.vw && Math.abs(M.cols[0][2] - M.cols[1][2]) <= 1;
      dit(cote, `${nom} · A les deux colonnes côte à côte, dans l'écran`, M.cols);
      dit(M.docW <= M.vw && !M.debordeCol && !M.cachesDeCote.length, `${nom} · A aucun débordement de côté (page, colonnes, rangées)`, { docW: M.docW, col: M.debordeCol, caches: M.cachesDeCote.slice(0, 5) });
      // B
      dit(!M.coupees.length, `${nom} · B aucune pastille coupée, aucun signe parasite`, M.coupees.slice(0, 6));
      // D
      if (tel) {
        dit(M.vignettes > 0 && M.vignettes <= 40, `${nom} · D petites vignettes (≤ 40 px)`, M.vignettes);
        // (21 déc., relier-clair #2345, revue « les titres coupés à 390 ») au téléphone le titre passe à TROIS lignes au plus
        // (src/styles-relier-glisser.css, `.vrm-rg[data-glisser-cote] .vrm-rg-titre`), toujours coupé proprement.
        dit(M.titres.length && M.titres.every((t) => t.l <= 3.05 && String(t.clamp) === '3' && t.ov === 'hidden'), `${nom} · D titres sur 3 lignes au plus, coupés proprement`, M.titres.slice(0, 4));
        dit(M.metas.length && M.metas.every((l) => l <= 1.05), `${nom} · D une ligne de détails courte`, M.metas.slice(0, 6));
      }
      // E
      dit(!M.longs.length, `${nom} · E aucun bloc visible de plus de 8 mots`, M.longs.slice(0, 3));
      dit(M.noteCachee !== 'visible', `${nom} · E « sans taille lue » derrière « Pourquoi ? »`, M.noteCachee);
      // G (avant tout geste) + C (champ actif)
      const r0 = await pg.evaluate(REPERES);
      const champ = pg.locator('[data-glisser-cherche="achats"] input');
      // Comme sur l'iPhone : le clavier s'ouvre PARCE QU'on a touché le champ (même geste) ; il se ferme sur « ✓ » (un toucher aussi).
      const H = 844 - 336 - 44;   // clavier français + barre ⌃⌄✓ de Safari
      let pose = false, finFen = null;
      if (tel) { await champ.tap().catch(() => champ.click()); await pg.evaluate(() => { window.__vrmEtape = 'clavier'; }); pose = await pg.evaluate(CLAVIER, H); } else await champ.click();
      await pg.waitForTimeout(250);
      const Ca = await pg.evaluate(CADRES, 'achats');
      dit(Ca.n === 1, `${nom} · C un seul cadre autour de la recherche active (achats)`, Ca.qui);
      await pg.evaluate(() => { window.__vrmEtape = 'tape'; }); await pg.keyboard.type('Adidas soezia', { delay: 15 }); await pg.waitForTimeout(400);
      const Ca2 = await pg.evaluate(CADRES, 'achats');
      dit(Ca2.n === 1, `${nom} · C un seul cadre, texte tapé et « effacer » visible`, Ca2.qui);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-recherche.png`) });
      const Cc = await pg.evaluate(CADRES, 'cibles');
      dit(Cc.n === 1, `${nom} · C un seul cadre autour de la recherche (ventes)`, Cc.qui);
      const r1 = await pg.evaluate(REPERES);
      // F · le clavier (390 seulement : c'est l'iPhone)
      if (tel) {
        const K = await pg.evaluate(SOUS_CLAVIER, H);
        await pg.screenshot({ path: path.join(SHOTS, `${nom}-clavier.png`) });
        dit(pose && K.feuille <= H + 1 && !K.caches.length, `${nom} · F clavier ouvert : rien de caché dessous (feuille ${K.feuille} ≤ ${H})`, K.caches.slice(0, 6));
        // le fond de la liste des achats s'atteint au-dessus du clavier
        const finT0 = await pg.evaluate(() => performance.now());
        const bas = await pg.evaluate((h) => { const l = document.querySelector('.vrm-rg-achats .vrm-rg-liste'); l.scrollTop = l.scrollHeight; const k = [...l.children].filter((x) => x.getBoundingClientRect().height > 0).pop(); return k ? Math.round(k.getBoundingClientRect().bottom) : 0; }, H);
        await pg.waitForTimeout(150);
        dit(bas > 0 && bas <= H + 1, `${nom} · F la fin de la liste s'atteint au-dessus du clavier`, bas);
        await pg.screenshot({ path: path.join(SHOTS, `${nom}-clavier-bas.png`) });
        await pg.evaluate(() => { const l = document.querySelector('.vrm-rg-achats .vrm-rg-liste'); l.scrollTop = 0; });
        finFen = [finT0, await pg.evaluate(() => performance.now())];
      }
      await pg.evaluate(() => { window.__vrmEtape = 'effacer'; }); await pg.locator('[data-glisser-cherche-effacer="achats"]').first().click().catch(() => {}); await pg.waitForTimeout(300);
      if (tel) await pg.tap('[data-glisser-cherche="achats"] input').catch(() => {});   // le toucher sur « ✓ » (même rôle : un geste) …
      await pg.evaluate(() => { window.__vrmEtape = 'clavier-ferme'; }); await pg.evaluate(CLAVIER_FERME);   // … ferme le clavier
      await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.waitForTimeout(300);
      const r2 = await pg.evaluate(REPERES);
      dit(JSON.stringify(r0) === JSON.stringify(r1) && JSON.stringify(r0) === JSON.stringify(r2), `${nom} · G aucun décalage (toucher, taper, clavier, effacer)`, { avant: r0, tape: r1, apres: r2 });
      // Le SAUT d'un coup au bout de la liste (scrollTop = fin, ci-dessus) fait venir la tranche suivante : le bouton « N de plus »
      // descend sous elle — c'est le chargement par tranches, pas un défaut ; seul ce bouton, seulement dans cette fenêtre, est écarté.
      const decal = (await pg.evaluate(() => (window.__vrmDecal || []).filter((d) => d.t > 0)))
        .filter((d) => !(finFen && d.t >= finFen[0] && d.t <= finFen[1] + 300 && d.n.split('|').every((x) => /^vrm-rg-plus-li /.test(x))));
      const feuilleOuverte = await pg.evaluate(() => performance.now());
      const cls = decal.reduce((s, d) => s + d.v, 0);
      dit(W || cls < 0.01, `${nom} · G décalage cumulé de la page (CLS) < 0,01`, { cls: Math.round(cls * 1000) / 1000, n: decal.length, sources: decal.slice(-3), t: Math.round(feuilleOuverte) });
      // H
      if (tel) { const P = await pg.evaluate(PETITES); dit(!P.length, `${nom} · H chaque cible fait au moins 44 px au doigt`, P.slice(0, 8)); }
      // « Pourquoi ? » s'ouvre et dit la phrase
      const pq = pg.locator('[data-relier-glisser] [data-glisser-pourquoi] summary').first();
      if (await pq.count()) { await pq.click(); await pg.waitForTimeout(200); const ouvert = await pg.evaluate(() => { const d = document.querySelector('[data-glisser-pourquoi]'); return !!(d && d.open && d.querySelector('[data-faits-sans-taille]')); });
        dit(ouvert, `${nom} · E « Pourquoi ? » ouvre la phrase entière`); await pg.screenshot({ path: path.join(SHOTS, `${nom}-pourquoi.png`) }); }
      // I · (8 déc., Julien : « c'est marqué relié alors que non ») Une vente reliée à SON annonce mais SANS achat : jamais « relié ».
      // La carte choisie dit l'état de l'ACHAT seul (« Pas d'achat relié », neutre) ; aucune rangée de droite ne dit « relié ».
      const RELIE = 'reli(é|ée|e|ee)(?![a-zà-ÿ])';
      await pg.evaluate(() => { const d = document.querySelector('[data-glisser-pourquoi]'); if (d) d.open = false; });
      const bonne = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-glisser-cible^="v:"]')].find((x) => +x.getAttribute('data-glisser-cible').slice(2) % 2 === 1); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; });
      await pg.waitForTimeout(500);
      const I = await pg.evaluate((RE) => { const re = new RegExp(RE, 'i'); const ch = document.querySelector('[data-relier-glisser] [data-glisser-choisi]');
        const etat = ch && ch.querySelector('[data-glisser-achat-etat]');
        const txt = ch ? (ch.innerText || '').replace(etat ? etat.innerText : '\u0000', '') : null;
        const vertDe = (e) => { const m = /rgba?\((\d+), ?(\d+), ?(\d+)/.exec(getComputedStyle(e).color); return !!m && +m[2] > +m[1] + 30 && +m[2] > +m[3]; };
        const rangees = [...document.querySelectorAll('[data-relier-glisser] [data-glisser-cible]')].filter((r) => re.test(r.innerText || '') || r.querySelector('[data-relie], .is-fait')).map((r) => r.getAttribute('data-glisser-cible'));
        return { choisie: !!ch, texte: ch ? (ch.innerText || '').replace(/\s+/g, ' ').slice(0, 120) : null, relie: txt == null ? null : re.test(txt), fait: ch ? !!ch.querySelector('.is-fait, [data-relie]') : null,
          vert: ch ? [...ch.querySelectorAll('*')].some((e) => (e.innerText || '').trim() && e.children.length === 0 && vertDe(e)) : null,
          etat: etat ? etat.getAttribute('data-glisser-achat-etat') : null, etatTxt: etat ? etat.innerText : null, rangees: rangees.slice(0, 5) }; }, RELIE);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-choisie.png`) });
      dit(bonne && I.choisie, `${nom} · I la vente reliée à son annonce, sans achat, est choisie`, I);
      dit(I.relie === false && I.fait === false && I.vert === false, `${nom} · I sans achat : jamais « relié », ni coche ni vert sur la carte choisie`, I);
      dit(I.etat === 'aucun' && /achat/i.test(I.etatTxt || ''), `${nom} · I la carte choisie dit « Pas d'achat relié » (l'état de l'ACHAT seul)`, I);
      dit(!I.rangees.length, `${nom} · I aucune rangée « sans achat » ne dit « relié »`, I.rangees);
      dit(!errs.length, `${nom} · aucune erreur de page`, errs.slice(0, 3));
      await ctx.close();
  };
  for (const vue of VUES) {
    const avant = { ok, ko };
    try { await uneVue(vue); }
    catch (e) {
      ok = avant.ok; ko = avant.ko; console.log(`   (moteur tombé sur ${vue} : ${String(e.message || e).split('\n')[0]} — rejouée une fois)`);
      try { await b.close(); } catch (_) {} b = await LANCER();
      try { await uneVue(vue); } catch (e2) { dit(false, `${vue} · la vue va au bout`, String(e2.message || e2).split('\n')[0]); try { await b.close(); } catch (_) {} b = await LANCER(); }
    }
  }
  await b.close();
  try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a planté : ' + (e && e.stack || e)); process.exit(1); });
