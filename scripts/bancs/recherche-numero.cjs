// ═══════════════════════════════════════════════════════════════════════════
// BANC : « TOUT SUR LE N° » — LA RECHERCHE PAR NUMÉRO (21 octobre)
//        (node scripts/bancs/recherche-numero.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « une recherche par numéro, partout ». La loupe de l'en-tête ouvre
// la recherche ; un numéro tapé fait passer devant le bloc « Tout sur le N° »
// (`ToutSurLeNumero`, règle `toutSurLeNumero` de src/rechercheNumero.js).
// Données INVENTÉES (le banc vit dans le dépôt), deux tailles (390 px tactile,
// 1512 px). Deux paires au MÊME TITRE (N°40 et N°41) : la recherche ne doit
// jamais mélanger leurs ventes ni leurs bordereaux (§5).
//   A. « 128 » : la fiche (en ligne), sa vente Vinted, son bordereau prêt, son
//      carton dans le Stock, l'ancien N°B128 signalé — et ni la N°1280 ni la
//      N°12 dans le bloc ;
//   B. « 40 » / « 41 » : chacune SA vente et SON bordereau (posté / imprimé) ;
//   C. « n128 » = N°128 ; « B128 » = l'ancienne paire seule ;
//   D. « 50 » : deux paires présentes ⇒ le rouge, une fois ;
//   E. « 999 » : jamais servi ⇒ « rien » ; ventes illisibles ⇒ « pas su » ;
//   F. une ligne mène à son écran (la recherche se ferme) ;
//   G. cibles ≥ 44 px, aucun débordement, aucune erreur, écran pas tombé ;
//   H. (4 déc., lot parite-app ; 1er janv. 2027) « 70 » / « 71 », même titre partout : SA vente et SON annonce sur un AUTRE site que
//      Vinted, jamais mélangées — eBay (référence « VRM-{n°} ») porte ce contrôle depuis que Leboncoin et Vestiaire sont cachés (30 déc.,
//      Julien : « rien de visuellement présent », src/plateformesVisibles.js). Leurs lignes restent SERVIES sous ces N° : aucune trace.
// On juge les ATTRIBUTS (`data-tout-*`), jamais une formulation.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 8431;
const MUT = process.env.BANC_MUTATION || '';

const IL_Y_A = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: IL_Y_A(1), created_at: '2026-07-01T00:00:00Z' }];
const FICHES = {
  5128: { numero: '128', title: 'Nike Air Max 1 noir taille 42', numberedAt: '2026-10-12T10:00:00Z' },
  51280: { numero: '1280', title: 'Adidas Samba taille 40', numberedAt: '2026-10-12T10:00:00Z' },
  5012: { numero: '12', title: 'Salomon XT-6 taille 41', numberedAt: '2026-10-12T10:00:00Z' },
  5999: { numero: 'B128', title: 'Vieille paire taille 39', numberedAt: '2026-08-01T10:00:00Z' },
  5040: { numero: '40', title: 'Adidas Spezial noir taille 35,5', numberedAt: '2026-10-12T10:00:00Z' },
  5041: { numero: '41', title: 'Adidas Spezial noir taille 35,5', numberedAt: '2026-10-13T10:00:00Z' },
  5050: { numero: '50', title: 'Nike Dunk Low taille 40', numberedAt: '2026-10-12T10:00:00Z' },
  // Un VRAI conflit (25 oct.) : deux annonces différentes en ligne sous le N°60, et
  // une vente annulée sous le même N° — l'app ne devine rien (vente annulée en jeu),
  // le rouge reste.
  5060: { numero: '60', title: 'New Balance 550 taille 42', numberedAt: '2026-10-12T10:00:00Z' },
  5061: { numero: '60', title: 'Puma Suede taille 39', numberedAt: '2026-10-13T10:00:00Z' },
  // H : deux articles au même titre, en vente aussi ailleurs (une référence eBay « VRM-70 » ne désigne un article que si sa fiche existe).
  5070: { numero: '70', title: 'Nike Dunk Low Panda taille 42', numberedAt: '2026-11-12T10:00:00Z' },
  5071: { numero: '71', title: 'Nike Dunk Low Panda taille 42', numberedAt: '2026-11-12T10:00:00Z' },
};
const item = (id, title) => ({ id: Number(id), title, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor(Date.parse('2026-10-12T10:00:00Z') / 1000) });
const LISTINGS = [item(5128, FICHES[5128].title), item(51280, FICHES[51280].title), item(5012, FICHES[5012].title), item(5041, FICHES[5041].title), item(5050, FICHES[5050].title), item(5060, FICHES[5060].title), item(5061, FICHES[5061].title), item(5070, FICHES[5070].title), item(5071, FICHES[5071].title)];
const vente = (tx, title, status, h) => ({ transaction_id: tx, title, status, price: { amount: '60.0', currency_code: 'EUR' }, date: IL_Y_A(h) });
const VENTES = [
  vente(9040, FICHES[5040].title, 'Commande finalisée', 120),
  vente(9041, FICHES[5041].title, 'Bordereau envoyé au vendeur', 20),
  vente(9128, FICHES[5128].title, 'Bordereau envoyé au vendeur', 10),
  // Une AUTRE paire, vente annulée avant l'envoi, corrigée sous le N°50. Décision de
  // Julien du 25 oct. (#701) : une vente annulée ne part jamais, elle ne fait PLUS
  // le rouge — le N°50 n'est pas un double.
  vente(9050, 'Asics Gel Lyte taille 43', 'Commande annulée', 30),
  vente(9060, 'Vans Old Skool taille 44', 'Commande annulée', 30),
];
const txn = (tx, it, s) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: IL_Y_A(1), payload: { transaction: { id: tx, item_id: it, status: s, status_title: 'x' } } } });
const PLAN = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 8, h: 6, wallH: 3 }, items: [
  { id: 'm1', type: 'metal', name: 'Étagère du fond', x: 1, y: 0, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': ['128'] } },
] }], active: 'r1' };
const MAIN = {
  vinted_annonce_numeros: FICHES,
  vinted_used_numeros: [12, 40, 41, 50, 60, 128, 200, 1280, 'B128'],
  vinted_sale_overrides: { 9050: { numero: '50' }, 9060: { numero: '60' } },
  vinted_bords_printed: { 9041: { at: IL_Y_A(5) } },
  vinted_ship_done: {},
  vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z', appliqueLe: '2026-10-11T14:58:07Z' },
};
// (4 déc., lot parite-app) eBay, Vestiaire et Leboncoin sous les N°70 et 71 — TOUS au même titre.
const T_AUTRE = 'Nike Dunk Low Panda taille 42';
// eBay : le N°70 a une commande PAYÉE, le N°71 une commande ANNULÉE (l'état dit laquelle est affichée) ; une annonce chacun.
const cmdEbay = (n, annulee) => ({ orderId: 'E-' + n, creationDate: IL_Y_A(30), orderPaymentStatus: annulee ? 'FULLY_REFUNDED' : 'PAID', orderFulfillmentStatus: 'NOT_STARTED', ...(annulee ? { cancelStatus: { cancelState: 'CANCELED' } } : {}),
  lineItems: [{ lineItemId: 'li' + n, legacyItemId: '40000000' + n, sku: 'VRM-' + n, title: T_AUTRE, quantity: 1, lineItemCost: { value: '90.00', currency: 'EUR' } }], pricingSummary: { total: { value: '90.00', currency: 'EUR' } } });
const annEbay = (n) => ({ itemId: '40000000' + n, sku: 'VRM-' + n, title: T_AUTRE, price: 90, depuis: IL_Y_A(48) });
const ROWS_AUTRES = [
  { id: 'ebay_orders', data: { capturedAt: Date.now() - 3600e3, orders: [cmdEbay('70', false), cmdEbay('71', true)] } },
  { id: 'ebay_listings', data: { capturedAt: Date.now() - 3600e3, complet: true, items: [annEbay('70'), annEbay('71')] } },
  { id: 'vc_ventes', data: { ventes: { 7700: { productId: 'P70', titre: T_AUTRE, etat: 'shipped', date: IL_Y_A(30) }, 7701: { productId: 'P71', titre: T_AUTRE, aExpedier: true, date: IL_Y_A(3) } } } },
  { id: 'vc_listings', data: { items: { P70: { titre: T_AUTRE, statut: 'sold' }, P71: { titre: T_AUTRE, statut: 'sold' }, P72: { titre: T_AUTRE, statut: 'online' } }, liens: { P70: '70', P71: '71', P72: '70' } } },
  { id: 'lbc_listings', data: { items: { 3170: { id: 3170, subject: T_AUTRE, status: 'active' }, 3171: { id: 3171, subject: T_AUTRE, status: 'paused' } }, lectures: {} } },
  { id: 'lbc_publiees', data: { publiees: { 3170: { numero: '70' }, 3171: { numero: '71' } } } },
];
const ROWS = [
  ...ROWS_AUTRES,
  { id: 'main', data: MAIN },
  { id: 'vrm_room', data: PLAN },
  { id: 'harvest_111_listings', data: { capturedAt: IL_Y_A(0.2), payload: { items: LISTINGS, pagination: { total_entries: LISTINGS.length } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: IL_Y_A(0.2), payload: { my_orders: VENTES } } },
  txn(9040, 5040, 450), txn(9041, 5041, 230), txn(9128, 5128, 230),
  { id: 'email_bord_9128', data: { transaction: '9128', filename: 'b9128.pdf', pdfB64: 'JVBERi0x' } },
  { id: 'email_bord_9041', data: { transaction: '9041', filename: 'b9041.pdf', pdfB64: 'JVBERi0x' } },
  { id: 'email_bord_9040', data: { transaction: '9040', filename: 'b9040.pdf', pdfB64: 'JVBERi0x' } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const teinte = ([r, v, b]) => { const M = Math.max(r, v, b), m = Math.min(r, v, b), d = M - m; if (!d) return { h: 0, s: 0, c: 0 }; const h = M === r ? ((v - b) / d) % 6 : M === v ? (b - r) / d + 2 : (r - v) / d + 4; return { h: (h * 60 + 360) % 360, s: d / (255 - Math.abs(M + m - 255)), c: d }; };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT)'); process.exit(1); });
srv.listen(PORT);
// La projection `select=` de PostgREST, appliquée pour de vrai (§6.3). Le
// témoin `_pdf` de la base vaut 'true' : on rend la même forme.
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (/pdfB64$/.test(src)) v = v ? 'true' : null;
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

async function rendre(b, vp, { ventesKO = false } = {}) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((plan) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_room_plan', JSON.stringify(plan)); } catch (_) {} }, PLAN);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (ventesKO && /orders_sold|_txn_/.test(u)) return route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"panne"}' });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data$/.test(sel) && sel !== 'data') ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || IL_Y_A(1), cap: r.data.capturedAt });
    const dans = /id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) {
      const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
      // La pagination par `Range` : une seule page suffit ici.
      return j(ROWS.filter((r) => re.test(r.id)).map(forme));
    }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs };
}
async function chercher(pg, q) {
  // (31 oct.) La recherche se tape EN PLACE : le champ de la barre (ordinateur)
  // ou celui que la loupe ouvre dans l'en-tête (téléphone).
  const champ = await pg.$('[data-recherche-champ]');
  if (!champ || !(await champ.isVisible())) {
    // (4 déc.) À l'ordinateur la loupe de l'en-tête n'est plus montrée : le raccourci ⌘K / Ctrl+K ouvre la même recherche.
    const loupe = pg.locator('button[data-recherche-loupe]:visible').first();
    if (await loupe.count()) await loupe.click(); else await pg.keyboard.press('Control+k');
    await pg.waitForSelector('[data-recherche-champ]', { timeout: 8000 });
  }
  await pg.fill('[data-recherche-champ]', q);
  await pg.waitForSelector('.vrm-global-search', { timeout: 8000 });
  // Le bloc se recalcule quand les sources arrivent : on attend qu'il ne soit
  // plus « en lecture » (sans délai fixe sur le résultat lui-même).
  for (let i = 0; i < 40; i++) {
    const e = await pg.evaluate(() => { const el = document.querySelector('[data-tout-num]'); return el ? el.getAttribute('data-tout-lecture') : null; });
    if (e === '0') break;
    await pg.waitForTimeout(250);
  }
  return pg.evaluate(() => {
    const el = document.querySelector('[data-tout-num]');
    if (!el) return null;
    const a = (s) => [...el.querySelectorAll(s)];
    return {
      num: el.getAttribute('data-tout-num'), etat: el.getAttribute('data-tout-etat'),
      annonces: a('[data-tout-annonce]').map((x) => x.getAttribute('data-tout-annonce') + ':' + x.getAttribute('data-tout-annonce-etat')),
      ventes: a('[data-tout-vente]').map((x) => x.getAttribute('data-tout-vente') + ':' + (x.getAttribute('data-tout-tx') || x.getAttribute('data-tout-vc') || '')),
      autres: a('[data-tout-annonce-lbc],[data-tout-annonce-vc]').map((x) => (x.hasAttribute('data-tout-annonce-lbc') ? 'lbc:' + x.getAttribute('data-tout-annonce-lbc') : 'vc:' + x.getAttribute('data-tout-annonce-vc')) + ':' + x.getAttribute('data-tout-annonce-etat')),
      annEbay: a('[data-tout-annonce-ebay]').map((x) => x.getAttribute('data-tout-annonce-ebay')),
      etatsEbay: a('[data-tout-vente="ebay"]').map((x) => (/annul/i.test(x.textContent) ? 'annulee' : 'engagee')),
      // Toute trace d'une plateforme cachée dans la recherche ouverte : une ligne, un logo, un mot.
      cachees: (() => { const z = document.querySelector('.vrm-global-search') || el; return [...new Set([...z.querySelectorAll('[data-tout-annonce-lbc],[data-tout-annonce-vc],[data-tout-vente="leboncoin"],[data-tout-vente="vestiaire"],[data-case-site="leboncoin"],[data-case-site="vestiaire"],[data-marque="leboncoin"],[data-marque="vestiaire"]')].map((x) => x.localName + ':' + (x.textContent || '').trim().slice(0, 30)).concat(((z.innerText || '').match(/le ?bon ?coin|vestiaire/gi)) || []))]; })(),
      etapesVc: a('[data-tout-vc-etape]').map((x) => x.getAttribute('data-tout-vc-etape')),
      bords: a('[data-tout-bord]').map((x) => x.getAttribute('data-tout-bord') + ':' + x.getAttribute('data-tout-bord-etat')),
      stock: (el.querySelector('[data-tout-stock]') || { getAttribute: () => null }).getAttribute('data-tout-stock'),
      ancien: (el.querySelector('[data-tout-ancien]') || { getAttribute: () => null }).getAttribute('data-tout-ancien'),
      doubles: a('[data-tout-double]').length,
      rouge: (() => { const d = el.querySelector('[data-tout-double]'); return d ? getComputedStyle(d).color : null; })(),
      rien: !!el.querySelector('[data-tout-rien]'),
      petites: a('button').filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.textContent.slice(0, 30)),
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      t: document.body.innerText,
    };
  });
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px`);
      const { ctx, pg, errs } = await rendre(b, vp);
      await essaie('A', async () => {
        const r = await chercher(pg, '128');
        dit(!!r, 'A : un numéro tapé ouvre le bloc « Tout sur le N° »', r ? '' : 'aucun [data-tout-num]');
        if (!r) return;
        dit(r.num === '128' && r.etat === 'trouve', 'A : N°128 trouvé', `${r.num} · ${r.etat}`);
        dit(r.annonces.join() === '5128:en-ligne', 'A : la fiche N°128, en ligne — ni la N°1280 ni la N°12', r.annonces.join());
        dit(r.ventes.join() === 'vinted:9128', 'A : sa vente Vinted, par la transaction', r.ventes.join());
        dit(r.bords.join() === '9128:pret', 'A : son bordereau, prêt à imprimer', r.bords.join());
        dit(r.stock === 'Étagère du fond', 'A : son carton dans le Stock', r.stock);
        dit(r.ancien === 'B128', 'A : l’ancien N°B128 est signalé (pas mélangé)', r.ancien);
        dit(r.doubles === 0, 'A : pas de rouge', String(r.doubles));
        dit(r.petites.length === 0, 'A : toutes les lignes du bloc font ≥ 44 px', r.petites.join(' | '));
        dit(r.sw <= r.cw + 1, 'A : aucun débordement horizontal', `${r.sw} > ${r.cw}`);
      });
      await essaie('B', async () => {
        const r40 = await chercher(pg, '40'), r41 = await chercher(pg, '41');
        dit(r40 && r40.ventes.join() === 'vinted:9040' && r40.bords.join() === '9040:poste', 'B : N°40 (même titre que la 41) : SA vente, son bordereau posté', r40 && (r40.ventes.join() + ' · ' + r40.bords.join()));
        dit(r41 && r41.ventes.join() === 'vinted:9041' && r41.bords.join() === '9041:imprime', 'B : N°41 : SA vente, son bordereau imprimé', r41 && (r41.ventes.join() + ' · ' + r41.bords.join()));
        dit(r40 && r40.annonces.join() === '5040:plus-en-ligne' && r41 && r41.annonces.join() === '5041:en-ligne', 'B : chacune sa fiche', r40 && (r40.annonces.join() + ' / ' + (r41 && r41.annonces.join())));
      });
      await essaie('C', async () => {
        const rn = await chercher(pg, 'n128');
        dit(rn && rn.num === '128', 'C : « n128 » = N°128', rn && rn.num);
        const rb = await chercher(pg, 'B128');
        dit(rb && rb.num === 'B128' && rb.annonces.join() === '5999:plus-en-ligne' && rb.ventes.length === 0, 'C : « B128 » = l’ancienne paire seule', rb && (rb.num + ' ' + rb.annonces.join() + ' ' + rb.ventes.join()));
      });
      await essaie('D', async () => {
        const r0 = await chercher(pg, '50');
        dit(r0 && r0.doubles === 0, 'D : une annonce + une vente ANNULÉE sous le N°50 ⇒ pas de rouge (25 oct.)', r0 && String(r0.doubles));
        const r = await chercher(pg, '60');
        dit(r && r.doubles === 1, 'D : deux annonces présentes sous le N°60 ⇒ le rouge, une fois', r && String(r.doubles));
        // (1er janv.) La TEINTE, pas une valeur de jour : le rouge de nuit est #FF7A6E (`--n-doublon`). Rouge = à 15° du rouge pur, saturé ;
        // l'ambre (≈ 35°), le teal, le texte neutre (peu saturé) restent refusés.
        const m = r && /rgb\((\d+), (\d+), (\d+)/.exec(r.rouge || ''), t = m && teinte(m.slice(1).map(Number));
        dit(!!t && (t.h <= 15 || t.h >= 345) && t.s >= 0.5 && t.c >= 100, 'D : le bloc double est en rouge (couleur de danger)', r && r.rouge);
      });
      await essaie('E', async () => {
        const r = await chercher(pg, '999');
        dit(r && r.etat === 'rien' && r.rien, 'E : N°999 jamais servi ⇒ « rien »', r && r.etat);
      });
      await essaie('H', async () => {
        const r70 = await chercher(pg, '70');
        if (process.env.BANC_CAPTURE) await pg.screenshot({ path: path.join(process.env.BANC_CAPTURE, `loupe-70-${vp.width}.png`), fullPage: false });
        const r71 = await chercher(pg, '71');
        const sien = (r, n, etat, rn) => r && r.etat === 'trouve' && r.annonces.join() === '50' + n + ':en-ligne' && r.ventes.length === 1 && /^ebay:/.test(r.ventes[0]) && r.etatsEbay.join() === etat && r.annEbay.join() === '40000000' + n && !String(r.annEbay).includes('40000000' + rn);
        const vu = (r) => r && [r.etat, r.annonces.join(), r.ventes.join(), r.etatsEbay.join(), r.annEbay.join()].join(' · ');
        dit(sien(r70, '70', 'engagee', '71'), 'H : N°70 ⇒ SA vente eBay (payée) et SON annonce eBay, rien du N°71', vu(r70));
        dit(sien(r71, '71', 'annulee', '70'), 'H : N°71 ⇒ les siennes seulement (commande annulée)', vu(r71));
        // (30 déc., Julien) Leurs ventes et annonces sont servies sous ces deux N° : rien ne doit s'en voir.
        dit(r70 && r71 && !r70.cachees.length && !r71.cachees.length, 'H : aucune trace de Leboncoin ni de Vestiaire (servis sous ces N°)', r70 && r71 && [...r70.cachees, ...r71.cachees].join(' | '));
        dit(r70 && r70.petites.length === 0 && r70.sw <= r70.cw + 1, 'H : lignes ≥ 44 px, aucun débordement', r70 && r70.petites.join(' | '));
        await pg.locator('[data-tout-num] [data-tout-vente="ebay"]').first().click();
        await pg.waitForTimeout(600);
        dit(!(await pg.$('.vrm-global-search')), 'H : toucher la vente eBay ferme la recherche');
        // (1er janv. 2027) l'adresse ne porte plus l'onglet : l'écran ouvert s'appelle « Commandes » (eBay ; « Ventes » chez Vinted) et montre la commande du N° touché.
        const lu = () => pg.evaluate(() => { const t = document.body.innerText; return { titre: /^Commandes$/m.test(t), n70: /^\s*(N° ?)?\s*70\s*$/m.test(t), t: t.slice(0, 4000) }; });
        await pg.waitForFunction(() => { const t = document.body.innerText; return /^Commandes$/m.test(t) && /^\s*(N° ?)?\s*70\s*$/m.test(t); }, null, { timeout: 15000 }).catch(() => {});
        const ec = await lu();
        dit(ec.titre && ec.n70 && !/n['’]a pas pu s['’]afficher|Cannot access|is not defined/.test(ec.t), 'H : et ouvre les commandes eBay, sur celle du N°70', JSON.stringify([ec.titre, ec.n70]));
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
      });
      await essaie('F', async () => {
        await chercher(pg, '128');
        await pg.locator('[data-tout-num] [data-tout-vente="vinted"]').first().click();
        await pg.waitForTimeout(600);
        const ouvert = await pg.$('.vrm-global-search');
        dit(!ouvert, 'F : toucher la vente ferme la recherche et ouvre son écran');
        const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(await pg.evaluate(() => document.body.innerText));
        dit(!m, 'F : l’écran ouvert n’est pas tombé sur le garde-fou', m && m[0]);
      });
      dit(errs.length === 0, 'G : aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
      if (vp.width === 390) {
        await essaie('E2', async () => {
          const k = await rendre(b, vp, { ventesKO: true });
          const r = await chercher(k.pg, '999');
          dit(r && r.etat === 'passu' && !r.rien, 'E : ventes illisibles ⇒ « pas su », jamais « jamais servi »', r && r.etat);
          await k.ctx.close();
        });
      }
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ recherche par numéro : ${ko} rouge(s)` : '\n✅ recherche par numéro : tout est vert');
  process.exit(ko ? 1 : 0);
})();
