// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TOUCHER SOUS WEBKIT » (30 nov. — Julien, iPhone : « l'app bug trop », juste après la garde du toucher
//  fantôme, src/toucherJuste.js). Récit : docs/passation/2026-11-30-bugs-iphone.md
//
//    node scripts/bancs/toucher-webkit.cjs [dist]        NAVIGATEUR=webkit (le moteur de Safari ; la CI l'installe)
//    ECRANS=journee,ventes,… · SHOTS=<dossier>
//
//  toucher-juste.cjs joue de vrais doigts par CDP : Chromium seulement. Ici, le MOTEUR DE SAFARI (WebKit, appareil
//  « iPhone 13 », tactile) touche, avec `page.touchscreen.tap`, chaque bouton visible d'un écran POSÉ (au plus 14 par écran,
//  rien d'irréversible), et revient. Jugé, pour chaque toucher :
//    W1 · la garde de l'app n'arrête AUCUN toucher sur un écran posé (`window.__vrmToucherJuste.arretes` reste à 0) —
//         un toucher avalé est un bouton qui « ne fait rien » ;
//    W2 · aucune erreur JS.
//  Rapporté (pour savoir ce que WebKit donne au `click` d'un doigt) : `pointerType`, `pointerId`, `detail` du clic.
//
//  (30 nov., robustesse-ouverture — rouge sur chaque PR depuis #1520, « … due to access control checks » sur
//  /version-app.json et les lectures de bordereaux) Mesuré sous WebKit (récit : docs/passation/2026-11-30-robustesse-
//  ouverture.md) : ces « erreurs » tombaient TOUTES à la milliseconde où le BANC relançait la page (`goto`), jamais
//  ailleurs. L'app retire `?tab=` de l'adresse dès qu'elle l'a lu : le banc croyait l'écran quitté après CHAQUE toucher et
//  rechargeait la page, coupant les lectures en vol (vérification de version, PDF des bordereaux). WebKit écrit chaque
//  chargement ainsi coupé « Fetch API cannot load … due to access control checks. » dans sa console, et Playwright
//  (WebKit) rend ces lignes comme des `pageerror`. Ni une erreur de l'app, ni une requête refusée par CORS. Désormais :
//    · l'écran courant se lit où l'app le pose (`history.state.vrmTab`), plus dans l'adresse : la page n'est relancée
//      que si le toucher a VRAIMENT changé d'écran ;
//    · un chargement coupé PAR UNE NAVIGATION DU BANC (pendant son `goto`) n'est pas une erreur de l'app ; le même
//      message hors d'une navigation du banc (un vrai refus CORS) reste une faute W2.
//  (1er déc.) « W2 journee : Context is stopped », au hasard en CI (#1565, #1571, #1547) : le rejet d'une lecture de l'ANCIEN
//  document que le `goto` du banc a arrêté, parfois rendu par Playwright juste après la fin du `goto`. Accepté pendant la
//  navigation du banc et dans les 3 s qui suivent, faute partout ailleurs (règle et contrôle : _erreur-coupee.cjs,
//  scripts/tests/erreur-coupee-webkit.cjs).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const PW = require(path.join(RACINE, 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 200, achats: 100, annonces: 200 });
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = +(process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const ECRANS = String(process.env.ECRANS || 'journee,ventes,achats,compta,messages,annonces').split(',');
const SHOTS = process.env.SHOTS || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
// Ce que WebKit écrit d'un chargement coupé par la navigation du banc (et que Playwright rend en `pageerror`, préfixe retiré) :
// la règle est dans _erreur-coupee.cjs (1er déc. : « Context is stopped » aussi, dans les 3 s qui suivent un `goto` du banc).
const { chargementCoupeParLeBanc } = require('./_erreur-coupee.cjs');

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': 'no-cache' }); return r.end(gz.get(p));
  }
  r.writeHead(200, { 'content-type': t, 'cache-control': 'no-cache' }); r.end(fs.readFileSync(p));
}).listen(PORT);

function sondes() {
  const T = { clics: [] };
  window.__vrmToucherWk = T;
  addEventListener('click', (e) => { if (!e.isTrusted) return; T.clics.push({ type: e.pointerType || '(aucun)', id: typeof e.pointerId === 'number' ? e.pointerId : null, detail: e.detail, cible: (e.target && e.target.localName) || '' }); }, true);
}

(async () => {
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] });
  const fautes = []; const formes = new Map();
  try {
    const dev = PW.devices['iPhone 13'];
    const ctx = await nav.newContext({ ...dev, locale: 'fr-FR', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
    await ctx.addInitScript(sondes);
    await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    await ctx.route('**/rest/v1/**', async (route) => {
      const rq = route.request();
      if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      const h = await rq.allHeaders();
      const rep = repondre(rq.url(), h.range, base);
      return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
    });
    await ctx.route('**/api/**', (r) => { const u = r.request().url();
      const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
        : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
    console.log(`${NAVIGATEUR} · iPhone 13 · tactile · ${path.relative(process.cwd(), DIST) || DIST}`);
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    for (const id of ECRANS) {
      const pg = await ctx.newPage();
      const erreurs = []; let coupees = 0, navBanc = false, finNav = -Infinity;
      pg.on('pageerror', (e) => { const m = String(e.message || '');
        if (chargementCoupeParLeBanc(m, { navBanc, depuisFinNav: Date.now() - finNav })) { coupees++; return; }   // coupé par le `goto` du banc lui-même
        erreurs.push(m.slice(0, 160)); });
      const aller = async (o) => { navBanc = true; try { await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', ...o }); } finally { navBanc = false; finNav = Date.now(); } };
      const ecranOuvert = () => pg.evaluate(() => { const s = history.state; return (s && typeof s.vrmTab === 'string' ? s.vrmTab : '') + '|' + ((s && s.vrmSub) || ''); }).catch(() => '?');
      await aller({ timeout: 120000 });
      await pg.waitForSelector('[data-attente-ecran][data-attente="pret"], [data-attente-ecran][data-attente="plafond"]', { timeout: 60000 }).catch(() => {});
      await attendre(4000);
      const ecranPose = await ecranOuvert();
      const cs = await pg.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [data-fiche-ligne], summary, label')) {
          if (el.closest('[data-copie-ecran], #vrm-apercu, .vrm-attente-cache, [inert]') || el.disabled) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 20 || r.height < 20 || r.top < 60 || r.bottom > innerHeight - 90 || r.left < 0 || r.right > innerWidth) continue;
          const lib = ((el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 40);
          if (/supprim|effac|accept|envoy|imprim|pay|abonn|déconnect|deconnect|publier|retir|annuler la vente|valider|confirmer|vider|commander/i.test(lib)) continue;
          out.push({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + Math.min(r.height / 2, 22)), lib });
          if (out.length >= 14) break;
        }
        return out;
      }).catch(() => []);
      let partis = 0, relances = 0;
      for (const c of cs) {
        const avant = await pg.evaluate(() => ({ a: window.__vrmToucherJuste ? window.__vrmToucherJuste.arretes : 0, n: window.__vrmToucherWk.clics.length })).catch(() => ({ a: 0, n: 0 }));
        await pg.touchscreen.tap(c.x, c.y).catch(() => {});
        await attendre(600);
        const apres = await pg.evaluate(() => ({ a: window.__vrmToucherJuste ? window.__vrmToucherJuste.arretes : 0, n: window.__vrmToucherWk.clics.length, d: window.__vrmToucherWk.clics.slice(-1)[0] || null })).catch(() => ({ a: 0, n: 0 }));
        if (apres.n > avant.n) partis++;
        if (apres.d) { const k = `${apres.d.type} · id ${apres.d.id} · detail ${apres.d.detail}`; formes.set(k, (formes.get(k) || 0) + 1); }
        if (apres.a > avant.a) fautes.push(`W1 ${id} : la garde a arrêté le toucher de « ${c.lib} » (écran posé)`);
        for (let i = 0; i < 2; i++) { await pg.keyboard.press('Escape').catch(() => {}); await attendre(150); }
        if (await ecranOuvert() !== ecranPose) { relances++; await aller({}).catch(() => {}); await pg.waitForSelector('[data-attente-ecran][data-attente="pret"]', { timeout: 30000 }).catch(() => {}); await attendre(1500); }
      }
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `toucher-webkit-${id}.png`) }).catch(() => {});
      for (const e of erreurs) fautes.push(`W2 ${id} : ${e}`);
      console.log(`  ${id.padEnd(9)} ${cs.length} touchers, ${partis} clics, ${erreurs.length} erreur(s) · ${relances} relance(s) de la page, ${coupees} chargement(s) coupé(s) par elles (écran ${ecranPose})`);
      await pg.close();
    }
    await ctx.close();
  } finally { await nav.close(); srv.close(); }
  console.log('  formes du clic d\'un doigt : ' + ([...formes].map(([k, n]) => `${k} (${n}×)`).join(' ; ') || '(aucun clic)'));
  for (const f of fautes) console.log('  ✗ ' + f);
  console.log(fautes.length ? `\n${fautes.length} faute(s)` : '\n✅ toucher-webkit : aucun toucher avalé, aucune erreur');
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
