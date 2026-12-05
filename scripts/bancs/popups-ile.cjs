// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « POP-UPS EN ÎLE » (4 déc. 2026) — Julien, sur sa capture de Ventes à 1512 : « c'est quoi ce mélange de merde,
//  je veux que les pop-up nouveaux, les anciens sont nuls ».
//  Ce qu'on voyait : la feuille « Depuis ta dernière visite » aux rangées géantes presque vides, le texte écrasé dans une
//  colonne de 50 px (« No… me… »), un bouton contour « Tout vu » ; et PAR-DESSUS, en même temps, l'île noire.
//  Cause mesurée : la carte portait la classe `vrm-cc` (puis `vrm-cc-carte`), deux noms déjà pris par les colonnes de Colis
//  (src/styles-colis-colonnes.css : 4 colonnes, marges, display:block).
//  La VRAIE app (dist), le design par défaut (BANC_DESIGN_V2=defaut), 20 nouveautés à la forme réelle (`capte_journal_*` :
//  messages groupés, offres, vente, bordereau, code, refus, Leboncoin, Vestiaire), 390 tactile et 1512, clair et sombre.
//  Il juge :
//   A1 la feuille s'ouvre avec ses 20 nouveautés ;
//   A2 chaque carte : DEUX colonnes (miniature · texte), le texte occupe la largeur (jamais une colonne de 50 px), aucun titre
//      réduit à quelques lettres, aucune marge de Colis ;
//   A3 la matière de l'île : fond noir, cartes #1C1C1E, « Tout vu » en pilule pleine (jamais un contour) ;
//   X1 feuille ouverte + un toast demandé ⇒ AUCUNE île par-dessus ; X2 « Tout vu » ⇒ l'île attendue s'ouvre ;
//   X3 une île à l'écran quand le journal arrive ⇒ la feuille attend qu'elle parte, puis s'ouvre (requête TENUE).
//  `BANC_DIST=<dist d'avant>` : les mêmes mesures sur le code d'avant (rouge voulu). Captures : SHOTS.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '10641';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const PORT = NV.PORT;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-popups-ile');
fs.mkdirSync(SHOTS, { recursive: true });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '  ✅ ' : '  ❌ '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

// ── LE JEU INVENTÉ (aucune donnée réelle) ──────────────────────────────────────────────────────────────────────
const now = Date.now(), MIN = 60000, iso = (j) => new Date(now - j * 86400000).toISOString();
const EX = (n) => `https://images1.vinted.net/t/banc/${n}-120.webp`;
const conv = (id, login, desc, unread, photo) => ({ id, unread, updated_at: iso(0.01), description: desc, opposite_user: { id: 5000 + id, login, photo: null },
  item_photos: photo ? [{ url: photo }] : null });
const JOURNAL = [
  ...Array.from({ length: 8 }, (_, i) => ({ p: 'vinted', c: '111', s: 'messages', id: (301 + (i % 3)) + '@' + i, t: now - (5 + i * 4) * MIN })),
  ...Array.from({ length: 4 }, (_, i) => ({ p: 'vinted', c: '222', s: 'messages', id: (401 + i) + '@1', t: now - (7 + i * 6) * MIN })),
  { p: 'vinted', c: '111', s: 'offres', id: '302:o1', t: now - 22 * MIN },
  { p: 'vinted', c: '222', s: 'offres', id: '402:o2', t: now - 25 * MIN },
  { p: 'vinted', c: '111', s: 'ventes', id: '91000000001', t: now - 30 * MIN },
  { p: 'vinted', c: '222', s: 'bordereaux', id: '62011', t: now - 33 * MIN },
  { p: 'vinted', c: '111', s: 'codes', id: '61000', t: now - 36 * MIN },
  { p: 'vinted', c: '111', s: 'refus', id: 'r1', q: 'pause', t: now - 38 * MIN },
  { p: 'leboncoin', c: '111', s: 'messages', id: 'lbc1', t: now - 45 * MIN },
  { p: 'vestiaire', c: '111', s: 'achats', id: 'vc1', t: now - 50 * MIN },
];
const jeu = () => {
  const l = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  const main = l.find((x) => x.id === 'main').data;
  main.vrm_capte_vu = { at: now - 120 * MIN };
  const boite = l.find((x) => x.id === 'harvest_111_inbox');
  if (boite) boite.data.payload.conversations = [
    conv(301, 'lea_montreuil', 'Bonjour, est-ce que la paire taille bien grand ? Je fais du 41 et demi, je peux prendre le 42 ?', true, EX('nike-air-max-90-blanche')),
    conv(302, 'tom.r', '45 €', true, EX('adidas-handball-spezial-noire')),
    conv(303, 'sam_92', 'Merci, bien reçu !', false, EX('adidas-campus-00s-marron')),
  ];
  l.push({ id: 'capte_journal_aaaaaaaaaaaaaaaa', data: { e: JOURNAL } });
  return l;
};

async function ouvrir(nav, { W, theme, tenir = null, sansJournal = false, tab = 'ventes', ancienDom = false }) {
  const base = { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 };
  if (sansJournal) base.lignes = base.lignes.filter((x) => !/^capte_journal_/.test(x.id));
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base, tab });
  await o.pg.route(/^https:\/\/images1\.vinted\.net\//, (route) => { const f = path.join(__dirname, '..', '..', 'public', 'exemple', route.request().url().split('/').pop());
    return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: '' }); });
  // X3 : la lecture du journal TENUE jusqu'à ce que le banc la lâche (jamais un délai fixe).
  // « Quoi de neuf » (la carte de Ma journée et sa feuille) ne vit plus que dans le DOM d'avant le 17 nov. (clé d'échafaudage).
  if (ancienDom) await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_dom_ancien', '1'); } catch (_) {} });
  if (tenir) await o.pg.route(/\/rest\/v1\/app_data\?.*capte_journal/, async (route) => { await tenir; route.fallback(); });
  await o.pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
  return o;
}

const MESURE = () => {
  const f = document.querySelector('[data-capte-arrivee]'); if (!f) return null;
  const rgb = (c) => (String(c || '').match(/[\d.]+/g) || []).map(Number);
  const cartes = [...f.querySelectorAll('[data-capte-ligne], [data-capte-lot]')].filter((c) => c.offsetWidth > 0).map((c) => {
    const r = c.getBoundingClientRect(), cs = getComputedStyle(c), corps = c.querySelector('.vrm-cc-corps'), t = c.querySelector('.vrm-cc-titre');
    return { w: Math.round(r.width), cols: cs.gridTemplateColumns.split(' ').filter(Boolean).length, corps: corps ? Math.round(corps.getBoundingClientRect().width) : 0,
      titre: t ? Math.round(t.getBoundingClientRect().width) : 0, txt: t ? t.textContent.trim().slice(0, 30) : '', mb: parseFloat(cs.marginBottom) || 0, bg: rgb(cs.backgroundColor) };
  });
  const vu = f.querySelector('[data-capte-arrivee-vu]'); const vcs = vu && getComputedStyle(vu);
  return { n: Number(f.getAttribute('data-capte-arrivee')), fond: rgb(getComputedStyle(f).backgroundColor), cartes,
    vu: vu ? { bord: parseFloat(vcs.borderTopWidth) || 0, bg: rgb(vcs.backgroundColor), h: Math.round(vu.getBoundingClientRect().height) } : null };
};
const ileLa = () => !!document.querySelector('.n-ile');
// La croix d'une feuille-île : contraste du trait (couleur) sur son rond (fond, ou ::before quand le rond est dessiné dessous).
const CROIX = (sel) => {
  const b = document.querySelector(sel); if (!b) return null;
  const rgb = (t) => { const m = String(t || '').match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); const f = /^color\(/.test(t) ? 255 : 1; return [v[0] * f, v[1] * f, v[2] * f, v.length > 3 ? v[3] : 1]; };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const rond = b.querySelector('.vrm-fs-croix-rond') || b;
  let fond = rgb(getComputedStyle(rond).backgroundColor);
  if (!fond || fond[3] < 0.5) fond = rgb(getComputedStyle(b, '::before').backgroundColor);
  const trait = rgb(getComputedStyle(b.querySelector('svg') || rond).color);
  if (!fond || !trait || fond[3] < 0.5) return { fond: fond && fond.join(','), trait: trait && trait.join(','), ratio: 0 };
  const a = L(trait), c = L(fond.slice(0, 3));
  return { fond: fond.slice(0, 3).join(','), trait: trait.slice(0, 3).join(','), ratio: Math.round(((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)) * 10) / 10 };
};

async function cas(nav, { W, theme }) {
  const T = `[${W} ${theme}]`;
  console.log('\n' + T);
  const o = await ouvrir(nav, { W, theme });
  const { pg } = o;
  await pg.waitForSelector('[data-capte-arrivee]', { timeout: 15000 }).catch(() => {});
  // L'écran de démarrage (#vrm-demarrage) s'efface après le premier rendu : la capture attend qu'il soit parti.
  await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || getComputedStyle(d).display === 'none' || getComputedStyle(d).visibility === 'hidden' || Number(getComputedStyle(d).opacity) === 0; }, null, { timeout: 15000 }).catch(() => {});
  await attendre(1500);
  await pg.screenshot({ path: path.join(SHOTS, `arrivee-${W}-${theme}.png`) });
  const m = await pg.evaluate(MESURE);
  dit(!!m && m.n === 20, `${T} A1 la feuille s'ouvre avec ses 20 nouveautés`, m && m.n);
  if (m) {
    const etroites = m.cartes.filter((c) => c.cols !== 2 || c.corps < c.w * 0.6 || c.titre < 60 || c.mb > 0);
    dit(m.cartes.length >= 8 && !etroites.length, `${T} A2 chaque carte : miniature · texte sur toute la largeur, titre lisible, aucune marge de Colis (${m.cartes.length} cartes)`, JSON.stringify(etroites.slice(0, 4)));
    const noir = m.fond.length >= 3 && m.fond.slice(0, 3).every((v) => v === 0);
    const cartesIle = m.cartes.every((c) => c.bg.slice(0, 3).join(',') === '28,28,30');
    dit(noir && cartesIle, `${T} A3 la matière de l'île : fond noir, cartes #1C1C1E`, JSON.stringify({ fond: m.fond, cartes: [...new Set(m.cartes.map((c) => c.bg.join(',')))] }));
    dit(!!m.vu && m.vu.bord === 0 && (m.vu.bg[3] == null || m.vu.bg[3] > 0.05) && m.vu.h >= 44, `${T} A3 « Tout vu » en pilule pleine, ≥ 44 px, jamais un contour`, JSON.stringify(m.vu));
  }
  const cx = await pg.evaluate(CROIX, '.vrm-arr-feuille .n-feuille-croix');
  dit(!!cx && cx.ratio >= 3, `${T} A4 la croix de la feuille : trait sur son rond ≥ 3:1`, JSON.stringify(cx));
  // X1 · la feuille ouverte, un toast est demandé : il attend derrière elle.
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: 'Banc : une île demandée pendant la feuille', ton: 'info' } })));
  await attendre(1800);
  const x1 = await pg.evaluate(ileLa);
  dit(!x1, `${T} X1 feuille ouverte ⇒ aucune île par-dessus`);
  // X2 · « Tout vu » : la feuille part, l'île qui attendait s'ouvre.
  await pg.locator('[data-capte-arrivee-vu]').first().click().catch(() => {});
  const x2 = await pg.waitForSelector('.n-ile', { timeout: 6000 }).then(() => true).catch(() => false);
  dit(x2, `${T} X2 la feuille fermée ⇒ l'île qui attendait s'ouvre`);
  dit(!o.journal.erreurs.length, `${T} aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  try { await o.ctx.close(); } catch (_) {}
}

// Q1 · « Quoi de neuf » (src/QuoiDeNeuf.jsx) : la même matière, et une croix qui se voit (≥ 3:1).
async function casQdn(nav, { W, theme }) {
  const T = `[${W} ${theme}]`;
  const o = await ouvrir(nav, { W, theme, sansJournal: true, tab: 'journee', ancienDom: true });
  const { pg } = o;
  const entree = pg.locator('[data-quoi-de-neuf-carte]').first();
  await entree.waitFor({ timeout: 15000 }).catch(() => {});
  await entree.click().catch(() => {});
  await pg.waitForSelector('[data-quoi-de-neuf-feuille]', { timeout: 10000 }).catch(() => {});
  await attendre(900);
  const m = await pg.evaluate(() => { const f = document.querySelector('[data-quoi-de-neuf-feuille]'); if (!f) return null; const c = getComputedStyle(f).backgroundColor; return { fond: c }; });
  const cx = await pg.evaluate(CROIX, '[data-quoi-de-neuf-feuille] .vrm-fs-croix');
  await pg.screenshot({ path: path.join(SHOTS, `quoi-de-neuf-${W}-${theme}.png`) });
  dit(!!m && /^rgba?\(0, 0, 0(, 1)?\)$/.test(m.fond), `${T} Q1 « Quoi de neuf » : fond noir de l'île`, JSON.stringify(m));
  dit(!!cx && cx.ratio >= 3, `${T} Q1 « Quoi de neuf » : la croix (trait sur son rond) ≥ 3:1`, JSON.stringify(cx));
  try { await o.ctx.close(); } catch (_) {}
}

// X3 · une île à l'écran quand le journal arrive : la feuille attend qu'elle parte.
async function casInverse(nav, { W, theme }) {
  const T = `[${W} ${theme}]`;
  let lacher; const tenir = new Promise((r) => { lacher = r; });
  const o = await ouvrir(nav, { W, theme, tenir });
  const { pg } = o;
  await attendre(2500);
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: 'Banc : une île à l’écran avant la feuille, assez longue pour rester quelques secondes de plus', ton: 'info' } })));
  const ile = await pg.waitForSelector('.n-ile', { timeout: 6000 }).then(() => true).catch(() => false);
  lacher();
  let ensemble = false, feuille = false;
  for (let i = 0; i < 120; i++) {
    const e = await pg.evaluate(() => ({ ile: !!document.querySelector('.n-ile'), f: !!document.querySelector('[data-capte-arrivee]') }));
    if (e.ile && e.f) ensemble = true;
    if (e.f) feuille = true;
    if (feuille && !e.ile) break;
    await attendre(250);
  }
  dit(ile && !ensemble, `${T} X3 une île à l'écran ⇒ la feuille ne s'ouvre pas par-dessus`, JSON.stringify({ ile, ensemble }));
  dit(feuille, `${T} X3 l'île partie ⇒ la feuille s'ouvre`, JSON.stringify(await pg.evaluate(() => ({ ile: !!document.querySelector('.n-ile'), n: document.querySelector('.n-ile-zone') && document.querySelector('.n-ile-zone').getAttribute('data-n-ile-n') }))));
  try { await o.ctx.close(); } catch (_) {}
}

(async () => {
  await new Promise((r) => NV.srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of THEMES) for (const W of LARGEURS) await cas(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] au bout`, String(e && e.message).slice(0, 300)));
    for (const theme of THEMES) for (const W of LARGEURS) await casQdn(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] Q1 au bout`, String(e && e.message).slice(0, 300)));
    await casInverse(nav, { W: LARGEURS[0], theme: THEMES[0] }).catch((e) => dit(false, 'X3 au bout', String(e && e.message).slice(0, 300)));
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\n❌ popups-ile : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ popups-ile : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
