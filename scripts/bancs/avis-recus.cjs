require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « TOUS LES AVIS REÇUS » (1er déc., lot avis-recus) — l'app RENDUE, 390 px tactile et 1512 px, clair et sombre.
//  Paramètres → Notifications : la rangée « Tous les avis reçus » (`data-np-avis-tous`) est ALLUMÉE par défaut (rien posé
//  dans push_prefs), son interrupteur fait 44 px au doigt, le toucher écrit `push_prefs.avisTous:false` en GARDANT le reste
//  de la ligne, le second toucher retire le champ (retour au défaut). Données INVENTÉES (le dépôt est public).
//  Lancer : npm run build && BANC_PORT=7991 SHOTS=<dossier> node scripts/bancs/avis-recus.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7991;
const SHOTS = process.env.SHOTS || '';
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '11111111-2222-3333-4444-555555555555';
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'camille.martin@exemple.test' } };
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'boutique_camille', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];
const PREFS = { familles: { messages: false }, avisSeuil: 2 };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
async function ouvrir(nav, vp, sombre) {
  const mobile = vp.width < 600;
  const ctx = await nav.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  const ecrits = [];
  let prefs = PREFS;
  await pg.addInitScript(([s, d]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_dark', JSON.stringify(d)); localStorage.setItem('vinted_last_backup', String(Date.now())); } catch (_) {} }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const req = r.request(); const u = decodeURIComponent(req.url());
    const j = (d) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() === 'PATCH') { const id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1]; try { const b = JSON.parse(req.postData() || '{}'); ecrits.push({ id, data: b.data }); if (id === 'push_prefs') prefs = b.data; } catch (_) {} return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id }]) }); }
    if (req.method() !== 'GET') { try { for (const l of JSON.parse(req.postData() || '[]')) { ecrits.push(l); if (l.id === 'push_prefs') prefs = l.data; } } catch (_) {} return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); }
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (u.includes('id=eq.push_prefs')) return j([{ data: prefs }]);
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pret: true, devices: 1 }) }));
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('.vrm-main') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(2000);
  const sous = pg.locator('[data-sous-ouvrir="push"]');
  if (await sous.count()) { await sous.first().click(); await pg.waitForTimeout(800); }
  // La rangée vit dans le volet repliable des types (details) : on l'ouvre s'il est fermé.
  await pg.evaluate(() => { const e = document.querySelector('[data-np-avis-choix]'); const d = e && e.closest('details'); if (d && !d.open) d.open = true; });
  await pg.waitForTimeout(400);
  return { ctx, pg, erreurs, ecrits };
}
(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width} px · ${sombre ? 'sombre' : 'clair'}`, mobile = vp.width < 600;
      console.log(`\n── ${T}`);
      const { ctx, pg, erreurs, ecrits } = await ouvrir(nav, vp, sombre);
      try {
        const ligne = pg.locator('[data-np-avis-tous]');
        await ligne.first().waitFor({ state: 'attached', timeout: 6000 }).catch(() => {});
        dit(await ligne.count() === 1 && await ligne.getAttribute('data-np-avis-tous') === 'on', `${T} · V1 « Tous les avis reçus » allumé par défaut (rien posé)`, String(await ligne.count()));
        const inter = ligne.locator('[role="switch"]');
        await ligne.scrollIntoViewIfNeeded().catch(() => {});
        const bb = await inter.boundingBox().catch(() => null);
        if (mobile) dit(!!bb && bb.height >= 43.5 && bb.width >= 43.5, `${T} · V2 l’interrupteur fait 44 px au doigt`, bb ? `${Math.round(bb.width)}×${Math.round(bb.height)}` : 'absent');
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 0, `${T} · V3 aucun débordement horizontal`, String(deb));
        if (SHOTS) { const zone = pg.locator('[data-np-avis-choix]').locator('xpath=ancestor::div[contains(@class,"vrm-notif-groupe-corps") or contains(@class,"vrm-np-ligne-col")][1]/..'); await (await zone.count() ? zone.first() : ligne).screenshot({ path: path.join(SHOTS, `avis-recus-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`) }).catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `avis-recus-${vp.width}-${sombre ? 'sombre' : 'clair'}-page.png`) }).catch(() => {}); }
        ecrits.length = 0;
        await inter.click().catch(() => {}); await pg.waitForTimeout(700);
        const p = ecrits.filter((l) => l.id === 'push_prefs').pop();
        dit(!!p && p.data.avisTous === false && p.data.avisSeuil === 2 && p.data.familles && p.data.familles.messages === false, `${T} · V4 éteint ⇒ push_prefs.avisTous:false écrit, le reste de la ligne GARDÉ`, JSON.stringify(p && p.data));
        dit(await ligne.getAttribute('data-np-avis-tous').catch(() => '') === 'off', `${T} · V5 la rangée dit « éteint »`);
        ecrits.length = 0;
        await inter.click().catch(() => {}); await pg.waitForTimeout(700);
        const p2 = ecrits.filter((l) => l.id === 'push_prefs').pop();
        dit(!!p2 && !('avisTous' in p2.data) && p2.data.avisSeuil === 2, `${T} · V6 rallumé ⇒ le champ retiré (retour au défaut), le reste GARDÉ`, JSON.stringify(p2 && p2.data));
        dit(erreurs.length === 0, `${T} · aucune erreur d’app`, erreurs.join(' | ').slice(0, 200));
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
