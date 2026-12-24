// ═══════════════════════════════════════════════════════════════════════════
// BANC : COMPTA RESTES (24 déc. 2026, lot compta-restes) — Argent › Constats (argent qui attend, offres refusées) et Déclarer
// (ligne ACRE, pertes de l'année).   npm run build && node scripts/bancs/compta-restes.cjs   (BANC_CAPTURE=dossier ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Base INVENTÉE (dépôt public). On juge la RÈGLE (data-* et nombres) :
//   R1 Constats : la carte « l'argent qui attend » dit la publication d'Achats (`vrm_attente_vente`) : 120 € « au moins » (2 prix sur 3) ;
//   R2 Constats : la carte des offres refusées est rendue (conversations lues, état non « en cours » au bout de 20 s) ;
//   R3 Déclarer : la ligne ACRE est là (ACRE dite, début 10 mars 2026 ⇒ jusqu'au 31 déc. 2026), téléphone ET ordinateur ;
//   R4 Déclarer (ordinateur) : les pertes de l'année (2 sorties sans vente, 1 sans prix ⇒ « au moins ») ;
//   R5 aucun débordement, aucune erreur d'app, ni « paire » ni « versement » ni NaN.
// Modes : 390 tactile sombre et clair, 1512 sombre et clair.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4861;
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
  { id: `harvest_${A}_conv_501`, data: { capturedAt: '2026-12-20T08:00:00Z', payload: { conversation: { opposite_user: { id: 77 }, transaction: { current_user_side: 'seller', item_id: 4401 },
    messages: [{ entity_type: 'offer_request_message', created_at_ts: '2026-12-01T10:00:00+01:00', entity: { user_id: 77, status: 30, price: { amount: '130.0', currency_code: 'EUR' } } }] } } } },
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
    localStorage.setItem('vrm_attente_vente', JSON.stringify({ v: 1, n: 3, cent: 12000, nPrix: 2, doute: false, seuil: 14, at: Date.now() }));
    localStorage.setItem('vrm_micro_options', JSON.stringify({ liberatoire: 'non', acre: 'avant', at: 1766000000000 }));
    localStorage.setItem('vrm_debut_activite', JSON.stringify('2026-03-10'));
    localStorage.setItem('vinted_urssaf_freq', JSON.stringify('mensuel'));
    localStorage.setItem('vrm_sorties_sans_vente', JSON.stringify({ 31: { motif: 'perdu', at: '2026-12-01T10:00:00Z', num: '31' }, 99: { motif: 'donne', at: '2026-11-15T10:00:00Z', num: '99' } }));
    localStorage.setItem('vinted_buyprice_by_num', JSON.stringify({ 31: '45' }));
  } catch (_) {} }, { s: !!M.sombre, rel: C.releve, val: C.valeur, stock: C.stock });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: new Date(MAINTENANT) });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const main = { vinted_regime: 'micro', vrm_visite_vue: true, vrm_micro_options: { liberatoire: 'non', acre: 'avant', at: 1766000000000 }, vrm_debut_activite: '2026-03-10', vinted_urssaf_freq: 'mensuel',
    vrm_sorties_sans_vente: { 31: { motif: 'perdu', at: '2026-12-01T10:00:00Z', num: '31' }, 99: { motif: 'donne', at: '2026-11-15T10:00:00Z', num: '99' } }, vinted_buyprice_by_num: { 31: '45' } };
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const a = document.querySelector('[data-argcd-attente]');
  const r = document.querySelector('[data-argan-carte="cd-refusees"]');
  const acre = [...document.querySelectorAll('[data-arg-v4-acre], [data-urssaf-ligne="acre"]')].filter(vis);
  const pertes = document.querySelector('[data-pertes-sorties]');
  const txt = document.body.innerText;
  return {
    constats: !!document.querySelector('[data-argcd]'),
    attente: a ? { v: a.getAttribute('data-argcd-attente'), n: a.getAttribute('data-argcd-attente-n'), auMoins: a.getAttribute('data-argcd-au-moins'), t: a.textContent.trim() } : null,
    refusees: r ? { busy: r.getAttribute('aria-busy'), n: (r.querySelector('[data-argcd-refusees]') || {}).getAttribute ? r.querySelector('[data-argcd-refusees]').getAttribute('data-argcd-refusees') : null, t: r.innerText.slice(0, 120) } : null,
    acre: acre.map((e) => ({ etat: e.getAttribute('data-arg-v4-acre') || e.getAttribute('data-acre-declarer'), t: e.textContent.trim().slice(0, 80) })),
    pertes: pertes ? { c: pertes.getAttribute('data-pertes-sorties'), n: pertes.getAttribute('data-pertes-n'), s: pertes.getAttribute('data-pertes-sans-prix'), t: pertes.innerText.slice(0, 160) } : null,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    interdits: (txt.match(/\bpaires?\b|\bversement|NaN|undefined|Infinity/gi) || []),
  };
});
const captureEntiere = async (pg, M, fichier) => {
  const h = await pg.evaluate(() => { let m = document.documentElement.scrollHeight; for (const e of document.querySelectorAll('*')) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) m = Math.max(m, e.scrollHeight + 200); } return m; });
  await pg.setViewportSize({ width: M.vp.width, height: Math.min(9000, Math.max(M.vp.height, h)) }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: fichier, fullPage: false }).catch(() => {});
  await pg.setViewportSize(M.vp); await pg.waitForTimeout(300);
};
const capEl = async (pg, sel, fichier) => { const l = pg.locator(sel).first(); if (!(await l.count())) return; await l.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await l.screenshot({ path: fichier }).catch(() => {}); };

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const mode of ['390-sombre', '390-clair', '1512-sombre', '1512-clair']) {
      const C = CAS.trois, M = MODES[mode];
      console.log(`── ${mode}`);
      const { ctx, pg, errs } = await contexte(b, M, C);
      try {
        await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => !!document.querySelector('[data-argcd-attente]'), null, { timeout: 45000 }).catch(() => {});
        await pg.waitForFunction(() => { const r = document.querySelector('[data-argan-carte="cd-refusees"]'); return r && r.getAttribute('aria-busy') !== 'true'; }, null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(600);
        let L = await lire(pg);
        dit(L.constats, 'R0 la section « Constats » est rendue', await pg.evaluate(() => document.body.innerText.slice(0, 160)));
        dit(L.attente && L.attente.v === '120' && L.attente.n === '3' && L.attente.auMoins === '1', 'R1 l’argent qui attend : au moins 120 € sur 3 articles', L.attente);
        dit(L.refusees && L.refusees.busy !== 'true' && L.refusees.n != null, 'R2 la carte des offres refusées est lue', L.refusees);
        dit(L.sw <= L.cw + 1 && !L.interdits.length, 'R5 Argent : aucun débordement ni mot interdit', [L.sw, L.cw, L.interdits]);
        if (CAP) { await capEl(pg, '[data-argan-carte="cd-attente"]', path.join(CAP, `cr-attente-${mode}.png`)); await capEl(pg, '[data-argan-carte="cd-refusees"]', path.join(CAP, `cr-refusees-${mode}.png`)); await capEl(pg, '[data-argan-carte="cd-temps-mort"]', path.join(CAP, `cr-tempsmort-${mode}.png`)); await captureEntiere(pg, M, path.join(CAP, `cr-argent-${mode}.png`)); }
        await pg.goto(`http://localhost:${PORT}/?tab=argent_declarer`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => !!document.querySelector('[data-arg-v4-acre], [data-urssaf-ligne="acre"]'), null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        L = await lire(pg);
        dit(L.acre.length >= 1 && L.acre.every((x) => x.etat === 'encours') && L.acre.some((x) => /31/.test(x.t) && /2026/.test(x.t)), 'R3 Déclarer : la ligne ACRE, jusqu’au 31 décembre 2026', L.acre);
        if (!M.tel) dit(L.pertes && L.pertes.c === '4500' && L.pertes.n === '2' && L.pertes.s === '1', 'R4 Déclarer : pertes de l’année, au moins 45 € (2 sorties, 1 sans prix)', L.pertes);
        dit(L.sw <= L.cw + 1 && !L.interdits.length, 'R5 Déclarer : aucun débordement ni mot interdit', [L.sw, L.cw, L.interdits]);
        if (CAP) { await captureEntiere(pg, M, path.join(CAP, `cr-declarer-${mode}.png`)); await capEl(pg, '[data-pertes-sorties]', path.join(CAP, `cr-pertes-${mode}.png`)); await capEl(pg, M.tel ? '[data-arg-v4-dec-lignes]' : '[data-urssaf-ligne="acre"]', path.join(CAP, `cr-acre-${mode}.png`)); }
        dit(!errs.length, 'R5 aucune erreur d’app', errs.slice(0, 3).join(' | '));
      } catch (e) { dit(false, 'le mode a pu s’exécuter', String(e && e.message).split('\n')[0]); }
      await ctx.close();
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} compta-restes : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
