// Banc : eBay → Annonces → « Titres au maximum » (9 déc. 2026, lot ebay-fiche-texte) — l'écran RENDU, sur des données
// INVENTÉES (le dépôt est public : aucune fixture réelle), à 390 px tactile et 1512 px, clair et sombre.
// Il juge les `data-*` posés par la feuille et ce qui PART vers /api/ebay :
//   · une ligne par annonce RELIÉE (SKU VRM-n°) ; l'annonce sans SKU au titre identique n'est pas proposée ;
//   · chaque titre proposé ≤ 80 (`data-ebft-longueur`) ; la Nike homme (catégorie Vinted « Hommes ») convertie par
//     la table nike-homme ; la marque sans table (Autry) sans conversion (`data-ebft-table` vide) ;
//   · rien ne part à l'ouverture ; « Envoyer N titres » DEMANDE ; Annuler n'envoie rien ; « Changer sur eBay »
//     envoie `modifierannonce` avec le titre et le titre vu — jamais `price` ni `expectedPrice` ;
//   · aucun débordement horizontal, aucune erreur de page. Captures : $BANC_CAPTURES (sinon le dossier temporaire).
require('../_source-app.cjs').brancher();
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4793;
const CAPTURES = process.env.BANC_CAPTURES || fs.mkdtempSync(path.join(os.tmpdir(), 'ebft-'));
const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const annonce = (id, titre, prix, brand, size, cat, couleur, status) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: brand, size_title: size,
  catalog_id: cat, color1: couleur ? { title: couleur } : null, status, is_closed: false, photos: [{ url: 'https://img.test/v' + id + '.jpg' }] });
const LISTINGS = { capturedAt: auj.toISOString(), payload: { items: [
  annonce(7001, 'Nike Air Max 90 blanche taille 42,5 très bon état', 95, 'Nike', '42,5', 1242, 'Blanc', 'Très bon état'),
  annonce(7002, 'Adidas Samba OG noir T42', 80, 'adidas', '42', 1242, 'Noir', 'Neuf avec étiquette'),
  annonce(7003, 'Autry Medalist low 41', 120, 'Autry', '41', 1242, 'Blanc', 'Bon état'),
  annonce(7004, 'Nike Dunk Low Retro Panda Black White édition spéciale collector limitée super rare 44', 90, 'Nike', '44', 2001, 'Noir', 'Neuf sans étiquette'),
] } };
const fiche = (numero, title, id) => ({ numero, title, photo: 'https://img.test/v' + id + '.jpg' });
const MAIN = { vinted_annonce_numeros: { '7001': fiche('21', LISTINGS.payload.items[0].title, 7001), '7002': fiche('22', LISTINGS.payload.items[1].title, 7002),
  '7003': fiche('23', LISTINGS.payload.items[2].title, 7003), '7004': fiche('24', LISTINGS.payload.items[3].title, 7004) } };
const CATALOGUE = { catalogs: [{ id: 1, title: 'Hommes', catalogs: [{ id: 1242, path: 'Hommes > Chaussures', title: 'Baskets' }] }, { id: 2, title: 'Femmes', catalogs: [{ id: 2001, path: 'Femmes > Chaussures', title: 'Baskets' }] }] };
const EBAY = () => [
  { itemId: '110000000001', title: 'Nike Air Max 90 taille 42,5', price: '95.0', sku: 'VRM-21', observateurs: 1, photo: 'https://img.test/e1.jpg' },
  { itemId: '110000000002', title: 'Adidas Samba OG noir T42', price: '80.0', sku: 'VRM-22', observateurs: 0, photo: 'https://img.test/e2.jpg' },
  { itemId: '110000000003', title: 'Autry Medalist low 41', price: '120.0', sku: 'VRM-23', observateurs: 0, photo: 'https://img.test/e3.jpg' },
  { itemId: '110000000004', title: 'Nike Dunk Low Panda', price: '90.0', sku: 'VRM-24', observateurs: 0, photo: 'https://img.test/e4.jpg' },
  // Sans SKU, au titre IDENTIQUE à la N°21 : jamais proposé (§5).
  { itemId: '110000000009', title: 'Nike Air Max 90 blanche taille 42,5 très bon état', price: '95.0', sku: '', observateurs: 0, photo: 'https://img.test/e9.jpg' },
];
let rows = [];
const remettre = () => { rows = [
  { id: 'main', data: JSON.parse(JSON.stringify(MAIN)) },
  { id: 'harvest_111_listings', data: LISTINGS },
  { id: 'vinted_catalogue', data: { corps: JSON.stringify(CATALOGUE) } },
  { id: 'ebay_listings', data: { items: EBAY(), capturedAt: Date.now() } },
  { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] } },
]; };
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 160)); return null; } };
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
async function ouvrir(b, vp, sombre, vends) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true');
    localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
    localStorage.setItem('vinted_dark', s.sombre ? 'true' : 'false');
    localStorage.setItem('vrm_banc_vends', '1'); localStorage.setItem('vrm_je_vends', JSON.stringify(s.vends)); } catch (_) {} }, { sombre, vends });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    if (['modifierannonce', 'revise', 'publish', 'retirer'].includes(body.action)) envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true });
    if (body.action === 'modifierannonce') { const L = rows.find((r) => r.id === 'ebay_listings'); const a = L.data.items.find((x) => x.itemId === body.itemId); if (a && body.title) a.title = body.title; return j({ ok: true, ack: 'Success' }); }
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
async function versAnnoncesEbay(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const vu = (q) => pg.locator(q).filter({ visible: true }).first();
  await vu('[data-eg-actions]').click({ timeout: 15000 }).catch(() => {});
  await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {});
  if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) await pg.keyboard.press('Escape').catch(() => {});
  await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 });
  await pg.waitForSelector('[data-ebay-annonce]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(1500);
}
const feuilleConfirm = (pg) => pg.locator('div[style*="z-index: 2000"]');
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    // (9 déc.) Le vendeur de Sneakers, puis un vendeur de vêtements : les tables de pointures ne jouent que pour le premier.
    const SN = { choix: 'sneakers', at: '2026-11-01T10:00:00.000Z' }, AUTRE = { choix: 'autre', categories: ['vetements'], at: '2026-11-01T10:00:00.000Z' };
    for (const [vp, sombre, vends] of [[{ width: 390, height: 844 }, false, SN], [{ width: 390, height: 844 }, true, SN], [{ width: 1512, height: 950 }, false, SN], [{ width: 1512, height: 950 }, true, SN], [{ width: 390, height: 844 }, false, AUTRE]]) {
      const autre = vends === AUTRE;
      const nom = `${vp.width}${sombre ? '-sombre' : ''}${autre ? '-vetements' : ''}`;
      console.log(`── ${nom}`);
      remettre();
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre, vends);
      await essaie(nom + ' : la feuille s’ouvre', async () => {
        await versAnnoncesEbay(pg);
        await pg.locator('[data-ebft-ouvrir]').filter({ visible: true }).first().click({ timeout: 15000 });
        await pg.waitForSelector('[data-ebft-ligne]', { timeout: 20000 });
        await pg.waitForFunction((autre) => !document.querySelector('[data-ebft-envoyer-tout]')?.closest('[aria-disabled="true"]') && !document.querySelector('[data-ebft-envoyer-tout][disabled]') && (document.querySelector('[data-ebft-table="nike-homme"]') || autre), autre, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(800);
      });
      const l = await pg.evaluate(() => [...document.querySelectorAll('[data-ebft-ligne]')].map((e) => ({ id: e.getAttribute('data-ebft-ligne'), num: e.getAttribute('data-ebft-num'), n: Number(e.getAttribute('data-ebft-longueur')), table: e.getAttribute('data-ebft-table'), t: e.innerText.split('\n')[0] })));
      if (vp.width === 390 && !sombre) for (const x of l) console.log('    ', x.num, x.n, x.table || '—', x.t);
      dit(l.length === 4 && !l.some((x) => x.id === '110000000009'), nom + ' : 4 annonces reliées proposées, jamais celle sans SKU au même titre', l.map((x) => x.id).join(','));
      dit(l.length > 0 && l.every((x) => x.n > 0 && x.n <= 80), nom + ' : chaque titre ≤ 80 caractères', l.map((x) => x.n).join(','));
      const n21 = l.find((x) => x.num === '21'), n23 = l.find((x) => x.num === '23'), n24 = l.find((x) => x.num === '24');
      if (autre) {
        dit(l.length > 0 && l.every((x) => !x.table && !/\b(US|UK) \d/.test(x.t)), nom + ' : hors Sneakers, aucune conversion US/UK ni table', l.map((x) => x.t).join(' | '));
        const txt = await pg.evaluate(() => (document.querySelector('[data-ebft-feuille]') || document.body).innerText);
        dit(!/pointure|table (Nike|adidas)/i.test(txt), nom + ' : hors Sneakers, ni « pointure » ni « table … » à l’écran', (txt.match(/.{0,30}(pointure|table (Nike|adidas)).{0,30}/i) || [''])[0]);
      } else {
        dit(!!n21 && n21.table === 'nike-homme' && /US 9/.test(n21.t) && /UK 8/.test(n21.t), nom + ' : Nike homme 42,5 ⇒ US 9 · UK 8 (table nike-homme)', n21 && n21.t);
        dit(!!n23 && !n23.table && !/US|UK/.test(n23.t), nom + ' : Autry (sans table) : aucune conversion', n23 && n23.t);
        dit(!!n24 && n24.table === 'nike-femme', nom + ' : Nike femme : la table femme, distincte', n24 && n24.table);
      }
      dit(envois.length === 0, nom + ' : rien n’est parti à l’ouverture', JSON.stringify(envois));
      await pg.screenshot({ path: path.join(CAPTURES, `ebft-${nom}.png`) });
      const d = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      dit(d.sw <= d.cw + 1, nom + ' : aucun débordement horizontal', `${d.sw}/${d.cw}`);
      if (!sombre && !autre) {
        await essaie(nom + ' : Annuler n’envoie rien', async () => {
          await pg.locator('[data-ebft-envoyer-tout]').first().click({ timeout: 10000 });
          await feuilleConfirm(pg).getByRole('button', { name: 'Annuler' }).click({ timeout: 20000 });
          await pg.waitForTimeout(600);
          dit(envois.length === 0, nom + ' : Annuler n’envoie rien');
        });
        await essaie(nom + ' : « Changer sur eBay » envoie les titres seuls', async () => {
          await pg.locator('[data-ebft-envoyer-tout]').first().click({ timeout: 10000 });
          await pg.screenshot({ path: path.join(CAPTURES, `ebft-${nom}-confirmer.png`) });
          await feuilleConfirm(pg).getByRole('button', { name: 'Changer sur eBay' }).click({ timeout: 20000 });
          await pg.waitForFunction(() => document.querySelectorAll('[data-ebft-issue="ok"]').length >= 4, null, { timeout: 20000 }).catch(() => {});
          const m = envois.filter((e) => e.action === 'modifierannonce');
          dit(m.length === 4 && m.every((e) => e.confirme === true && typeof e.title === 'string' && e.title.length <= 80 && typeof e.expectedTitle === 'string'), nom + ' : 4 envois `modifierannonce`, confirmés, titre ≤ 80 et titre vu', String(m.length));
          dit(m.every((e) => !('price' in e) && !('expectedPrice' in e) && !('quantity' in e)), nom + ' : aucun prix, aucun stock envoyé', JSON.stringify(m.map((e) => Object.keys(e))));
          dit(envois.every((e) => e.action === 'modifierannonce'), nom + ' : aucune autre écriture eBay');
          await pg.screenshot({ path: path.join(CAPTURES, `ebft-${nom}-fait.png`) });
        });
      }
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'banc', String(e && e.message || e).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`captures : ${CAPTURES}`);
  console.log(ko ? `❌ ebay-fiche-texte : ${ko} rouge(s)` : '✅ ebay-fiche-texte : vert');
  process.exit(ko ? 1 : 0);
})();
