// Banc : « À RANGER » = EN LIGNE (VINTED, LEBONCOIN, EBAY, VESTIAIRE), FICHES À POSTER — RIEN D'AUTRE, ET « PAS SU » N'EST JAMAIS 0
// (19 déc. 2026, Julien : « améliore le Stock, avec tous les articles à ranger, pour que tout soit parfait, que ça prenne en compte
// que les articles qui sont en ligne, ou qui sont en fiche de préparation avant d'être postés »).
// Données INVENTÉES (dépôt public), vrai `dist/`, 390 tactile (sombre puis clair) et 1512.
//
// Base : un compte Vinted lu il y a 1 h ; 50 annonces au titre IDENTIQUE « Nike Dunk Low 42 » (N° 1 à 50), les N° 1 à 40 dans une
// case, 41 à 50 sans case ; 51, 52, 53 masquées par Vinted (`is_hidden`), sans case ; 54 en ligne mais VENDUE (preuve :
// `vrm_stock_vendus`) ; fiches préparées « En attente » : 60 et 61 ouvertes sans case, 62 retirée, 63 ouverte mais déjà rangée ;
// 70 « remise » à la main (`vrm_stock_garder`) et 71 revenue d'un retour (`vinted_nums_physiques.retours`), ni en ligne ni
// préparées ; B12 un N° d'archive qui n'est plus en ligne.
//   R1  390 : « À ranger » vaut 12 (10 en ligne + 2 fiches à poster) — jamais les masquées 51–53 (dites à part, DJ4), 70, 71,
//       54, 62, 63, B12 ni un rangé ;
//   R2  390 : deux groupes, leurs nombres (10 · 2), chacun UNE ligne courte (≤ 8 mots), « Pourquoi ? » replié ;
//       les 50 titres identiques : les articles listés sont EXACTEMENT les N° 41–50 (aucun rapprochement par le titre) ;
//   R3  390 : toucher l'article N°60 (fiche à poster) lance « Ranger » sur LUI (« 1 sur 12 ») : 1 toucher ;
//   R4  1512 : les mêmes groupes et la même liste, le bouton « Ranger 12 » dit le même nombre ;
//   R5  PAS SU : la lecture des annonces refusée (500) ⇒ « À ranger » « — » (`data-v4st-a-ranger="passu"`), jamais « 0 »,
//       ni « 2 » (remise + retour), et une ligne qui dit pourquoi ;
//   Q   aucune erreur, aucun défilement de côté, aucun N° changé.
// Rouge sur origin/main (retour et remise comptés, « 4 » quand rien n'est lu). `SHOT=dossier` : captures.
// Lancer : npm run build && node scripts/bancs/stock-a-ranger.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();
const TITRE = 'Nike Dunk Low 42';

const idDe = (n) => 9000 + Number(n);
const EN_LIGNE = Array.from({ length: 50 }, (_, k) => String(k + 1)).concat(['54']);
const MASQUEES = ['51', '52', '53'];
const RANGES = Array.from({ length: 40 }, (_, k) => String(k + 1));
const SLOTS = {}; RANGES.forEach((n, i) => { SLOTS[n] = { m: 'mA', i }; });
SLOTS['63'] = { m: 'mB', i: 0 };
const NUMEROS = {};
for (const n of [...EN_LIGNE, ...MASQUEES, '70', '71']) NUMEROS[String(idDe(n))] = { numero: n, title: TITRE, accountId: '111', numberedAt: iso(AUJ - 20 * J) };
NUMEROS['8812'] = { numero: 'B12', title: TITRE, accountId: '111', numberedAt: iso(AUJ - 90 * J) };
const neuve = (n, extra) => ({ id: 'fn' + n, numero: n, origine: 'en-attente', creeAt: iso(AUJ - 2 * J), titre: TITRE, ...extra });
const MAIN = {
  vinted_annonce_numeros: NUMEROS,
  vinted_used_numeros: [...Object.values(NUMEROS).map((x) => x.numero), '60', '61', '62', '63'],
  vrm_meubles: [{ id: 'mA', name: 'Étagère A', cols: 10, rows: 4, type: 'etagere' }, { id: 'mB', name: 'Étagère B', cols: 10, rows: 2, type: 'etagere' }],
  vrm_slots: SLOTS,
  vrm_fiches_neuves: { fn60: neuve('60'), fn61: neuve('61'), fn62: neuve('62', { retireeAt: iso(AUJ - J) }), fn63: neuve('63') },
  vrm_stock_vendus: { nums: ['54'], at: AUJ },
  vrm_stock_garder: { 70: true },
  vinted_nums_physiques: { retours: [{ numero: '71', titre: TITRE, date: iso(AUJ - 3 * J) }], retoursANumeroter: 0, at: AUJ },
  vrm_je_vends: { choix: 'sneakers' },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const item = (n, hidden) => ({ id: idDe(n), title: TITRE, is_closed: false, is_hidden: !!hidden, is_draft: false, price: { amount: '60.0', currency_code: 'EUR' }, photo: null, description: '' });
const ITEMS = [...EN_LIGNE.map((n) => item(n, false)), ...MASQUEES.map((n) => item(n, true))];
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: ITEMS.length, payload: { items: ITEMS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
];
// ── LES QUATRE SITES (19 déc., Julien : « est-ce que l'onglet stock où on range les affaires, ça marche aussi pour les annonces
// Le Bon Coin, eBay, Vestiaire Collective ? ») — une autre base, inventée elle aussi, même titre partout :
//   Vinted N°1–3 rangés, N°41 en ligne sans case, N°42 en ligne sur Vinted ET sur Leboncoin (référence VRM-42, même N°) ;
//   Leboncoin seul : N°80 (VRM-80) ; eBay seul : N°81 (SKU VRM-81) ; Vestiaire seul : N°82 (référence 82) ;
//   eBay N°83 (SKU VRM-83) encore affichée mais VENDUE (preuve de vente publiée, `vrm_stock_vendus`, par l'identité de la commande
//   eBay → SKU : règle `numerosVendusSites`, exécutée par audit-tout-compter-2) ; une annonce Leboncoin SANS N° au même titre.
//   R6  390 sombre : « À ranger » = au moins 5 (41, 42, 80, 81, 82), chaque ligne porte la marque de SES sites (42 : Vinted + Leboncoin,
//       UNE ligne), jamais 83 ; l'annonce Leboncoin sans N° est DITE à part (« 1 sans N° »), jamais rapprochée par le titre ;
//   R7  1512 : la même liste, les mêmes marques ;
//   R8  la lecture Leboncoin refusée (500) : « au moins 4 » (41, 42, 81, 82), jamais 0 ni « — », 80 n'est pas inventé.
// Mutation : retirer `lbc: lecture.lbc` de l'appel à `annoncesActuelles` (src/ecrans/Stock.jsx) ⇒ R6 rouge.
const NUM_S = {};
for (const n of ['1', '2', '3', '41', '42']) NUM_S[String(idDe(n))] = { numero: n, title: TITRE, accountId: '111', numberedAt: iso(AUJ - 20 * J) };
// eBay : le SKU `VRM-{n°}` ne vaut que porté par UNE fiche VRM (`numLigneEbay`) — 81 et 83 ont la leur (leur annonce Vinted est partie).
for (const n of ['81', '83']) NUM_S[String(idDe(n))] = { numero: n, title: TITRE, accountId: '111', numberedAt: iso(AUJ - 20 * J) };
const MAIN_S = {
  vinted_annonce_numeros: NUM_S,
  vinted_used_numeros: ['1', '2', '3', '41', '42', '80', '81', '82', '83'],
  vrm_meubles: [{ id: 'mA', name: 'Étagère A', cols: 10, rows: 4, type: 'etagere' }],
  vrm_slots: { 1: { m: 'mA', i: 0 }, 2: { m: 'mA', i: 1 }, 3: { m: 'mA', i: 2 } },
  vrm_stock_vendus: { nums: ['83'], at: AUJ },
  vrm_je_vends: { choix: 'sneakers' },
};
const ITEMS_S = ['1', '2', '3', '41', '42'].map((n) => item(n, false));
const LBC_S = {
  L42: { id: 'L42', subject: TITRE, customRef: 'VRM-42', status: 'active', seenAt: iso(AUJ - 3600e3), account: 'lbc1' },
  L80: { id: 'L80', subject: TITRE, customRef: 'VRM-80', status: 'active', seenAt: iso(AUJ - 3600e3), account: 'lbc1' },
  // Une de SES annonces (référence pro posée) mais sans N° lisible : « carton bleu » n'est pas une référence VRM ⇒ sans N°, dite à part.
  Lsans: { id: 'Lsans', subject: TITRE, customRef: 'carton bleu', status: 'active', seenAt: iso(AUJ - 3600e3), account: 'lbc1' },
};
const vcIt = (extra) => ({ titre: TITRE, statut: 'on_sale', vuAt: iso(AUJ - 3600e3), photo: null, prix: { valeur: 120, devise: 'EUR', cle: 'price' }, compte: 'vc_compte', ...extra });
const ROWS_S = [
  { id: 'main', data: MAIN_S },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 3600e3), nItems: ITEMS_S.length, payload: { items: ITEMS_S } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 3600e3), payload: { my_orders: [] } } },
  { id: 'lbc_listings', data: { items: LBC_S, lectures: { lbc1: { at: iso(AUJ - 1800e3), total: 3, n: 3 } } } },
  { id: 'lbc_ventes', data: { ventes: {} } },
  { id: 'ebay_listings', data: { items: [{ itemId: '501', sku: 'VRM-81', title: TITRE, photo: null }, { itemId: '502', sku: 'VRM-83', title: TITRE, photo: null }], capturedAt: iso(AUJ - 360e3), complet: true } },
  { id: 'vc_listings', data: { items: { vc82: vcIt({ ref: '82' }) }, liens: {}, capturedAt: iso(AUJ - 3600e3), complet: true, total: 1 } },
  { id: 'vc_ventes', data: { ventes: {} } },
];
const ATTENDU_S = { 41: 'vinted', 42: 'vinted,leboncoin', 80: 'leboncoin', 81: 'ebay', 82: 'vestiaire' };
const JEU_BASE = { main: MAIN, rows: ROWS };
const JEU_SITES = { main: MAIN_S, rows: ROWS_S };

const ATTENDU = { enligne: Array.from({ length: 10 }, (_, k) => String(41 + k)), aposter: ['60', '61'] };
const TOUS = [...ATTENDU.enligne, ...ATTENDU.aposter];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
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

async function rendre(b, port, { clair, tel = true, passu = false, jeu = JEU_BASE, panne = null }) {
  const LIGNES = jeu.rows;
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: 'fr-FR', colorScheme: clair ? 'light' : 'dark' });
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
    // PAS SU : toute lecture d'une capture (annonces, ventes) est refusée — la base répond 500.
    if (panne && panne.test(u)) return route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"panne"}' });
    if (passu && /harvest_/.test(u)) return route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"panne"}' });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m, clair }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    if (clair) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); else { localStorage.removeItem('vrm_apparence'); localStorage.removeItem('vinted_dark'); }
    localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: jeu.main, clair });
  await pg.goto(`http://localhost:${port}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  const attendre = tel ? '[data-v4st-vue="ensemble"] [data-v4st-a-ranger]:not([data-v4st-a-ranger=""])' : (passu ? '[data-stock-actuelles]:not([aria-busy])' : '[data-sr-lancer]');
  await pg.waitForSelector(attendre, { timeout: 45000 }).catch(() => {});
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {});
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}

const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const CLES_NUM = ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_num_doublons', 'vrm_fiches_neuves', 'vrm_slots'];
const lireGroupes = (pg) => pg.evaluate(() => {
  const g = {}; document.querySelectorAll('[data-ar-groupe]').forEach((e) => { g[e.getAttribute('data-ar-groupe')] = Number(e.getAttribute('data-ar-groupe-n')); });
  const lignes = [...document.querySelectorAll('[data-ar-ligne]')].map((e) => e.getAttribute('data-ar-ligne'));
  const phrases = [...document.querySelectorAll('.v4st-ar-ligne, [data-ar-groupe] .sm-ar-sous')].map((e) => e.textContent.trim()).filter(Boolean);
  const pq = document.querySelector('[data-ar-pourquoi]');
  return { g, lignes, phrases, pourquoi: !!pq, ouvert: pq ? pq.open : null };
});

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const SHOT = process.env.SHOT || '';
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  try {
    for (const clair of [false, true]) {
      const T = `390 ${clair ? 'clair' : 'sombre'}`;
      const r = await rendre(b, port, { clair }); const pg = r.pg;
      const nums0 = {}; for (const c of CLES_NUM) nums0[c] = JSON.stringify(await ls(pg, c));
      const n = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger]'); return e ? e.getAttribute('data-v4st-a-ranger') : null; });
      dit(n === '12', `${T} : R1 — « À ranger » = 12 (10 en ligne + 2 fiches à poster), ni masquée, ni remise, ni retour, ni vendue`, `lu : ${n}`);
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, `390-${clair ? 'clair' : 'sombre'}.png`) }).catch(() => {});
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, `390-${clair ? 'clair' : 'sombre'}-page.png`), fullPage: true }).catch(() => {});
      // déplier chaque groupe pour lire toute la liste
      for (const g of ['enligne', 'aposter']) await pg.locator(`[data-ar-plus="${g}"] button`).first().tap({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const G = await lireGroupes(pg);
      const courtes = G.phrases.length === 2 && G.phrases.every((p) => p.split(/\s+/).length <= 8);
      dit(G.g.enligne === 10 && G.g.aposter === 2 && !G.g.masquee && courtes && G.pourquoi && G.ouvert === false,
        `${T} : R2 — deux groupes 10 · 2, une ligne courte chacun, « Pourquoi ? » replié`, JSON.stringify({ g: G.g, phrases: G.phrases, pq: G.pourquoi, ouvert: G.ouvert }));
      dit(JSON.stringify([...G.lignes].sort()) === JSON.stringify([...TOUS].sort()), `${T} : R2 — 50 titres identiques : la liste est EXACTEMENT 41–50, 60, 61 (par identité, jamais par le titre)`, JSON.stringify(G.lignes));
      await pg.locator('[data-ar-ligne="60"] button').first().tap({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-v4st-ranger]', { timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const r3 = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-ranger]'); const h = document.querySelector('[data-v4st-centre] .n-v3-titre'); return e && { cle: e.getAttribute('data-v4st-ranger'), centre: h ? h.textContent.trim() : null }; });
      dit(r3 && r3.cle === '60' && r3.centre === '1 sur 12', `${T} : R3 — toucher N°60 (fiche à poster) ⇒ « Ranger » sur LUI, « 1 sur 12 »`, JSON.stringify(r3));
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, `390-${clair ? 'clair' : 'sombre'}-ranger.png`) }).catch(() => {});
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      const numsF = {}; for (const c of CLES_NUM) numsF[c] = JSON.stringify(await ls(pg, c));
      dit(!r.errs.length && q.sw <= q.iw && CLES_NUM.every((c) => numsF[c] === nums0[c]), `${T} : Q — aucune erreur, aucun défilement de côté, aucun N° ni case changé`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q, change: CLES_NUM.filter((c) => numsF[c] !== nums0[c]) }));
      await r.ctx.close();
    }
    // R4 — 1512
    for (const clair of [true, false]) {
      const T = `1512 ${clair ? 'clair' : 'sombre'}`;
      const r = await rendre(b, port, { clair, tel: false }); const pg = r.pg;
      const bouton = await pg.evaluate(() => { const e = document.querySelector('[data-sr-lancer]'); return e ? e.getAttribute('data-sr-lancer') : null; });
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, `1512-${clair ? 'clair' : 'sombre'}.png`) }).catch(() => {});
      await pg.locator('[data-sm-a-ranger-tous] , [data-sm-a-ranger-tous] button').first().click({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(400);
      const G = await lireGroupes(pg);
      dit(bouton === '12' && G.g.enligne === 10 && !G.g.masquee && G.g.aposter === 2 && JSON.stringify([...new Set(G.lignes)].sort()) === JSON.stringify([...TOUS].sort()),
        `${T} : R4 — « Ranger 12 », les mêmes trois groupes et la même liste`, JSON.stringify({ bouton, g: G.g, lignes: [...new Set(G.lignes)] }));
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(!r.errs.length && q.sw <= q.iw, `${T} : Q — aucune erreur, aucun défilement de côté`, JSON.stringify({ errs: r.errs.slice(0, 2), ...q }));
      await r.ctx.close();
    }
    // R5 — pas su
    {
      const r = await rendre(b, port, { clair: false, passu: true }); const pg = r.pg;
      const v = await pg.evaluate(() => { const e = document.querySelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger]'); const c = e && e.closest('[data-v4-case]') || e;
        return { attr: e ? e.getAttribute('data-v4st-a-ranger') : null, valeur: c ? ((c.querySelector('.n-v4-case-v') || {}).textContent || '').trim() : null, raison: !!document.querySelector('[data-ar-passu]') }; });
      dit(v.attr === 'passu' && v.valeur === '—' && v.raison, `390 sombre : R5 — annonces pas lues ⇒ « À ranger » « — » et sa raison, jamais 0 (ni remise ni retour comptés)`, JSON.stringify(v));
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, '390-sombre-passu.png') }).catch(() => {});
      await r.ctx.close();
    }
    // R6–R8 — les quatre sites
    const lireSites = (pg) => pg.evaluate(() => {
      const ent = document.querySelector('[data-v4st-vue="ensemble"] [data-v4st-a-ranger]'); const c = ent && (ent.closest('[data-v4-case]') || ent);
      const lignes = {}; document.querySelectorAll('[data-ar-ligne]').forEach((e) => { const k = e.getAttribute('data-ar-ligne'); const logos = [...e.querySelectorAll('[data-site]')].map((x) => x.getAttribute('data-site')); lignes[k] = { sites: e.getAttribute('data-ar-sites') || '', logos: logos.join(','), n: (lignes[k] ? lignes[k].n : 0) + 1 }; });
      const ap = document.querySelector('[data-ar-apart]');
      return { attr: ent ? ent.getAttribute('data-v4st-a-ranger') : null, valeur: c ? ((c.querySelector('.n-v4-case-v') || {}).textContent || '').trim() : null, lignes,
        apart: ap ? { sansnum: ap.getAttribute('data-ar-apart-sansnum'), texte: ap.textContent.trim() } : null, lancer: (document.querySelector('[data-sr-lancer]') || { getAttribute: () => null }).getAttribute('data-sr-lancer') };
    });
    const memeListe = (L, att) => JSON.stringify(Object.keys(L).sort()) === JSON.stringify(Object.keys(att).sort()) && Object.keys(att).every((k) => L[k].sites === att[k] && L[k].logos === att[k] && L[k].n === 1);
    {
      const r = await rendre(b, port, { clair: false, jeu: JEU_SITES }); const pg = r.pg;
      await pg.waitForFunction(() => document.querySelectorAll('[data-ar-ligne]').length >= 5, null, { timeout: 15000 }).catch(() => {});
      for (const g of ['enligne', 'aposter']) await pg.locator(`[data-ar-plus="${g}"] button`).first().tap({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const v = await lireSites(pg);
      dit(v.attr === '5' && v.valeur === '5+' && memeListe(v.lignes, ATTENDU_S) && !v.lignes['83'],
        '390 sombre : R6 — Leboncoin seul (80), eBay seul (81), Vestiaire seul (82) à ranger avec LEUR marque ; 42 sur Vinted ET Leboncoin = UNE ligne, deux marques ; 83 vendue sur eBay absente ; « 5+ » (au moins 5)', JSON.stringify(v));
      dit(!!v.apart && v.apart.sansnum === '1' && !v.lignes['Lsans'], '390 sombre : R6 — l\'annonce Leboncoin sans N° est dite à part (« 1 sans N° »), jamais rapprochée par son titre', JSON.stringify(v.apart));
      if (SHOT) { await pg.evaluate(() => { const e = document.querySelector('[data-ar]'); if (e) { e.scrollIntoView({ block: 'start' }); const sc = document.scrollingElement; if (sc) sc.scrollTop -= 330; e.closest('[class*="scroll"], main') && e.closest('[class*="scroll"], main').scrollBy(0, -330); } }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOT, '390-sombre-sites.png') }).catch(() => {}); }
      const q = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(!r.errs.length && q.sw <= q.iw, '390 sombre sites : Q — aucune erreur, aucun défilement de côté', JSON.stringify({ errs: r.errs.slice(0, 2), ...q }));
      await r.ctx.close();
    }
    {
      const r = await rendre(b, port, { clair: true, tel: false, jeu: JEU_SITES }); const pg = r.pg;
      await pg.waitForFunction(() => document.querySelectorAll('[data-ar-ligne]').length >= 5, null, { timeout: 15000 }).catch(() => {});
      const v = await lireSites(pg);
      dit(v.lancer === '5' && memeListe(v.lignes, ATTENDU_S) && !!v.apart && v.apart.sansnum === '1', '1512 clair : R7 — « Ranger 5 », la même liste, les mêmes marques, « 1 sans N° » à part', JSON.stringify(v));
      if (SHOT) await pg.screenshot({ path: path.join(SHOT, '1512-clair-sites.png') }).catch(() => {});
      await r.ctx.close();
    }
    {
      const r = await rendre(b, port, { clair: false, jeu: JEU_SITES, panne: /lbc_listings/ }); const pg = r.pg;
      await pg.waitForFunction(() => document.querySelectorAll('[data-ar-ligne]').length >= 4, null, { timeout: 15000 }).catch(() => {});
      await pg.locator('[data-ar-plus="enligne"] button').first().tap({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const v = await lireSites(pg);
      const att = { 41: 'vinted', 42: 'vinted', 81: 'ebay', 82: 'vestiaire' };
      dit(v.attr === '4' && v.valeur === '4+' && memeListe(v.lignes, att), '390 sombre : R8 — lecture Leboncoin refusée ⇒ « 4+ » (au moins 4), jamais 0 ni « — », 80 pas inventé', JSON.stringify(v));
      await r.ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nstock-a-ranger : tout est vert');
  process.exit(ko ? 1 : 0);
})();
