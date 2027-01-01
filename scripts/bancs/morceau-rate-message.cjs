// ════════════════════════════════════════════════════════════════════════════
//  BANC « UN MORCEAU RATÉ : CE QUI TOMBE, CE QUI EST DIT » (30 nov., robustesse-ouverture)
//  Récit : docs/passation/2026-11-30-robustesse-ouverture.md (suite de 2026-11-29-banc-offres-objectif.md).
//
//    npm run build && node scripts/bancs/morceau-rate-message.cjs [dist]     SHOTS=<dossier> (captures) · SEUL=P,M,N
//
//  La vraie app (`dist/`), servie par un vrai serveur local qui refuse (404) UN morceau, à 390 px (tactile) et 1512 px :
//    P · le morceau de la pilule « Mettre à jour » et de l'aide d'installation (`AppInstallable-*.js`) refusé :
//        l'app s'affiche (Ma journée posée), AUCUN « Mettre à jour VRM » — seul ce qui vient de ce morceau manque.
//        Avant : le dernier filet de main.jsx remplaçait l'app ENTIÈRE par « Mettre à jour VRM ».
//    M · le morceau de Réglages refusé, le serveur sert la MÊME version que la page : « Cet écran ne s'est pas
//        chargé », VRM à jour, UN bouton « Recharger », aucun rechargement tout seul — jamais « une nouvelle version
//        est en ligne » (faux : aucune n'est sortie).
//    N · le même morceau refusé, le serveur annonce une AUTRE version (`/version-app.json`) : la page se relit une
//        fois (garde des rechargements), puis l'écran dit « une nouvelle version est en ligne » (vrai).
//  Jugé sur `data-mettre-a-jour-vrm` (l'état rendu) et sur le texte comparé aux phrases de src/i18n/langues/fr-accueil.js.
//  Données inventées (_base-volume.cjs) ; rien ne sort de la machine (garde réseau des bancs).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = Number(process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-morceau-rate-message');
const SEUL = process.env.SEUL ? String(process.env.SEUL).split(',') : null;
const veut = (n) => !SEUL || SEUL.includes(n);
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ morceau-rate-message : pas de build (npm run build)'); process.exit(1); }
const base = fabriquer({ ventes: 40, achats: 20, annonces: 40 });

// Les phrases attendues, lues à leur source (fr-accueil.js est un module ES : on lit ses paires clé/valeur).
const FR = {};
for (const m of fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', 'fr-accueil.js'), 'utf8').matchAll(/^\s*"([\w.]+)":\s*"((?:[^"\\]|\\.)*)",?\s*$/gm)) FR[m[1]] = JSON.parse('"' + m[2] + '"');
const PILULE_NOUVELLE = FR['maj.ile'] || '(clé maj.ile absente)';   // (1er janv. 2027) la phrase courte de la pilule
const PHRASE_NOUVELLE = FR['maj.texte'], PHRASE_MEME = FR['maj.ecran.texteMeme'] || '(clé maj.ecran.texteMeme absente)';

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null && d !== '' ? ' — ' + String(d).slice(0, 260) : '')); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const site = { refuse: null, autreVersion: false };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (f === '/version-app.json' && site.autreVersion) { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return r.end('{"index":"/assets/index-AutreVersion9.js"}'); }
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p) || (site.refuse && site.refuse.test(f))) { r.writeHead(404, { 'content-type': 'text/plain' }); return r.end('The page could not be found'); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const assets = fs.readdirSync(path.join(DIST, 'assets'));
const nomDe = (re) => assets.find((f) => re.test(f)) || '';
const echappe = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&'));
const INSTALLABLE = nomDe(/^AppInstallable-[\w-]+\.js$/), REGLAGES = nomDe(/^Reglages-[\w-]+\.js$/);

async function contexte(b, vp) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', serviceWorkers: 'block', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); } catch (_) {} });
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }).catch(() => {});
    const h = await rq.allHeaders();
    const rep = repondre(rq.url(), h.range, base);
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
  return ctx;
}
const etat = (pg) => pg.evaluate(() => {
  const m = document.querySelector('[data-mettre-a-jour-vrm]');
  return { maj: m ? m.getAttribute('data-mettre-a-jour-vrm') : null, texte: m ? m.innerText : '', boutons: m ? [...m.querySelectorAll('button')].map((b) => b.textContent.trim()) : [],
    pleinEcran: !!(m && !document.querySelector('.vrm-main')), main: !!document.querySelector('.vrm-main'),
    journee: !!document.querySelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]') };
}).catch(() => ({ maj: null, texte: '', boutons: [], main: false, journee: false }));

(async () => {
  console.log('dist : ' + DIST + ' · morceaux : ' + INSTALLABLE + ', ' + REGLAGES);
  dit(!!INSTALLABLE && !!REGLAGES, 'le build porte les deux morceaux visés');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] }).catch(() => chromium.launch());
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 982 }]) {
      const L = vp.width;
      if (veut('P')) {
        site.refuse = echappe(INSTALLABLE); site.autreVersion = false;
        const ctx = await contexte(b, vp); const pg = await ctx.newPage();
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        // L'état réel : Ma journée posée, ou « Mettre à jour VRM » à sa place (jamais un délai fixe pour juger).
        await pg.waitForFunction(() => document.querySelector('[data-mettre-a-jour-vrm]') || document.querySelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]'), null, { timeout: 60000 }).catch(() => {});
        // Le morceau secondaire part après l'app : on attend qu'il ait été demandé et refusé (réseau calme).
        await pg.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
        const e = await etat(pg);
        await pg.screenshot({ path: path.join(SHOTS, `P-pilule-ratee-${L}.png`) }).catch(() => {});
        dit(e.journee && e.main, `P ${L} morceau de la pilule refusé : l'app s'affiche (Ma journée posée)`, JSON.stringify(e));
        dit(e.maj == null, `P ${L} aucun « Mettre à jour VRM » (ni plein écran ni ailleurs)`, e.maj + ' · ' + e.texte.slice(0, 120));
        await ctx.close();
      }
      if (veut('M')) {
        site.refuse = echappe(REGLAGES); site.autreVersion = false;
        const ctx = await contexte(b, vp); const pg = await ctx.newPage();
        let chargements = 0; pg.on('load', () => { chargements++; });
        await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-mettre-a-jour-vrm]', { timeout: 60000 }).catch(() => {});
        // Le message suit la version relue : on attend un état FINAL (jamais « inconnu » tant que le serveur répond).
        await pg.waitForFunction(() => { const m = document.querySelector('[data-mettre-a-jour-vrm]'); return m && m.getAttribute('data-mettre-a-jour-vrm') !== 'inconnu'; }, null, { timeout: 10000 }).catch(() => {});
        const e = await etat(pg);
        await pg.screenshot({ path: path.join(SHOTS, `M-meme-version-${L}.png`) }).catch(() => {});
        dit(e.maj === 'meme', `M ${L} même version en ligne : l'écran dit « ${FR['maj.ecran.titre']} » (data-mettre-a-jour-vrm="meme")`, e.maj + ' · ' + e.texte.slice(0, 160));
        dit(!e.texte.includes(PHRASE_NOUVELLE) && !/nouvelle version/i.test(e.texte), `M ${L} jamais « une nouvelle version est en ligne »`, e.texte.slice(0, 200));
        dit(e.texte.includes(PHRASE_MEME), `M ${L} la phrase dit que VRM est à jour`, e.texte.slice(0, 200));
        dit(e.boutons.length === 1 && e.boutons[0] === FR['maj.ecran.bouton'], `M ${L} UN bouton « ${FR['maj.ecran.bouton']} »`, JSON.stringify(e.boutons));
        // (17 déc., urgence-ecran) Même version : UN rechargement silencieux d'abord (Safari garde le module raté pour la page), puis la carte.
        dit(chargements <= 2, `M ${L} au plus UN rechargement tout seul (jamais une boucle)`, chargements + ' chargement(s)');
        await ctx.close();
      }
      if (veut('N')) {
        site.refuse = echappe(REGLAGES); site.autreVersion = true;
        const ctx = await contexte(b, vp); const pg = await ctx.newPage();
        let chargements = 0; pg.on('load', () => { chargements++; });
        await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        // La page se relit (une fois) vers la version annoncée, puis le morceau rate encore : l'écran le dit.
        await pg.waitForFunction(() => { const m = document.querySelector('[data-mettre-a-jour-vrm]'); return m && m.getAttribute('data-mettre-a-jour-vrm') !== 'inconnu'; }, null, { timeout: 60000 }).catch(() => {});
        await attendre(500);
        const e = await etat(pg);
        await pg.screenshot({ path: path.join(SHOTS, `N-nouvelle-version-${L}.png`) }).catch(() => {});
        dit(e.maj === 'nouvelle', `N ${L} une autre version en ligne : « Mettre à jour VRM » (data-mettre-a-jour-vrm="nouvelle")`, e.maj + ' · ' + e.texte.slice(0, 160));
        dit(e.texte.includes(PILULE_NOUVELLE), `N ${L} la phrase « nouvelle version de VRM » (vraie ici)`, e.texte.slice(0, 200));
        // (1er janv. 2027, Julien : « ça fait un énorme truc en plein milieu ») la petite pilule, en haut, qui se touche ; aucun voile.
        const g = await pg.evaluate(() => { const c = document.querySelector('[data-mettre-a-jour-vrm]'); if (!c) return null; const r = c.getBoundingClientRect(), b = c.querySelector('[data-mettre-a-jour-geste]').getBoundingClientRect(), d = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const voile = [...document.querySelectorAll('.vrm-garde-feuille')].some((v) => getComputedStyle(v).pointerEvents !== 'none'); return { h: Math.round(r.height), haut: Math.round(r.top), l: Math.round(r.width), g: Math.round(r.left), dr: Math.round(innerWidth - r.right), bouton: Math.round(b.height), touche: !!(d && d.closest('[data-mettre-a-jour-geste]')), voile, n: document.querySelectorAll('[data-mettre-a-jour-vrm], .vrm-maj').length }; });
        dit(!!g && g.h <= 60 && g.haut >= 56 && g.haut <= 90 && g.l <= 400 && Math.abs(g.g - g.dr) <= 2 && g.bouton >= 44 && g.touche && !g.voile && g.n === 1, `N ${L} une petite pilule en haut, centrée, touchable, une seule, sans voile`, JSON.stringify(g));
        dit(chargements <= 3, `N ${L} jamais une boucle de rechargements`, chargements + ' chargement(s)');
        await ctx.close();
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log('  captures : ' + SHOTS);
  console.log(ko ? `\n❌ morceau-rate-message : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ morceau-rate-message : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); srv.close(); process.exit(1); });
