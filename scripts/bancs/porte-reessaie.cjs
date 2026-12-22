require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════
// LA PORTE RÉESSAIE AVANT DE BLOQUER (21 déc., Julien EN LIGNE sur l'ordinateur : « Vérification indisponible — le contrôle
// d'accès n'a pas abouti »). Données inventées, vrai `dist/`, 1512 et 390 tactile, aucun accès production.
//   A  1er appel 503, 2e appel TENU 3 s puis 200 ⇒ jamais l'écran bloquant, l'app s'ouvre ; aucune lecture de boutique avant.
//   J  1er appel 401 (jeton pas encore vu par le serveur) ⇒ le jeton est renouvelé UNE fois, puis 200 ⇒ aucun écran bloquant.
//   K  app ouverte et vérifiée, puis la revérification de la minute prend deux 503 ⇒ l'app RESTE (aucun écran bloquant).
//   B  tous les appels 503 ⇒ l'écran bloquant (calme : UN « Réessayer »), aucune lecture de boutique ; puis le serveur répond
//      ⇒ l'écran part TOUT SEUL (sans toucher) et l'app s'ouvre.
// `window.__VRM_PORTE_DELAIS` raccourcit les délais en B seulement (A, J, K : les vrais délais de l'app).
// Rouge sur origin/main (A, J, K, B2).
// ═══════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4851;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const UID = '22222222-2222-2222-2222-222222222222';
const SESSION = { access_token: 'a.b.c', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.test' } };
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const CORE = '#vrm-contenu';
async function ouvrir(nav, { W, repondre, delais }) {
  const ctx = await nav.newContext({ viewport: { width: W, height: W < 600 ? 844 : 950 }, hasTouch: W < 600, isMobile: W < 600 });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(([s, d]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); if (d) window.__VRM_PORTE_DELAIS = d; } catch (_) {} }, [SESSION, delais || null]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const etat = { appels: 0, rafraichis: 0, privees: [], porteOk: false };
  await pg.route('**/auth/v1/**', (r) => { if (/grant_type=refresh_token/.test(r.request().url())) etat.rafraichis++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'a.b.d' + etat.rafraichis, refresh_token: 'r' + etat.rafraichis, expires_in: 3600, user: SESSION.user }) }); });
  await pg.route('**/rest/v1/**', (r) => {
    const u = decodeURIComponent(r.request().url());
    if (!etat.porteOk && !/select=owner&limit=1|select=id&limit=1/.test(u)) etat.privees.push(u.replace(/^.*rest\/v1\//, '').slice(0, 80));
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url();
    if (u.includes('mode=confidentialite')) {
      const n = ++etat.appels;
      const rep = await repondre(n, etat);
      if (rep.tenir) await new Promise((res) => setTimeout(res, rep.tenir));
      if (rep.status === 200) etat.porteOk = true;
      try { return await r.fulfill({ status: rep.status, contentType: 'application/json', body: JSON.stringify(rep.status === 200 ? { ok: true, uid: UID } : rep.status === 401 ? { ok: false, raison: 'session' } : { ok: false, raison: 'verification-indisponible' }) }); } catch (_) { return; }
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  // Relève de l'écran bloquant pendant tout le banc (toutes les 50 ms) : un écran bloquant d'un instant compte.
  await pg.addInitScript(() => { window.__vuBloque = []; setInterval(() => { const e = document.querySelector('[data-confidentialite]'); const v = e && e.getAttribute('data-confidentialite'); if (v && v !== 'verification' && window.__vuBloque.indexOf(v) < 0) window.__vuBloque.push(v); }, 50); });
  await pg.goto(`http://localhost:${PORT}/?tab=today`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, erreurs, etat };
}
const vuBloque = (pg) => pg.evaluate(() => window.__vuBloque.slice());
const shot = async (pg, nom) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); } };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of (process.env.LARGEURS || '1512,390').split(',').map(Number)) {
      console.log(`— ${W} px`);
      // A
      { const { ctx, pg, erreurs, etat } = await ouvrir(nav, { W, repondre: (n) => n === 1 ? { status: 503 } : n === 2 ? { status: 200, tenir: 3000 } : { status: 200 } });
        await pg.locator(CORE).first().waitFor({ timeout: 20000 }).catch(() => {});
        const vu = await vuBloque(pg);
        dit(vu.length === 0, `A${W} 503 puis lent puis OK : aucun écran bloquant`, vu.join(','));
        dit(await pg.locator(CORE).count() > 0, `A${W} l'app s'ouvre`);
        dit(etat.appels >= 2, `A${W} la vérification a été refaite`, String(etat.appels));
        dit(etat.privees.length === 0, `A${W} aucune lecture de boutique avant la vérification`, etat.privees.join(' '));
        dit(erreurs.length === 0, `A${W} aucune erreur JavaScript`, erreurs.join(' '));
        await ctx.close(); }
      // J
      { const { ctx, pg, etat } = await ouvrir(nav, { W, repondre: (n) => n === 1 ? { status: 401 } : { status: 200 } });
        await pg.locator(CORE).first().waitFor({ timeout: 20000 }).catch(() => {});
        const vu = await vuBloque(pg);
        dit(vu.length === 0, `J${W} 401 puis OK : aucun écran bloquant`, vu.join(','));
        dit(etat.rafraichis >= 1, `J${W} le jeton a été renouvelé avant de croire le 401`, String(etat.rafraichis));
        dit(await pg.locator(CORE).count() > 0, `J${W} l'app s'ouvre`);
        await ctx.close(); }
      // K
      { let panne = 0;
        const { ctx, pg, etat } = await ouvrir(nav, { W, repondre: () => panne > 0 ? (panne--, { status: 503 }) : { status: 200 } });
        await pg.locator(CORE).first().waitFor({ timeout: 20000 }).catch(() => {});
        await pg.evaluate(() => { window.__vuBloque.length = 0; });
        const avant = etat.appels; panne = 2;
        await pg.evaluate(() => { const ancien = Date.now; Date.now = () => ancien() + 61000; window.dispatchEvent(new Event('focus')); });
        await pg.waitForTimeout(5500);
        const vu = await vuBloque(pg);
        dit(vu.length === 0, `K${W} revérification 503 ×2 : l'app reste ouverte`, vu.join(','));
        dit(etat.appels - avant >= 3, `K${W} trois appels (deux ratés, un bon)`, String(etat.appels - avant));
        dit(await pg.locator(CORE).count() > 0, `K${W} l'espace privé reste monté`);
        await ctx.close(); }
      // B
      { let enPanne = true;
        const { ctx, pg, etat } = await ouvrir(nav, { W, delais: { essais: [200, 400, 800, 1600], fond: 1500, essai: 4000 }, repondre: () => enPanne ? { status: 503 } : { status: 200 } });
        const bloque = await pg.locator('[data-confidentialite="indisponible"]').waitFor({ timeout: 25000 }).then(() => true, () => false);
        dit(bloque, `B${W} toujours 503 : l'écran bloquant finit par venir`);
        dit(etat.appels >= 5, `B${W} …après cinq essais au moins`, String(etat.appels));
        dit(etat.privees.length === 0, `B${W} aucune lecture de boutique`, etat.privees.join(' '));
        dit(await pg.locator(CORE).count() === 0, `B${W} le cœur de l'app n'est pas monté`);
        const boutons = await pg.locator('[data-confidentialite] button').evaluateAll((bs) => bs.map((b) => ({ t: b.textContent.trim(), bord: getComputedStyle(b).borderStyle !== 'none' && parseFloat(getComputedStyle(b).borderWidth) > 0, h: b.getBoundingClientRect().height })));
        dit(boutons.filter((b) => b.bord).length === 1, `B${W} UN seul bouton (« Réessayer »), le reste en lien`, JSON.stringify(boutons));
        dit(boutons.every((b) => b.h >= 44), `B${W} cibles ≥ 44 px`, JSON.stringify(boutons.map((b) => b.h)));
        dit(await pg.locator('[data-porte-auto]').count() === 1, `B${W} il dit qu'il réessaie seul`);
        await shot(pg, `porte-bloquee-${W}`);
        const avant = etat.appels; enPanne = false;
        const parti = await pg.locator(CORE).first().waitFor({ timeout: 12000 }).then(() => true, () => false);
        dit(parti && await pg.locator('[data-confidentialite]').count() === 0, `B${W} le serveur revient : l'écran part tout seul, l'app s'ouvre`, `appels après : ${etat.appels - avant}`);
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log({ ok, ko }); process.exit(ko ? 1 : 0);
})();
