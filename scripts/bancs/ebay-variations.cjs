// Banc : eBay — une annonce, plusieurs variantes · le stock relu (9 déc., lot ebay-variations-quantite).
// L'écran RENDU (390 px tactile et 1512 px, clair ET sombre), données INVENTÉES, aucune base réelle.
// Ce qui doit rester vrai (jugé sur les data-*, §6.5) :
//   · « Une annonce, N variantes » n'apparaît qu'avec 2 brouillons cochés ou plus (son toucher) ;
//   · la feuille montre chaque variante avec SON N° (data-sku = VRM-{n°}) et son prix AVANT tout envoi ;
//   · « Vérifier » ⇒ `variantesverif` ; « Publier » ⇒ une confirmation, puis `variantespublier` avec
//     `confirme:true` et un identifiant d'envoi ; « Annuler » ⇒ rien ;
//   · « Stock sur eBay » : relu à l'ouverture (`quantiteslire`), une lecture ratée dit « — » (jamais 0) ;
//   · aucun débordement horizontal, cibles ≥ 44 px au doigt, aucune erreur de page.
// Lancer : npm run build, puis BANC_PORT=9187 node scripts/bancs/ebay-variations.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const { metaVersData } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 9187;
const SORTIE = path.join(os.tmpdir(), 'banc-ebay-variations'); try { fs.mkdirSync(SORTIE, { recursive: true }); } catch (_) {}

const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const brouillon = (id, numero, taille, prix) => ({ id, numero, titre: 'Sweat coton gris', prix, quantite: '1', etat: '1000', compte: '', description: 'Sweat coton, neuf.',
  categorie: { id: '155183', nom: 'Vêtements:Sweats', requis: [] }, aspects: { Marque: 'Acme', Couleur: 'Gris', Taille: taille },
  photos: ['https://i.ebayimg.test/' + id + '.jpg'], etatBrouillon: 'brouillon', majLe: Date.now() - Number(numero) * 1000 });
let rows = [];
const remettre = () => {
  rows = [
    { id: 'main', data: { vinted_annonce_numeros: {} } },
    { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items: [] } } },
    { id: 'ebay_listings', data: { capturedAt: Date.now(), complet: true, items: [
      { itemId: '146000000400', title: 'Pull laine bleu', price: '45.0', qty: '', sku: '', depuis: auj.toISOString(), photo: '',
        variantes: [{ sku: 'VRM-51', valeur: 'S', dispo: 1 }, { sku: 'VRM-52', valeur: 'M', dispo: 0 }, { sku: 'VRM-53', valeur: 'L', dispo: 1 }] },
      { itemId: '146000000600', title: 'Gourde inox 750 ml', price: '18.0', qty: '5', sku: 'VRM-60', depuis: auj.toISOString(), photo: '' },
    ] } },
    { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } },
    { id: 'ebay_programmees', data: { items: [], enLigne: [], complet: true, capturedAt: Date.now() } },
    { id: 'ebay_brouillons', data: { items: { 'b-41': brouillon('b-41', '41', 'S', '30'), 'b-42': brouillon('b-42', '42', 'M', '30'), 'b-43': brouillon('b-43', '43', 'L', '32') }, majAt: Date.now() } },
    { id: 'lbc_ventes', data: { ventes: {} } },
  ];
};

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn, pg) => { try { return await fn(); } catch (e) { if (pg) await pg.screenshot({ path: path.join(SORTIE, quoi.replace(/[^a-z0-9-]+/gi, '_') + '-ECHEC.png') }).catch(() => {}); dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 160)); return null; } };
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
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};

async function ouvrir(b, vp, sombre, opts = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') {
      try { for (const l of [].concat(JSON.parse(route.request().postData() || 'null') || [])) { if (!l || !l.id || !l.data) continue; const i = rows.findIndex((r) => r.id === l.id); if (i >= 0) rows[i] = { id: l.id, data: l.data }; else rows.push({ id: l.id, data: l.data }); } } catch (_) {}
      return j([]);
    }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true });
    if (body.action === 'finances') return j({ ok: false, reason: 'scope', error: 'x' });
    if (body.action === 'variantesverif') return j({ ok: true, fees: 0.35, frais: { total: 0.35, devise: 'EUR' } });
    if (body.action === 'variantespublier') return body.confirme === true ? j({ ok: true, itemId: '146000000700', url: 'https://www.ebay.fr/itm/146000000700', skus: ((body.variantes && body.variantes.liste) || []).map((x) => 'VRM-' + x.numero) }) : j({ ok: false, reason: 'confirmation' }, 400);
    if (body.action === 'quantiteslire') {
      if (opts.stockKo && body.itemId === '146000000600') return j({ ok: false, reason: 'pas-su', error: 'x' }, 503);
      if (body.itemId === '146000000400') return j({ ok: true, itemId: body.itemId, quantite: 3, vendus: 1, dispo: 2, variantes: [{ sku: 'VRM-51', valeur: 'S', dispo: 1 }, { sku: 'VRM-52', valeur: 'M', dispo: 0 }, { sku: 'VRM-53', valeur: 'L', dispo: 1 }] });
      return j({ ok: true, itemId: body.itemId, quantite: 5, vendus: 1, dispo: 4, variantes: null });
    }
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
// L'écran eBay (brouillons, outils) s'ouvre depuis Annonces : bouton du tableau à l'ordinateur,
// « ⋯ › Avancé › Tout l'écran eBay » au téléphone (même chemin que ebay-annonces.cjs).
async function versEcranEbay(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const vu = (q) => pg.locator(q).filter({ visible: true }).first();
  // (11 déc., v4) Au téléphone, « Tout l'écran eBay » est une rangée de la feuille du « ⋯ » de la barre du haut (maquette 04).
  if ((pg.viewportSize() || { width: 1512 }).width < 700 && !(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) { await vu('[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500); }
  if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) {
    await vu('[data-eg-actions]').click({ timeout: 15000 }).catch(() => {});
    await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {});
  }
  if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) await pg.keyboard.press('Escape').catch(() => {});
  await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 });
}
const debord = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const petitesCibles = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 43.5 || r.width < 43.5); }).map((e) => e.getAttribute('data-ebay-variantes-verifier') != null ? 'verifier' : (e.textContent || '').trim().slice(0, 30)), sel);

async function scenario(b, vp, sombre) {
  const nom = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
  remettre();
  const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre, { stockKo: sombre && vp.width < 600 });
  await essaie(nom + ' : la feuille des variantes', async () => {
    await versEcranEbay(pg);
    await pg.waitForSelector('[data-ebay-brouillons="lu"]', { timeout: 40000 });
    await pg.waitForTimeout(600);
    dit(!(await pg.$('[data-brouillons-variantes]')), nom + ' : rien coché ⇒ pas de bouton « variantes »');
    for (const id of ['b-41', 'b-42', 'b-43']) await pg.locator(`[data-brouillon-choix="${id}"]`).check();
    const bt = pg.locator('[data-brouillons-variantes]');
    dit(await bt.count() === 1 && (await bt.getAttribute('data-brouillons-variantes')) === '3', nom + ' : 3 brouillons cochés ⇒ « Une annonce, 3 variantes »');
    await bt.scrollIntoViewIfNeeded(); await bt.click();
    await pg.waitForSelector('[data-ebay-variantes="pret"]', { timeout: 10000 });
    await pg.waitForTimeout(500);
    const lignes = await pg.$$eval('[data-ebay-variante]', (l) => l.map((e) => e.getAttribute('data-sku') + ':' + e.getAttribute('data-valeur') + ':' + e.getAttribute('data-prix')));
    dit(lignes.join() === 'VRM-41:S:30,VRM-42:M:30,VRM-43:L:32', nom + ' : chaque variante montrée avec SON N° et son prix avant tout envoi', lignes.join());
    dit(!envois.some((e) => /^variantes/.test(e.action)), nom + ' : rien n\'est parti à l\'ouverture');
    await pg.screenshot({ path: path.join(SORTIE, nom + '-variantes.png') });
    const petites = await petitesCibles(pg, '[data-ebay-variantes] button');
    dit(vp.width >= 600 || !petites.length, nom + ' : cibles ≥ 44 px dans la feuille', petites.join(' | '));
    await pg.locator('[data-ebay-variantes-verifier]').click();
    await pg.waitForSelector('[data-ebay-variantes-verif="ok"]', { timeout: 8000 });
    const v = envois.find((e) => e.action === 'variantesverif');
    dit(v && v.variantes && v.variantes.nom === 'Taille' && v.variantes.liste.map((x) => x.numero).join() === '41,42,43' && !v.item.numero && !v.confirme, nom + ' : « Vérifier » envoie la vérification à blanc, sans confirmation');
    await pg.locator('[data-ebay-variantes-publier]').click();
    await pg.getByRole('button', { name: 'Annuler', exact: true }).last().click();
    await pg.waitForTimeout(400);
    dit(!envois.some((e) => e.action === 'variantespublier'), nom + ' : « Annuler » ⇒ rien publié');
    await pg.locator('[data-ebay-variantes-publier]').click();
    await pg.screenshot({ path: path.join(SORTIE, nom + '-confirmation.png') });
    await pg.getByRole('button', { name: 'Publier sur eBay', exact: true }).last().click();
    await pg.waitForSelector('[data-ebay-variantes-issue="fait"]', { timeout: 8000 });
    const p = envois.find((e) => e.action === 'variantespublier');
    dit(p && p.confirme === true && /^[0-9A-F]{32}$/.test(String(p.uuid || '')) && p.numerotation !== undefined, nom + ' : « Publier sur eBay » ⇒ une publication confirmée, avec son identifiant d\'envoi');
    await pg.screenshot({ path: path.join(SORTIE, nom + '-publiee.png') });
    dit(await debord(pg) <= 0, nom + ' : aucun débordement horizontal');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
    if (await pg.$('[data-ebay-variantes]')) { const f = pg.locator('[data-ebay-variantes] button[aria-label]').first(); if (await f.count()) await f.click().catch(() => {}); await pg.waitForTimeout(600); }
  }, pg);
  await essaie(nom + ' : le stock relu', async () => {
    const o = pg.locator('[data-ebay-stock-ouvrir] button');
    dit(await o.count() === 1, nom + ' : « Stock sur eBay · 2 annonces » rendu');
    await o.scrollIntoViewIfNeeded(); await o.click();
    await pg.waitForSelector('[data-ebay-stock-annonce="146000000600"]:not([data-relue="attente"])', { timeout: 10000 });
    await pg.waitForTimeout(400);
    const dispo = await pg.$$eval('[data-ebay-stock-variante]', (l) => l.map((e) => e.getAttribute('data-ebay-stock-variante') + '=' + e.getAttribute('data-dispo')));
    dit(dispo.join() === '51=1,52=0,53=1', nom + ' : chaque variante relue chez eBay avec SON N°', dispo.join());
    const lot = await pg.$eval('[data-ebay-stock-exemplaires]', (e) => e.getAttribute('data-dispo'));
    const relue = await pg.$eval('[data-ebay-stock-annonce="146000000600"]', (e) => e.getAttribute('data-relue'));
    if (sombre && vp.width < 600) dit(relue === 'false' && lot === '5', nom + ' : lecture ratée ⇒ « pas relu » dit, la quantité d\'avant reste (jamais 0)', relue + ' ' + lot);
    else dit(relue === 'true' && lot === '4', nom + ' : 5 exemplaires du N°60, relus : 4 en vente', relue + ' ' + lot);
    dit(envois.filter((e) => e.action === 'quantiteslire').length === 2, nom + ' : une relecture par annonce à l\'ouverture');
    await pg.screenshot({ path: path.join(SORTIE, nom + '-stock.png') });
    dit(await debord(pg) <= 0, nom + ' : aucun débordement horizontal (stock)');
  }, pg);
  dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 900 }]) for (const sombre of [false, true]) await scenario(b, vp, sombre);
  await b.close(); srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'}  banc ebay-variations : ${ok} verts, ${ko} rouges — captures dans ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
