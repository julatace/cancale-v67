require('./_reglages-compat.cjs');   // une rangée de Paramètres s'ouvre depuis SA catégorie (téléphone)
// ═══════════════════════════════════════════════════════════════════════════
// BANC : « OFFRES ACCEPTÉES SEULES » — UN écran, un interrupteur par site (4 déc., chantier F1)
//        node scripts/bancs/offres-un-ecran.cjs   (BANC_PORT pour changer de port ; BANC_CAPTURES=<dossier>)
// ═══════════════════════════════════════════════════════════════════════════
// Sur l'app construite (dist/), à 390 px (tactile) et 1512 px, en sombre (défaut) et en clair :
//   1. Réglages › Ventes et colis porte la rangée ; l'écran montre UN interrupteur par site et par compte (Vinted ;
//      Leboncoin, Vestiaire, eBay par compte), TOUS éteints ;
//   2. allumer Vinted puis ANNULER ⇒ rien d'écrit, toujours éteint ;
//   3. allumer Leboncoin ⇒ la confirmation, « Oui » ⇒ allumé, `vrm_offres_auto_sites` du SEUL compte, au prix mini ;
//   4. allumer eBay ⇒ la confirmation, « Oui » ⇒ la route `autoregler` reçoit { seuil: { actif: true } } ET confirme ;
//      éteindre eBay ⇒ AUCUNE confirmation, la route reçoit actif: false sans confirme ;
//   5. aucune erreur de page ; les captures sont REGARDÉES (§6.2).
// Données inventées (dépôt public) ; la base et /api sont servies par le banc.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4577;
const CAPT = process.env.BANC_CAPTURES || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const U = { id: '11111111-2222-3333-4444-555555555555', email: 'banc@exemple.fr' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: U };
let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + String(detail).slice(0, 400) : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const LIGNES = {
  lbc_accounts: { accounts: { 'lbc-account:7a1': { id: '7a1', name: 'CompteA' } } },
  lbc_listings: { lectures: {} },
  vc_session: { id: '4410', at: new Date().toISOString(), comptes: { 4410: new Date().toISOString() } },
  vc_listings: { capturedAt: new Date().toISOString() },
  vc_ventes: { capturedAt: new Date().toISOString(), ventes: {} },
  ebay_comptes: { comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'banc_eb', principal: true, ajouteLe: 1, site: 'FR' }] },
};
const projette = (row, sel) => {
  if (!sel || sel === '*') return row; const out = {};
  for (const part of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue; const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[alias] = row[src]; continue; } if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v; }
  return out;
};

async function passe(nav, largeur, clair) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 1000 }, hasTouch: largeur < 600, isMobile: largeur < 600, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.addInitScript(([s, cl]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); if (cl) localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} }, [SESSION, clair]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: U }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = decodeURIComponent(metaVersData(r.request().url()));
    const j = (d) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: JSON.stringify(d) });
    if (r.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j([]);
    const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1];
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (id && LIGNES[id]) return j([projette({ id, data: LIGNES[id] }, sel)]);
    // La lecture groupée de l'app (`id=in.(a,b,c)`, projection `d_x:data->x`) : la vraie forme (§6.3).
    const dans = (/[?&]id=in\.\(([^)]*)\)/.exec(u) || [])[1];
    if (dans) return j(dans.split(',').filter((k) => LIGNES[k]).map((k) => projette({ id: k, owner: U.id, data: LIGNES[k] }, sel)));
    return j([]);
  });
  const appels = [];
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await pg.route('**/api/ebay*', (r) => {
    let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
    appels.push(b);
    if (b.action === 'autolire') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reglages: {}, journal: [], dernier: null }) });
    if (b.action === 'autoregler') {
      const on = !!(b.reglages && b.reglages.seuil && b.reglages.seuil.actif === true);
      if (on && b.confirme !== true) return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'confirmation' }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reglages: { seuil: { actif: on } }, allumes: on ? ['seuil'] : [] }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => !!document.querySelector('.vrm-set [data-categorie-ouvrir], [data-sous-ouvrir]'), null, { timeout: 25000 }).catch(() => {});
  const tag = `${largeur} px ${clair ? 'clair' : 'sombre'}`;
  await pg.locator('[data-sous-ouvrir="offres-auto-sites"]').click();
  await pg.waitForSelector('[data-offres-auto-un-ecran]', { timeout: 15000 });
  await pg.waitForFunction(() => document.querySelectorAll('[data-oas-etat="off"]').length >= 4, null, { timeout: 15000 }).catch(() => {});
  const etat = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-oas-ligne]')].map((e) => [e.getAttribute('data-oas-ligne'), e.getAttribute('data-oas-etat')])));
  const e0 = await etat();
  dit(e0.vinted_offres_auto === 'off' && e0['lbc:7a1'] === 'off' && e0['vc:4410'] === 'off' && e0['ebay:principal'] === 'off' && Object.keys(e0).length === 4, `${tag} : un interrupteur par site et par compte, tous éteints`, JSON.stringify(e0));
  if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `offres-un-ecran-${largeur}-${clair ? 'clair' : 'sombre'}.png`), fullPage: false }); }
  const confirmer = async (oui, capture) => {
    const f = pg.locator('.vrm-confirmation');
    await f.waitFor({ timeout: 8000 });
    if (capture) { await pg.waitForTimeout(600); await pg.screenshot({ path: capture }); }
    const boutons = f.locator('button');
    const n = await boutons.count();
    await boutons.nth(oui ? n - 1 : n - 2).click();
    await f.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
  };
  // 2. Vinted, puis Annuler.
  await pg.locator('[data-oas-interrupteur="vinted_offres_auto"]').click({ force: true });
  await confirmer(false);
  const vint = await pg.evaluate(() => localStorage.getItem('vinted_offres_auto'));
  dit((await etat()).vinted_offres_auto === 'off' && vint !== 'true', `${tag} : Vinted, « Annuler » ⇒ rien écrit, éteint`, String(vint));
  // 3. Leboncoin, oui.
  await pg.locator('[data-oas-interrupteur="lbc:7a1"]').click({ force: true });
  await confirmer(true, CAPT ? path.join(CAPT, `offres-un-ecran-confirmation-${largeur}-${clair ? 'clair' : 'sombre'}.png`) : '');
  await pg.waitForFunction(() => document.querySelector('[data-oas-ligne="lbc:7a1"]')?.getAttribute('data-oas-etat') === 'on', null, { timeout: 5000 }).catch(() => {});
  // Deux bascules rapides ne s'écrasent jamais : Vestiaire tout de suite après, puis les DEUX sont rangés.
  await pg.locator('[data-oas-interrupteur="vc:4410"]').click({ force: true });
  await confirmer(true);
  await pg.waitForFunction(() => { try { const c = JSON.parse(localStorage.getItem('vrm_offres_auto_sites')).comptes; return c['vc:4410'] && c['lbc:7a1']; } catch (_) { return false; } }, null, { timeout: 6000 }).catch(() => {});
  const oas = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_offres_auto_sites')); } catch (_) { return null; } });
  const c = oas && oas.comptes || {};
  dit((await etat())['lbc:7a1'] === 'on' && c['lbc:7a1'] && c['lbc:7a1'].accepter.actif === true && c['lbc:7a1'].accepter.pct === 100 && c['vc:4410'] && c['vc:4410'].accepter.actif === true && Object.keys(c).length === 2 && (await etat())['vc:4410'] === 'on', `${tag} : Leboncoin puis Vestiaire confirmés ⇒ les DEUX comptes allumés, au prix mini, rien d'autre`, JSON.stringify(oas));
  // 4. eBay oui, puis éteint sans confirmation.
  await pg.locator('[data-oas-interrupteur="ebay:principal"]').click({ force: true });
  await confirmer(true);
  await pg.waitForFunction(() => document.querySelector('[data-oas-ligne="ebay:principal"]')?.getAttribute('data-oas-etat') === 'on', null, { timeout: 8000 }).catch(() => {});
  const r1 = appels.filter((a) => a.action === 'autoregler');
  dit((await etat())['ebay:principal'] === 'on' && r1.length === 1 && r1[0].confirme === true && r1[0].reglages.seuil.actif === true, `${tag} : eBay confirmé ⇒ la route reçoit le seuil allumé ET la confirmation`, JSON.stringify(r1));
  await pg.locator('[data-oas-interrupteur="ebay:principal"]').click({ force: true });
  await pg.waitForFunction(() => document.querySelector('[data-oas-ligne="ebay:principal"]')?.getAttribute('data-oas-etat') === 'off', null, { timeout: 8000 }).catch(() => {});
  const r2 = appels.filter((a) => a.action === 'autoregler');
  const sansFeuille = (await pg.locator('.vrm-confirmation').count()) === 0;
  dit(sansFeuille && r2.length === 2 && r2[1].reglages.seuil.actif === false && r2[1].confirme !== true && (await etat())['ebay:principal'] === 'off', `${tag} : éteindre eBay ne demande rien, la route reçoit actif: false`, JSON.stringify(r2));
  await pg.waitForFunction(() => document.querySelector('[data-oas-interrupteur="ebay:principal"]')?.getAttribute('aria-disabled') !== 'true', null, { timeout: 5000 }).catch(() => {});
  if (CAPT) await pg.screenshot({ path: path.join(CAPT, `offres-un-ecran-${largeur}-${clair ? 'clair' : 'sombre'}-apres.png`) });
  dit(!erreurs.length, `${tag} : aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ port ' + PORT + ' : ' + e.code); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const l of [390, 1512]) for (const clair of [false, true]) await passe(nav, l, clair); }
  catch (e) { ko++; console.log('❌ le banc a levé — ' + (e && e.message)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌ ' + ko + ' contrôle(s) au rouge.' : '✅ Offres acceptées seules : un écran, un interrupteur par site, confirmé pour allumer.'}`);
  process.exit(ko ? 1 : 0);
})();
