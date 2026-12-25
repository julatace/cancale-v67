// ═══════════════════════════════════════════════════════════════════════════
// BANC : « MES AUTOMATISMES » dans « Mes chiffres » (22 déc. 2026)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/stats-automatismes.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Jugé sur des data-* et des nombres (jamais un libellé, §6.4), sur un jeu INVENTÉ (dépôt public), servi sous la VRAIE
// forme (projections `select=`, `meta->>` traduit par _meta.cjs, `like`). Toutes les ventes portent le MÊME titre
// (« Nike Air Max 90 taille 42 ») : seul l'identifiant relie un geste à sa vente.
//   A. 30 j, deux comptes : chaque nombre attendu (calculé ICI depuis le jeu) ; chaque case touchée ouvre une liste de
//      EXACTEMENT ce nombre de lignes ; 7 j ; un compte choisi (Par compte) ; rien ne déborde, aucun texte sous 11 px,
//      cibles ≥ 44 px, aucune erreur ;
//   P. le journal de l'extension illisible (522) : offres « — » (aucun nombre), favoris toujours lus ;
//   O. 1512 : les sections sur deux colonnes.
// `BANC_CAPTURE=<dossier>` : le groupe à 390 et 1512, clair et sombre, et une liste ouverte.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4537;
const CAPT = process.env.BANC_CAPTURE || '';
const iso = (d) => d.toISOString();
const sec = (d) => Math.floor(d.getTime() / 1000);
const FIN = 'Commande finalisée';
const J = 86400000, H = 3600000;
const M = new Date(2026, 11, 18, 15, 0, 0);
const NAV = 'nav1banc';
const COMPTES = [
  { id: 1, vinted_user_id: '311', login: 'atelier_sneakers_paris', domain: 'www.vinted.fr', updated_at: iso(M), created_at: iso(new Date(2025, 0, 1)), owner: null },
  { id: 2, vinted_user_id: '322', login: 'kicks_du_sud', domain: 'www.vinted.fr', updated_at: iso(M), created_at: iso(new Date(2025, 0, 1)), owner: null },
];
const TITRE = 'Nike Air Max 90 taille 42';
// Les ventes : k = 0..14, vendue il y a 2 + k jours (12 h) ; k = 14 sur le compte 322.
const VENTES = Array.from({ length: 15 }, (_, k) => {
  const date = new Date(M.getTime() - (2 + k) * J - 3 * H);
  return { k, uid: k === 14 ? '322' : '311', tx: String(96000 + k), item: String(596000 + k), prix: 60 + k, date, enLigne: new Date(date.getTime() - 20 * J), acheteur: String(7000 + k) };
});
const V = (k) => VENTES[k];
const EN_LIGNE = Array.from({ length: 6 }, (_, k) => ({ id: 800000 + k, title: TITRE, price: { amount: '70', currency_code: 'EUR' }, created_at_ts: sec(new Date(M.getTime() - 40 * J)), promoted: false, favourite_count: 3 + k, view_count: 40 + k }));

// ── Les gestes ──
const e311 = [], e322 = [];
for (let k = 0; k < 6; k += 1) e311.push({ t: V(k).date.getTime() - 3 * J, s: 'republiee', a: String(600000 + k), b: V(k).item });
for (let k = 0; k < 4; k += 1) e311.push({ t: M.getTime() - 10 * J, s: 'republiee', a: String(610000 + k), b: String(800000 + k) });
e311.push({ t: V(9).date.getTime() - H, s: 'offre_acceptee', a: V(9).item, x: V(9).tx, p: 60, auto: true });
e311.push({ t: V(10).date.getTime() - 3 * H, s: 'contre_offre', a: V(10).item, x: V(10).tx, p: 50, vers: 65, auto: true });
e311.push({ t: V(10).date.getTime() - 2 * H, s: 'contre_offre', a: V(10).item, x: V(10).tx, p: 55, vers: 62, auto: true });
e311.push({ t: V(11).date.getTime() - H, s: 'offre_acceptee', a: V(11).item, x: V(11).tx, p: 60 });   // À LA MAIN : pas un automatisme
e322.push({ t: V(14).date.getTime() - 2 * J, s: 'republiee', a: '620000', b: V(14).item });
const ENVOIS = [6, 7, 8].map((k) => ({ t: V(k).date.getTime() - 2 * J, k: 'a1', i: V(k).item, a: V(k).acheteur, ...(k === 6 ? { o: 1, oa: 1 } : {}) }))
  .concat([{ t: M.getTime() - 5 * J, k: 'a1', i: '800004', a: '7999' }, { t: M.getTime() - 5 * J, k: 'a1', i: '800005', a: '7998', o: 1 }]);
const CMD = [
  { id: 'cmd_prix_banc0001a', data: { v: 1, site: 'vinted', source: 'regle', uidRegle: '311', etat: 'fait', cle: 'vinted:' + V(12).item, prix: 55, prixAvant: 70, demandeLe: V(12).date.getTime() - 2 * J - H, finiLe: V(12).date.getTime() - 2 * J } },
  { id: 'cmd_prix_banc0002b', data: { v: 1, site: 'vinted', source: 'regle', uidRegle: '311', etat: 'fait', cle: 'vinted:800005', prix: 60, prixAvant: 70, demandeLe: M.getTime() - 9 * J - H, finiLe: M.getTime() - 9 * J } },
  { id: 'cmd_prix_banc0003c', data: { v: 1, site: 'vinted', etat: 'fait', cle: 'vinted:800004', prix: 60, prixAvant: 70, demandeLe: M.getTime() - 9 * J, finiLe: M.getTime() - 9 * J } },   // à la main
];
const IA_J = [
  { id: 'r:1', at: V(13).date.getTime() - J, etat: 'fait', conv: '1', tx: V(13).tx, item: V(13).item, texte: 'Oui, toujours dispo' },
  { id: 'r:2', at: M.getTime() - 3 * J, etat: 'fait', conv: '2', tx: '1234', item: '800003', texte: 'Merci' },
  { id: 'r:3', at: M.getTime() - 2 * J, etat: 'a_julien', conv: '3', tx: '1235', item: '800002' },
];
// Attendu sur 30 j, tous comptes (calculé depuis le jeu ci-dessus) :
const ATT = { 'sva-r-n': 11, 'sva-r-vendues': 7, 'sva-f-envoyes': 5, 'sva-f-offres': 2, 'sva-f-acceptees': 1, 'sva-f-ventes': 3, 'sva-o-acceptees': 1, 'sva-o-contres': 2, 'sva-o-ventes': 2, 'sva-b-faites': 2, 'sva-b-vendues': 1, 'sva-ia-reponses': 2, 'sva-ia-avendeur': 1, 'sva-ia-ventes': 1 };
const ATT_ARGENT = [6, 7, 8].reduce((s, k) => s + V(k).prix * 100, 0);

function rows() {
  const out = [];
  for (const a of COMPTES) {
    const uid = a.vinted_user_id;
    const mes = VENTES.filter((v) => v.uid === uid);
    out.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: iso(M), payload: { my_orders: mes.map((v) => ({ transaction_id: Number(v.tx), id: Number(v.tx), title: TITRE, price: { amount: String(v.prix), currency_code: 'EUR' }, status: FIN, date: iso(v.date) })) } } });
    out.push({ id: `harvest_${uid}_listings`, data: { capturedAt: iso(new Date(M.getTime() - 60000)), payload: { items: [
      ...(uid === '311' ? EN_LIGNE : []),
      ...mes.map((v) => ({ id: Number(v.item), title: TITRE, price: { amount: String(v.prix), currency_code: 'EUR' }, created_at_ts: sec(v.enLigne), is_closed: true, promoted: false, ...(v.k < 3 ? { favourite_count: 5 + v.k, view_count: 50 + v.k } : {}) })),
    ] } } });
  }
  for (const v of VENTES) out.push({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: iso(M), payload: { transaction: { id: Number(v.tx), item_id: Number(v.item), status: 450, status_title: FIN, status_updated_at: iso(v.date), buyer: { id: Number(v.acheteur), country_code: 'FR' },
    offer: { is_system: v.k !== 9 && v.k !== 10, price: { amount: v.k === 9 ? String(v.prix - 6) : v.k === 10 ? String(v.prix - 8) : String(v.prix), currency_code: 'EUR' } },
    order: { item_count: 1, items: [{ price: { amount: String(v.prix), currency_code: 'EUR' } }] } } } } });
  out.push({ id: `journal_vrm_311_${NAV}`, data: { uid: '311', nav: NAV, e: e311 } });
  out.push({ id: `journal_vrm_322_${NAV}`, data: { uid: '322', nav: NAV, e: e322 } });
  out.push({ id: `favoris_reponses_311_${NAV}`, data: { uid: '311', nav: NAV, e: ENVOIS } });
  out.push(...CMD);
  out.push({ id: 'vrm_ra_311', data: { v: 1, j: IA_J } });
  out.push({ id: 'vrm_repub_journal', data: { v: 1, e: Object.fromEntries([0, 1, 2].map((k) => [V(k).item, ['600000'.slice(0, 5) + k, V(k).date.getTime() - 3 * J, 1 + k, 10 + k, 'recreer']])) } });
  out.push({ id: 'vinted_listing_dates', data: {} });
  out.push({ id: 'lbc_ventes', data: { ventes: {} } });
  out.push({ id: 'ebay_orders', data: { orders: [] } });
  return out;
}
const ROWS = rows();

function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src]; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) { const reste = src.replace(/^data(->>|->)/, ''); let v = row.data;
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg.replace(/^"|"$/g, '')]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v !== 'object' ? String(v) : v); continue; }
    out[alias] = row[src];
  }
  return out;
}
// Les filtres `data->>k=eq.v` (ce que devient `meta->>k=eq.v`) : appliqués comme PostgREST.
function filtres(u) {
  const f = [];
  for (const m of u.matchAll(/[?&](data(?:->[\w]+)*->>([\w]+))=eq\.([^&]*)/g)) f.push((r) => { let v = r.data; for (const seg of m[1].replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg]; return v != null && String(v) === m[3]; });
  return (r) => f.every((x) => x(r));
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const SEUL = process.env.BANC_SEUL || '';
const essaie = async (nom, f) => { if (SEUL && !nom.startsWith(SEUL)) return; try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };
const T390 = { nom: '390', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const T1512 = { nom: '1512', vp: { width: 1512, height: 950 } };

async function page(b, T, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, deviceScaleFactor: opts.dpr || 1, colorScheme: opts.sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(M);
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ sombre }) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); } catch (_) {} }, { sombre: !!opts.sombre });
  let main = {};
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') main = x.data; } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: route.request().postData() || '[]' });
    }
    if (opts.journalKO && /id=like\.journal_/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    if (/select=owner/.test(u)) return j([{ owner: process.env.BANC_SESSION_UID || '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(COMPTES);
    // Pagination par l'adresse (`limit`/`offset`) : une seule page ici.
    if (/[?&]offset=([1-9]\d*)/.test(u)) return j([]);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: main }, S)]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); const f = filtres(u);
      return j(ROWS.filter((r) => re.test(r.id) && f(r)).map((r) => projette(r, S))); }
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs };
}
const aller = async (pg, tab, repere, ms = 1500) => {
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  if (repere) await pg.waitForFunction((r) => document.querySelector(r) || /pas pu s'afficher/.test(document.body.innerText), repere, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(ms);
};
const publier = async (pg) => {
  await aller(pg, 'cat_ventes', null, 500);
  await pg.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('vrm_stats_ventes') || 'null'); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(600);
};
const ouvrirGroupe = async (pg) => {
  const e = pg.locator('[data-svd-entree]').first();
  await e.scrollIntoViewIfNeeded().catch(() => {});
  await e.click();
  await pg.waitForSelector('[data-svd]', { timeout: 15000 });
  await pg.locator('[data-sva]').first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForFunction(() => { const e = document.querySelector('[data-svd-case="sva-o-acceptees"]'); return e && e.getAttribute('data-svd-etat') !== 'lecture'; }, null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(800);
};
const lireCases = (pg) => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-sva] [data-svd-case]')].map((e) => [e.getAttribute('data-svd-case'),
  { v: e.getAttribute('data-sva-v'), etat: e.getAttribute('data-svd-etat'), btn: e.tagName === 'BUTTON', txt: (e.querySelector('.svd-case-val') || {}).textContent || '' }])));
const nListe = async (pg, k) => {
  await pg.locator(`[data-svd-case="${k}"]`).first().click();
  await pg.waitForSelector('[data-sva-liste-n]', { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(400);
  const n = await pg.evaluate(() => { const e = document.querySelector('[data-sva-liste-n]'); return e ? Number(e.getAttribute('data-sva-liste-n')) : null; });
  const lignes = await pg.evaluate(() => document.querySelectorAll('[data-sva-liste] [data-sva-ligne]').length);
  // (22 déc., reprise) La liste tient dans la feuille : texte à 8 px au moins des deux bords (la capture montrait « 60 € » coupé
  // à droite et « 7 gestes » collé à gauche à 390).
  const bords = await pg.evaluate(() => { const W = document.documentElement.clientWidth; let g = Infinity, d = -Infinity;
    for (const e of document.querySelectorAll('[data-sva-liste-n], [data-sva-liste] .svd-article-txt, [data-sva-liste] .svd-article-flux, [data-sva-liste] .svd-article-brut')) { if (!e.getClientRects().length) continue; const r = e.getBoundingClientRect(); g = Math.min(g, r.left); d = Math.max(d, r.right); }
    return { g: Math.round(g), d: Math.round(W - d) }; });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(450);
  return { n, lignes, bords };
};
const captureGroupe = async (pg, nom) => {
  if (!CAPT) return;
  fs.mkdirSync(CAPT, { recursive: true });
  const el = pg.locator('[data-sva]').first();
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  // (22 déc., reprise) À 1512, la capture d'ÉLÉMENT d'un bloc plus haut que l'écran, dans la colonne qui défile, redimensionne la
  // page : la capture montrait Statistiques et le toucher suivant n'aboutissait plus. À l'ordinateur : l'écran tel qu'il se voit.
  if ((pg.viewportSize() || {}).width >= 1024) await pg.screenshot({ path: path.join(CAPT, nom + '.png') });
  else await el.screenshot({ path: path.join(CAPT, nom + '.png') });
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const REP390 = '[data-arg-v4-stats]', REP1512 = '[data-svd-entree]';

    if (CAPT) {
      console.log('── Captures');
      for (const [T, sombre, dpr] of [[T390, true, 2], [T390, false, 2], [T1512, true, 1], [T1512, false, 1]]) {
        await essaie('capture ' + T.nom + (sombre ? ' sombre' : ' clair'), async () => {
          const { ctx, pg } = await page(b, T, { sombre, dpr });
          await publier(pg);
          await aller(pg, 'dashboard', T.nom === '390' ? REP390 : REP1512, 2500);
          await ouvrirGroupe(pg);
          await captureGroupe(pg, `sva-${T.nom}-${sombre ? 'sombre' : 'clair'}`);
          if (sombre) {
            await pg.locator('[data-svd-case="sva-r-vendues"]').first().click();
            await pg.waitForSelector('[data-sva-liste-n]', { timeout: 6000 }).catch(() => {});
            await pg.waitForTimeout(700);
            await pg.screenshot({ path: path.join(CAPT, `sva-${T.nom}-sombre-liste.png`) });
          }
          await ctx.close();
        });
      }
    }

    console.log('\n── A. 30 jours, deux comptes — 390 tactile, sombre');
    await essaie('A', async () => {
      const { ctx, pg, errs } = await page(b, T390, { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REP390, 2500);
      await ouvrirGroupe(pg);
      const c = await lireCases(pg);
      for (const [k, n] of Object.entries(ATT)) dit(c[k] && c[k].v === String(n), `${k} = ${n} (calculé depuis le jeu)`, c[k] && JSON.stringify(c[k]));
      dit(c['sva-f-argent'] && c['sva-f-argent'].v === String(ATT_ARGENT), `argent rapporté par les favoris = ${ATT_ARGENT / 100} €`, c['sva-f-argent'] && c['sva-f-argent'].v);
      dit(c['sva-r-fav'] && c['sva-r-fav'].v === '3' && /→/.test(c['sva-r-fav'].txt), 'favoris avant → après sur les 3 republications lues des deux côtés', c['sva-r-fav'] && JSON.stringify(c['sva-r-fav']));
      dit(c['sva-o-prix'] && c['sva-o-prix'].v === '' && /—/.test(c['sva-o-prix'].txt), 'prix obtenu sur 2 ventes ⇒ « — » (3 cas au moins)', c['sva-o-prix'] && JSON.stringify(c['sva-o-prix']));
      dit(c['sva-b-vendues'] && c['sva-b-vendues'].v === '1', 'baisses : 1 vendue sous 7 j');
      // Chaque nombre touché ouvre EXACTEMENT sa liste.
      for (const k of Object.keys(ATT)) {
        if (!c[k] || !c[k].btn) { dit(ATT[k] === 0, `${k} : se touche`, 'pas un bouton'); continue; }
        const r = await nListe(pg, k);
        dit(r.n === ATT[k] && r.lignes === ATT[k], `${k} : la liste ouverte a ${ATT[k]} lignes`, JSON.stringify(r));
        if (k === 'sva-r-vendues') dit(r.bords && r.bords.g >= 8 && r.bords.d >= 8, 'la liste tient dans la feuille (8 px des deux bords)', JSON.stringify(r.bords));
      }
      // 7 jours : 2 republications.
      await pg.locator('[data-sva-p="7"]').first().click(); await pg.waitForTimeout(700);
      const c7 = await lireCases(pg);
      dit(c7['sva-r-n'] && c7['sva-r-n'].v === '2', '7 j : 2 republications', c7['sva-r-n'] && c7['sva-r-n'].v);
      await pg.locator('[data-sva-p="30"]').first().click(); await pg.waitForTimeout(700);
      // Par compte : deux rangs ; le compte 322 choisi ⇒ sa seule republication.
      const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-svd-rangs="sva-comptes"] [data-svd-rang]')].map((e) => e.getAttribute('data-svd-rang')));
      dit(rangs.length === 2 && rangs.includes('Vinted|311') && rangs.includes('Vinted|322'), 'par compte : les deux comptes', JSON.stringify(rangs));
      await pg.locator('[data-svd-rangs="sva-comptes"] [data-svd-rang="Vinted|322"]').first().click(); await pg.waitForTimeout(700);
      const c322 = await lireCases(pg);
      const cpt = await pg.evaluate(() => (document.querySelector('[data-sva]') || {}).getAttribute && document.querySelector('[data-sva]').getAttribute('data-sva-compte'));
      dit(cpt === 'Vinted|322' && c322['sva-r-n'].v === '1' && c322['sva-r-vendues'].v === '1' && c322['sva-f-envoyes'].v === '0', 'un compte choisi : ses gestes seulement', JSON.stringify({ cpt, r: c322['sva-r-n'].v, f: c322['sva-f-envoyes'].v }));
      const nom = await pg.evaluate(() => { const e = document.querySelector('[data-svd-filtre="sva-compte"]'); return e ? e.textContent : ''; });
      dit(/kicks_du_sud/.test(nom), 'le compte se nomme par son pseudo (lu sur ses ventes)', nom);
      await pg.locator('[data-svd-rangs="sva-comptes"] [data-svd-rang="Vinted|322"]').first().click(); await pg.waitForTimeout(500);
      // La grammaire.
      const g = await pg.evaluate(() => {
        const r = document.querySelector('[data-sva]');
        const deb = [...r.querySelectorAll('.svd-carte, .svd-case')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('data-svd-case') || 'carte');
        const petits = [...r.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 20));
        // La cible au doigt : la boîte, agrandie par son ::after quand il la déborde (pastille du rail 7 · 30 · 90 j : 32 px peints,
        // 44 px touchés — décision du 14 déc., v4.css `.n-v4-ind-seg-c`). Un ::after absent ou dans la boîte n'ajoute rien.
        const cible = (e) => { const h = e.getBoundingClientRect().height, a = getComputedStyle(e, '::after');
          if (!a || a.content === 'none' || a.position !== 'absolute') return h;
          const t = parseFloat(a.top), bo = parseFloat(a.bottom); return h + Math.max(0, -(isNaN(t) ? 0 : t)) + Math.max(0, -(isNaN(bo) ? 0 : bo)); };
        const cibles = [...r.querySelectorAll('button')].filter((e) => e.getClientRects().length).map((e) => ({ h: cible(e), t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 18) })).filter((x) => x.h < 44);
        const sansNom = [...r.querySelectorAll('button')].filter((e) => !(e.getAttribute('aria-label') || e.textContent || '').trim()).length;
        const page = document.querySelector('[data-svd]'); const deborde = page.scrollWidth - page.clientWidth;
        const zero = [...r.querySelectorAll('[data-svd-case]')].filter((e) => e.getAttribute('data-svd-etat') === 'lu' && e.getAttribute('data-sva-v') === '' && !/—/.test((e.querySelector('.svd-case-val') || {}).textContent || '')).map((e) => e.getAttribute('data-svd-case'));
        return { deb, petits, cibles, sansNom, deborde, zero, paire: /\bpaires?\b/i.test(r.innerText), pleins: r.querySelectorAll('.sb-btn-plein').length };
      });
      dit(g.deb.length === 0 && g.deborde <= 0, 'rien ne déborde', JSON.stringify(g.deb) + ' · ' + g.deborde);
      dit(g.petits.length === 0, 'aucun texte sous 11 px', JSON.stringify(g.petits.slice(0, 5)));
      dit(g.cibles.length === 0, 'chaque bouton fait 44 px au moins', JSON.stringify(g.cibles.slice(0, 6)));
      dit(g.sansNom === 0, 'chaque bouton a un nom', g.sansNom);
      dit(g.zero.length === 0, 'une valeur absente s’écrit « — »', JSON.stringify(g.zero));
      dit(!g.paire && g.pleins === 0, 'jamais « paire », aucun bouton plein dans le groupe');
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });

    console.log('\n── P. Le journal de l’extension illisible (522) — 390');
    await essaie('P', async () => {
      const { ctx, pg, errs } = await page(b, T390, { sombre: false, journalKO: true });
      await publier(pg);
      await aller(pg, 'dashboard', REP390, 2500);
      await ouvrirGroupe(pg);
      const c = await lireCases(pg);
      dit(['sva-o-acceptees', 'sva-o-contres', 'sva-o-ventes'].every((k) => c[k] && c[k].v === '' && /—/.test(c[k].txt) && !c[k].btn), 'offres : « — », aucun nombre, rien à toucher', JSON.stringify(['sva-o-acceptees', 'sva-o-contres'].map((k) => c[k])));
      dit(c['sva-f-envoyes'] && c['sva-f-envoyes'].v === '5', 'favoris : toujours lus (une autre source)', c['sva-f-envoyes'] && c['sva-f-envoyes'].v);
      // Les republications : le journal de VRM seul (3) — la section le dit partielle.
      dit(c['sva-r-n'] && c['sva-r-n'].v === '3', 'republication : le journal de VRM seul (3), jamais 0', c['sva-r-n'] && c['sva-r-n'].v);
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });

    console.log('\n── O. Ordinateur 1512 : deux colonnes');
    await essaie('O', async () => {
      const { ctx, pg, errs } = await page(b, T1512, { sombre: true });
      await publier(pg);
      await aller(pg, 'dashboard', REP1512, 2500);
      await ouvrirGroupe(pg);
      const col = await pg.evaluate(() => { const g = document.querySelector('.sva-sections'); return g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0; });
      dit(col === 2, 'les sections sur deux colonnes', col);
      const c = await lireCases(pg);
      dit(c['sva-r-n'] && c['sva-r-n'].v === '11', 'les mêmes nombres à l’ordinateur', c['sva-r-n'] && c['sva-r-n'].v);
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 300));
      await ctx.close();
    });
  } finally {
    if (b) await b.close();
    srv.close();
    console.log(`\n${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  }
})();
