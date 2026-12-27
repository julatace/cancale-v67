#!/usr/bin/env node
// Banc : LE MEUBLE SE VOIT, SES RÈGLES S'APPLIQUENT D'ICI, AUCUN VENDU N'EST PROPOSÉ (27 déc. 2026) — données INVENTÉES (dépôt public).
//
// Julien : « Dans le meuble, je veux vraiment qu'on voit visuellement le meuble, parce que là on ne le voit pas du tout. Qu'on puisse
// appliquer les règles qu'il y avait d'habitude. Et arrête de proposer des [paires] et des articles qui sont déjà vendus. »
// Base : « Étagère B » 7 × 4 (28 cases : au-delà de 24, l'écran d'avant ne montrait que les articles, à la suite), « Portant P » 5 crochets.
//   N°1 (B1), N°2 (B10) rangés, en ligne ; N°3 en ligne, sans case (LE témoin « à ranger ») ; N°5 VENDU, à poster, rangé B2 ;
//   N°6 VENDU, à poster, sans case, encore en ligne dans le dressing (lu avant la vente) ; N°7 VENDU, LIVRÉ, sans case, absent de la liste
//   des ventes (seule sa transaction le dit) ; N°8 : l'ancienne annonce fermée « vendue », une plus récente en ligne ; N°9 sur le portant.
//   A  aucun vendu proposé : ni « À ranger », ni la feuille « Ranger ici », ni l'inventaire tournant ; et PENDANT que les ventes se lisent (la
//      lecture des transactions est TENUE), rien n'est proposé du tout ;
//   B  « À vérifier » ne montre ni le livré sans case (7) ni le remis en vente (8), qui reste « à ranger » ;
//   C  le meuble : deux montants, les 28 cases à leur rangée et leur colonne, l'adresse de chacune, une planche par rangée, les cases vides, le N°
//      de chaque article ; le vendu encore là (5) y reste, marqué « à sortir » ; le portant a sa tringle ;
//   D  les règles : la valeur de chacune sous le meuble ; « Planches » sans planche sous la rangée 1 à 3 et « Articles empilés », enregistrés :
//      N°1, N°2 et N°5 descendent dans LEUR colonne, aucun N° ne change, la planche enlevée n'est plus dessinée.
//    node scripts/bancs/stock-meuble-vu.cjs       (après npm run build, ou BANC_DIST=…)   BANC_RENDUS=390 : une largeur
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const SHOTS = process.env.SHOTS || '';
const AUJ = Date.now(), J = 86400000, H = 3600e3;
const iso = (t) => new Date(t).toISOString();
const MOD = { 1: 'Nike Air Max 90 noire 42', 2: 'Asics Gel-Kayano 14 argent 44', 3: 'New Balance 550 verte 43', 5: 'Salomon XT-6 grise 43', 6: 'Nike Dunk Low panda 42', 7: 'Puma Speedcat rouge 39', 8: 'Adidas Gazelle bleue 41', 9: 'Converse Chuck 70 crème 40' };
const idDe = (n) => 7000 + Number(n);
const NUMEROS = Object.fromEntries(Object.entries(MOD).map(([n, t]) => [String(idDe(n)), { numero: String(n), title: t, accountId: '111', numberedAt: iso(AUJ - 30 * J) }]));
NUMEROS['7108'] = { numero: '8', title: MOD[8], accountId: '111', numberedAt: iso(AUJ - 2 * J) };
const MAIN = {
  vinted_annonce_numeros: NUMEROS, vinted_used_numeros: Object.keys(MOD),
  vrm_meubles: [{ id: 'mB', name: 'Étagère B', cols: 7, rows: 4 }, { id: 'mP', name: 'Portant P', type: 'portant', cols: 5, rows: 1 }],
  vrm_slots: { '1': { m: 'mB', i: 0 }, '5': { m: 'mB', i: 1 }, '2': { m: 'mB', i: 9 }, '9': { m: 'mP', i: 2 } },
  vrm_je_vends: { choix: 'sneakers' }, vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const annonce = (n, extra = {}) => ({ id: idDe(n), title: MOD[n], is_closed: false, is_hidden: false, is_draft: false, price: { amount: '80.0', currency_code: 'EUR' }, photo: null, description: '', created_at_ts: Math.round((AUJ - 30 * J) / 1000), ...extra });
const items = [...Object.keys(MOD).map((n) => annonce(n, n === '7' || n === '8' ? { is_closed: true, item_closing_action: 'sold' } : {})), { ...annonce(8), id: 7108, created_at_ts: Math.round((AUJ - 2 * J) / 1000) }];
const VENTE = { 5: 'Bordereau envoyé au vendeur', 6: 'Bordereau envoyé au vendeur', 7: 'Commande livrée !' };
const rows = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - H), nItems: items.length, payload: { items } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - H), payload: { my_orders: ['5', '6'].map((n) => ({ transaction_id: 9000 + Number(n), id: 9000 + Number(n), title: MOD[n], status: VENTE[n], transaction_user_status: 'needs_action', date: iso(AUJ - J), conversation_id: 8000 + Number(n), price: { amount: '80.0', currency_code: 'EUR' } })) } } },
  ...Object.entries(VENTE).map(([n, ti]) => ({ id: `harvest_111_txn_${9000 + Number(n)}`, data: { capturedAt: iso(AUJ - H), payload: { transaction: { id: 9000 + Number(n), item_id: idDe(n), status: 100, status_title: ti, status_updated_at: iso(AUJ - J) } } } })),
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
    if (src === 'updated_at') { out[alias] = (row.data && row.data.capturedAt) || iso(AUJ); continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};


async function rendre(b, port, { W, tenir }) {
  const tel = W < 800;
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: tel ? 2 : 1, locale: 'fr-FR', colorScheme: 'dark' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  let lacher = () => {}; const porte = tenir ? new Promise((ok) => { lacher = ok; }) : null; const tenues = { n: 0 };
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request(), u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*', 'content-range': '0-0/*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) }).catch(() => {});
    if (req.method() === 'HEAD') return route.fulfill({ status: 200, headers: { ...h, 'content-range': '*/0' }, body: '' });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    if (porte && /_txn_/.test(u)) { tenues.n++; await porte; }
    const R = rows(), sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: (r.data && r.data.capturedAt) || iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(R.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u); if (eq) return j(R.filter((r) => r.id === eq[1]).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(R.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m }) => { try { localStorage.setItem('vrm_banc_dom_ancien', ''); if (localStorage.getItem('banc_pose')) return; localStorage.setItem('banc_pose', '1'); localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', 'true'); localStorage.removeItem('vrm_stock_vendus'); } catch (_) {} }, { m: MAIN });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-v4st-paires]:not([data-v4st-paires=""]), [data-et-etagere]', { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs, lacher, tenues };
}
const lire = (pg) => pg.evaluate(() => { const att = (s, a) => [...document.querySelectorAll(s)].map((e) => e.getAttribute(a)); return {
  ar: [...new Set([...att('[data-ar-ligne]', 'data-ar-ligne'), ...att('[data-sm-ranger]', 'data-sm-ranger')])].filter(Boolean).sort(), aVer: att('[data-stx="averifier"] [data-stx-article]', 'data-stx-article').sort(), aExp: att('[data-stx="aexpedier"] [data-stx-article]', 'data-stx-article').sort(),
  tournant: [...document.querySelectorAll('[data-tournant-n], [data-it-n], [data-inventaire-tournant] [data-cle]')].map((e) => e.textContent.trim()) }; });
const ls = (pg, k) => pg.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
const clic = async (pg, sel) => { const ok = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); await pg.waitForTimeout(700); return ok; };
const VENDUS = ['5', '6', '7'];

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(PORT, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of (process.env.BANC_RENDUS || '390,1512').split(',').map(Number)) {
      const tel = W < 800, nom = String(W);
      const t = await rendre(b, port, { W, tenir: true });
      const g0 = await lire(t.pg);
      dit(t.tenues.n > 0 && g0.ar.length === 0, `${nom} : A — pendant que les ventes se lisent, aucun article proposé`, JSON.stringify({ tenues: t.tenues.n, ar: g0.ar }));
      t.lacher(); await t.pg.waitForSelector('[data-ar-ligne]', { timeout: 20000 }).catch(() => {}); await t.pg.waitForTimeout(800);
      const g = await lire(t.pg), pg = t.pg;
      dit(g.ar.join() === '3,8', `${nom} : A — « À ranger » = { 3, 8 } : aucun vendu`, JSON.stringify(g.ar));
      dit(g.aExp.join() === '5,6', `${nom} : A — les vendus à poster sont dans « À expédier », pas ailleurs`, JSON.stringify(g.aExp));
      dit(g.aVer.length === 0, `${nom} : B — ni le livré sans case (7) ni le remis en vente (8) « à vérifier »`, JSON.stringify(g.aVer));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `meuble-vu-${W}.png`), fullPage: true });
      const m = await pg.evaluate((tel) => {
        const e = document.querySelector(tel ? '[data-mf="mB"]' : '[data-et-meuble="mB"]'); if (!e) return null;
        const bati = getComputedStyle(e.querySelector(tel ? '.mf-bati' : '.et-planches')); const cs = [...e.querySelectorAll(tel ? '[data-v4st-i]' : '[data-et-adr]')];
        const r = cs.map((c) => (tel ? c : c.parentElement).getBoundingClientRect()); const rangs = [...new Set(r.map((q) => Math.round(q.top)))], cols = [...new Set(r.map((q) => Math.round(q.left)))];
        return { g: parseFloat(bati.borderLeftWidth), d: parseFloat(bati.borderRightWidth), n: cs.length, rangs: rangs.length, cols: cols.length, adr: cs.map((c) => (tel ? c.querySelector('.ro-ep-case') : c).textContent.trim()).join(),
          nums: tel ? cs.filter((c) => c.getAttribute('data-v4st-nums')).map((c) => c.getAttribute('data-v4st-case') + '=' + c.querySelector('.ro-ep-num').textContent.trim()).join() : [...e.querySelectorAll('[data-case-num]')].map((c) => ((c.querySelector('[data-et-adr]') || {}).textContent || '?').trim() + '=' + c.getAttribute('data-case-num')).join(),
          planches: tel ? e.querySelectorAll('[data-mf-planche]').length : [...e.querySelectorAll('[data-et-planche]')].map((x) => x.getAttribute('data-et-planche')).join('').replace(/0/g, '').length,
          vendu: tel ? [...e.querySelectorAll('[data-mf-vendu]')].map((c) => c.getAttribute('data-v4st-case')).join() : [...e.querySelectorAll('[data-et-statut="vendue"]')].map((c) => ((c.querySelector('[data-et-adr]') || {}).textContent || '?').trim()).join(), tient: e.getBoundingClientRect().right <= innerWidth + 1 };
      }, tel);
      dit(!!m && m.g >= 5 && m.d >= 5 && m.n === 28 && m.rangs === 4 && m.cols === 7 && m.tient, `${nom} : C — deux montants, 28 cases sur 4 rangées et 7 colonnes, le meuble entier dans l'écran`, JSON.stringify(m && { g: m.g, d: m.d, n: m.n, rangs: m.rangs, cols: m.cols, tient: m.tient }));
      dit(!!m && m.adr === Array.from({ length: 28 }, (_, i) => 'B' + (i + 1)).join() && m.planches === 28, `${nom} : C — chaque case SON adresse, une planche dessous`, m && m.planches);
      dit(!!m && m.nums === 'B1=1,B2=5,B10=2' && m.vendu === 'B2', `${nom} : C — chaque article dans SA case avec SON N° ; le vendu encore là (5) marqué « à sortir »`, JSON.stringify(m && [m.nums, m.vendu]));
      const v = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-mv-regles="mB"] [data-mv-regle]')].map((x) => [x.getAttribute('data-mv-regle'), x.getAttribute('data-mv-valeur') || ''])));
      dit(v.cases === '7 × 4' && v.max === '1' && v.planches === 'Toutes' && v.empiles === 'Non' && 'couleurs' in v, `${nom} : D — les règles du meuble, leur valeur, sous le dessin`, JSON.stringify(v));
      // La feuille « Ranger ici » d'une case vide
      await clic(pg, tel ? '[data-mf="mB"] [data-v4st-case="B3"]' : '[data-et-meuble="mB"] [data-et-place="mB:2"]');
      const pl = await pg.evaluate(() => { const f = document.querySelector('[data-stock-modale-type="placer"]'); return f ? { txt: f.innerText, a: f.querySelectorAll('[data-placer-groupe="aranger"] button').length } : null; });
      dit(!!pl && pl.a === 2 && !/Salomon|Dunk|Speedcat/.test(pl.txt), `${nom} : A — toucher une case vide propose { 3, 8 }, aucun vendu, rangé ou non`, JSON.stringify(pl && pl.txt.replace(/\s+/g, ' ').slice(0, 200)));
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
      // D : enlever les planches, empiler, enregistrer.
      const avant = { n: JSON.stringify(await ls(pg, 'vinted_annonce_numeros')), p: JSON.stringify(await ls(pg, 'vinted_used_numeros')) };
      const ouvert = await clic(pg, '[data-mv-regles="mB"] [data-mv-regle="planches"]');
      await pg.waitForSelector('[data-stp-editeur="mB"]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
      for (const r of [1, 2, 3]) await clic(pg, `[data-stp-editeur] [data-planche-choix="${r}"]`);
      await clic(pg, '[data-stp-editeur] [data-mv-empiles]') ;
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `meuble-regle-${W}.png`) });
      await clic(pg, '[data-stp-enregistrer="mB"]'); await pg.waitForTimeout(1200);
      const s1 = await ls(pg, 'vrm_slots'), mb = ((await ls(pg, 'vrm_meubles')) || []).find((x) => x.id === 'mB') || {};
      dit(ouvert && mb.gravite === true && Array.isArray(mb.planches) && mb.planches.length === 0 && s1['1'].i === 21 && s1['5'].i === 22 && s1['2'].i === 23 && s1['9'].i === 2, `${nom} : D — planches enlevées, articles empilés : chacun descend dans SA colonne (B22, B23, B24), le portant ne bouge pas`, JSON.stringify({ s1, g: mb.gravite, p: mb.planches }));
      dit(avant.n === JSON.stringify(await ls(pg, 'vinted_annonce_numeros')) && avant.p === JSON.stringify(await ls(pg, 'vinted_used_numeros')) && Object.keys(s1).sort().join() === '1,2,5,9', `${nom} : D — aucun N° changé, aucun article perdu`, '');
      const ap = await pg.evaluate((tel) => ({ pl: tel ? document.querySelectorAll('[data-mf="mB"] [data-mf-planche]').length : [...document.querySelectorAll('[data-et-meuble="mB"] [data-et-planche]')].map((x) => x.getAttribute('data-et-planche')).join('|'), v: (document.querySelector('[data-mv-regles="mB"] [data-mv-regle="planches"]') || { getAttribute: () => '' }).getAttribute('data-mv-valeur'), e: (document.querySelector('[data-mv-regles="mB"] [data-mv-regle="empiles"]') || { getAttribute: () => '' }).getAttribute('data-mv-valeur') }), tel);
      dit((tel ? ap.pl === 7 : ap.pl === '0000000|0000000|0000000|1111111') && ap.v === 'Aucune' && ap.e === 'Oui', `${nom} : D — le dessin suit : la planche du bas seule`, JSON.stringify(ap));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `meuble-empile-${W}.png`), fullPage: true });
      if (tel) { await clic(pg, '[data-ro-ep-meuble="mP"]'); const p = await pg.evaluate(() => { const e = document.querySelector('[data-mf="mP"]'); return e && { t: e.querySelectorAll('.mf-tringle').length, n: e.querySelectorAll('[data-v4st-i]').length, k: [...e.querySelectorAll('[data-v4st-nums]')].map((x) => x.getAttribute('data-v4st-nums')).join() }; }); dit(!!p && p.t === 1 && p.n === 5 && p.k === '9', `${nom} : C — le portant : sa tringle, 5 crochets, le N°9 pendu`, JSON.stringify(p));
        await clic(pg, '[data-mv-taille="photos"]'); const q = await pg.evaluate(() => document.querySelectorAll('.ro-ep-grille .ro-ep-place').length); dit(q > 0, `${nom} : C — « Photos » garde la grille d'avant`, q); }
      dit(!t.errs.length, `${nom} : Q — aucune erreur de page`, t.errs.slice(0, 2).join(' | '));
      await t.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-meuble-vu : tout est vert'); process.exit(ko ? 1 : 0);
})();
