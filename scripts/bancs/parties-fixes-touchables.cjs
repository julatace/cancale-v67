// ════════════════════════════════════════════════════════════════════════════
//  BANC parties-fixes-touchables (17 déc., lot squelette-entete — coordination : « les parties fixes doivent être TOUCHABLES,
//  pas seulement dessinées »)
//
//  L'attente commune d'un écran (src/AttenteEcran.jsx, `.vrm-attente-cache`) cachait l'écran vrai ENTIER jusqu'à ~2,5 s (ses
//  données essentielles) : la rangée Sites · Comptes, déjà montée et sans donnée à attendre, n'était ni vue ni touchable. Elle
//  l'est maintenant (`.n-fsc-colle`, `[data-attente-tot]`) pendant que seule la zone des données attend.
//  Base inventée au volume (9 comptes Vinted), la lecture des données de l'écran RETENUE `LECTURE_LENTE` ms (8 000 par défaut).
//  Pour Achats (1512 : au téléphone, « Comptes » est dans la feuille du « ⋯ »), Ventes et Annonces (390 tactile et 1512), sombre :
//    P1 · « Comptes » est montré et touchable (visible, pointer-events, au-dessus à son centre, hors de tout inert) moins d'1 s
//         après le CHARGEMENT de la page (événement `load`), données encore en lecture ;
//    P2 · le toucher ouvre sa feuille (pendant la lecture) ;
//    P3 · CLS de la page = 0 jusqu'à l'écran prêt, et « Comptes » n'a pas bougé d'un pixel entre l'attente et l'écran prêt.
//  Rouge sur le code d'avant (P1 : caché jusqu'à l'écran prêt). `BANC_DIST=…` ; `CAS=ventes:390,…` ; captures dans CAPTURE_DIR.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'banc-parties-fixes');
const LENTE = Number(process.env.LECTURE_LENTE || 8000);
fs.mkdirSync(CAPT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 24 * 3600e3, user: { id: '22222222-2222-2222-2222-222222222222', email: 'vendeuse@exemple.test' } };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

const ETAT = (ecran) => {
  const b = [...document.querySelectorAll(`[data-fsc="${ecran}"] [data-fsc-ouvrir="comptes"], [data-fsc-ouvrir="comptes"]`)].find((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility === 'visible');
  if (!b) return { la: false };
  const cs = getComputedStyle(b), r = b.getBoundingClientRect();
  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const dessus = !!h && (h === b || b.contains(h));
  let pe = true; for (let q = b; q; q = q.parentElement) if (getComputedStyle(q).pointerEvents === 'none' && q === b) pe = false;
  return { la: true, pret: cs.visibility === 'visible' && cs.pointerEvents !== 'none' && pe && dessus && !b.closest('[inert]') && r.top >= 0 && r.bottom <= innerHeight,
    cache: !!b.closest('.vrm-attente-cache'), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
};
const LENT = { achats: /orders_purchased/, ventes: /orders_sold/, annonces: /_listings/ };
const CAS = String(process.env.CAS || 'achats:1512,ventes:390,ventes:1512,annonces:390,annonces:1512').split(',').map((c) => { const [e, w] = c.split(':'); return [e, Number(w)]; });

(async () => {
  const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
  const base = fabriquer({ comptes: 9 });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const [ecran, w] of CAS) {
    const tactile = w < 760;
    const nom = `${ecran} ${w}-sombre`;
    const ctx = await nav.newContext({ viewport: { width: w, height: tactile ? 844 : 945 }, hasTouch: tactile, isMobile: tactile, colorScheme: 'dark', timezoneId: 'Europe/Paris', locale: 'fr-FR' });
    try {
      await ctx.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_bienvenue_vue', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vinted_dark', 'true'); } catch (_) {}
        window.__cls = 0; window.__decalages = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; if (window.__decalages.length < 6) window.__decalages.push(Math.round(e.startTime) + 'ms ' + (e.sources || []).map((s) => (s.node && s.node.className ? String(s.node.className).slice(0, 40) : '?') + ' y' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y)).join(' ; ')); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
      }, SESSION);
      await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      await ctx.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
      let lus = 0;
      await ctx.route('**/rest/v1/**', async (route) => {
        const rq = route.request();
        if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
        const lent = LENT[ecran].test(decodeURIComponent(rq.url()));
        if (lent) await new Promise((r) => setTimeout(r, LENTE));
        let h = {}; try { h = await rq.allHeaders(); } catch (_) { return; }
        const rep = repondre(rq.url(), h.range, base);
        if (lent) lus++;
        return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
      });
      await ctx.route('**/api/**', (r) => { const u = r.request().url();
        const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : /mode=confidentialite/.test(u) ? { ok: true, uid: SESSION.user.id } : { ok: true };
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
      const pg = await ctx.newPage(); pg.setDefaultTimeout(10000);
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
      await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'load' });
      const t0 = Date.now();
      // P1 · prêt en moins d'1 s après `load` (sondé à chaque image).
      // (le temps est relevé jusqu'à 6 s pour être dit ; le verdict est < 1 s)
      const vu = await pg.waitForFunction(([src, e]) => (new Function('return ' + src)())(e).pret, [ETAT.toString(), ecran], { timeout: 6000, polling: 'raf' }).then(() => true).catch(() => false);
      const dt = Date.now() - t0;
      const prets = vu && dt < 1000;
      const e1 = await pg.evaluate(([src, e]) => (new Function('return ' + src)())(e), [ETAT.toString(), ecran]);
      const ecranPret = await pg.evaluate((e) => !!document.querySelector(`[data-attente-ecran="${e}"]:is([data-attente="pret"], [data-attente="plafond"])`), ecran);
      await pg.screenshot({ path: path.join(CAPT, `${ecran}-${w}-sombre-t1s.png`) });
      dit(prets && lus === 0, `P1 ${nom} : « Comptes » montré et touchable ${vu ? 'en ' + dt + ' ms après le chargement' : 'pas avant 6 s après le chargement'} (données pas encore lues${ecranPret ? ', écran déjà prêt' : ', écran encore en attente'})`, { e1, lus });
      if (!vu) continue;
      // P2 · le toucher ouvre sa feuille.
      await pg.mouse.click(e1.x + e1.w / 2, e1.y + e1.h / 2);
      const feuille = await pg.waitForSelector('[data-fsc-feuille="comptes"], [role="dialog"]', { state: 'visible', timeout: 3000 }).then(() => true).catch(() => false);
      dit(feuille, `P2 ${nom} : le toucher ouvre la feuille des comptes${lus === 0 ? ' (données encore en lecture)' : ''}`);
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
      // P3 · l'écran prêt : rien n'a bougé.
      await pg.waitForSelector(`[data-attente-ecran="${ecran}"]:is([data-attente="pret"], [data-attente="plafond"])`, { state: 'attached', timeout: LENTE + 30000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const e2 = await pg.evaluate(([src, e]) => (new Function('return ' + src)())(e), [ETAT.toString(), ecran]);
      const cls = await pg.evaluate(() => ({ v: Math.round((window.__cls || 0) * 10000) / 10000, d: window.__decalages }));
      dit(e2.la && e2.x === e1.x && e2.y === e1.y && e2.w === e1.w && e2.h === e1.h, `P3 ${nom} : « Comptes » à la même place, de la même taille, l'écran prêt`, { avant: e1, apres: e2 });
      dit(cls.v === 0, `P3 ${nom} : CLS de la page ${cls.v} (= 0)`, cls.d);
      dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
    } catch (e) { dit(false, `${nom} : le banc a tourné`, String(e && e.message || e).slice(0, 240)); }
    finally { await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {}); await ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} parties-fixes-touchables : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
