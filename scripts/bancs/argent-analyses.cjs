// ═══════════════════════════════════════════════════════════════════════════
// BANC : ARGENT › ANALYSES (23 déc. 2026, lot argent-analyses) — src/argent/AnalysesArgent.jsx
//   npm run build && node scripts/bancs/argent-analyses.cjs   (BANC_CAPTURE=dossier ; BANC_PORT ; BANC_CAS=trois,deuxmille)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « beaucoup plus d'analyses poussées des paniers moyens, des stocks, des rotations… bien encadré, pas écrit à
// l'arrache ». Base INVENTÉE (dépôt public), le relevé de Ventes posé tel que Ventes le publie (`vrm_stats_ventes`), le stock
// tel qu'Annonces le publie (`vrm_stats_stock`, `vrm_valeur_stock`). On juge la RÈGLE (data-* et nombres), pas les libellés :
//   A1 la section est rendue dans Argent › Résumé, derrière « Plus d'analyses » (28 déc., 5.818 : montée au toucher, jamais avant) (sans carte « quand je vends le mieux », décision du 23 déc.), état « lu », le nombre de ventes = celui du relevé sur la période ;
//   A2 0 vente : état vide utile (une phrase), la carte du stock reste ; aucun « 0,00 € » inventé ;
//   A3 prix d'achat manquants : couverture « k sur n » ET le geste « Saisir N prix d'achat » (N = n − k) ;
//   A4 2 000 ventes : rendue en < 4 s après l'écran, chiffres sans débordement de carte ;
//   A5 le choix de période change le nombre de ventes ; « Pourquoi ? » s'ouvre ; l'axe de rotation se choisit ;
//   A6 cibles ≥ 44 px (périodes, axes, colonnes, gestes, « Pourquoi ? ») ; aucun débordement horizontal ;
//   A7 contraste AA (≥ 4,5:1) des questions, lignes, chiffres et libellés sur le fond de leur carte ;
//   A8 au plus UN bouton plein visible ; aucun « encaissé », aucun « paire », aucun « ≥ » ; aucune erreur d'app.
// Modes : 390 tactile sombre et clair, Samsung 360×780 sombre, 1512 sombre et clair.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4693;
const CAP = process.env.BANC_CAPTURE || '';
const MAINTENANT = '2026-12-23T12:00:00+01:00';
const NOW = Date.parse(MAINTENANT);
const J = 86400000;
const A = '111';
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'atelier_inventé_aux_très_longs_noms', domain: 'www.vinted.fr', updated_at: '2026-12-23T08:00:00Z' }];

// ── Les relevés : [plateforme, compte, tx, ts, vente, achat, frais, titre, N°, versement]
const MARQUES = [['Nike Dunk Low inventée', 'Nike'], ['Adidas Samba inventée', 'Adidas'], ['New Balance 550 inventée', 'New Balance'], ['Asics Gel-Kayano inventée', 'Asics'], ['Salomon XT-6 inventée', 'Salomon']];
const SITES = [['Vinted', ACCOUNTS[0].login], ['Vinted', 'second_compte_inventé'], ['eBay', 'ma_boutique_ebay'], ['Leboncoin', 'lbc_inventé']];
function releve(n, { sansAchat = 0.2, mois = 12 } = {}) {
  const l = [];
  for (let i = 0; i < n; i++) {
    const [titre] = MARQUES[i % MARQUES.length];
    const [pf, compte] = SITES[i % SITES.length];
    const ts = NOW - Math.floor((i * 7919) % (mois * 30)) * J - ((i * 37) % 20) * 3600e3 - 3600e3;
    const eur = 20 + ((i * 53) % 230) + (i % 3 ? 0.5 : 0);
    const achat = (i * 0.618) % 1 < sansAchat ? null : Math.round(eur * (0.35 + ((i * 13) % 30) / 100));
    l.push([pf, compte, (pf === 'eBay' ? 'ebay:' : '') + String(90000 + i), ts, eur, achat, null, `${titre} taille ${38 + (i % 8)}`, String(i + 1), new Date(ts + 2 * J).toISOString()]);
  }
  return l;
}
const CAS = {
  zero: { releve: [], valeur: { c: 0, n: 0, nPrix: 0, nSans: 0 }, stock: { v: 1, dort: { total: 0, datesConnues: 0, seuils: { 30: { n: 0 }, 60: { n: 0 }, 90: { n: 0 } } } } },
  trois: { releve: [
    ['Vinted', ACCOUNTS[0].login, '81001', NOW - 2 * J, 120, 45, null, 'Nike Dunk Low inventée taille 42', '31', null],
    ['Vinted', ACCOUNTS[0].login, '81002', NOW - 5 * J, 85, null, null, 'Adidas Samba inventée taille 40', '32', null],
    ['eBay', 'ma_boutique_ebay', 'ebay:27-1', NOW - 8 * J, 150, 60, null, 'Asics Gel-Kayano inventée taille 43', '34', null],
  ], valeur: { c: 186000, n: 34, nPrix: 28, nSans: 6 }, stock: { v: 1, dort: { total: 40, datesConnues: 36, seuils: { 30: { n: 20 }, 60: { n: 11 }, 90: { n: 5 } } } } },
  deuxmille: { releve: releve(2000, { sansAchat: 0.1 }), valeur: { c: 12345600, n: 812, nPrix: 790, nSans: 22 }, stock: { v: 1, dort: { total: 812, datesConnues: 800, seuils: { 30: { n: 500 }, 60: { n: 260 }, 90: { n: 120 } } } } },
  sansprix: { releve: releve(60, { sansAchat: 0.55, mois: 1 }), valeur: { c: 42000, n: 50, nPrix: 12, nSans: 38 }, stock: { v: 1, dort: { total: 50, datesConnues: 50, seuils: { 30: { n: 14 }, 60: { n: 6 }, 90: { n: 2 } } } } },
};
const MODES = {
  '390-sombre': { vp: { width: 390, height: 844 }, tel: true, sombre: true },
  '390-clair': { vp: { width: 390, height: 844 }, tel: true, sombre: false },
  'samsung-360': { vp: { width: 360, height: 780 }, tel: true, sombre: true },
  '1512-sombre': { vp: { width: 1512, height: 950 }, sombre: true },
  '1512-clair': { vp: { width: 1512, height: 950 }, sombre: false },
};
const PLAN = [
  ['trois', '390-sombre'], ['trois', '390-clair'], ['trois', 'samsung-360'], ['trois', '1512-sombre'], ['trois', '1512-clair'],
  ['zero', '390-clair'], ['zero', '1512-sombre'],
  ['deuxmille', '390-sombre'], ['deuxmille', 'samsung-360'], ['deuxmille', '1512-clair'],
  ['sansprix', '390-clair'], ['sansprix', '1512-sombre'],
];
const seulsCas = String(process.env.BANC_CAS || '').split(',').filter(Boolean);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300))); };
const ROWS = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: '2026-12-23T08:00:00Z', payload: { my_orders: [] } } },
  { id: `harvest_${A}_listings`, data: { capturedAt: '2026-12-23T08:00:00Z', payload: { items: [] } } },
  { id: 'lbc_ventes', data: { ventes: {} } },
  { id: 'ebay_orders', data: { rev: 1, orders: [], total: 0, complet: true, capturedAt: '2026-12-23T08:00:00Z' } },
];
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = '2026-12-23T08:00:00Z'; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
async function contexte(b, M, C) {
  const ctx = await b.newContext({ viewport: M.vp, timezoneId: 'Europe/Paris', colorScheme: M.sombre ? 'dark' : 'light', ...(M.tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript(({ s, rel, val, stock }) => { try { if (sessionStorage.getItem('banc_deja')) return; sessionStorage.setItem('banc_deja', '1');
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s));
    localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
    localStorage.setItem('vrm_stats_ventes', JSON.stringify({ v: 1, l: rel, at: Date.now() }));
    localStorage.setItem('vrm_stats_stock', JSON.stringify({ ...stock, at: Date.now() }));
    localStorage.setItem('vrm_valeur_stock', JSON.stringify({ ...val, partiel: false, owner: '', at: Date.now() }));
    localStorage.setItem('vrm_argent_analyses_periode', 'tout');
  } catch (_) {} }, { s: !!M.sombre, rel: C.releve, val: C.valeur, stock: C.stock });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: new Date(MAINTENANT) });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const main = { vinted_regime: 'micro', vrm_visite_vue: true };
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    // (28 déc., v18-defauts) Le relevé est POSÉ tel que Ventes le publie ; la base du banc n'a pas ces ventes. Sans cette garde, Ventes
    // (monté derrière Argent) relisait ses dates de versement, puis REPUBLIAIT son relevé, vide, ~8 s après l'ouverture (mesuré : une
    // écriture `vrm_stats_ventes` à 0 ligne, à 7,6–10 s) — « Ce mois » et « Tout » passaient à 0 selon le moment où on les lisait, ce
    // qui ressemblait à une affaire de largeur. La lecture des dates de versement reste EN COURS (la requête n'est jamais servie) :
    // Ventes ne republie rien (src/ecrans/Comptabilite.jsx : « versements en cours : la publication d'avant reste »).
    if (/ss:meta->>ship_status_title/.test(decodeURIComponent(route.request().url()))) return;
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2026-12-23T08:00:00Z' });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: main })]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // (28 déc., bancs v18) Depuis le 27 déc. (bd411fb6d6), les calculs attendent l'offre LUE (`mode=abonnement`) : la vraie forme, le propriétaire.
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? '{"ok":true,"proprietaire":true,"acces":true}' : '{"pret":true}' }));
  return { ctx, pg, errs };
}
// Ce que la section montre, lu dans le DOM (data-* et boîtes).
const lire = (pg) => pg.evaluate(() => {
  const S = document.querySelector('[data-argan]'); if (!S) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  // Le fond réel : on remonte jusqu'au premier fond opaque, en composant les fonds translucides.
  const fond = (e) => { const pile = []; for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c && c[3] > 0) { pile.push(c); if (c[3] >= 0.99) break; } }
    let base = [document.documentElement.matches('[data-vrm-sombre], .dark') ? 0 : 255, 0, 0]; base = pile.length && pile[pile.length - 1][3] >= 0.99 ? pile.pop().slice(0, 3) : [255, 255, 255];
    while (pile.length) { const c = pile.pop(); base = base.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); } return base; };
  const contraste = (e) => { const c = rgb(getComputedStyle(e).color); if (!c) return null; const f = fond(e); const t = c.slice(0, 3).map((v, i) => v * c[3] + f[i] * (1 - c[3])); const a = lum(t), b = lum(f); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const textes = [...S.querySelectorAll('.argan-titre, .argan-q, .argan-ligne, .argan-chiffre-n, .argan-sous, .argan-barre-nom, .argan-barre-v, .argan-duo-case b, .argan-duo-case span, .argan-col-l, .argan-legende li span, .argan-pourquoi > summary, .argan-note')].filter(vis);
  const faibles = textes.map((e) => ({ t: e.textContent.trim().slice(0, 30), k: String(e.className || e.tagName).slice(0, 40), c: contraste(e) })).filter((x) => x.c != null && x.c < 4.5);
  const cibles = [...S.querySelectorAll('.argan-periode, .argan-axe, .argan-col, .argan-geste, .argan-pourquoi > summary')].filter(vis);
  const petites = cibles.map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 24);
  const sortent = [];
  for (const c of S.querySelectorAll('.argan-carte')) { const r = c.getBoundingClientRect(); for (const e of c.querySelectorAll('*')) { if (!vis(e) || e.closest('details:not([open]) > :not(summary)')) continue; const q = e.getBoundingClientRect(); if (q.right > r.right + 1 || q.left < r.left - 1) sortent.push((c.getAttribute('data-argan-carte') || '') + ':' + (e.className || e.tagName)); } }
  const chiffresCoupes = [...S.querySelectorAll('.argan-chiffre-n, .argan-duo-case b')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
  const pleins = [...document.querySelectorAll('.sb-btn-plein')].filter(vis).length;
  const txt = S.innerText;
  return {
    etat: S.getAttribute('data-argan'), periode: S.getAttribute('data-argan-periode'), n: S.getAttribute('data-argan-n'),
    cartes: [...S.querySelectorAll('[data-argan-carte]')].map((e) => e.getAttribute('data-argan-carte')),
    vide: !!S.querySelector('[data-argan-vide]'),
    gestes: [...S.querySelectorAll('[data-argan-geste]')].map((e) => e.getAttribute('data-argan-geste') + '=' + e.textContent.trim()),
    couverture: (S.querySelector('[data-argan-carte="benefice"] .argan-ligne') || {}).textContent || '',
    faibles, petites, sortent: sortent.slice(0, 6), chiffresCoupes, pleins,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    interdits: (txt.match(/encaiss|\bpaires?\b|≥|NaN|undefined|Infinity/gi) || []),
    zeroInvente: /\b0,00 €/.test(txt),
  };
});
const captureEntiere = async (pg, M, fichier) => {
  const h = await pg.evaluate(() => { let m = document.documentElement.scrollHeight; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) m = Math.max(m, e.scrollHeight + 200); } return m; });
  await pg.setViewportSize({ width: M.vp.width, height: Math.min(9000, Math.max(M.vp.height, h)) }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: fichier, fullPage: false }).catch(() => {});
  await pg.setViewportSize(M.vp); await pg.waitForTimeout(300);
};
const nPeriode = (rel, p) => {
  const d = new Date(NOW);
  const de = p === 'mois' ? new Date(d.getFullYear(), d.getMonth(), 1).getTime() : p === 'annee' ? new Date(d.getFullYear(), 0, 1).getTime() : -Infinity;
  return rel.filter((r) => r[3] >= de && r[3] <= NOW).length;
};

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [cas, mode] of PLAN) {
      if (seulsCas.length && !seulsCas.includes(cas)) continue;
      const C = CAS[cas], M = MODES[mode];
      console.log(`── ${cas} · ${mode}`);
      const { ctx, pg, errs } = await contexte(b, M, C);
      try {
        const t0 = Date.now();
        await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
        // (28 déc., 5.818 — Julien : « beaucoup plus simple ») Les analyses vivent derrière UN bouton « Plus d'analyses », montées
        // seulement quand on le touche : la règle A1 devient « rendues dans Argent, au toucher de ce bouton, jamais avant ».
        const plus = '[data-q4-plus="analyses"]';
        await pg.waitForSelector(plus, { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(600);
        const avantToucher = await pg.evaluate((q) => ({ bouton: !!document.querySelector(q), monte: !!document.querySelector('[data-argan]'), ouvert: (document.querySelector(q) || { getAttribute: () => null }).getAttribute('aria-expanded') }), plus);
        dit(avantToucher.bouton && !avantToucher.monte && avantToucher.ouvert === 'false', 'A1 « Plus d’analyses » : un bouton, les analyses pas montées avant son toucher', avantToucher);
        { const l = pg.locator(plus).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); if (M.tel) await l.tap().catch(() => {}); else await l.click().catch(() => {}); }
        dit(await pg.evaluate((q) => (document.querySelector(q) || { getAttribute: () => null }).getAttribute('aria-expanded') === 'true', plus), 'A1 le bouton dit qu’il est ouvert (aria-expanded)');
        await pg.waitForFunction(() => { const s = document.querySelector('[data-argan]'); return (s && s.getAttribute('data-argan') !== 'encours') || /pas pu s'afficher|n’a pas pu s’afficher/.test(document.body.innerText); }, null, { timeout: 45000 }).catch(() => {});
        const ms = Date.now() - t0;
        await pg.evaluate(() => { const s = document.querySelector('[data-argan]'); if (s) s.scrollIntoView({ block: 'start' }); });
        await pg.waitForTimeout(700);
        let L = await lire(pg);
        dit(!!L, 'A1 la section « Analyses » est rendue dans Argent', L ? '' : (await pg.evaluate(() => document.body.innerText.slice(0, 200))));
        if (!L) { await ctx.close(); continue; }
        const attendu = nPeriode(C.releve, 'tout');
        dit(L.etat === 'lu' && Number(L.n) === attendu, `A1 état « lu », ${attendu} ventes sur « Tout »`, [L.etat, L.n]);
        if (cas === 'zero') {
          dit(L.vide && L.cartes.includes('stock') && !L.zeroInvente, 'A2 0 vente : une phrase vide, la carte du stock reste, aucun 0,00 € inventé', L);
        } else {
          dit(['panier', 'benefice', 'stock', 'rotation', 'ou'].every((c) => L.cartes.includes(c)) && !L.cartes.includes('quand'), 'A1 les cartes : panier, bénéfice, stock, rotation, sites ; aucune « quand je vends le mieux »', L.cartes);
        }
        if (cas === 'sansprix' || cas === 'trois') {
          const sans = C.releve.filter((r) => r[5] == null).length;
          const g = L.gestes.find((x) => x.startsWith('prix='));
          dit(!!g && new RegExp('\\b' + sans + '\\b').test(g) && new RegExp(`${C.releve.length - sans}\\D+${C.releve.length}`).test(L.couverture), `A3 couverture « ${C.releve.length - sans} sur ${C.releve.length} » et « Saisir ${sans} prix d’achat »`, [g, L.couverture]);
        }
        if (cas === 'deuxmille') dit(ms < 15000, `A4 2 000 ventes : section prête en ${ms} ms`, ms);
        dit(!L.petites.length, 'A6 cibles ≥ 44 px', L.petites);
        dit(L.sw <= L.cw + 1 && !L.sortent.length && !L.chiffresCoupes.length, 'A6 aucun débordement (page, cartes, chiffres)', [L.sw, L.cw, L.sortent, L.chiffresCoupes]);
        dit(!L.faibles.length, 'A7 contraste AA des textes sur leur carte', L.faibles.slice(0, 5));
        dit(L.pleins <= 1 && !L.interdits.length, 'A8 un plein au plus ; ni « encaissé », ni « paire », ni « ≥ », ni NaN', [L.pleins, L.interdits]);
        if (CAP) await captureEntiere(pg, M, path.join(CAP, `argan-${cas}-${mode}.png`));
        if (cas !== 'zero' && (mode === '390-sombre' || mode === '1512-clair')) {
          // A5 la période « Ce mois », « Pourquoi ? », l'axe « Prix ».
          const tap = async (sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (M.tel) await l.tap(); else await l.click(); await pg.waitForTimeout(400); };
          await tap('[data-argan-choix="mois"]');
          L = await lire(pg);
          dit(L.periode === 'mois' && Number(L.n) === nPeriode(C.releve, 'mois'), `A5 « Ce mois » : ${nPeriode(C.releve, 'mois')} ventes`, [L.periode, L.n]);
          if (Number(L.n) > 0) {
            await tap('[data-argan-carte="panier"] .argan-pourquoi > summary');
            dit(await pg.evaluate(() => !!document.querySelector('[data-argan-carte="panier"] .argan-pourquoi[open]')), 'A5 « Pourquoi ? » s’ouvre');
            // (28 déc., v18-defauts) Une carte sans chiffre sur la période se replie en une ligne (26 déc., « que des données ») : sur
            // « Ce mois », la rotation peut l'être — on l'ouvre comme Julien (sa question), puis on choisit l'axe. Avant, le banc touchait
            // un bouton caché (jamais vu tant que « Ce mois » valait 0).
            if (await pg.locator('[data-argan-carte="rotation"][data-argan-vide-carte="repliee"] .argan-q-bouton').count()) await tap('[data-argan-carte="rotation"] .argan-q-bouton');
            if (await pg.locator('[data-argan-axe="prix"]').count()) { await tap('[data-argan-axe="prix"]'); dit(await pg.evaluate(() => (document.querySelector('[data-argan-axe="prix"]') || {}).getAttribute('aria-checked') === 'true'), 'A5 l’axe « Prix » se choisit'); }
          }
          if (CAP) await captureEntiere(pg, M, path.join(CAP, `argan-${cas}-${mode}-mois.png`));
        }
        dit(!errs.length, 'A8 aucune erreur d’app', errs.slice(0, 3).join(' | '));
      } catch (e) { dit(false, 'le cas a pu s’exécuter', String(e && e.message).split('\n')[0]); }
      await ctx.close();
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} argent-analyses : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
