// Banc : UN PORTANT QUI SE LIT COMME UN PORTANT (7 déc. 2026, lot stock-portants) — données INVENTÉES (dépôt public).
//
// Julien (7 déc.) : « Améliore stock les portant sont mal représenté ». Avant : un portant = une barre fine au-dessus de
// boîtes en carton à coins ronds (les mêmes boîtes que l'étagère), un seul N° par case et « +3 » pour les autres.
// Après : une tringle tenue par deux montants sur un socle à roulettes, chaque article PENDU sur un cintre avec SON N°,
// dans l'ordre où il a été rangé, les places libres en cintres vides, le remplissage de chaque barre écrit au bout.
// Base : Chambre · Étagère (2 paires en boîtes) et Portant (2 barres de 5 ; case 1-2 tient 4 : 3 pulls + 1 paire ;
// case 2-1 tient 3 : 2 articles dont le N°14 vendu ; case 2-5 hors service).
// Pour 390 tactile et 1512 souris, apparence par défaut (sombre) et « Clair » :
//   P1  le portant a UNE tringle par barre, deux montants et un socle ;
//   P2  chaque article du portant est un cintre portant SON N°, dans l'ordre des cases puis de `vrm_slots` ;
//   P3  la case qui tient 4 montre 4 cintres (9, 10, 11, 13), aucun « +3 » ; la case 2-1 : 2 cintres + 1 cintre vide ;
//       une case libre : 1 cintre vide ;
//   P4  chaque barre dit son remplissage : « 6/8 » et « 2/6 » ;
//   P5  l'étagère garde ses boîtes (aucun cintre) ;
//   P6  le N°14 vendu est un cintre « à sortir » (jamais rouge) ;
//   P7  le portant ouvert (« de près ») : chaque case se touche, 44 px au moins ;
//   Q   aucune erreur de page, aucun défilement de côté ; aucun N° ni aucune case changés par l'affichage.
// Rouge sur le build d'avant (le portant y est dessiné en boîtes). `SHOT=dossier` : captures (jamais commitées).
// Lancer : npm run build && node scripts/bancs/stock-portants.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

const MOD = { 1: 'Nike Air Max 90 noire 42', 2: 'Asics Gel-Kayano 14 argent 44', 8: 'Veste en jean bleue M', 9: 'Pull col roulé gris L', 10: 'Pull marin M', 11: 'Pull laine L', 12: 'Gilet beige S', 13: 'Vans Old Skool 41', 14: 'Pull vert XL', 15: 'Chemise blanche M' };
const BASE_NUMEROS = Object.fromEntries(Object.entries(MOD).map(([n, t]) => [String(7000 + Number(n)), { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 20 * J) }]));
const MAIN = {
  vinted_annonce_numeros: BASE_NUMEROS,
  vinted_used_numeros: Object.keys(MOD),
  vrm_meubles: [
    { id: 'mA', name: 'Étagère', cols: 4, rows: 2, type: 'etagere', piece: 'Chambre' },
    { id: 'mP', name: 'Portant', cols: 5, rows: 2, type: 'portant', piece: 'Chambre', places: { '1:2': 4, '2:1': 3 }, hors: ['2:5'] }],
  // L'ordre des clés est l'ordre « côte à côte » (src/caseCapacite.js, occupantsParCase).
  vrm_slots: { '1': { m: 'mA', i: 0 }, '2': { m: 'mA', i: 1 }, '8': { m: 'mP', i: 0 }, '9': { m: 'mP', i: 1 }, '10': { m: 'mP', i: 1 }, '11': { m: 'mP', i: 1 }, '13': { m: 'mP', i: 1 },
    '12': { m: 'mP', i: 3 }, '14': { m: 'mP', i: 5 }, '15': { m: 'mP', i: 5 } },
  vrm_stock_vendus: { nums: ['14'], at: AUJ },
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const ATTENDU_CINTRES = ['8', '9', '10', '11', '13', '12', '14', '15'];
const enLigne = Object.keys(MOD).map((n) => ({ id: 7000 + Number(n), title: MOD[n], is_closed: false, is_hidden: false, is_draft: false, price: { amount: '40.0', currency_code: 'EUR' }, photo: null, description: '' }));
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: enLigne.length, payload: { items: enLigne } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const PORT = Number(process.env.BANC_PORT) || 0;
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};

async function rendre(b, port, { tel, clair }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: tel ? 2 : 1, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, clair }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); else { localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', ''); localStorage.setItem('vrm_stock_v2_vue', 'meubles'); localStorage.removeItem('vrm_stock_statut'); localStorage.removeItem('vrm_stock_piece');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: MAIN, clair });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-sm-tuile="mP"]', { timeout: 40000 }).catch(() => {});
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {});
  await pg.waitForTimeout(1200);
  return { ctx, pg, errs };
}

// Ce que le dessin d'UN meuble montre, lu dans le DOM (data-* et nombres rendus, jamais un libellé).
const lireMeuble = (pg, id) => pg.evaluate((id) => {
  const m = document.querySelector(`.sm-meuble[data-sm-meuble="${id}"]`);
  if (!m) return null;
  const visibles = (sel) => [...m.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; });
  const casesDe = (i) => m.querySelector(`[data-sm-case="${id}:${i}"]`);
  const cintresDe = (el) => (el ? [...el.querySelectorAll('[data-sm-cintre]')].map((c) => c.getAttribute('data-sm-cintre')) : null);
  const libresDe = (el) => (el ? el.querySelectorAll('[data-sm-cintre-libre]').length : null);
  return {
    tringles: visibles('[data-sm-tringle]').length, montants: visibles('[data-sm-montant]').length, socle: visibles('[data-sm-socle]').length,
    cintres: visibles('[data-sm-cintre]').map((c) => c.getAttribute('data-sm-cintre')),
    numsLus: visibles('[data-sm-cintre] .sm-n').map((n) => n.textContent.trim()),
    boites: visibles('.sm-boite').length, plus: visibles('[data-sm-plus]').length,
    c1: cintresDe(casesDe(1)), l1: libresDe(casesDe(1)), c5: cintresDe(casesDe(5)), l5: libresDe(casesDe(5)), l2: libresDe(casesDe(2)),
    remplissage: [...m.querySelectorAll('[data-sm-remplissage]')].map((e) => ({ attr: e.getAttribute('data-sm-remplissage'), texte: e.textContent.trim() })),
    vendue14: (() => { const c = m.querySelector('[data-sm-cintre="14"]'); return c ? { etat: c.getAttribute('data-etat'), rouge: /\b(239|255), ?(59|69|0)/.test(getComputedStyle(c.querySelector('.sm-habit') || c).boxShadow) } : null; })(),
    sortir: !!m.querySelector('[data-sm-case="' + id + ':5"] [data-sm-a-sortir]'),
  };
}, id);

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const SHOT = process.env.SHOT || '';
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  try {
    for (const tel of [true, false]) for (const clair of [false, true]) {
      const W = tel ? 390 : 1512, nomA = clair ? 'clair' : 'sombre', T = `${W} ${nomA}`;
      const r = await rendre(b, port, { tel, clair }); const pg = r.pg;
      const ls = (k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
      const slots0 = JSON.stringify(await ls('vrm_slots')), num0 = JSON.stringify(await ls('vinted_annonce_numeros'));
      const sh = async (n, sel) => { if (!SHOT) return; const f = path.join(SHOT, `${W}-${nomA}-${n}.png`); if (sel) { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.screenshot({ path: f }).catch(() => {}); } else await pg.screenshot({ path: f }).catch(() => {}); };
      // De loin (la vue d'ensemble)
      const g = await lireMeuble(pg, 'mP'); const e = await lireMeuble(pg, 'mA');
      if (!g) { dit(false, `${T} : le portant est dessiné`, JSON.stringify(await pg.evaluate(() => ({ vue: (document.querySelector('[data-sm-vue]') || { getAttribute: () => null }).getAttribute('data-sm-vue'), meubles: document.querySelectorAll('.sm-meuble').length, ls: localStorage.getItem('vrm_stock_v2_vue') })))); await sh('page'); await r.ctx.close(); continue; }
      dit(g.tringles === 2 && g.montants === 2 && g.socle === 1, `${T} : P1 — une tringle par barre, deux montants, un socle`, JSON.stringify({ t: g.tringles, m: g.montants, s: g.socle }));
      dit(JSON.stringify(g.cintres) === JSON.stringify(ATTENDU_CINTRES) && JSON.stringify(g.numsLus) === JSON.stringify(ATTENDU_CINTRES), `${T} : P2 — chaque article pendu sur un cintre, SON N° écrit, dans l'ordre`, JSON.stringify({ cintres: g.cintres, lus: g.numsLus }));
      dit(JSON.stringify(g.c1) === '["9","10","11","13"]' && g.l1 === 0 && JSON.stringify(g.c5) === '["14","15"]' && g.l5 === 1 && g.l2 === 1 && g.plus === 0 && g.boites === 0,
        `${T} : P3 — 3 pulls + 1 paire = 4 cintres côte à côte ; places libres en cintres vides ; ni « +N » ni boîte`, JSON.stringify({ c1: g.c1, l1: g.l1, c5: g.c5, l5: g.l5, l2: g.l2, plus: g.plus, boites: g.boites }));
      dit(g.remplissage.length === 2 && g.remplissage[0].attr === '6/8' && g.remplissage[0].texte === '6/8' && g.remplissage[1].attr === '2/6' && g.remplissage[1].texte === '2/6',
        `${T} : P4 — chaque barre dit son remplissage (6/8, 2/6)`, JSON.stringify(g.remplissage));
      dit(e && e.boites === 2 && e.cintres.length === 0 && e.tringles === 0, `${T} : P5 — l'étagère garde ses boîtes, aucun cintre`, JSON.stringify(e && { boites: e.boites, cintres: e.cintres.length }));
      dit(g.vendue14 && g.vendue14.etat === 'vendue' && !g.vendue14.rouge && g.sortir, `${T} : P6 — le N°14 vendu : cintre « à sortir », jamais rouge`, JSON.stringify(g.vendue14));
      await sh('loin', '[data-sm-tuile="mP"]'); await sh('page');
      // De près (le portant ouvert)
      const t = pg.locator('[data-sm-tuile="mP"]').first();
      try { if (tel) await t.tap({ timeout: 5000 }); else await t.click({ timeout: 5000 }); } catch (_) {}
      await pg.waitForSelector('[data-sm-zoom="mP"] .sm-meuble[data-sm-mode="pres"]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(500);
      const p = await lireMeuble(pg, 'mP');
      const tailles = await pg.evaluate(() => [...document.querySelectorAll('[data-sm-zoom="mP"] button.sm-case')].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
      dit(p && JSON.stringify(p.cintres) === JSON.stringify(ATTENDU_CINTRES) && p.tringles === 2 && tailles.length === 9 && tailles.every(([w, h]) => w >= 44 && h >= 44),
        `${T} : P7 — de près, les mêmes cintres et chaque case se touche (≥ 44 px)`, JSON.stringify({ n: tailles.length, min: tailles.reduce((a, [w, h]) => Math.min(a, w, h), 999) }));
      await sh('pres', '[data-sm-zoom="mP"] .sm-meuble');
      // L'étagère en photos (la vue par défaut du Stock) : le portant y est aussi un portant.
      await pg.evaluate(() => { try { localStorage.setItem('vrm_stock_v2_vue', 'etagere'); localStorage.setItem('vrm_stock_vue', 'etagere'); } catch (_) {} });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-et-meuble="mP"]', { timeout: 30000 }).catch(() => {});
      await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' }).catch(() => {});
      await pg.waitForTimeout(800);
      const et = await pg.evaluate(() => {
        const m = document.querySelector('[data-et-meuble="mP"]'), a = document.querySelector('[data-et-meuble="mA"]');
        if (!m) return null;
        return { tringles: m.querySelectorAll('[data-et-tringle]').length, montants: m.querySelectorAll('[data-et-montant]').length, socle: m.querySelectorAll('[data-et-socle]').length,
          cintres: [...m.querySelectorAll('[data-et-cintre]')].map((e) => e.getAttribute('data-et-cintre')), libres: m.querySelectorAll('[data-et-cintre-libre]').length, hors: m.querySelectorAll('[data-et-hors]').length,
          remplissage: [...m.querySelectorAll('[data-et-remplissage]')].map((e) => e.getAttribute('data-et-remplissage') + '=' + e.textContent.trim()),
          etagere: a ? { cintres: a.querySelectorAll('[data-et-cintre]').length, tringles: a.querySelectorAll('[data-et-tringle]').length } : null };
      });
      dit(et && et.tringles === 2 && et.montants === 2 && et.socle === 1 && JSON.stringify(et.cintres) === JSON.stringify(ATTENDU_CINTRES) && et.libres === 6 && et.hors === 1
        && JSON.stringify(et.remplissage) === '["6/8=6/8","2/6=2/6"]' && et.etagere && et.etagere.cintres === 0 && et.etagere.tringles === 0,
        `${T} : E — l'étagère en photos : le portant a ses barres, ses cintres (N° dans l'ordre), ses cintres vides, la case hors service barrée, « 6/8 » ; l'étagère n'en a pas`, JSON.stringify(et));
      await sh('etagere', '[data-et-meuble="mP"]');
      if (SHOT) { await pg.evaluate(() => { const e = document.querySelector('[data-et-meuble="mP"]'); if (e) e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); await sh('etagere-page'); }
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(!r.errs.length && q.sw <= q.iw, `${T} : Q — aucune erreur, aucun défilement de côté`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q }));
      dit(JSON.stringify(await ls('vrm_slots')) === slots0 && JSON.stringify(await ls('vinted_annonce_numeros')) === num0, `${T} : Q — l'affichage ne change ni une case ni un N°`, '');
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-portants : tout est vert');
  process.exit(ko ? 1 : 0);
})();
