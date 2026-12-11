// Banc : eBay → Promotion (9 déc., lot ebay-marketing) — « Promotion eBay rentable ? », SON réglage (éteint par défaut,
// plafond), les soldes et la remise multi-articles au plancher. Rendu réel (dist/), FAUX /api/ebay (aucun appel réel),
// données INVENTÉES. 390 px tactile et 1512 px, en SOMBRE ; captures scripts/bancs/captures/ebay-marketing-*.png (à
// REGARDER, §6.2). La route elle-même est EXÉCUTÉE par scripts/audit-ebay-marketing.cjs.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-marketing.cjs
// On exige :
//   A. sans réglage : « Éteinte », l'interrupteur coupé, « Promouvoir » éteint sur chaque annonce ;
//   B. le tableau : 3 ventes promues, coût 16 €, bénéfice 63 € « sur 2/3 » (data-*, jamais un libellé) ;
//   C. allumer : SON plafond d'abord, puis SA confirmation ⇒ `marketingregler` { actif, plafond 8 }, confirmé ;
//   D. soldes : l'aperçu (`remiseapercu`) PART AVANT la confirmation, qui NOMME l'article écarté ; `poserremise` ne
//      porte QUE les retenus ;
//   E. droit eBay manquant ⇒ « Reconnecter eBay » ; lecture ratée ⇒ « — », jamais 0 ;
//   F. 390 px : pas de défilement horizontal ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7953;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const A = '120000000001', B = '120000000002';
const LISTINGS = [{ itemId: A, title: 'Nike Air Max 90 blanches taille 42', price: '100.00', currency: 'EUR', sku: 'VRM-41' }, { itemId: B, title: 'Adidas Samba noires taille 40', price: '85.00', currency: 'EUR', sku: 'VRM-43' }];
const RENTABLE = { ok: true, n: 3, ecartees: 1, complet: true, cout: { c: 1600, auMoins: false }, benefice: { c: 6300, sur: 2, de: 3 }, achats: 'ok',
  lignes: [{ orderId: '01-11111-11111', promoC: 500, recuC: 8800, achatC: 5000, beneficeC: 3300 }, { orderId: '02-22222-22222', promoC: 400, recuC: 8400, achatC: 5000, beneficeC: 3000 }, { orderId: '05-55555-55555', promoC: 700, recuC: 11000, achatC: null, beneficeC: null }] };

let rows = [], envois = [], SC = {}, REG = null;
const remettre = (sc = {}) => {
  SC = sc; REG = { promo: { actif: false, plafond: null } };
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_listings', data: { items: LISTINGS, capturedAt: MAINTENANT } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', type: 'pro', site: 'FR' }] } },
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
async function ouvrir(b, vp) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date(MAINTENANT).toISOString(), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(JSON.parse(JSON.stringify(body)));
    const a = body.action;
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', principal: true, relie: true, type: 'pro', site: 'FR', siteLu: true }] });
    if (a === 'marketinglire') return j({ ok: true, reglages: REG });
    if (a === 'marketingregler') { REG = { promo: { actif: body.reglages.promo.actif ?? REG.promo.actif, plafond: body.reglages.promo.plafond ?? REG.promo.plafond } }; return j({ ok: true, reglages: REG }); }
    if (a === 'promorentable') return SC.scope ? j({ ok: false, reason: 'scope', error: 'eBay n\'a pas autorisé VRM à lire tes frais : reconnecte ton compte eBay.' }) : SC.panne ? j({ ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu tes frais.' }, 502) : j(RENTABLE);
    if (a === 'promotion') return j({ ok: true, campagnes: [], promues: [], annonces: LISTINGS.map((x) => ({ itemId: x.itemId, titre: x.title, prix: x.price })), reglages: REG });
    if (a === 'remises') return j({ ok: true, remises: [] });
    if (a === 'remiseapercu') return j({ ok: true, retenus: (body.listingIds || []).filter((x) => x === A), ecartes: (body.listingIds || []).filter((x) => x !== A).map((itemId) => ({ itemId, raison: 'plancher', prixC: 8500, apresC: 7650, plancherC: 8000 })), pct: body.remise });
    if (a === 'poserremise') return j({ ok: true, id: '9100', type: body.type, fin: body.fin, n: (body.listingIds || []).length, ecartes: [] });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom) => { try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-marketing-${nom}.png`), fullPage: false }); } catch (_) {} };
const action = (a) => envois.filter((e) => e.action === a);
const attr = (pg, q, a) => pg.$eval(q, (e, a) => e.getAttribute(a), a).catch(() => null);

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const tag = String(vp.width);
      console.log(`── ${vp.width} px (sombre)`);
      remettre();
      const { ctx, pg, errs } = await ouvrir(b, vp);
      await essaie('A', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=promo`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-emk-actif="0"]', { timeout: 30000 });
        await pg.waitForSelector('[data-emk-rentable="lu"]', { timeout: 15000 });
        dit(await attr(pg, '[data-emk-interrupteur]', 'data-emk-interrupteur') === '0' && !(await pg.$eval('[data-emk-interrupteur]', (e) => e.checked)), 'A. sans réglage : promotion ÉTEINTE, interrupteur coupé');
        await pg.waitForSelector('[data-ebay-promo]', { timeout: 15000 });
        const dis = await pg.$$eval('[data-geste="promouvoir"]', (l) => l.map((e) => e.disabled));
        dit(dis.length === 2 && dis.every(Boolean), '   « Promouvoir » éteint sur chaque annonce tant qu’il n’a pas allumé', JSON.stringify(dis));
        dit(await attr(pg, '[data-emk-ventes]', 'data-emk-ventes') === '3' && await attr(pg, '[data-emk-cout]', 'data-emk-cout') === '1600' && await attr(pg, '[data-emk-benefice]', 'data-emk-benefice') === '6300' && await attr(pg, '[data-emk-sur]', 'data-emk-sur') === '2/3',
          'B. tableau : 3 ventes promues, coût 16 €, bénéfice 63 € sur 2/3', await pg.$eval('[data-emk-rentable]', (e) => e.innerText).catch(() => ''));
        const sw = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(sw <= 1, 'F. aucun défilement horizontal', String(sw));
        await pg.locator('[data-emk-compte]').first().scrollIntoViewIfNeeded();
        await capt(pg, `${tag}-sombre`);
      });
      await essaie('C', async () => {
        await pg.locator('[data-emk-interrupteur]').click();
        await pg.waitForTimeout(300);
        dit(action('marketingregler').length === 0, 'C. allumer SANS plafond : rien n’est envoyé (il pose son plafond d’abord)');
        await pg.fill('[data-emk-plafond] input', '8');
        await pg.locator('[data-emk-interrupteur]').click();
        const conf = pg.locator('div[style*="z-index"]').filter({ hasText: 'Allumer la promotion' }).last();
        await conf.waitFor({ timeout: 8000 });
        dit(action('marketingregler').length === 0, '   rien n’est réglé avant SON « Allumer »');
        await pg.getByRole('button', { name: /^Allumer$/ }).last().click({ timeout: 8000 });
        await pg.waitForSelector('[data-emk-actif="1"]', { timeout: 8000 });
        const r = action('marketingregler')[0];
        dit(!!r && r.confirme === true && r.reglages.promo.actif === true && r.reglages.promo.plafond === 8, '   `marketingregler` : allumée, plafond 8 %, confirmé', JSON.stringify(r));
      });
      await essaie('D', async () => {
        await pg.check(`[data-ebay-remise-annonce="${A}"] input`);
        await pg.check(`[data-ebay-remise-annonce="${B}"] input`);
        await pg.click('[data-ebay-remise-poser]');
        const conf = pg.locator('div[style*="z-index"]').filter({ hasText: 'Poser cette remise sur eBay ?' }).last();
        await conf.waitFor({ timeout: 8000 });
        const tc = await conf.innerText();
        const ap = action('remiseapercu')[0];
        dit(!!ap && ap.listingIds.join() === [A, B].join() && action('poserremise').length === 0, 'D. l’aperçu du plancher part AVANT la confirmation, rien n’est posé', JSON.stringify(ap));
        dit(/Écartés \(1\)/.test(tc) && /Adidas Samba/.test(tc) && /1 annonce/.test(tc), '   la confirmation NOMME l’article écarté (sous son prix plancher)', tc.replace(/\s+/g, ' ').slice(0, 260));
        if (vp.width < 600) await capt(pg, `${tag}-sombre-remise`);
        await pg.getByRole('button', { name: /Oui, poser/ }).last().click({ timeout: 8000 });
        await pg.waitForTimeout(600);
        const p = action('poserremise')[0];
        dit(!!p && p.confirme === true && p.listingIds.join() === A, '   `poserremise` ne porte QUE l’article retenu', JSON.stringify(p));
      });
      dit(!errs.length, 'F. aucune erreur de page', errs.join(' | '));
      await ctx.close();
      if (vp.width < 600) {
        for (const [sc, attendu] of [[{ scope: true }, 'scope'], [{ panne: true }, 'pas-su']]) {
          remettre(sc);
          const o = await ouvrir(b, vp);
          await essaie('E-' + attendu, async () => {
            await o.pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=promo`, { waitUntil: 'domcontentloaded' });
            await o.pg.waitForSelector('[data-emk-rentable="pas-su"]', { timeout: 30000 });
            const r = await attr(o.pg, '[data-emk-rentable] [data-pas-su]', 'data-pas-su');
            const bouton = await o.pg.$('[data-emk-reconnecter]');
            dit(r === attendu && (attendu === 'scope' ? !!bouton : !bouton) && !(await o.pg.$('[data-emk-cout]')), `E. ${attendu} : dit, ${attendu === 'scope' ? '« Reconnecter eBay »' : 'aucun chiffre (jamais 0)'}`, String(r));
            if (attendu === 'scope') await capt(o.pg, `${tag}-sombre-scope`);
          });
          await o.ctx.close();
        }
      }
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
  console.log(`\n${okc} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
