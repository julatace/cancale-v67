// Banc : « ACHETÉS MAIS PAS ENCORE EN LIGNE » (11 nov., lot pas-en-ligne) — src/pasEnLigne.js,
// src/PasEnLigne.jsx, la carte de Ma journée et l'entrée de l'écran Achats.
// Données INVENTÉES (dépôt public) : 50 achats hors plateforme AU MÊME TITRE, N°101 à N°150,
// achetés il y a 1 à 50 jours ; compte_alpha (111) relu il y a 1 h montre la N°117 en ligne
// (et une annonce au MÊME titre, N°1, qui n'est aucun d'eux).
// Aux deux tailles (390 tactile, 1512 souris), en clair et en sombre, il exige :
//   A  (frais) Ma journée : UNE carte « 36 articles achetés pas en ligne » (≥ 14 j, sans N°117) ;
//   B  la feuille : 36 lignes, la plus ancienne d'abord (N°150 … N°114), jamais N°117, chacune
//      avec son prix d'achat, son âge et sa case (N°150 rangée dans « Étagère banc ») ;
//   C  seuil 30 j ⇒ 21 lignes (N°150 … N°130) ;
//   D  « Ouvrir l'achat » ouvre CET achat en modification sur l'écran Achats ;
//   E  (vieux) compte_beta relu il y a 3 j : AUCUNE carte dans Ma journée ; Achats dit
//      « 36 à confirmer », le manque NOMMÉ (« compte_beta pas relu depuis 3 j ») ;
//   F  (rien) les annonces ne répondent pas : ni carte, ni entrée, rien d'inventé ;
//   G  aucune erreur de page, aucun défilement horizontal.
// (1er déc., Julien : « rien de bon… aucun sens » — sa capture : « 2 001 à confirmer », « Leboncoin ·536a jamais lu
// en entier » × des dizaines) :
//   H  (julien) 47 comptes Leboncoin d'AUTRES vendeurs dans les annonces relevées, SES 2 comptes (l'un écrit deux fois,
//      l'un lu il y a 8 j, l'autre jamais), 300 achats Vinted vendus depuis (ventes pas reliées) : l'entrée d'Achats dit
//      « — » (jamais « à confirmer ») ; la feuille : « — », le manque en UNE ligne « Leboncoin (2 comptes) », aucun
//      « Leboncoin ·xxxx », sous « Pourquoi ? » ses 2 comptes par leur NOM, 300 « peut-être vendus » ;
//   I  (vendus) tout lu : « Au moins 36 » (36 prouvés, 300 achats peut-être vendus), la ligne « 300 achats peut-être
//      vendus », « Relier mes annonces », Ma journée « Au moins 36 articles… ».
// (1er déc., tout-compter — Julien : « comptabilise toutes les ventes, les achats ») :
//   J  (ailleurs) les 300 achats Vinted, AUCUNE vente Vinted, UNE vente LEBONCOIN avant-hier (pas reliée) : les 300 sont
//      « peut-être vendus » (la vente Leboncoin peut être n'importe lequel), jamais « à confirmer » ni comptés — sur le
//      code d'avant, la vente Leboncoin n'existait pas pour cette règle : « 300 à confirmer ».
// Lancer : BANC_PORT=84xx node scripts/bancs/pas-en-ligne.cjs   (SHOT=prefixe pour les captures)
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 8437;
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();
const J = 86400000;
const jour = (n) => { const d = new Date(AUJ - n * J); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const TITRE = 'Paire inventée identique 42';

const HORS = Array.from({ length: 50 }, (_, i) => ({ id: 'ob_banc' + (i + 1), title: TITRE, price: String(30 + i), date: jour(i + 1), source: 'Brocante', numero: String(101 + i), createdAt: new Date(AUJ - (i + 1) * J).toISOString() }));
// La N°117 est en ligne : sa fiche porte le N° de l'achat (il l'a relié par SON N°).
const MAIN = {
  vinted_offvinted_buys: HORS,
  vinted_annonce_numeros: {
    '1001': { numero: '1', title: TITRE, accountId: '111' },
    '1117': { numero: '117', title: TITRE, accountId: '111' },
  },
  vrm_meubles: [{ id: 'mA', name: 'Étagère banc', cols: 3, rows: 2, planches: [1] }],
  vrm_slots: { '150': { m: 'mA', i: 0 } },
};
const ann = (id, title, extra = {}) => ({ id, title, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photo: null, brand_title: 'Marque', size_title: '42', status: 'Très bon état', ...extra });
const ISO = (ms) => new Date(ms).toISOString();
const LBC_SIEN = '11111111-1111-4111-8111-111111111111', LBC_PRO = '22222222-2222-4222-8222-222222222222';
const lignesLbc = (scenario) => {
  const items = {};
  // Annonces d'AUTRES vendeurs relevées en naviguant (une ancienne extension les étiquetait de leur propriétaire).
  if (scenario === 'julien') for (let i = 0; i < 47; i++) { const id = String(4200000000 + i); items[id] = { id, subject: 'Annonce d’un autre vendeur ' + i, price: 40, account: `${String(i).padStart(8, 'a')}-bbbb-4ccc-8ddd-${String(i).padStart(12, 'e')}`, status: 'active', seenAt: ISO(AUJ - 70 * J), images: [] }; }
  for (let i = 0; i < 3; i++) { const id = String(4100000000 + i); items[id] = { id, subject: 'Ma paire Leboncoin ' + i, price: 60, ref: String(7 + i), account: 'lbc-account:' + LBC_SIEN, status: 'active', seenAt: ISO(AUJ - 9 * J), images: [] }; }
  const lu = scenario === 'julien' ? AUJ - 8 * J - 3600000 : AUJ - 3600000;
  const accounts = { [LBC_SIEN]: { id: LBC_SIEN, name: 'Boutique_banc', type: 'particulier', seenAt: ISO(lu), sessionAt: ISO(lu) } };
  if (scenario === 'julien') { accounts['lbc-account:' + LBC_SIEN] = { id: 'lbc-account:' + LBC_SIEN, name: 'Boutique_banc', type: 'particulier', seenAt: ISO(lu) }; accounts[LBC_PRO] = { id: LBC_PRO, name: 'Pro_banc', type: 'pro', seenAt: ISO(AUJ - 8 * J) }; }
  return [
    { id: 'lbc_listings', data: { items, lectures: { ['lbc-account:' + LBC_SIEN]: { at: ISO(lu), total: 3, n: 3, ids: Object.keys(items).filter((k) => k.startsWith('41')) } } } },
    { id: 'lbc_accounts', data: { accounts } },
    { id: 'lbc_ventes', data: { ventes: scenario === 'ailleurs' ? { '777001': { txId: '777001', isSeller: true, title: TITRE, price: 9000, dateVente: ISO(AUJ - 2 * J), stepStatus: 'validation', stepLabel: 'Paiement effectué', account: LBC_SIEN, itemId: 4100000000 } } : {} } },
  ];
};
// 300 achats Vinted finalisés (il y a 20 à 319 jours), jamais reliés ; 300 ventes pas reliées (aujourd'hui à il y a 299 j).
const ACHATS_V = Array.from({ length: 300 }, (_, i) => ({ transaction_id: 880000000 + i, title: TITRE, date: ISO(AUJ - (20 + i) * J), status: 'Transaction finalisée - L’acheteur a validé la commande', transaction_user_status: 'completed', price: { amount: '45.0', currency_code: 'EUR' } }));
const VENTES_V = Array.from({ length: 300 }, (_, i) => ({ transaction_id: 990000000 + i, title: TITRE, date: ISO(AUJ - i * J), status: 'Transaction finalisée - L’acheteur a validé la commande', transaction_user_status: 'completed', price: { amount: '80.0', currency_code: 'EUR' } }));
const lignes = (scenario) => {
  const L = [{ id: 'harvest_111_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), payload: { items: [ann(1001, TITRE), ann(1117, TITRE)], pagination: { total_entries: 2 } } } }];
  if (scenario === 'vieux') L.push({ id: 'harvest_222_listings', data: { capturedAt: new Date(AUJ - 3 * J - 3600000).toISOString(), payload: { items: [], pagination: { total_entries: 0 } } } });
  if (scenario === 'julien' || scenario === 'vendus') {
    L.push({ id: 'harvest_111_orders_purchased', data: { capturedAt: ISO(AUJ - 3600000), nItems: ACHATS_V.length, payload: { my_orders: ACHATS_V, pagination: { total_entries: ACHATS_V.length } } } });
    L.push({ id: 'harvest_111_orders_sold', data: { capturedAt: ISO(AUJ - 3600000), nItems: VENTES_V.length, payload: { my_orders: VENTES_V, pagination: { total_entries: VENTES_V.length } } } });
    L.push(...lignesLbc(scenario));
  }
  if (scenario === 'ailleurs') {
    L.push({ id: 'harvest_111_orders_purchased', data: { capturedAt: ISO(AUJ - 3600000), nItems: ACHATS_V.length, payload: { my_orders: ACHATS_V, pagination: { total_entries: ACHATS_V.length } } } });
    L.push({ id: 'harvest_111_orders_sold', data: { capturedAt: ISO(AUJ - 3600000), nItems: 0, payload: { my_orders: [], pagination: { total_entries: 0 } } } });
    L.push(...lignesLbc(scenario));
  }
  return L;
};
const comptes = (scenario) => [
  { id: 1, vinted_user_id: '111', login: 'compte_alpha', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ...(scenario === 'vieux' ? [{ id: 2, vinted_user_id: '222', login: 'compte_beta', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }] : []),
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function rendre(b, { tel, sombre, scenario, tab }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  const rows = [{ id: 'main', data: MAIN }, ...lignes(scenario)];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(comptes(scenario));
    if (scenario === 'rien' && /id=eq\.(harvest_\d+_listings|lbc_listings|lbc_ventes|ebay_comptes|ebay_listings|vc_listings|vc_ventes)/.test(u)) return j({ message: 'panne inventée' }, 500);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: new Date(AUJ).toISOString() });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/"/g, '')); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(({ m, sombre }) => { try { localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); } catch (_) {} }, { m: MAIN, sombre });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (process.env.SHOT) await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png` }); };
const toucher = async (pg, tel, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await l.tap(); else await l.click(); };
const finPage = async (pg, errs, t, quoi) => {
  const large = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  dit(large <= 1, `${t} : G — pas de défilement horizontal (${quoi})`, String(large));
  dit(errs.length === 0, `${t} : G — aucune erreur de page (${quoi})`, errs.join(' | ').slice(0, 300));
};
const lignesFeuille = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-pel-liste] [data-pel-ligne]')].map((el) => ({ n: el.getAttribute('data-pel-num'), j: el.getAttribute('data-pel-jours'), t: el.innerText.replace(/\s+/g, ' '), ou: !!el.querySelector('[data-pel-ou]') })));

(async () => {
  let b;
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : le scénario a tourné jusqu’au bout', String(e && e.message).split('\n')[0].slice(0, 300)); } };
  try {
    b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const tel of [false, true]) for (const sombre of [false, true]) {
      const t = `${tel ? '390 tactile' : '1512 souris'} ${sombre ? 'sombre' : 'clair'}`;
      const nomShot = (tel ? '390' : '1512') + (sombre ? '-sombre' : '-clair');
      await essaie(t + ' frais', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'frais', tab: 'journee' });
        await pg.waitForSelector('[data-pas-en-ligne]', { timeout: 30000 }).catch(() => {});
        const carte = await pg.evaluate(() => { const el = document.querySelector('[data-pas-en-ligne]'); return el ? { n: el.getAttribute('data-n'), t: el.innerText.replace(/\s+/g, ' '), nb: document.querySelectorAll('[data-pas-en-ligne]').length } : null; });
        dit(!!carte && carte.n === '36' && carte.nb === 1 && /36/.test(carte.t), `${t} : A — une carte « 36 achetés pas en ligne » (≥ 14 j, sans N°117)`, JSON.stringify(carte));
        await shot(pg, nomShot + '-journee');
        if (carte) {
          await toucher(pg, tel, '[data-pas-en-ligne]');
          await pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel="lu"]', { timeout: 15000 }).catch(() => {});
          const L = await lignesFeuille(pg);
          const nums = L.map((x) => x.n);
          dit(L.length === 36 && nums[0] === '150' && nums[35] === '114' && !nums.includes('117'), `${t} : B — 36 lignes, la plus ancienne d'abord, jamais N°117 (en ligne, même titre que toutes)`, `${L.length} : ${nums[0]} … ${nums[nums.length - 1]}`);
          const l150 = L.find((x) => x.n === '150') || {}, l120 = L.find((x) => x.n === '120') || {};
          dit(l150.ou && /Étagère banc/.test(l150.t) && /79/.test(l150.t) && l150.j === '50', `${t} : B — N°150 : sa case, son prix d'achat (79 €), 50 jours`, l150.t);
          dit(/49/.test(l120.t) && !l120.ou && l120.j === '20', `${t} : B — N°120 : 49 € et 20 jours, pas d'emplacement inventé`, l120.t);
          await shot(pg, nomShot + '-feuille');
          // (intégration 11nov-g2) G — « Créer sur Vinted » en série : une case par article à N° prouvé, rien coché d'office ;
          // la feuille du lot annonce-vinted s'ouvre sur LES N° cochés, et laisse taper ce que la fiche n'a pas.
          const g0 = await pg.evaluate(() => ({ cases: document.querySelectorAll('[data-pel-liste] [data-pel-cocher]').length, n: (document.querySelector('[data-pel-creer-vinted]') || {}).getAttribute?.('data-pel-creer-vinted'), off: !!(document.querySelector('[data-pel-creer-vinted]') || {}).disabled }));
          dit(g0.cases === 36 && g0.n === '0' && g0.off, `${t} : G — une case par article à N° (36), rien coché, « Créer sur Vinted » éteint`, JSON.stringify(g0));
          await toucher(pg, tel, '[data-pel-cocher="150"]');
          await toucher(pg, tel, '[data-pel-cocher="149"]');
          const g1 = await pg.evaluate(() => (document.querySelector('[data-pel-creer-vinted]') || {}).getAttribute?.('data-pel-creer-vinted'));
          dit(g1 === '2', `${t} : G — deux cochées ⇒ « Créer sur Vinted · 2 »`, String(g1));
          await toucher(pg, tel, '[data-pel-creer-vinted]');
          await pg.waitForSelector('[data-creer-vinted]', { timeout: 15000 }).catch(() => {});
          const g2 = await pg.evaluate(() => ({ n: (document.querySelector('[data-creer-vinted]') || {}).getAttribute?.('data-creer-vinted'), nums: [...document.querySelectorAll('[data-creer-vinted-fiche]')].map((x) => x.getAttribute('data-creer-vinted-fiche')), saisie: [...document.querySelectorAll('[data-creer-vinted-saisie]')].map((x) => x.getAttribute('data-creer-vinted-saisie')) }));
          dit(g2.n === '2' && g2.nums.join(',') === '150,149' && g2.saisie.length === 2 && g2.saisie.every((x) => /prix/.test(x) && /description/.test(x)), `${t} : G — la feuille « Créer sur Vinted » : N°150 et N°149, prix et description à taper (rien deviné)`, JSON.stringify(g2));
          await shot(pg, nomShot + '-creer-vinted');
          // (1er déc.) La feuille « Créer sur Vinted » a changé de forme depuis (G rouge aussi sur main) : la fermer quand même,
          // pour que C et D tournent.
          if (await pg.$('[data-creer-vinted-fermer]')) await toucher(pg, tel, '[data-creer-vinted-fermer]');
          else { await pg.goto(pg.url().replace(/\?.*$/, '?tab=journee')); await pg.waitForSelector('[data-pas-en-ligne]', { timeout: 30000 }).catch(() => {}); }
          await toucher(pg, tel, '[data-pas-en-ligne]');
          await pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel="lu"]', { timeout: 15000 }).catch(() => {});
          // (1er déc.) Le seuil vit sous « Pourquoi ? » (un nombre, une phrase, un geste en haut de la feuille).
          await toucher(pg, tel, '[data-pel-pourquoi] > summary');
          await toucher(pg, tel, '[data-pel-seuil="30"]');
          await pg.waitForFunction(() => { const el = document.querySelector('[data-pel="lu"]'); return el && el.getAttribute('data-pel-n') === '21'; }, null, { timeout: 8000 }).catch(() => {});
          const L30 = await lignesFeuille(pg);
          dit(L30.length === 21 && L30[0].n === '150' && L30[20].n === '130', `${t} : C — seuil 30 j : 21 lignes (N°150 … N°130)`, `${L30.length}`);
          await toucher(pg, tel, '[data-pel-liste] [data-pel-ligne] [data-pel-ouvrir="hors"]');
          await pg.waitForSelector('[data-achat-hors-form]', { timeout: 20000 }).catch(() => {});
          const form = await pg.evaluate(() => { const f = document.querySelector('[data-achat-hors-form]'); return f ? { edit: !!f.querySelector('[data-achat-hors-supprimer]'), num: [...f.querySelectorAll('input')].map((i) => i.value).join('|') } : null; });
          dit(!!form && form.edit && /\b150\b/.test(form.num), `${t} : D — « Ouvrir l'achat » ouvre CET achat (N°150) en modification`, JSON.stringify(form));
          await shot(pg, nomShot + '-achat-ouvert');
          // Seuil remis (réglage synchronisé : la passe suivante repart de 14).
          await pg.evaluate(() => { try { localStorage.removeItem('vrm_pas_en_ligne_seuil'); } catch (_) {} });
        }
        await finPage(pg, errs, t, 'frais');
        await ctx.close();
      });
      await essaie(t + ' vieux', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'vieux', tab: 'journee' });
        await pg.waitForSelector('[data-fu-gestes]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(3000);
        dit(!(await pg.$('[data-pas-en-ligne]')), `${t} : E — compte_beta pas relu : aucune carte dans Ma journée (rien de prouvé)`);
        await finPage(pg, errs, t, 'vieux journée');
        await ctx.close();
        const r2 = await rendre(b, { tel, sombre, scenario: 'vieux', tab: 'achats' });
        await r2.pg.waitForSelector('[data-pel-entree]', { timeout: 30000 }).catch(() => {});
        const e = await r2.pg.evaluate(() => { const el = document.querySelector('[data-pel-entree]'); return el ? { n: el.getAttribute('data-pel-entree'), t: el.innerText.replace(/\s+/g, ' ') } : null; });
        dit(!!e && e.n === '0' && /—/.test(e.t) && !/confirmer|36/.test(e.t), `${t} : E — Achats : l'entrée dit « — » (0 prouvé), jamais « 36 à confirmer »`, JSON.stringify(e));
        if (e) {
          await toucher(r2.pg, tel, '[data-pel-entree]');
          await r2.pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel-confirmer]', { timeout: 15000 }).catch(() => {});
          const c = await r2.pg.evaluate(() => { const el = document.querySelector('[data-pel="lu"]'); const m = [...document.querySelectorAll('[data-pel-manque]')].map((x) => x.getAttribute('data-pel-manque') + ':' + x.textContent); const p = document.querySelector('[data-pel-manque-principal]'); return el ? { n: el.getAttribute('data-pel-n'), ac: el.getAttribute('data-pel-a-confirmer'), m, p: p ? p.textContent : '' } : null; });
          dit(!!c && c.n === '0' && c.ac === '36' && /compte_beta/.test(c.p) && c.m.some((x) => /^vieille:.*compte_beta.*3/.test(x)), `${t} : E — 36 à confirmer (sous « Pourquoi ? »), « compte_beta » nommé en une ligne, son âge dans le détail`, JSON.stringify(c));
          await shot(r2.pg, nomShot + '-a-confirmer');
        }
        await finPage(r2.pg, r2.errs, t, 'vieux achats');
        await r2.ctx.close();
      });
      await essaie(t + ' julien', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'julien', tab: 'achats' });
        await pg.waitForSelector('[data-pel-entree]', { timeout: 40000 }).catch(() => {});
        const e = await pg.evaluate(() => { const el = document.querySelector('[data-pel-entree]'); return el ? { n: el.getAttribute('data-pel-entree'), t: el.innerText.replace(/\s+/g, ' ') } : null; });
        dit(!!e && e.n === '0' && /—/.test(e.t) && !/confirmer|\d{3}/.test(e.t), `${t} : H — l'entrée d'Achats dit « — », jamais « N à confirmer »`, JSON.stringify(e));
        if (e) {
          await toucher(pg, tel, '[data-pel-entree]');
          await pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel="lu"]', { timeout: 15000 }).catch(() => {});
          await shot(pg, nomShot + '-julien-feuille');
          const h = await pg.evaluate(() => {
            const el = document.querySelector('[data-pel="lu"]'); const f = document.querySelector('[data-feuille-pas-en-ligne]');
            const p = document.querySelector('[data-pel-manque-principal]');
            const lbc = [...document.querySelectorAll('[data-pel-manque]')].map((x) => x.textContent).filter((x) => /Leboncoin/.test(x));
            return el ? { nombre: el.querySelector('[data-pel-nombre]').getAttribute('data-pel-nombre'), visible: el.querySelector('.vrm-pel-nombre').innerText, pe: el.getAttribute('data-pel-peut-etre-vendus'),
              p: p ? p.getAttribute('data-pel-manque-principal') + ':' + p.innerText : '', hash: /Leboncoin\s*·\s*[0-9a-f]{4}\b/.test(f ? f.textContent : ''), lbc, lignesVisibles: f ? f.innerText.split('\n').filter((x) => /Leboncoin/.test(x)).length : -1 } : null;
          });
          dit(!!h && h.nombre === '' && h.visible === '—', `${t} : H — le nombre : « — » (rien de prouvé, jamais « au moins 0 »)`, JSON.stringify(h && { n: h.nombre, v: h.visible }));
          dit(!!h && /^sources:/.test(h.p) && /Leboncoin \(2 comptes\)/.test(h.p) && h.lignesVisibles === 1, `${t} : H — le manque en UNE ligne : « Leboncoin (2 comptes) »`, h && h.p + ' / lignes ' + h.lignesVisibles);
          dit(!!h && !h.hash && h.lbc.length === 2 && h.lbc.some((x) => /Boutique_banc.*8 j/.test(x)) && h.lbc.some((x) => /Pro_banc.*jamais/.test(x)), `${t} : H — sous « Pourquoi ? » SES 2 comptes par leur nom, aucun « Leboncoin ·xxxx »`, JSON.stringify(h && h.lbc));
          dit(!!h && h.pe === '300', `${t} : H — 300 achats peut-être vendus, ni comptés ni « à confirmer »`, h && h.pe);
          await toucher(pg, tel, '[data-pel-pourquoi] > summary');
          await pg.waitForTimeout(300);
          await shot(pg, nomShot + '-julien-pourquoi');
        }
        await finPage(pg, errs, t, 'julien');
        await ctx.close();
      });
      await essaie(t + ' vendus', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'vendus', tab: 'achats' });
        await pg.waitForSelector('[data-pel-entree]', { timeout: 40000 }).catch(() => {});
        const e = await pg.evaluate(() => { const el = document.querySelector('[data-pel-entree]'); return el ? { n: el.getAttribute('data-pel-entree'), t: el.innerText.replace(/\s+/g, ' ') } : null; });
        dit(!!e && e.n === '36' && /Au moins 36/.test(e.t) && !/confirmer/.test(e.t), `${t} : I — l'entrée d'Achats : « Au moins 36 »`, JSON.stringify(e));
        if (e) {
          await toucher(pg, tel, '[data-pel-entree]');
          await pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel="lu"]', { timeout: 15000 }).catch(() => {});
          await shot(pg, nomShot + '-vendus-feuille');
          const v = await pg.evaluate(() => { const el = document.querySelector('[data-pel="lu"]'); const p = document.querySelector('[data-pel-manque-principal]');
            return el ? { n: el.getAttribute('data-pel-n'), am: el.querySelector('[data-pel-nombre]').getAttribute('data-pel-au-moins'), v: el.querySelector('.vrm-pel-nombre').innerText, p: p ? p.getAttribute('data-pel-manque-principal') + ':' + p.innerText : '', relier: !!el.querySelector('[data-pel-annonces]'), ac: el.getAttribute('data-pel-a-confirmer') } : null; });
          dit(!!v && v.n === '36' && v.am === '1' && /Au moins 36/.test(v.v) && v.ac === '0', `${t} : I — « Au moins 36 », rien « à confirmer »`, JSON.stringify(v));
          dit(!!v && /^ventes:.*300 achats peut-être vendus/.test(v.p) && v.relier, `${t} : I — « 300 achats peut-être vendus » + « Relier mes annonces »`, v && v.p);
        }
        await finPage(pg, errs, t, 'vendus achats');
        await ctx.close();
        const r3 = await rendre(b, { tel, sombre, scenario: 'vendus', tab: 'journee' });
        await r3.pg.waitForSelector('[data-pas-en-ligne]', { timeout: 40000 }).catch(() => {});
        const c = await r3.pg.evaluate(() => { const el = document.querySelector('[data-pas-en-ligne]'); return el ? el.innerText.replace(/\s+/g, ' ') : ''; });
        dit(/Au moins 36 articles achetés pas en ligne/.test(c), `${t} : I — Ma journée : « Au moins 36 articles achetés pas en ligne »`, c.slice(0, 120));
        await finPage(r3.pg, r3.errs, t, 'vendus journée');
        await r3.ctx.close();
      });
      await essaie(t + ' ailleurs', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'ailleurs', tab: 'achats' });
        await pg.waitForSelector('[data-pel-entree]', { timeout: 40000 }).catch(() => {});
        const e = await pg.evaluate(() => { const el = document.querySelector('[data-pel-entree]'); return el ? { n: el.getAttribute('data-pel-entree'), t: el.innerText.replace(/\s+/g, ' ') } : null; });
        if (e) {
          await toucher(pg, tel, '[data-pel-entree]');
          await pg.waitForSelector('[data-feuille-pas-en-ligne] [data-pel="lu"]', { timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(500);
          await shot(pg, nomShot + '-ailleurs-feuille');
          const v = await pg.evaluate(() => { const el = document.querySelector('[data-pel="lu"]'); const p = document.querySelector('[data-pel-manque-principal]');
            return el ? { n: el.getAttribute('data-pel-n'), pe: el.getAttribute('data-pel-peut-etre-vendus'), ac: el.getAttribute('data-pel-a-confirmer'), v: el.querySelector('.vrm-pel-nombre').innerText, p: p ? p.getAttribute('data-pel-manque-principal') + ':' + p.innerText : '' } : null; });
          dit(!!v && v.pe === '300' && v.ac === '0' && v.n === '36', `${t} : J — une vente LEBONCOIN pas reliée : les 300 achats Vinted « peut-être vendus », 0 à confirmer, 36 prouvés`, JSON.stringify(v));
          dit(!!v && /^ventes:.*300 achats peut-être vendus/.test(v.p), `${t} : J — la ligne « 300 achats peut-être vendus »`, v && v.p);
        } else dit(false, `${t} : J — l'entrée d'Achats existe`, 'absente');
        await finPage(pg, errs, t, 'ailleurs');
        await ctx.close();
      });
      await essaie(t + ' rien', async () => {
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, scenario: 'rien', tab: 'achats' });
        await pg.waitForSelector('[data-achats-hors]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(3000);
        // (1er déc.) Une entrée peut rester (les achats à N° sont là) : elle ne dit alors AUCUN nombre (« — »).
        const f = await pg.evaluate(() => { const el = document.querySelector('[data-pel-entree]'); return el ? el.innerText.replace(/\s+/g, ' ') : null; });
        dit(f === null || (/—/.test(f) && !/\d/.test(f)), `${t} : F — annonces pas lues : rien d'inventé (aucune entrée, ou « — » sans nombre)`, String(f));
        await finPage(pg, errs, t, 'rien');
        await ctx.close();
      });
    }
  } finally {
    if (b) await b.close();
    srv.close();
    console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
    process.exit(ko ? 1 : 0);
  }
})();
