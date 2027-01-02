// ════════════════════════════════════════════════════════════════════════════
//  BANC « OUVERTURE » (15 nov.) — Julien : « L'app bug quand je l'ouvre, je veux
//  que tu améliores l'onglet de chargement. » Le même jour, une dizaine de mises
//  en ligne : l'app posée sur l'iPhone rouvre une version GARDÉE (service worker)
//  qui réclame des morceaux que le serveur n'a plus.
//
//    node scripts/bancs/ouverture.cjs <dist-A> <dist-B>
//      deux builds DIFFÉRENTS du même arbre (deux `npx vite build --outDir …` de
//      suite : l'horodatage du build change les empreintes) — A est « l'ancienne
//      mise en ligne », B « la nouvelle ». Sans arguments : BANC_DIST_A / BANC_DIST_B.
//    BANC_PORT=…  SHOTS=<dossier> (captures)  SEUL=<n° de scénario>  DEBUG=1
//
//  Tout est servi par de VRAIS serveurs locaux (aucune route Playwright : une route
//  coupe le cache HTTP et le service worker verrait chaque ouverture comme un
//  rechargement forcé — ouverture-instantanee.cjs l'a mesuré). La base est
//  INVENTÉE (_base-volume.cjs, 1 000 annonces) et servie sous son vrai nom vers
//  127.0.0.1 ; un serveur « Vercel » sert le dossier de la mise en ligne COURANTE
//  et répond 404 à un fichier qu'il n'a pas (comme Vercel : aucune « Skew
//  Protection » sur le plan Hobby).
//
//  Scénarios (iPhone 390 tactile, service worker actif) :
//   1  ouverture à froid (version A) : Ma journée, aucune erreur ; l'écran de
//      chargement a la couleur de la page de l'app et la forme de l'écran ;
//      la transition (une image par rAF) ne passe jamais par le blanc.
//   2  A rangée par le service worker, puis mise en ligne de B, l'app rouverte :
//      B s'affiche, AUCUNE erreur « default » / « preload CSS » / « dynamically
//      imported module », AUCUN garde-fou d'écran, au plus UN rechargement.
//   3  l'app restée ouverte sur A pendant la mise en ligne, puis un écran jamais
//      ouvert (morceau à la demande absent du serveur) : UN rechargement, puis B,
//      jamais un écran tombé ni une boucle.
//   4  un morceau à la demande qui rate pour de vrai (même version en ligne) :
//      l'écran « Mettre à jour VRM » avec UN bouton, UN rechargement silencieux, jamais deux
//      — jamais `undefined … default` ni « Cet écran a un souci ».
//  10  (5 déc.) première image grise : une version noire laisse sa copie d'écran, B en ligne, réouverture ×4 CPU :
//      aucune image plus sombre que #0B0B0D jusqu'à l'écran prêt (film CDP). BANC_MUTANT=boot-noir ⇒ rouge.
//   9  (5 déc.) l'app ouverte sur A, B mis en ligne, elle part au second plan et revient : B sans geste (9a) ;
//      un champ en cours de saisie ⇒ pas de rechargement, « Mettre à jour » proposé (9b).
//   8  la transition ralentie dix fois : une capture au milieu du fondu.
//  14  (28 déc.) l'app ouverte sur A voit B en ligne : B est rangée avant le retour au premier plan, puis s'ouvre sans
//      qu'aucun de ses fichiers d'ouverture passe par le serveur (A = un build qui préchauffe ; B = tout autre build).
//   5  sombre : le même, en sombre (#0B0B0D), la barre d'état assortie.
//   6  réseau lent (> 15 s sous la forme de l'écran, > 8 s le logo seul) : une phrase utile et UN geste « Recharger ».
//   7  `prefers-reduced-motion` : rien ne bouge, la sortie est immédiate.
//  13  (20 déc.) LES VAGUES DE LECTURES de Ventes : processeur libre, la base répond en 1 s ; au plus `VAGUES_13` (6) vagues
//      de lectures jusqu'à l'écran prêt — des lectures remises en série ajoutent des vagues. BANC_MUTANT=serie ⇒ rouge.
//  12  (5 déc.) LES N° SOUS RÉSEAU LENT : ventes récentes et annonces neuves sans N° numérotées dans la même fenêtre — aucun
//      N° porté deux fois, aucune renumérotation, tout N° donné au pool, aucun N° posé changé (forme réelle des données).
//  11  (5 déc.) LA VITESSE de Ventes (`BANC_ECRAN` pour un autre écran), 390 tactile, CPU ×4, 4G lente (150 ms, 1,6 Mbit/s) :
//      à froid, puis deux fois à chaud (service worker et copie d'écran rangés) — premier rendu, copie datée à l'écran, écran
//      PRÊT avec ses vraies données, JS reçu, lectures, octets servis par la base, tâches longues. `SEUILS_11` : les cibles (CI
//      « Vitesse d'ouverture »). Sans sonde par image ni film (ils coûtaient le processeur mesuré). DEBUG=1 : ce que l'écran
//      attend, ses lectures, la taille du DOM ; PROFIL=<f> / TRACE=<f> : profil processeur / trace Chrome de la 2e ouverture (TRACE_CAT=<cat,…> : catégories en plus, ex. le coût par sélecteur).
//  Données inventées ; rien ne sort de la machine (garde réseau des bancs).
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));

const DIST_A = path.resolve(process.argv[2] || process.env.BANC_DIST_A || '');
const DIST_B = path.resolve(process.argv[3] || process.env.BANC_DIST_B || '');
const PORT = Number(process.env.BANC_PORT || (20000 + Math.floor(Math.random() * 20000)));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ouverture');
const SEUL = process.env.SEUL ? String(process.env.SEUL).split(',') : null;
const DEBUG = !!process.env.DEBUG;
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}

// (19 déc., ventes-rapide) BASE_COMPTES / BASE_VENTES : une autre échelle (ex. 5 comptes, 4 000 ventes) — diagnostic ; la CI garde 4 et la base d'avant.
let base = fabriquer({ comptes: Number(process.env.BASE_COMPTES) || 4, volumeReel: true, annonces: 1000, ...(Number(process.env.BASE_VENTES) > 0 ? { ventes: Number(process.env.BASE_VENTES) } : {}), ...(process.env.BASE_FORME_REELLE ? { formeReelle: true, annoncesNeuves: Number(process.env.BASE_FORME_REELLE) || 6 } : {}) });   // BASE_FORME_REELLE=<n> : N° sous les noms que l'app lit, n annonces neuves par compte

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le scénario a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 220)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const veut = (n) => !SEUL || SEUL.includes(String(n));

// ── Le serveur « Vercel » : le dossier de la mise en ligne COURANTE ─────────────
const site = { dist: DIST_A, lent: 0, coupe: false, refuse: null, journal: [], latenceBase: Number(process.env.BANC_LATENCE_BASE) || 0 };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const servi = (r, statut, entetes, corps) => { try { r.writeHead(statut, entetes); r.end(corps); } catch (e) { if (process.env.LOG_BASE) console.log('SERVI KO', statut, e.message, JSON.stringify(entetes).slice(0, 300)); } };
const srv = http.createServer((q, r) => {
  if (site.coupe) { r.destroy(); return; }
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (f.startsWith('/api/')) {
    q.resume();
    const corps = /mode=equipe/.test(q.url) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(q.url) ? { ok: true, acces: true, statut: 'active', configure: true }
      : { ok: true, pret: true };
    return servi(r, 200, { 'content-type': 'application/json', 'cache-control': 'no-store' }, JSON.stringify(corps));
  }
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(site.dist, f);
  const absent = !p.startsWith(site.dist) || !fs.existsSync(p) || fs.statSync(p).isDirectory();
  site.journal.push({ t: Date.now(), u: f, s: absent ? 404 : 200 });
  if (site.bloque && site.bloque.test(f)) return;   // la requête reste pendue (réseau qui n'avance plus)
  if (absent || (site.refuse && site.refuse.test(f))) return setTimeout(() => servi(r, 404, { 'content-type': 'text/plain' }, 'The page could not be found'), site.lent ? 200 : 0);
  const t = types[path.extname(p)] || 'application/octet-stream'; let b = fs.readFileSync(p);
  // « Comme Safari peut le faire » : un rechargement de la page qui n'arrive PAS au service worker marqué
  // `no-cache` (le mode de cache d'une navigation rechargée n'est pas le même partout). Le service worker
  // servi est le vrai, à une ligne près : il ne distingue plus un rechargement d'une ouverture.
  if (f === '/sw.js' && site.rechargementSimple) b = Buffer.from(String(b).replace(/const voulueFraiche = [^;]+;/, 'const voulueFraiche = false;'));
  const gz = /javascript|css|html|json|svg/.test(t);
  if (gz) b = zlib.gzipSync(b, { level: 4 });
  const cc = f.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate';
  setTimeout(() => servi(r, 200, { 'content-type': t, ...(gz ? { 'content-encoding': 'gzip' } : {}), 'cache-control': cc }, b), site.lent);
});

// ── La base inventée sous son vrai nom (https, certificat jetable) ──────────────
const HOTE_BASE = 'lgonxzrzjcqthjtbdpzo.supabase.co';
const PORT_BASE = PORT < 50000 ? PORT + 15000 : PORT - 15000;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer, range, range-unit, x-client-info, accept-profile, content-profile, x-vrm-equipe', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS, HEAD', 'access-control-expose-headers': 'Content-Range' };
function certificat() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ouv-'));
  const k = path.join(dir, 'cle.pem'), c = path.join(dir, 'cert.pem');
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=' + HOTE_BASE, '-addext', 'subjectAltName=DNS:' + HOTE_BASE], { stdio: 'ignore' });
  const x = { key: fs.readFileSync(k), cert: fs.readFileSync(c) };
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return x;
}
// (5 déc.) HTTP/2 comme Supabase en ligne (multiplexé) : en HTTP/1.1, Chromium n'ouvre que 6 connexions par hôte et les ~100
// lectures de l'ouverture faisaient la queue — un goulot que la production n'a pas. `BANC_H1=1` : l'ancien serveur.
const srvBase = (process.env.BANC_H1 ? require('https').createServer : (o, f) => require('http2').createSecureServer({ ...o, allowHTTP1: true }, f))(certificat(), (q, r) => {
  if (site.coupe) { r.destroy(); return; }
  if (process.env.LOG_BASE && /label/.test(q.url)) console.log('BASE', q.method, q.url.slice(0, 160), JSON.stringify(q.headers).slice(0, 300));
  if (q.method === 'OPTIONS') return servi(r, 204, CORS, '');
  if (/\/auth\/v1\//.test(q.url)) { q.resume(); return servi(r, 200, { ...CORS, 'content-type': 'application/json' }, '{}'); }
  if (!/\/rest\/v1\//.test(q.url)) { q.resume(); return servi(r, 404, CORS, ''); }
  let recu = ''; q.on('data', (d) => { recu += d; });
  q.on('end', async () => {
    if (q.method !== 'GET' && q.method !== 'HEAD') {
      let d = []; try { const x = JSON.parse(recu || '[]'); d = Array.isArray(x) ? x : [x]; } catch (_) {}
      return servi(r, 201, { ...CORS, 'content-type': 'application/json' }, JSON.stringify(d));
    }
    // (5 déc., scénario 12) Les ventes et les dressings TENUS, rendus ENSEMBLE quand les deux familles ont été demandées :
    // l'ordre d'arrivée ne dépend plus de la vitesse du réseau (une requête tenue, jamais un délai fixe).
    if (site.tenir && /_orders_sold|_listings/.test(q.url) && !site.tenir.lache) {
      const f = /_orders_sold/.test(q.url) ? 'ventes' : 'dressings';
      await new Promise((ok) => { site.tenir.attente.push(ok); site.tenir.vues.add(f); if (site.tenir.vues.size === 2) setTimeout(() => { site.tenir.lache = true; for (const x of site.tenir.attente.splice(0)) x(); }, 200); });
    }
    // (20 déc., ventes-3s) BANC_LATENCE_BASE=<ms> : chaque lecture de la base répond après ce délai (le serveur, pas le réseau
    // émulé) — les vagues de lectures en série se comptent alors en multiples de ce délai (scénario 11, `vagues`).
    if (site.latenceBase > 0 && q.method === 'GET') await new Promise((ok) => setTimeout(ok, site.latenceBase));
    const rep = repondre('https://' + HOTE_BASE + q.url, q.headers.range, base);
    if (process.env.LOG_LIGNES) { const off = /[?&]offset=(\d+)/.exec(q.url); const de = off ? off[1] : (/^(\d+)-/.exec(q.headers.range || '') || [0, '0'])[1]; console.log('LIGNES', rep.status, Array.isArray(rep.body) ? rep.body.length : 'x', 'de=' + de, require('crypto').createHash('md5').update(JSON.stringify(rep.body)).digest('hex').slice(0, 10), q.url.replace(/&limit=\d+&offset=\d+/, '').slice(0, 230)); }
    // (5 déc.) Chrome demande `Accept-Encoding: identity` pour une requête qui porte `Range` (lireTout) : la vraie base
    // répond alors en clair. Compresser quand même faisait échouer CHAQUE lecture paginée (net::ERR_CONTENT_DECODING_FAILED)
    // — les étiquettes de Ventes restaient « pas su » et l'écran attendait son plafond. On compresse si on nous le demande.
    const gz = /gzip/.test(String(q.headers['accept-encoding'] || ''));
    const z = gz ? zlib.gzipSync(JSON.stringify(rep.body)) : Buffer.from(JSON.stringify(rep.body)); site.octetsBase = (site.octetsBase || 0) + z.length; site.lecturesBase = (site.lecturesBase || 0) + 1;
    (site.parLecture = site.parLecture || []).push([z.length, q.url.slice(0, 90)]);
    servi(r, rep.status, { ...CORS, ...(rep.headers || {}), 'content-type': 'application/json', ...(gz ? { 'content-encoding': 'gzip' } : {}) }, z);
  });
});

// ── Ce que la page voit : posé AVANT tout script ─────────────────────────────
// Chaque image (rAF) : la couleur du fond À L'ÉCRAN au centre-haut de la page (celle de l'élément le plus
// haut sous le point, en remontant jusqu'à un fond opaque — sinon `body`/`html`), l'écran de démarrage
// présent ou parti, et le premier « Ma journée » utile.
const SONDE = () => {
  const o = window.__ouv = { images: [], pret: null, demarrageParti: null, erreurs: [], nav: performance.now() };
  addEventListener('error', (e) => { try { o.erreurs.push(String((e && (e.message || (e.error && e.error.message))) || 'erreur').slice(0, 200)); } catch (_) {} }, true);
  addEventListener('unhandledrejection', (e) => { try { o.erreurs.push(String((e && e.reason && (e.reason.message || e.reason)) || 'rejet').slice(0, 200)); } catch (_) {} });
  // Ce qui est SOUS l'écran de démarrage en (x, y) : le premier élément (hors de lui) qui peint un fond
  // opaque ou un dégradé, sinon le fond du document (`body`, puis `html`). C'est ce qui transparaît pendant
  // son fondu : un blanc pur ici = un éclair blanc à la sortie.
  const peint = (el) => {
    const cs = getComputedStyle(el);
    const img = cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient|url\(/.test(cs.backgroundImage) ? cs.backgroundImage : '';
    const c = cs.backgroundColor;
    const opaque = c && !/rgba\([^)]*,\s*0\)$/.test(c) && c !== 'transparent';
    return (img || opaque) ? { tag: (el.id ? '#' + el.id : String(el.className || el.tagName).split(' ')[0]).slice(0, 40), c, img: img ? img.slice(0, 50) : '' } : null;
  };
  const sousDemarrage = (x, y) => {
    const boot = document.getElementById('vrm-demarrage');
    for (const el of document.elementsFromPoint(x, y)) {
      if (boot && (el === boot || boot.contains(el))) continue;
      if (el === document.body || el === document.documentElement) break;
      const f = peint(el); if (f) return f;
    }
    return peint(document.body) || peint(document.documentElement) || { tag: 'canevas', c: 'rgb(255, 255, 255)', img: '' };
  };
  const tick = () => {
    const t = Math.round(performance.now());
    try {
      if (document.body) {
        const d = document.getElementById('vrm-demarrage');
        const parti = !d || d.hasAttribute('data-sortie');
        if (parti && o.demarrageParti == null) o.demarrageParti = t;
        const fd = d ? getComputedStyle(d) : null;
        o.images.push({ t, d: d ? (parti ? 'sortie' : 'la') : 'non', dop: fd ? Number(fd.opacity) : null,
          haut: sousDemarrage(Math.round(innerWidth / 2), 6), centre: sousDemarrage(Math.round(innerWidth / 2), Math.round(innerHeight / 2)) });
        if (o.images.length > 900) o.images.splice(0, 300);
      }
      const pret = document.querySelector('[data-attente-ecran="journee"][data-attente="pret"], [data-attente-ecran="journee"][data-attente="plafond"]');
      if (pret && o.pret == null && (!document.getElementById('vrm-demarrage') || document.getElementById('vrm-demarrage').hasAttribute('data-sortie'))) o.pret = t;
    } catch (_) {}
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const MAUVAIS = /reading 'default'|evaluating '[\w$.]*\.default'|_result\.default|is not an object \(evaluating 'e\.|Unable to preload CSS|dynamically imported module|Importing a module script failed|is not a valid JavaScript MIME type/i;

async function nouvellePage(ctx, quoi = {}) {
  const pg = await ctx.newPage();
  const vu = { erreurs: [], console: [], navs: 0, versions: [] };
  pg.on('pageerror', (e) => vu.erreurs.push(String(e.message).slice(0, 200)));
  pg.on('console', (m) => { if (m.type() === 'error') vu.console.push(m.text().slice(0, 200)); });
  // Un CHARGEMENT de document (pas un `pushState` de l'app) : l'événement `load` de la page.
  pg.on('load', () => { vu.navs++; versionDe(pg).then((v) => vu.versions.push(v)); });
  if (quoi.cpu) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: quoi.cpu }); }
  // `mesure` (scénario 11, la vitesse) : ni la sonde par image (elementsFromPoint, getComputedStyle À CHAQUE image) ni le
  // film (un evaluate toutes les 100 ms) — ils coûtaient au processeur bridé ×4 ce qu'on prétend mesurer.
  if (!quoi.mesure) await pg.addInitScript(SONDE);
  // Le film de l'ouverture, vu de dehors : chaque changement de (version chargée, écran de démarrage, Ma
  // journée prête, écran sur lequel on est) avec son heure — ce que Julien VOIT, chargement après chargement.
  vu.film = []; const t0 = Date.now(); let dernier = '';
  if (!quoi.mesure) vu.arret = setInterval(async () => {
    const x = await pg.evaluate(() => { const s = document.querySelector('script[src*="/assets/index-"]'); const d = document.getElementById('vrm-demarrage');
      return (s ? s.getAttribute('src').slice(14, 22) : '?') + (d && !d.hasAttribute('data-sortie') ? ' démarrage' : ' app') + (window.__ouv && window.__ouv.pret != null ? ' journée' : '') + (document.querySelector('[data-garde-ecran],[data-garde-feuille]') ? ' TOMBÉ' : '') + (document.querySelector('[data-maj-dispo]') ? ' pilule' : ''); }).catch(() => null);
    if (x && x !== dernier) { dernier = x; vu.film.push((Date.now() - t0) + 'ms ' + x); }
  }, 100);
  pg.on('close', () => clearInterval(vu.arret));
  return { pg, vu };
}
function versionDe(pg) { return versionDe0(pg); }
const versionDe0 = (pg) => pg.evaluate(() => { const s = document.querySelector('script[src*="/assets/index-"]'); return s ? s.getAttribute('src') : null; }).catch(() => null);
async function attendrePret(pg, max = 90000) {
  const fin = Date.now() + max;
  while (Date.now() < fin) {
    const o = await pg.evaluate(() => window.__ouv && window.__ouv.pret).catch(() => null);
    if (o != null) return o;
    await attendre(200);
  }
  return null;
}
const etatPage = (pg) => pg.evaluate(() => ({
  texte: (document.body && document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600),
  garde: [...document.querySelectorAll('[data-garde-ecran],[data-garde-feuille]')].map((e) => e.getAttribute('data-garde-ecran') || e.getAttribute('data-garde-feuille')),
  majEcran: !!document.querySelector('[data-mettre-a-jour-vrm]'),
  filet: /n’a pas pu démarrer|n'a pas pu démarrer/.test(document.body && document.body.innerText || ''),
  erreurs: (window.__ouv && window.__ouv.erreurs) || [],
})).catch(() => ({ texte: '', garde: [], majEcran: false, filet: false, erreurs: [] }));
async function coquilleRangee(pg, max = 30000) {
  const fin = Date.now() + max;
  while (Date.now() < fin) {
    const n = await pg.evaluate(async () => { try { const c = await caches.open('vrm-shell-v6'); const r = await c.match('/'); if (!r) return null; const t = await r.text(); const m = t.match(/\/assets\/index-[\w-]+\.js/); return m ? m[0] : null; } catch (_) { return null; } }).catch(() => null);
    if (n) return n;
    await attendre(300);
  }
  return null;
}
const shot = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); } catch (_) {} };
const aller = (pg, tab) => pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), tab).catch(() => {});

// ── LE FILM DE L'ÉCRAN : chaque image PEINTE (CDP, Page.startScreencast), décodée ici ───────────────────
// Pour chaque image : la couleur moyenne d'une bande en haut au centre (sous la barre d'état) et du centre
// de l'écran. Un « éclair blanc » = une image dont l'une des deux zones est d'un blanc PUR (≥ 250 partout) :
// ni le dégradé, ni la coque Studio (#EEF6FD : rouge 238) ne le sont ; le fond nu d'avant (#FFFFFF) l'est.
const { PNG } = require(path.join(RACINE, 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
function moyenne(img, x0, y0, x1, y1) {
  let r = 0, g = 0, b = 0, n = 0;
  const X0 = Math.floor(img.width * x0), X1 = Math.floor(img.width * x1), Y0 = Math.floor(img.height * y0), Y1 = Math.floor(img.height * y1);
  for (let y = Y0; y < Y1; y += 2) for (let x = X0; x < X1; x += 2) { const i = (y * img.width + x) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
  return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : [0, 0, 0];
}
async function filmer(pg) {
  const cdp = await pg.context().newCDPSession(pg);
  const images = []; let garder = [];
  cdp.on('Page.screencastFrame', async (f) => {
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (_) {}
    try {
      const buf = Buffer.from(f.data, 'base64');
      const img = PNG.sync.read(buf);
      images.push({ t: Math.round((f.metadata.timestamp || 0) * 1000), haut: moyenne(img, .3, .015, .7, .05), centre: moyenne(img, .3, .45, .7, .55), marge: moyenne(img, .005, .15, .03, .85) });
      garder.push({ t: Math.round((f.metadata.timestamp || 0) * 1000), buf });
      if (garder.length > (Number(process.env.BANC_FILM_MAX) || 120)) garder = garder.slice(-(Number(process.env.BANC_FILM_MAX) || 120));
    } catch (_) {}
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 390, maxHeight: 844 });
  return { images, garder: () => garder, arreter: async () => { try { await cdp.send('Page.stopScreencast'); } catch (_) {} } };
}
const purBlanc = (c) => c[0] >= 250 && c[1] >= 250 && c[2] >= 250;
// La couleur d'une image, en [r,g,b] : « blanc » = les trois au-dessus de 235.
const rgb = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(String(c || '')); return m ? [+m[1], +m[2], +m[3]] : null; };
const blanc = (c) => { const x = rgb(c); return !!x && x[0] > 235 && x[1] > 235 && x[2] > 235; };

// (20 déc., ventes-3s) LES VAGUES DE LECTURES. Triées par départ, une lecture ouvre une nouvelle vague si elle part APRÈS le
// retour possible de la première de la vague en cours (départ + `L`, le délai de réponse du serveur) : elle a pu attendre une
// réponse. Avec un serveur lent (`BANC_LATENCE_BASE`) et le processeur libre, le nombre de vagues est la longueur de la chaîne
// de lectures en série jusqu'à l'écran prêt (plus les reprises dues au calcul, comptées pareil — c'est ce que voit le vendeur).
function vagues(lect, L) {
  const l = [...lect].sort((a, b) => a.d - b.d); const v = [];
  for (const r of l) { const c = v[v.length - 1]; if (c && r.d < c.d + L) c.n++; else v.push({ d: r.d, n: 1, u: r.u }); }
  return { n: v.length, liste: v };
}
(async () => {
  for (const d of [DIST_A, DIST_B]) if (!d || !fs.existsSync(path.join(d, 'index.html'))) { console.log('KO  il faut deux builds : node scripts/bancs/ouverture.cjs <dist-A> <dist-B> (' + d + ')'); process.exit(1); }
  const vA = (fs.readFileSync(path.join(DIST_A, 'index.html'), 'utf8').match(/\/assets\/index-[\w-]+\.js/) || [])[0];
  const vB = (fs.readFileSync(path.join(DIST_B, 'index.html'), 'utf8').match(/\/assets\/index-[\w-]+\.js/) || [])[0];
  if (!vA || vA === vB) { console.log('KO  les deux builds doivent être DIFFÉRENTS (' + vA + ' / ' + vB + ')'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  await new Promise((r) => srvBase.listen(PORT_BASE, '127.0.0.1', r));
  const regles = `MAP ${HOTE_BASE} 127.0.0.1:${PORT_BASE}, MAP *.supabase.co ~NOTFOUND, MAP *.supabase.in ~NOTFOUND, MAP vrm.center ~NOTFOUND, MAP *.vrm.center ~NOTFOUND, MAP * ~NOTFOUND, EXCLUDE localhost`;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader'] });
  // (12 déc., vitesse-12dec) `ordi` : l'ordinateur (1512 × 945, souris) — scénario 11 sous `LARGEUR_11=1512`.
  const contexte = async ({ sombre = false, clair = false, reduit = false, ordi = false } = {}) => {
    const ctx = await nav.newContext({ viewport: ordi ? { width: 1512, height: 945 } : { width: 390, height: 844 }, isMobile: !ordi, hasTouch: !ordi, deviceScaleFactor: ordi ? 1 : 2, colorScheme: sombre ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference' });
    await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await ctx.addInitScript(([s, c]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); if (s) { localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_apparence', JSON.stringify('sombre')); } if (c) { localStorage.setItem('vinted_dark', 'false'); localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } } catch (_) {} }, [sombre, clair]);
    return ctx;
  };
  const URL0 = `http://localhost:${PORT}/?tab=journee`;
  const juger = (n, vu, e, quoi) => {
    const mauvais = [...vu.erreurs, ...vu.console, ...e.erreurs].filter((m) => MAUVAIS.test(m));
    dit(mauvais.length === 0, `${n} aucune erreur de morceau périmé (« default », « preload CSS », « dynamically imported module »)${quoi ? ' — ' + quoi : ''}`, mauvais.slice(0, 3).join(' | '));
    // Un écran tombé, même UN INSTANT avant un rechargement (la console de la page le dit : GardeEcran, DernierFilet).
    const tombes = vu.console.filter((m) => /\[VRM\] (écran|application) en erreur/.test(m));
    dit(e.garde.length === 0 && !e.filet && tombes.length === 0, `${n} aucun écran tombé, même un instant (garde-fou, dernier filet)`, [...e.garde, ...(e.filet ? ['filet'] : []), ...tombes.map((m) => m.slice(0, 110))].join(' | '));
  };

  // ── 1. Ouverture à froid (clair) et 5. en sombre : l'écran de chargement et sa sortie, image par image ──
  for (const sombre of [false, true]) {
    const n = sombre ? '5' : '1';
    if (veut(n)) await essaie(n + ' ouverture à froid' + (sombre ? ' (sombre)' : ''), async () => {
      site.dist = DIST_A;
      const ctx = await contexte({ sombre, clair: !sombre });   // (1er janv. 2027) « clair » se CHOISIT : sans choix, VRM s'ouvre en sombre (25 nov.)
      const { pg, vu } = await nouvellePage(ctx);
      // Le film commence au premier octet de la page (avant : la page vierge de l'onglet, qui n'est pas VRM).
      await pg.goto(URL0, { waitUntil: 'commit' });
      const film = await filmer(pg);
      await pg.waitForSelector('#vrm-demarrage', { timeout: 20000 }).catch(() => {});
      await attendre(300);   // (pas de capture ici : avec le film en cours, elle prend des secondes — scénario 6)
      const boot = await pg.evaluate(() => {
        const d = document.getElementById('vrm-demarrage'); if (!d) return { absent: document.readyState + ' ' + location.href + ' ' + (document.body ? document.body.innerHTML.length : -1) + ' ' + performance.now() };
        const cs = getComputedStyle(d); const m = document.querySelector('meta[name="theme-color"]');
        const os = [...d.querySelectorAll('.vrm-boot-sq i')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width > 2).length;
        return { couleur: cs.backgroundColor, img: cs.backgroundImage, theme: m ? m.getAttribute('content') : '', racine: document.documentElement.hasAttribute('data-vrm-boot'), os };
      }).catch((e) => { if (DEBUG) console.log("   évaluation : " + String(e).slice(0, 200)); return null; });
      // (1er janv. 2027) Le dessin du « Verre dépoli » (dégradé bleu, logo centré avec une session) n'existe plus depuis le natif v4 : le démarrage est
      // de la couleur EXACTE de la page de l'app (src/natif, public/demarrage-theme.js) et montre la FORME de l'écran qui vient (1er déc.). Le logo,
      // lui, se montre sans session ou sur un lien : jugé au scénario 6.
      const PAGE = sombre ? [11, 11, 13] : [242, 242, 244], THEME = sombre ? '#0B0B0D' : '#F2F2F4';
      dit(!!boot && !boot.absent && boot.couleur === `rgb(${PAGE.join(', ')})` && boot.img === 'none', n + ' l’écran de chargement a la couleur de la page de l’app (' + THEME + '), sans dégradé', boot ? (boot.absent || boot.couleur + ' ' + boot.img.slice(0, 80)) : 'absent');
      dit(!!boot && boot.theme === THEME, n + ' la barre d’état (theme-color) a cette couleur pendant le démarrage', boot && boot.theme);
      dit(!!boot && boot.racine, n + ' le fond du document est le même pendant le démarrage (data-vrm-boot)');
      dit(!!boot && boot.os >= 6, n + ' la forme de l’écran qui vient est dessinée (pas une page vide)', boot && boot.os + ' blocs');
      const t = await attendrePret(pg);
      await attendre(1200);
      await film.arreter();
      dit(t != null, n + ' Ma journée s’affiche', t == null ? (await etatPage(pg)).texte.slice(0, 200) : t + ' ms');
      const fin = await pg.evaluate(() => ({ fin: window.__vrmDemarrage && window.__vrmDemarrage.fin, origine: performance.timeOrigin, racine: document.documentElement.hasAttribute('data-vrm-boot'), demarrage: !!document.getElementById('vrm-demarrage'),
        theme: (document.querySelector('meta[name="theme-color"]') || {}).content, premiere: ((performance.getEntriesByName('first-paint')[0] || {}).startTime) })).catch(() => ({}));
      dit(!fin.racine && !fin.demarrage, n + ' après l’ouverture : plus d’écran de démarrage ni de fond de démarrage', JSON.stringify(fin));
      dit(!!boot && fin.theme === boot.theme, n + ' l’app montée garde la couleur de la barre d’état du démarrage', (boot && boot.theme) + ' → ' + fin.theme);
      // Le film : jamais une image d'un blanc pur ; les premières images (le démarrage) aux couleurs de la page (un os clair par-dessus : 24 au plus).
      // Les images d'AVANT la première peinture de la page sont celles de l'onglet vierge (about:blank) : sur
      // le téléphone, c'est l'image de lancement qui est là. On juge à partir de la première peinture de VRM.
      const depuis = fin.premiere != null ? fin.origine + fin.premiere - 20 : 0;
      const imgs = film.images.filter((x) => x.t >= depuis);
      if (DEBUG) console.log('   images avant la 1re peinture de VRM (onglet vierge, écartées) : ' + (film.images.length - imgs.length));
      if (DEBUG) console.log('   images : ' + film.images.map((x) => Math.round(x.t - fin.origine) + ':' + x.haut.join('.')).join(' ') + ' · fin du démarrage ' + Math.round(fin.fin));
      const blanches = imgs.filter((x) => purBlanc(x.haut) || purBlanc(x.centre));
      const premieres = imgs.slice(0, Math.min(5, imgs.length));
      dit(imgs.length >= 5 && blanches.length === 0, n + ' aucune image blanche de l’ouverture à Ma journée (' + imgs.length + ' images peintes)', blanches.slice(0, 3).map((x) => 'haut ' + x.haut + ' centre ' + x.centre).join(' | '));
      dit(premieres.length > 0 && premieres.every((x) => x.haut.every((v, k) => Math.abs(v - PAGE[k]) <= 24)), n + ' dès la première image peinte, la couleur de la page (pas une autre teinte puis elle)', premieres.map((x) => x.haut.join(',')).join(' | '));
      // Les COUCHES, image par image (rAF, dans la page) : tant que l'écran de démarrage n'est pas entièrement
      // opaque (son fondu) ou une fois parti, ce qui est dessous ne doit jamais être un blanc pur.
      const couches = await pg.evaluate(() => (window.__ouv && window.__ouv.images) || []).catch(() => []);
      const blancPur = (f) => !!f && !f.img && /rgba?\((\d+), (\d+), (\d+)/.test(f.c) && f.c.match(/\d+/g).slice(0, 3).every((v) => Number(v) >= 250);
      const visibles = couches.filter((x) => x.d !== 'la' || (x.dop != null && x.dop < 0.98));
      const eclairs = visibles.filter((x) => (x.dop == null || x.dop < 0.98) && (blancPur(x.haut) || blancPur(x.centre)));
      const fondus = couches.filter((x) => x.d === 'sortie');
      dit(visibles.length > 0 && eclairs.length === 0, n + ' pendant le fondu et après, jamais un blanc pur sous l’écran de démarrage (' + fondus.length + ' images de fondu, ' + visibles.length + ' jugées)',
        eclairs.slice(0, 3).map((x) => x.t + 'ms op ' + x.dop + ' haut ' + x.haut.tag + ' ' + x.haut.c + ' centre ' + x.centre.tag + ' ' + x.centre.c).join(' | '));
      if (DEBUG) console.log('   sous le fondu : ' + [...new Set(fondus.map((x) => x.haut.tag + ' ' + (x.haut.img ? 'dégradé' : x.haut.c) + ' / ' + x.centre.tag + ' ' + (x.centre.img ? 'dégradé' : x.centre.c)))].join(' ; '));
      // Une image de la transition (la plus proche du départ du fondu), gardée pour la regarder.
      if (fin.fin != null) {
        const tFin = fin.origine + fin.fin + 170;
        const g = film.garder(); let best = null;
        for (const x of g) if (!best || Math.abs(x.t - tFin) < Math.abs(best.t - tFin)) best = x;
        if (best) try { fs.writeFileSync(path.join(SHOTS, n + '-transition-' + (sombre ? 'sombre' : 'clair') + '.png'), best.buf); } catch (_) {}
      }
      if (DEBUG) console.log('   chargements ' + vu.navs + ' · ' + vu.film.join(' | '));
      if (DEBUG) console.log('   film : ' + imgs.map((x) => x.haut.join('.')).filter((x, i, l) => x !== l[i - 1]).slice(0, 40).join(' > '));
      juger(n, vu, await etatPage(pg));
      await shot(pg, n + '-journee-' + (sombre ? 'sombre' : 'clair'));
      await ctx.close();
    });
  }

  // ── 2. A rangée, nouvelle mise en ligne, l'app rouverte ──────────────────────
  for (const [longue, simple] of [[false, false], [true, false], [false, true]]) {
    const n = simple ? '2c' : longue ? '2b' : '2a';
    if (veut(2)) await essaie(n + ' ancienne version gardée puis nouvelle mise en ligne', async () => {
      site.dist = DIST_A; site.rechargementSimple = simple;
      const ctx = await contexte();
      const p1 = await nouvellePage(ctx);
      await p1.pg.goto(URL0, { waitUntil: 'commit' });
      await attendrePret(p1.pg);
      const rangee = await coquilleRangee(p1.pg);
      if (longue) await attendre(17000);   // le service worker range aussi tous les morceaux (15 s après)
      if (DEBUG) console.log('   coquille rangée : ' + rangee);
      await p1.pg.close();
      site.dist = DIST_B;   // la mise en ligne : les fichiers de A n'existent plus
      // 2c : et le réseau du téléphone (300 ms par fichier) — la relecture de la coquille par le service
      // worker (≈ 40 fichiers, un par un) prend alors bien plus longtemps que la vérification de version.
      if (simple) site.lent = 300;
      const { pg, vu } = await nouvellePage(ctx);
      const t0 = Date.now();
      await pg.goto(URL0, { waitUntil: 'commit' });
      let t = await attendrePret(pg);
      await attendre(4000);   // la vérification de version (au chargement) a eu le temps de parler
      t = (await pg.evaluate(() => window.__ouv && window.__ouv.pret).catch(() => null)) != null ? t : await attendrePret(pg, 30000);
      const v = await versionDe(pg);
      if (DEBUG) console.log('   chargements ' + vu.navs + ' ' + vu.versions.join(' > ') + ' · ' + (Date.now() - t0) + ' ms\n   film : ' + vu.film.join(' | '));
      dit(t != null, n + ' Ma journée s’affiche après la mise en ligne', (await etatPage(pg)).texte.slice(0, 160));
      // Les écrans à la demande : chacun ouvert une fois.
      for (const tab of ['ventes', 'colis', 'achats', 'settings', 'stats', 'annonces']) {
        await aller(pg, tab); await attendre(2500);
      }
      await attendre(2000);
      const v2 = await versionDe(pg);
      dit(v2 === vB, n + ' la NOUVELLE version tourne (au plus tard après les écrans ouverts)', 'version ' + v2 + ' (attendue ' + vB + ')');
      dit(vu.navs <= 2, n + ' au plus UN rechargement (pas de boucle)', vu.navs + ' navigation(s)');
      juger(n, vu, await etatPage(pg));
      await shot(pg, n + '-apres');
      await ctx.close(); site.rechargementSimple = false; site.lent = 0;
    });
  }

  // ── 3. L'app restée ouverte pendant la mise en ligne ─────────────────────────
  if (veut(3)) await essaie('3 app ouverte pendant la mise en ligne', async () => {
    site.dist = DIST_A;
    const ctx = await contexte();
    const { pg, vu } = await nouvellePage(ctx);
    await pg.goto(URL0, { waitUntil: 'commit' });
    await attendrePret(pg);
    await coquilleRangee(pg);
    site.dist = DIST_B;
    for (const tab of ['settings', 'stats', 'ventes', 'achats']) { await aller(pg, tab); await attendre(3000); }
    await attendre(3000);
    const v = await versionDe(pg);
    if (DEBUG) console.log('   chargements ' + vu.navs + ' ' + vu.versions.join(' > ') + '\n   film : ' + vu.film.join(' | '));
    dit(v === vB, '3 un écran jamais ouvert ⇒ la nouvelle version (rechargée)', 'version ' + v);
    dit(vu.navs <= 2, '3 un seul rechargement', vu.navs + ' navigation(s)');
    juger(3, vu, await etatPage(pg));
    await shot(pg, '3-apres');
    await ctx.close();
  });

  // ── 9. (5 déc., audit-site-3 — l'iPhone de Julien gardait la version de la veille) L'app RESTÉE OUVERTE sur A pendant la mise
  //    en ligne de B, sur un écran déjà ouvert (aucun morceau neuf demandé), part au second plan puis revient : elle passe sur B
  //    SANS geste (9a) ; avec un champ en cours de saisie, elle ne recharge pas sous ses yeux et propose « Mettre à jour » (9b).
  const cacheEtRevient = (pg, ms) => pg.evaluate(async (d) => {
    const poser = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
    poser(true); await new Promise((r) => setTimeout(r, d)); poser(false);
  }, ms).catch(() => {});
  for (const saisie of [false, true]) {
    if (veut(9)) await essaie('9 retour au premier plan' + (saisie ? ' (saisie en cours)' : ''), async () => {
      site.dist = DIST_A;
      const ctx = await contexte();
      const { pg, vu } = await nouvellePage(ctx);
      await pg.goto(URL0, { waitUntil: 'commit' });
      await attendrePret(pg);
      await coquilleRangee(pg);
      await attendre(2500);
      const vA = await versionDe(pg);
      site.dist = DIST_B;
      if (saisie) await pg.evaluate(() => { const i = document.createElement('input'); i.type = 'text'; i.setAttribute('data-banc-saisie', ''); i.style.cssText = 'position:fixed;top:0;left:0;width:10px;height:10px;opacity:.01'; document.body.appendChild(i); i.focus(); });
      await cacheEtRevient(pg, 3000);
      let v = vA;
      for (let i = 0; i < 30 && v !== vB; i++) { await attendre(500); v = await versionDe(pg); }
      if (!saisie) {
        dit(v === vB, '9a revenue au premier plan après la mise en ligne ⇒ la nouvelle version, sans geste', `version ${v} (avant ${vA})`);
        dit(vu.navs <= 2, '9a un seul rechargement', vu.navs + ' navigation(s)');
        juger('9a', vu, await etatPage(pg));
      } else {
        const dispo = await pg.evaluate(() => window.__vrmMajDispo || null).catch(() => null);
        const sans = (x) => String(x || '').replace(/^\//, '');
        dit(v === vA && sans(dispo) === sans(vB), '9b une saisie en cours ⇒ pas de rechargement, « Mettre à jour » proposé pour la nouvelle version', `version ${v}, proposée ${dispo}`);
      }
      await shot(pg, '9-' + (saisie ? 'saisie' : 'retour'));
      await ctx.close();
    });
  }

  // ── 14. (28 déc., vitesse-ouverture — Julien : « l'application doit être beaucoup plus rapide ») LA NOUVELLE VERSION RANGÉE
  //    AVANT D'ÊTRE OUVERTE. L'app ouverte sur A (au premier plan) voit B en ligne (`vrm:verifier-version`, la relecture de la
  //    minute) : « Mettre à jour » proposé, et le service worker range les fichiers d'ouverture de B (public/sw.js
  //    `prechaufferVersion`). Puis elle part au second plan et revient : elle recharge sur B (9a). Jugé : V1 la coquille rangée
  //    est celle de B avant le retour ; V2 après le retour, AUCUN fichier d'ouverture de B (index.html de B : entrée, feuilles,
  //    `data-js`, `data-css`, `data-js-ensuite`, `data-js-ouverture`) n'est demandé au serveur jusqu'à l'écran prêt ; V3 B prête,
  //    sans erreur. Mesuré (dit) : fichiers et octets demandés au serveur, temps du retour à l'écran prêt.
  //    ⚠️ A doit être un build qui préchauffe (cette branche) ; B tout autre build. Sur un A d'avant le 28 déc., V1-V2 sont rouges.
  if (veut(14)) await essaie('14 nouvelle version rangée avant d\'être ouverte', async () => {
    site.dist = DIST_A;
    const htmlB = fs.readFileSync(path.join(DIST_B, 'index.html'), 'utf8');
    const ouvB = [...new Set(htmlB.replace(/\sdata-js-accueil="[^"]*"/g, '').match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || [])];
    const ctx = await contexte();
    const { pg, vu } = await nouvellePage(ctx);
    await pg.goto(URL0, { waitUntil: 'commit' });
    await attendrePret(pg);
    await coquilleRangee(pg);
    // Comme dans la vraie vie (une mise en ligne arrive pendant que l'app est ouverte depuis un moment) : le service worker de
    // A a fini de ranger SES morceaux (`rechaufferMorceaux`, 15 s après l'ouverture, la liste `/hors-ligne-assets.json` de A).
    // Sans cette attente, ce réchauffage partirait APRÈS la mise en ligne de B, lirait la liste de B et rangerait B par hasard
    // (mesuré : 152/152 sur le code d'avant) — un préchauffage qui n'existe pas quand la mise en ligne vient plus tard.
    const listeA = (JSON.parse(fs.readFileSync(path.join(DIST_A, 'hors-ligne-assets.json'), 'utf8')).fichiers || []).filter((n) => /^\/assets\/[A-Za-z0-9._-]+\.(?:js|css)$/.test(n));
    let manquent = listeA.length; const tP = Date.now();
    for (let i = 0; i < 600 && manquent > 0; i++) {
      manquent = await pg.evaluate(async (n) => { try { const c = await caches.open('vrm-shell-v6'); let k = 0; for (const u of n) if (!(await c.match(u))) k++; return k; } catch (_) { return -1; } }, listeA).catch(() => -1);
      if (manquent !== 0) await attendre(1000);
    }
    console.log(`   14 A : ses ${listeA.length} morceaux rangés par son service worker ${manquent === 0 ? 'en ' + (Date.now() - tP) + ' ms' : '— PAS tous en 600 s (' + manquent + ' manquent)'}`);
    await attendre(1000);
    const vA = await versionDe(pg);
    site.dist = DIST_B; const marqueB = site.journal.length;
    await pg.evaluate(() => window.dispatchEvent(new Event('vrm:verifier-version'))).catch(() => {});
    let rangee = null; const t0 = Date.now();
    for (let i = 0; i < 150 && rangee !== vB; i++) { await attendre(400); rangee = await coquilleRangee(pg, 1000); }
    const dureeRangement = Date.now() - t0;
    dit(rangee === vB, `14 V1 la coquille rangée est celle de la nouvelle version avant le retour au premier plan (${rangee === vB ? 'en ' + dureeRangement + ' ms' : 'toujours ' + rangee})`);
    const avantRetour = site.journal.slice(marqueB).filter((x) => ouvB.includes(x.u)).length;
    console.log(`   14 entre la mise en ligne de B et le retour : ${avantRetour}/${ouvB.length} fichiers d'ouverture de B rangés en arrière-plan`);
    const marque = site.journal.length, tRetour = Date.now();
    await cacheEtRevient(pg, 3000);
    let v = vA;
    for (let i = 0; i < 360 && v !== vB; i++) { await attendre(250); v = await versionDe(pg); }
    const pret = v === vB ? await attendrePret(pg) : null;
    const dureeRetour = Date.now() - tRetour;
    const apres = site.journal.slice(marque).filter((x) => /^\/assets\//.test(x.u));
    const ouvertureAuReseau = apres.filter((x) => ouvB.includes(x.u));
    const octets = ouvertureAuReseau.reduce((t, x) => { try { return t + fs.statSync(path.join(DIST_B, x.u)).size; } catch (_) { return t; } }, 0);
    console.log(`   14 retour au premier plan → ${v === vB ? 'B prête' : 'pas B'} en ${dureeRetour} ms · ${ouvertureAuReseau.length}/${ouvB.length} fichiers d'ouverture de B demandés au serveur (${Math.round(octets / 1024)} Ko bruts) · ${apres.length} fichiers /assets/ en tout`);
    dit(v === vB && ouvertureAuReseau.length === 0, `14 V2 au retour, aucun fichier d'ouverture de B ne passe par le serveur (${ouvertureAuReseau.length} sur ${ouvB.length})`, ouvertureAuReseau.slice(0, 5).map((x) => x.u).join(' '));
    dit(v === vB && pret != null, '14 V3 la nouvelle version s\'ouvre, prête', `version ${v}, prêt ${pret}`);
    juger('14', vu, await etatPage(pg));
    await shot(pg, '14-apres-retour');
    await ctx.close();
  });

  // ── 10. (5 déc., audit-site-3 — Julien, iPhone : « l'écran s'affiche d'abord en NOIR, puis passe en gris ») LA PREMIÈRE IMAGE
  //    GRISE. Une version A « noire » (la même, fond sombre #000 : la palette d'hier) ouvre l'app en sombre et y laisse sa copie
  //    d'écran ; B est mise en ligne ; l'app est rouverte, processeur ×4. Chaque image PEINTE (film CDP) de la réouverture jusqu'à
  //    l'écran prêt sur B : la marge gauche de la page (16 px : toujours le fond, jamais une photo) et la bande du haut ne sont
  //    JAMAIS plus sombres que #22262B (±2). `BANC_MUTANT=boot-noir` : l'écran de démarrage de B remis à #000 ⇒ rouge.
  if (veut(10)) await essaie('10 première image grise après une mise en ligne', async () => {
    const NOIR = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ouv-noir-'));
    fs.cpSync(DIST_A, NOIR, { recursive: true });
    // Une VRAIE autre version : chaque feuille changée prend un autre nom (comme l'empreinte de Vite), et chaque fichier qui la
    // nomme est réécrit — sinon la nouvelle version, qui a la même feuille sous le même nom, la recevrait noire du cache.
    const renomme = new Map();
    for (const f of fs.readdirSync(path.join(NOIR, 'assets'))) if (/\.css$/.test(f)) {
      const q = path.join(NOIR, 'assets', f); const t = fs.readFileSync(q, 'utf8'); const n = t.replace(/#0b0b0d/gi, '#000000').replace(/#22262b/gi, '#000000').replace(/#2e3339/gi, '#000000');
      if (n !== t) { const nom = f.replace(/\.css$/, 'N.css'); fs.writeFileSync(path.join(NOIR, 'assets', nom), n); fs.unlinkSync(q); renomme.set(f, nom); }
    }
    const reecrire = (q) => { let t = fs.readFileSync(q, 'utf8'); let c = false; for (const [a, b] of renomme) if (t.includes(a)) { t = t.split(a).join(b); c = true; } if (c) fs.writeFileSync(q, t); };
    for (const f of fs.readdirSync(path.join(NOIR, 'assets'))) if (/\.(js|css)$/.test(f)) reecrire(path.join(NOIR, 'assets', f));
    for (const f of fs.readdirSync(NOIR)) if (/\.(html|json|js)$/.test(f)) reecrire(path.join(NOIR, f));
    let distB = DIST_B;
    if (process.env.BANC_MUTANT === 'boot-noir') {
      distB = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ouv-bnoir-'));
      fs.cpSync(DIST_B, distB, { recursive: true });
      const ih = path.join(distB, 'index.html'); fs.writeFileSync(ih, fs.readFileSync(ih, 'utf8').replace(/--vrm-verre-uni-nuit:#0B0B0D/gi, '--vrm-verre-uni-nuit:#000000'));
    }
    site.dist = NOIR;
    const ctx = await contexte({ sombre: true });
    const { pg, vu } = await nouvellePage(ctx);
    await pg.goto(URL0, { waitUntil: 'commit' });
    await attendrePret(pg);
    await coquilleRangee(pg);
    // La copie de l'écran prise par la version noire (src/copieEcran.js, index dans localStorage).
    let copie = false;
    for (let i = 0; i < 80 && !copie; i++) { await attendre(500); copie = await pg.evaluate(() => Object.keys(localStorage).some((k) => { if (!k.startsWith('vrm_copie_index:')) return false; try { const e = JSON.parse(localStorage.getItem(k)).ecrans || {}; return Object.values(e).some((x) => x && x.coque); } catch (_) { return false; } })).catch(() => false); }
    dit(copie, '10 la version noire a laissé sa copie d\'écran (le banc sert la bonne situation)');
    site.dist = distB;
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const film = await filmer(pg);
    await pg.goto(URL0, { waitUntil: 'commit' }).catch(() => {});
    const tRouvre = Date.now();   // le nouveau document est engagé : les images d'avant sont l'ancienne page (A), pas la réouverture
    const fin = Date.now() + 60000;
    while (Date.now() < fin) { const v = await versionDe(pg); const pret = await pg.evaluate(() => window.__ouv && window.__ouv.pret != null).catch(() => false); if (v === vB && pret) break; await attendre(300); }
    await attendre(1200);
    await film.arreter();
    const vFin = await versionDe(pg);
    dit(vFin === vB, '10 l\'app finit sur la nouvelle version', vFin);
    if (DEBUG) console.log('   chargements ' + vu.navs + ' ' + vu.versions.join(' > ') + '\n   film : ' + vu.film.join(' | '));
    if (DEBUG) console.log('   page : ' + JSON.stringify(await pg.evaluate(() => ({ feuilles: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.getAttribute('href')), html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, nfond: getComputedStyle(document.documentElement).getPropertyValue('--n-fond'), el: (() => { const e = document.elementFromPoint(4, 400); let x = e; while (x) { const c = getComputedStyle(x).backgroundColor; if (c && !/rgba\([^)]*,\s*0\)$/.test(c)) return c + '@' + String(x.className || x.tagName).slice(0, 40); x = x.parentElement; } return '-'; })() }))));
    // Les deux zones de chaque image : la marge gauche (x 0,5–3 %, y 15–85 %) et la bande du haut (y 1,5–5 %).
    const SEUIL = [0x0B - 2, 0x0B - 2, 0x0D - 2];   // (1er janv. 2027) la page sombre de l'app est #0B0B0D (10 déc.) : la version « noire » (#000000) reste distincte
    const sombre = (c) => c[0] < SEUIL[0] && c[1] < SEUIL[1] && c[2] < SEUIL[2];
    const noires = [];
    const vues = film.images.filter((im) => im.t >= tRouvre);
    for (const im of vues) if (sombre(im.marge) || sombre(im.haut)) noires.push({ t: im.t - tRouvre, marge: im.marge, haut: im.haut });
    dit(film.images.length > 5, `10 le film a des images (${film.images.length})`);
    dit(noires.length === 0, `10 aucune image plus sombre que #0B0B0D de la réouverture à l'écran prêt (${vues.length} images regardées)`, noires.slice(0, 3).map((x) => JSON.stringify(x)).join(' ¦ '));
    if (noires.length) { const g = film.garder().find((x) => x.t === noires[0].t + tRouvre); if (g) try { fs.writeFileSync(path.join(SHOTS, '10-premiere-noire.png'), g.buf); } catch (_) {} }
    { const apres = film.garder().filter((g) => g.t >= tRouvre); const pas = Math.max(1, Math.floor(apres.length / 8)); for (const [i, g] of apres.filter((_, k) => k % pas === 0).slice(0, 8).entries()) try { fs.writeFileSync(path.join(SHOTS, `10-rafale-${String(i).padStart(2, '0')}-${g.t - tRouvre}ms.png`), g.buf); } catch (_) {} }
    juger(10, vu, await etatPage(pg));
    await ctx.close();
  });

  // ── 11. (5 déc.) LA VITESSE, mesurée (rien n'est jugé : des chiffres) — iPhone 390, CPU ×4, 4G lente (150 ms, 1,6 Mb/s) :
  //    à froid (aucune réserve) puis cache chaud (la même version rouverte). Premier rendu (FCP), écran Ventes prêt, octets JS
  //    reçus avant qu'il soit prêt. `BANC_ECRAN` (défaut ventes).
  if (veut(11)) await essaie('11 vitesse', async () => {
    site.dist = DIST_A;
    const ecran = process.env.BANC_ECRAN || 'ventes';
    const url = `http://localhost:${PORT}/?tab=${ecran}`;
    // LARGEUR_11=1512 (12 déc.) : la même mesure à l'ordinateur (souris, sans bridage du processeur ni 4G lente : un
    // ordinateur sur une box) — le reste à l'identique. Défaut : 390 tactile, CPU ×4, 4G lente.
    const ORDI_11 = Number(process.env.LARGEUR_11) >= 1000;
    const ctx = await contexte({ sombre: true, ordi: ORDI_11 });
    // SANS_FREIN_11=1 : ni processeur bridé ni 4G lente (comparer deux builds sans dépendre de l'ordre d'arrivée des lectures).
    const { pg } = await nouvellePage(ctx, { cpu: process.env.SANS_FREIN_11 || ORDI_11 ? 0 : 4, mesure: true });
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Network.enable');
    if (process.env.LOG_BASE) { const urls = {}; cdp.on('Network.requestWillBeSent', (e) => { urls[e.requestId] = e.request.url; }); cdp.on('Network.loadingFailed', (e) => { if (/label/.test(urls[e.requestId] || '')) console.log('ECHEC', e.errorText, e.blockedReason || '', e.corsErrorStatus ? JSON.stringify(e.corsErrorStatus) : '', (urls[e.requestId] || '').slice(60, 160)); }); cdp.on('Network.responseReceived', (e) => { if (/label/.test(e.response.url)) console.log('REP', e.response.status, e.response.url.slice(60, 140)); }); }
    if (!process.env.SANS_FREIN_11 && !ORDI_11) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    // (20 déc., ventes-3s) LE JOURNAL RÉSEAU de la base, vu par CDP (la file `resource` de la page est pleine des morceaux JS :
    // ses 250 places ne voient plus les lectures). Chaque GET /rest/v1/ : départ et fin (s, horloge CDP), adresse.
    const jr = { req: new Map(), nav: null };
    cdp.on('Network.requestWillBeSent', (e) => { if (e.type === 'Document' || (e.request && /\/\?tab=/.test(e.request.url) && e.request.method === 'GET' && !/rest\/v1/.test(e.request.url))) { if (e.type === 'Document') jr.nav = e.timestamp; } if (e.request && /\/rest\/v1\//.test(e.request.url) && e.request.method === 'GET') jr.req.set(e.requestId, { d: e.timestamp, f: null, u: decodeURIComponent(e.request.url.split('/rest/v1/')[1] || '') }); });
    cdp.on('Network.loadingFinished', (e) => { const r = jr.req.get(e.requestId); if (r) r.f = e.timestamp; });
    cdp.on('Network.loadingFailed', (e) => { const r = jr.req.get(e.requestId); if (r) { r.f = e.timestamp; r.ko = 1; } });
    await pg.addInitScript(() => { window.__lec = []; const t0 = performance.now(); window.__vrmSuiviLectures = (n, v) => { window.__lec.push(Math.round(performance.now() - t0) + ' ' + (v ? '+' : '-') + n); }; });
    // DEBUG seulement : l'observateur du document entier (une mesure de mise en page à chaque mutation) fausse la vitesse.
    if (DEBUG) await pg.addInitScript((e) => { window.__jm = []; const t0 = performance.now(); let prec = ''; const voir = () => { const a = document.querySelector(`[data-attente-ecran="${e}"]`); let briques = ''; try { const H = innerHeight; const v = a ? [...a.querySelectorAll('.n-os, .vrm-sq-barre')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && r.top < H && r.bottom > 0; }) : []; briques = v.slice(0, 4).map((b) => { let p = b; for (let i = 0; i < 4 && p && !(p.getAttribute && [...p.attributes].some((x) => x.name.startsWith('data-'))); i++) p = p.parentElement; return (p ? [...p.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name).slice(0, 2).join(',') : '?'); }).join(' ; '); } catch (_) {} const x = (a ? a.getAttribute('data-attente') + ' ' + (a.getAttribute('data-attente-manque') || '') : '-') + ' | ' + (document.documentElement.getAttribute('data-vrm-preparations') || '') + (briques ? ' | briques: ' + briques : ''); if (x !== prec) { prec = x; window.__jm.push(Math.round(performance.now() - t0) + ' ' + x); } }; new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-attente', 'data-attente-manque', 'data-vrm-preparations'] }); setInterval(voir, 500); }, process.env.BANC_ECRAN || 'ventes');
    // BRIQUES_11=1 (20 déc., diagnostic) : toutes les 100 ms, les os d'attente visibles dans le premier écran de l'écran vrai
    // (caché ou montré), nommés par leurs ancêtres à classe — ce qui retient « prêt » derrière la copie.
    if (process.env.BRIQUES_11) await pg.addInitScript((e) => { window.__br = []; let prec = ''; setInterval(() => { try { const a = document.querySelector(`[data-attente-ecran="${e}"]`); if (!a) return; const H = innerHeight; const nom = (b) => { const t = []; let p = b; for (let i = 0; i < 6 && p && p !== a; i++, p = p.parentElement) { const c = (p.getAttribute('class') || '').split(' ')[0]; const d = [...p.attributes].filter((x) => x.name.startsWith('data-') && !/^data-(vu|n-taille)/.test(x.name)).map((x) => x.name.slice(5)).slice(0, 2).join('+'); if (c || d) t.push(c + (d ? '[' + d + ']' : '')); } return t.slice(0, 4).join('<'); }; const v = [...a.querySelectorAll('.n-os, .vrm-sq-barre')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && r.top < H && r.bottom > 0; }).map(nom); const x = a.getAttribute('data-attente') + ' ' + [...new Set(v)].join(' | '); if (x !== prec) { prec = x; window.__br.push(Math.round(performance.now()) + ' ' + x); } } catch (_) {} }, 100); }, process.env.BANC_ECRAN || 'ventes');
    await pg.addInitScript(() => { window.__lt = 0; window.__ltN = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lt += e.duration; window.__ltN++; } }).observe({ type: 'longtask', buffered: true }); } catch (_) {} });
    const mesurer = async (quoi) => {
      site.octetsBase = 0; site.lecturesBase = 0; site.parLecture = [];
      const t0 = Date.now(); jr.req.clear(); jr.nav = null;
      // (20 déc., ventes-3s) Le travail du processeur jusqu'à « prêt » (CDP Performance : style, mise en page, scripts), en
      // différence d'avant la navigation — moins sensible à la charge de la machine qu'une durée murale.
      const metr = async () => { try { const { metrics } = await cdp.send('Performance.getMetrics'); return Object.fromEntries(metrics.map((x) => [x.name, x.value])); } catch (_) { return {}; } };
      try { await cdp.send('Performance.enable'); } catch (_) {}
      const m0 = await metr();
      // PROFIL=<fichier> : profil processeur (CDP) de la 2e ouverture à chaud, jusqu'à l'écran prêt — diagnostic seulement.
      const profil = process.env.PROFIL && quoi === (process.env.PROFIL_QUOI || 'cache chaud (2e)');   // PROFIL_QUOI='à froid' : l'ouverture à froid
      // TRACE=<fichier> : la trace de Chrome (style, mise en page, scripts) de la 2e ouverture à chaud — diagnostic seulement.
      const trace = process.env.TRACE && quoi === 'cache chaud (2e)';
      if (trace) await pg.context().browser().startTracing(pg, { path: process.env.TRACE, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.invalidationTracking', 'v8', 'blink', ...String(process.env.TRACE_CAT || '').split(',').filter(Boolean)] });
      if (profil) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
      await pg.goto(url, { waitUntil: 'commit' }).catch(() => {});
      let pret = null;
      for (let i = 0; i < 300 && pret == null; i++) { await attendre(200); pret = await pg.evaluate((e) => { const a = document.querySelector(`[data-attente-ecran="${e}"][data-attente="pret"], [data-attente-ecran="${e}"][data-attente="plafond"]`); const d = document.getElementById('vrm-demarrage'); return a && (!d || d.hasAttribute('data-sortie')) ? Math.round(performance.now()) : null; }, ecran).catch(() => null); }
      if (trace) await pg.context().browser().stopTracing();
      if (profil) { const { profile } = await cdp.send('Profiler.stop'); fs.writeFileSync(process.env.PROFIL, JSON.stringify(profile)); }
      const m = await pg.evaluate((tp) => { const p = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint'); const js = performance.getEntriesByType('resource').filter((r) => /\.js(\?|$)/.test(r.name) && (tp == null || r.responseEnd <= tp)).reduce((t, r) => t + (r.transferSize || 0), 0); const nav = performance.getEntriesByType('navigation')[0]; return { fcp: p ? Math.round(p.startTime) : null, jsKo: Math.round(js / 1024), navKo: nav ? Math.round((nav.transferSize || 0) / 1024) : null, copie: window.__vrmApercuCopie || '', copieT: window.__vrmApercuEcran ? Math.round(window.__vrmApercuEcran.t) : null, restKo: Math.round(performance.getEntriesByType('resource').filter((r) => /\/rest\/v1\/|\/api\//.test(r.name) && (tp == null || r.responseEnd <= tp)).reduce((t, r) => t + (r.encodedBodySize || r.transferSize || 0), 0) / 1024), restN: performance.getEntriesByType('resource').filter((r) => /\/rest\/v1\/|\/api\//.test(r.name) && (tp == null || r.responseEnd <= tp)).length, lt: Math.round(window.__lt || 0), ltN: window.__ltN || 0 }; }, pret).catch(() => ({}));
      console.log(`   11 ${quoi} : premier rendu ${m.fcp} ms · copie ${m.copie} ${m.copieT == null ? '' : m.copieT + ' ms'} · ${ecran} prêt ${pret} ms · JS reçu avant ${m.jsKo} Ko · page ${m.navKo} Ko · données ${m.restN} lectures ${m.restKo} Ko · calcul ${m.lt} ms en ${m.ltN} tâches longues · base servie ${Math.round((site.octetsBase || 0) / 1024)} Ko compressés en ${site.lecturesBase} réponses`);
      // RENDUS_11=1 : les rendus comptés par une copie instrumentée de la dist (`window.__vrmRendus`) — diagnostic seulement.
      if (process.env.RENDUS_11) console.log('   rendus : ' + JSON.stringify(await pg.evaluate(() => window.__vrmRendus || null).catch(() => null)));
      // JS_11=1 : chaque fichier JS reçu avant l'écran prêt (Ko compressés, fin en ms) — diagnostic seulement.
      if (process.env.JS_11) console.log('   JS : ' + (await pg.evaluate((tp) => performance.getEntriesByType('resource').filter((r) => /\.js(\?|$)/.test(r.name) && (tp == null || r.responseEnd <= tp)).sort((a, b) => b.transferSize - a.transferSize).map((r) => r.name.split('/').pop() + ' ' + Math.round(r.transferSize / 1024) + ' Ko @' + Math.round(r.responseEnd)).join(' · '), pret).catch(() => '')));
      if (process.env.BRIQUES_11) console.log('   os visibles : ' + (await pg.evaluate(() => window.__br || []).catch(() => [])).join('\n     '));
      if (DEBUG) console.log('   attente : ' + (await pg.evaluate(() => window.__jm || []).catch(() => [])).join('\n     '));
      if (DEBUG) console.log('   essai étiquettes : ' + JSON.stringify(await pg.evaluate(async () => { try { const r = await fetch('https://lgonxzrzjcqthjtbdpzo.supabase.co/rest/v1/app_data?id=like.harvest_3150000000_label_%25&select=id,tx:meta-%3E%3Etx&order=id.asc', { headers: { Range: '0-999', 'Range-Unit': 'items', apikey: 'x' } }); const t = await r.text(); return { s: r.status, cr: r.headers.get('content-range'), n: t.length, debut: t.slice(0, 120) }; } catch (e) { return { err: String(e) }; } }).catch((e) => String(e))));
      // TEXTE_11=<fichier> : le texte de l'écran PRÊT (2e ouverture à chaud), pour comparer deux builds (« les chiffres ne
      // changent pas ») — diagnostic seulement.
      if (process.env.TEXTE_11 && quoi === 'cache chaud (2e)' && Number(process.env.TEXTE_11_MS) > 0) await attendre(Number(process.env.TEXTE_11_MS));   // le texte un peu APRÈS « prêt »
      if (process.env.CLES_11 && quoi === 'cache chaud (2e)') fs.writeFileSync(process.env.CLES_11, await pg.evaluate((re) => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (new RegExp(re).test(k)) o[k] = localStorage.getItem(k) || ''; } return JSON.stringify(o, null, 1); }, process.env.CLES_11_RE || 'numero|nums').catch(() => '{}'));   // diagnostic : des clés de l'appareil
      if (process.env.TEXTE_11 && quoi === 'cache chaud (2e)') fs.writeFileSync(process.env.TEXTE_11, await pg.evaluate((e) => { const a = document.querySelector(`[data-attente-ecran="${e}"]`); return a ? a.innerText : ''; }, ecran).catch(() => ''));
      if (DEBUG) console.log('   DOM : ' + JSON.stringify(await pg.evaluate(() => { const n = document.querySelectorAll('*').length; const main = document.querySelector('.vrm-main'); const ventes = document.querySelectorAll('[data-attente-ecran] .n-rangee, [data-attente-ecran] [data-vente], [data-attente-ecran] li').length; const copies = document.querySelectorAll('[data-copie-ecran] *').length; const caches = [...document.querySelectorAll('.vrm-attente-cache *')].length; return { n, main: main ? main.querySelectorAll('*').length : null, lignes: ventes, copie: copies, cache: caches }; }).catch((e) => String(e))));
      if (DEBUG) console.log('   lectures : ' + (await pg.evaluate(() => window.__lec || []).catch(() => [])).join(' · '));
      // (19 déc., ventes-rapide) RESEAU_11=1 : chaque lecture de la base reçue avant l'écran prêt (départ → fin, ms depuis la
      // navigation) — pour voir les cascades (une lecture qui attend la réponse d'une autre). Diagnostic seulement.
      if (process.env.RESEAU_11) console.log('   réseau : ' + (await pg.evaluate((tp) => performance.getEntriesByType('resource').filter((r) => /\/rest\/v1\//.test(r.name) && (tp == null || r.responseEnd <= tp)).sort((a, b) => a.startTime - b.startTime).map((r) => Math.round(r.startTime) + '→' + Math.round(r.responseEnd) + ' ' + decodeURIComponent(r.name.split('/rest/v1/')[1] || '').slice(0, 110)).join('\n     '), pret).catch(() => '')));
      if (DEBUG) console.log('   plus lourdes : ' + (site.parLecture || []).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([n, u]) => Math.round(n / 1024) + ' Ko ' + u).join('\n     '));
      // (20 déc., ventes-3s) Les lectures de la base parties avant l'écran prêt (CDP) : nombre, et RESEAU_CDP=1 les imprime.
      const m1 = await metr(); const dm = (k) => (m1[k] != null && m0[k] != null ? m1[k] - m0[k] : null);
      const ms = (k) => (dm(k) == null ? '—' : Math.round(dm(k) * 1000) + ' ms');
      console.log(`   11 ${quoi} : processeur — style ${ms('RecalcStyleDuration')} en ${dm('RecalcStyleCount')} passes · mise en page ${ms('LayoutDuration')} en ${dm('LayoutCount')} · scripts ${ms('ScriptDuration')} · tâches ${ms('TaskDuration')}`);
      const lectCdp = [...jr.req.values()].filter((r) => jr.nav != null && r.f != null).map((r) => ({ d: Math.round((r.d - jr.nav) * 1000), f: Math.round((r.f - jr.nav) * 1000), u: r.u, ko: r.ko })).filter((r) => pret == null || r.f <= pret).sort((a, b) => a.d - b.d);
      console.log(`   11 ${quoi} : ${lectCdp.length} lectures de la base finies avant « prêt » (CDP), la dernière à ${lectCdp.length ? Math.max(...lectCdp.map((r) => r.f)) : '—'} ms`);
      const vg = vagues(lectCdp, site.latenceBase || 150);
      console.log(`   11 ${quoi} : ${vg.n} vagues de lectures (une vague = des lectures parties avant le retour de la première)`);
      if (process.env.RESEAU_CDP) console.log('   base (CDP) :\n     ' + lectCdp.map((r) => r.d + '→' + r.f + (r.ko ? ' KO ' : ' ') + r.u.slice(0, 150)).join('\n     '));
      dit(pret != null, `11 ${quoi} : ${ecran} prêt en ${pret} ms (premier rendu ${m.fcp} ms, JS ${m.jsKo} Ko)`);
      // (12 déc., vitesse-12dec) Annonces : QUAND la numérotation des annonces est passée d'elle-même (`poserNumerotationReglee`,
      // src/numerotationEtat.js, qui pose `data-vrm-num-regle` = ms depuis l'ouverture). Avant, la table des republications lue à
      // l'ouverture était jetée à l'arrivée de la 1re liste : la numérotation ne passait pas et la liste attendait sa borne de 8 s
      // (Annonces chaud ≈ 10 s au téléphone). MESURE dite (pas un seuil) : sur une machine chargée, la borne de 8 s peut passer
      // la première sans défaut — un seuil y serait rouge au hasard.
      if (ecran === 'annonces' && pret != null) {
        let num = null;
        for (let i = 0; i < 25 && num == null; i++) { num = await pg.evaluate(() => document.documentElement.dataset.vrmNumRegle || null).catch(() => null); if (num == null) await attendre(200); }
        console.log(`   11 ${quoi} : numérotation des annonces réglée ${num == null ? 'pas encore (5 s après prêt)' : 'à ' + num + ' ms'} · liste prête à ${pret} ms`);
      }
      // (5 déc.) SEUILS_11="copie=1000,chaud=3000,froid=3000" : les cibles de vitesse (CI « Vitesse d'ouverture »). Sans la
      // variable, le scénario mesure et dit (aucun seuil). `copie` = la copie datée à l'écran (chaud), `chaud`/`froid` = l'écran
      // prêt avec ses vraies données.
      const seuils = Object.fromEntries(String(process.env.SEUILS_11 || '').split(',').map((x) => x.split('=')).filter((x) => x.length === 2 && Number(x[1]) > 0).map(([k, v]) => [k.trim(), Number(v)]));
      const chaud = /chaud/.test(quoi);
      if (chaud && seuils.copie) dit(m.copieT != null && m.copieT <= seuils.copie, `11 ${quoi} : la copie à l'écran en ≤ ${seuils.copie} ms (${m.copieT} ms)`);
      if (seuils[chaud ? 'chaud' : 'froid']) dit(pret != null && pret <= seuils[chaud ? 'chaud' : 'froid'], `11 ${quoi} : ${ecran} prêt en ≤ ${seuils[chaud ? 'chaud' : 'froid']} ms (${pret} ms)`);
    };
    await mesurer('à froid');
    await coquilleRangee(pg);
    await attendre(16000);   // la réserve du service worker se remplit (morceaux de l'écran)
    await mesurer('cache chaud');
    await mesurer('cache chaud (2e)');
    await ctx.close();
  });

  // ── 13. (20 déc., ventes-3s) LES VAGUES DE LECTURES DE VENTES. Processeur libre, réseau local, la base répond en
  //    `L` ms (1 000 par défaut, `BANC_LATENCE_BASE` ; assez long pour que le calcul entre deux lectures ne compte guère comme
  //    une attente, assez court pour qu'aucun plafond d'attente de l'app ne tombe — à 2 s, Ventes s'ouvrait au plafond) : une lecture qui attend la réponse d'une autre part au moins `L` plus tard. Ventes ouverte à chaud (service
  //    worker rangé), les lectures de la base parties jusqu'à l'écran prêt sont groupées en vagues (`vagues`) : V1 au plus
  //    `VAGUES_13` vagues (6 par défaut ; mesuré le 20 déc. : 4, et 6 sur une machine chargée) — des lectures remises en
  //    SÉRIE (une qui attend la précédente) ajoutent une vague chacune. V2 l'écran prêt en moins de `VAGUES_13` × L + 2 s.
  //    `BANC_MUTANT=serie` : la page n'envoie plus qu'une lecture de la base à la fois (la série, exagérée) ⇒ V1 rouge.
  if (veut(13)) await essaie('13 vagues de lectures', async () => {
    site.dist = DIST_A;
    const L = Number(process.env.BANC_LATENCE_BASE) || 1000, seuil = Number(process.env.VAGUES_13) || 6;
    const garde = site.latenceBase; site.latenceBase = L;
    try {
      const ctx = await contexte({ sombre: true });
      const { pg } = await nouvellePage(ctx, { cpu: 0, mesure: true });
      if (process.env.BANC_MUTANT === 'serie') await pg.addInitScript(() => { const f0 = window.fetch.bind(window); let file = Promise.resolve();
        window.fetch = (input, init) => { const u = typeof input === 'string' ? input : (input && input.url) || ''; if (!/\/rest\/v1\//.test(u) || (init && init.method && init.method !== 'GET')) return f0(input, init);
          const p = file.then(() => f0(input, init)); file = p.then((r) => r.clone().arrayBuffer().catch(() => null), () => null); return p; }; });
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Network.enable');
      // Seules les lectures du NOUVEAU document comptent (même `loaderId` que sa navigation) : celles de la page quittée, encore en
      // vol, n'en font pas partie.
      const req = new Map(); let navT = null, doc = null;
      cdp.on('Network.requestWillBeSent', (e) => { if (e.type === 'Document') { navT = e.timestamp; doc = e.loaderId; for (const [k, r] of req) if (r.l !== doc) req.delete(k); } if (e.request && /\/rest\/v1\//.test(e.request.url) && e.request.method === 'GET') req.set(e.requestId, { d: e.timestamp, f: null, l: e.loaderId, u: decodeURIComponent(e.request.url.split('/rest/v1/')[1] || '') }); });
      cdp.on('Network.loadingFinished', (e) => { const r = req.get(e.requestId); if (r) r.f = e.timestamp; });
      cdp.on('Network.loadingFailed', (e) => { const r = req.get(e.requestId); if (r) r.f = e.timestamp; });
      const url = `http://localhost:${PORT}/?tab=ventes`;
      const ouvrir = async () => {
        req.clear(); navT = null;
        await pg.goto(url, { waitUntil: 'commit' }).catch(() => {});
        let pret = null, etat = null;
        for (let i = 0; i < 300 && pret == null; i++) { await attendre(100); const x = await pg.evaluate(() => { const a = document.querySelector('[data-attente-ecran="ventes"][data-attente="pret"], [data-attente-ecran="ventes"][data-attente="plafond"]'); const d = document.getElementById('vrm-demarrage'); return a && (!d || d.hasAttribute('data-sortie')) ? [Math.round(performance.now()), a.getAttribute('data-attente')] : null; }).catch(() => null); if (x) [pret, etat] = x; }
        const l = [...req.values()].filter((r) => navT != null && r.f != null && r.l === doc).map((r) => ({ d: Math.round((r.d - navT) * 1000), f: Math.round((r.f - navT) * 1000), u: r.u })).filter((r) => pret == null || r.f <= pret);
        return { pret, etat, l, v: vagues(l, L) };
      };
      await ouvrir();                       // à froid : le service worker se pose
      await coquilleRangee(pg); await attendre(8000);
      await ouvrir();                       // à chaud, une première fois (la copie d'écran se range)
      // (1er janv. 2027) … et on ATTEND qu'elle soit rangée (1,2 s de calme après l'écran prêt) : rouverte dans la même seconde, l'app n'avait jamais de
      // copie, et le scénario mesurait le plafond de 2,5 s d'un écran sans copie — pas une réouverture.
      for (let i = 0; i < 60; i++) { if (await pg.evaluate(() => Object.keys(localStorage).some((k) => { if (!k.startsWith('vrm_copie_index:')) return false; try { return Object.entries(JSON.parse(localStorage.getItem(k)).ecrans || {}).some(([c, x]) => /ventes/.test(c) || (x && x.ecran === 'ventes')); } catch (_) { return false; } })).catch(() => false)) break; await attendre(500); }
      const o = await ouvrir();             // la mesure
      if (DEBUG) console.log('   schema_cloisonne=' + await pg.evaluate(() => localStorage.getItem('schema_cloisonne')).catch((e) => String(e)));
      console.log(`   13 à chaud : ${o.l.length} lectures en ${o.v.n} vagues (L = ${L} ms), ${o.etat} en ${o.pret} ms`);
      if (DEBUG || process.env.RESEAU_CDP) console.log('   vagues : ' + o.v.liste.map((x) => x.d + ' ms ×' + x.n + ' (' + x.u.slice(0, 60) + ')').join('\n     '));
      if (process.env.RESEAU_CDP) console.log('   lectures : ' + [...o.l].sort((a, b) => a.d - b.d).map((r) => r.d + '→' + r.f + ' ' + r.u.slice(0, 140)).join('\n     '));
      dit(o.etat === 'pret' && o.v.n <= seuil, `13 V1 les lectures de Ventes partent en au plus ${seuil} vagues jusqu'à l'écran prêt (${o.v.n} vagues, ${o.l.length} lectures, ${o.etat})`);
      await shot(pg, '13-ventes-390-sombre');
      dit(o.etat === 'pret' && o.pret <= seuil * L + 2000, `13 V2 Ventes prête (pas au plafond) en moins de ${seuil} allers-retours + 2 s (${o.etat} en ${o.pret} ms)`);
      await ctx.close();
      // La même ouverture à l'ordinateur (1512) : une capture à regarder (rien n'y est jugé), la base à sa vitesse ordinaire.
      site.latenceBase = garde;
      const ctxO = await nav.newContext({ viewport: { width: 1512, height: 945 }, colorScheme: 'light' });
      await ctxO.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {} });
      const pO = await ctxO.newPage();
      await pO.goto(url, { waitUntil: 'commit' }).catch(() => {});
      await pO.waitForSelector('[data-attente-ecran="ventes"][data-attente="pret"]', { timeout: 60000 }).catch(() => {});
      await attendre(2500); await shot(pO, '13-ventes-1512');
      await ctxO.close();
    } finally { site.latenceBase = garde; }
  });

  // ── 12. (5 déc., numeros-ordre-lectures) LES N° SOUS RÉSEAU LENT : la base dans la forme que l'app lit (fiches à `numero`,
  //    `vinted_used_numeros`), 6 annonces neuves par compte (sans fiche) et des ventes récentes sans N° (vendues avant
  //    l'ouverture), ouverture à froid de Ventes, CPU ×4 + 4G lente. Les deux passes de numérotation (ventes, annonces) arrivent
  //    dans la même fenêtre : avant la correction, le même N° allait à une vente et à une annonce, puis « Doublon réglé par
  //    VRM » renumérotait des annonces et le pool perdait les N° des ventes. Jugé sur ce que l'app a RANGÉ (§5) :
  //    N0 les deux passes ont donné des N° neufs · N1 aucun N° porté par deux articles · N2 aucune annonce renumérotée ·
  //    N3 chaque N° donné est au pool · N4 aucun N° déjà posé n'a changé.
  if (veut(12)) await essaie('12 numéros sous réseau lent', async () => {
    site.dist = DIST_A;
    const garde = base;
    base = fabriquer({ comptes: 4, volumeReel: true, annonces: 1000, formeReelle: true, annoncesNeuves: 6 });
    const avant = JSON.parse(JSON.stringify(base.main[0].data.vinted_annonce_numeros));
    site.tenir = { attente: [], vues: new Set(), lache: false };
    const filet = setTimeout(() => { if (site.tenir && !site.tenir.lache) { site.tenir.lache = true; for (const x of site.tenir.attente.splice(0)) x(); } }, 30000);
    try {
      const ctx = await contexte({ sombre: true });
      const { pg } = await nouvellePage(ctx, { cpu: Number(process.env.CPU_12) || 4, mesure: true });
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
      // DEBUG : chaque écriture des trois clés de numérotation, son heure et ce qu'elle porte (l'ordre des passes).
      if (DEBUG) await pg.addInitScript(() => { window.__ecr = []; const t0 = performance.now(); const orig = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) { try { if (/^(vinted_sale_overrides|vinted_annonce_numeros|vinted_used_numeros)$/.test(k)) { const j = JSON.parse(v); const n = Array.isArray(j) ? j.length + ' max ' + Math.max(0, ...j.map(Number).filter((x) => x === x)) : Object.values(j || {}).filter((x) => x && x.numero).length + ' N°'; window.__ecr.push(Math.round(performance.now() - t0) + ' ' + k + ' ' + n); } } catch (_) {} return orig.call(this, k, v); }; });
      await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'commit' }).catch(() => {});
      for (let i = 0; i < 300; i++) {
        const p = await pg.evaluate(() => !!document.querySelector('[data-attente-ecran="ventes"][data-attente="pret"], [data-attente-ecran="ventes"][data-attente="plafond"]')).catch(() => false);
        if (p) break; await attendre(200);
      }
      await attendre(15000);   // les passes de numérotation (et leur relecture) ont eu le temps de tourner
      if (DEBUG) console.log('   écritures : ' + (await pg.evaluate(() => window.__ecr || []).catch(() => [])).join('\n     '));
      if (DEBUG) console.log('   N° neufs des annonces (ms depuis l\'ouverture) : ' + JSON.stringify(await pg.evaluate((av) => { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return Object.entries(f).filter(([id, x]) => x && x.numero && !av.includes(id)).map(([id, x]) => [x.numero, Math.round(Date.parse(x.numberedAt) - performance.timeOrigin), x.auto]).sort((a, b) => a[1] - b[1]).slice(0, 30); }, Object.keys(avant)).catch((e) => String(e))));
      const r = await pg.evaluate(() => {
        const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (_) { return d; } };
        return { fiches: lire('vinted_annonce_numeros', {}), ventes: lire('vinted_sale_overrides', {}), pool: lire('vinted_used_numeros', []) };
      });
      const cle = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/^([A-Z]*)0+(\d)/, '$1$2');
      const porteurs = new Map();
      const porter = (n, qui) => { const k = cle(n); if (!k) return; if (!porteurs.has(k)) porteurs.set(k, []); porteurs.get(k).push(qui); };
      let neufsA = 0, neufsV = 0;
      for (const [id, f] of Object.entries(r.fiches)) { if (!f || !f.numero) continue; porter(f.numero, 'annonce ' + id); if (!avant[id]) neufsA++; }
      for (const [tx, v] of Object.entries(r.ventes)) { if (!v || !v.numero) continue; porter(v.numero, 'vente ' + tx); if (v.autoAssigned) neufsV++; }
      dit(neufsA > 0 && neufsV > 0, '12 N0 les deux passes ont donné des N° neufs', `annonces ${neufsA} · ventes ${neufsV}`);
      const doubles = [...porteurs].filter(([, l]) => l.length > 1);
      dit(!doubles.length, `12 N1 aucun N° porté par deux articles (${porteurs.size} N°)`, doubles.slice(0, 6).map(([k, l]) => `N°${k} : ${l.join(' + ')}`).join(' · '));
      const renum = Object.entries(r.fiches).filter(([, f]) => f && f.reattribue);
      dit(!renum.length, '12 N2 aucune annonce renumérotée (« Doublon réglé par VRM »)', renum.slice(0, 6).map(([id, f]) => `${id} : ${f.reattribue.de}→${f.reattribue.vers}`).join(' · '));
      const pool = new Set((r.pool || []).map(cle));
      const horsPool = [...porteurs.keys()].filter((k) => !pool.has(k));
      dit(!horsPool.length, `12 N3 chaque N° donné est au pool (pool ${pool.size})`, horsPool.length ? `${horsPool.length} hors pool : ${horsPool.slice(0, 12).join(',')}` : '');
      const changes = Object.entries(avant).filter(([id, f]) => r.fiches[id] && cle(r.fiches[id].numero) !== cle(f.numero));
      dit(!changes.length, '12 N4 aucun N° déjà posé n\'a changé', changes.slice(0, 6).map(([id, f]) => `${id} : ${f.numero}→${r.fiches[id].numero}`).join(' · '));
      await ctx.close();
    } finally { base = garde; site.tenir = null; clearTimeout(filet); }
  });

  // ── 8. La transition, ralentie dix fois (CDP Animation.setPlaybackRate) : une capture AU MILIEU du fondu ──
  for (const sombre of [false, true]) {
    if (veut(8)) await essaie('8 transition ' + (sombre ? 'sombre' : 'claire'), async () => {
      site.dist = DIST_A;
      const ctx = await contexte({ sombre });
      const { pg } = await nouvellePage(ctx);
      const cdp = await ctx.newCDPSession(pg);
      await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.03 });
      // Le retrait de l'écran (un minuteur, src/demarrage.js) ne suit pas l'horloge des animations : retardé
      // ici, DANS LE BANC SEULEMENT, du même facteur — le fondu ralenti va au bout sous nos yeux.
      await pg.addInitScript(() => { const r = Element.prototype.remove; Element.prototype.remove = function () { if (this && this.id === 'vrm-demarrage') { const el = this; setTimeout(() => r.call(el), 14000); return; } return r.call(this); }; });
      await pg.goto(URL0, { waitUntil: 'commit' });
      await pg.waitForSelector('#vrm-demarrage[data-sortie]', { timeout: 90000, state: 'attached' }).catch(() => {});
      const opacite = () => pg.evaluate(() => { const d = document.getElementById('vrm-demarrage'); return d ? Number(getComputedStyle(d).opacity) : null; }).catch(() => null);
      let op = await opacite();
      for (let i = 0; i < 200 && op != null && op > 0.6; i++) { await attendre(50); op = await opacite(); }
      await shot(pg, '8-transition-' + (sombre ? 'sombre' : 'claire'));
      op = op == null ? null : op;
      dit(op != null && op > 0.05 && op < 0.95, '8 capture au milieu du fondu (' + (sombre ? 'sombre' : 'clair') + ')', 'opacité ' + op);
      await ctx.close();
    });
  }

  // ── 4. Un morceau à la demande qui rate pour de vrai (même version en ligne) ─────────────────────────────
  if (veut(4)) await essaie('4 morceau qui rate (réseau)', async () => {
    site.dist = DIST_A;
    const nomReglages = (fs.readdirSync(path.join(DIST_A, 'assets')).find((f) => /^Reglages-[\w-]+\.js$/.test(f)) || '');
    const ctx = await contexte();
    const { pg, vu } = await nouvellePage(ctx);
    await pg.goto(URL0, { waitUntil: 'commit' });
    await attendrePret(pg);
    site.refuse = new RegExp(nomReglages.replace(/[.-]/g, '\\$&'));
    const avant = site.journal.filter((x) => x.u.endsWith(nomReglages)).length;
    await aller(pg, 'settings');
    await pg.waitForSelector('[data-mettre-a-jour-vrm]', { timeout: 20000 }).catch(() => {});
    const e = await etatPage(pg);
    const demandes = site.journal.filter((x) => x.u.endsWith(nomReglages)).length - avant;
    dit(!!nomReglages && e.majEcran, '4 le morceau introuvable ⇒ l’écran « Mettre à jour VRM »', e.texte.slice(0, 160));
    // (La relance d'un import raté ne repart pas forcément au serveur : Chromium garde l'échec d'un module pour
    // la page. Elle sert aux navigateurs qui le relancent ; rien n'est jugé dessus ici.)
    if (DEBUG) console.log('   demandes du morceau : ' + demandes);
    const boutons = await pg.evaluate(() => { const m = document.querySelector('[data-mettre-a-jour-vrm]'); return m ? [...m.querySelectorAll('button')].map((b) => b.textContent.trim()) : []; }).catch(() => []);
    dit(boutons.length === 1, '4 UN bouton, aucune phrase technique', JSON.stringify(boutons) + ' · ' + (e.texte.match(/Failed|import|module|chunk/i) || [''])[0]);
    // (1er janv. 2027) Depuis le 17 déc. (src/chargementSur.js `relireUneFois`, l'iPhone de Julien à 20 h 41) : UN rechargement silencieux avant de montrer
    // la carte — Safari garde un module raté pour la page, seul un rechargement le relit. Exactement un, dit « morceau-relire », puis PLUS AUCUN.
    await attendre(5000);
    const notes = await pg.evaluate(() => { try { return (JSON.parse(sessionStorage.getItem('vrm_recharge_version') || '{}').l || []).map((x) => x.raison); } catch (_) { return []; } }).catch(() => []);
    dit(vu.navs === 2 && notes.join() === 'morceau-relire', '4 même version en ligne : UN rechargement silencieux, jamais deux (5 s de plus sur la carte)', vu.navs + ' chargement(s) · ' + notes.join());
    const mauvais = [...vu.erreurs, ...e.erreurs].filter((m) => /reading 'default'|\.default'|_result\.default/.test(m));
    dit(mauvais.length === 0, '4 jamais « undefined … default »', mauvais.join(' | '));
    await shot(pg, '4-mettre-a-jour');
    site.refuse = null;
    await pg.click('[data-mettre-a-jour-geste]').catch(() => {});
    await pg.waitForEvent('load', { timeout: 20000 }).catch(() => {});
    await attendre(2500);
    dit(vu.navs === 3, '4 le bouton recharge la page', vu.navs + ' chargement(s)');
    await ctx.close();
  });

  // ── 6. Réseau lent : au-delà de 8 s, une phrase utile et UN geste ───────────────────────────────────────
  if (veut(6)) await essaie('6 réseau lent', async () => {
    site.dist = DIST_A;
    const ctx = await contexte();
    const { pg, vu } = await nouvellePage(ctx);
    site.refuse = null; site.lent = 0; site.bloque = /\/assets\/App-[\w-]+\.js$/;   // le morceau de l'app n'arrive pas
    await pg.goto(URL0, { waitUntil: 'commit' });
    await attendre(1500); await shot(pg, '6-chargement-clair');
    // (1er janv. 2027) Avec une session, la FORME de l'écran est là : la phrase attend 15 s (index.html, 1er déc.) ; sans elle (le logo seul), 8 s.
    const lirePhrase = (p) => p.evaluate(() => {
      const el = document.querySelector('#vrm-demarrage .vrm-boot-lent'); if (!el) return null;
      const cs = getComputedStyle(el); const a = el.querySelectorAll('a,button'); const r = a[0] ? a[0].getBoundingClientRect() : null;
      const g = document.querySelector('#vrm-demarrage .vrm-boot-logo'); const q = g && g.getClientRects().length ? g.getBoundingClientRect() : null;
      return { t: Math.round(performance.now()), vis: cs.visibility, op: Number(cs.opacity), texte: el.innerText.replace(/\s+/g, ' ').trim(), gestes: a.length, h: r ? Math.round(r.height) : 0, bas: r ? Math.round(r.bottom) : 0, logo: q ? [Math.round(q.left + q.width / 2), Math.round(q.width)] : null };
    }).catch(() => null);
    { const c2 = await contexte(), p2 = await c2.newPage(); await p2.goto(`http://localhost:${PORT}/?connexion`, { waitUntil: 'commit' }); await attendre(5000); const a = await lirePhrase(p2); await attendre(4700); const b = await lirePhrase(p2);
      dit(!!a && a.logo && Math.abs(a.logo[0] - 195) <= 2 && a.logo[1] >= 64, '6 sans la forme d’un écran : le logo VRM au centre', a && JSON.stringify(a.logo));
      dit(!!a && a.vis === 'hidden' && !!b && b.vis === 'visible' && b.op > .9 && b.gestes === 1 && b.h >= 44, '6 le logo seul : rien avant 8 s, la phrase et son geste après', JSON.stringify([a, b])); await shot(p2, '6-lent-logo'); await c2.close(); }
    for (let i = 0; i < 40 && (await pg.evaluate(() => performance.now()).catch(() => 0)) < 13500; i++) await attendre(250);
    const avant15 = await lirePhrase(pg);
    for (let i = 0; i < 40 && (await pg.evaluate(() => performance.now()).catch(() => 0)) < 16200; i++) await attendre(250);
    const l = await lirePhrase(pg);
    dit(!!avant15 && avant15.vis === 'hidden' && avant15.t < 15000, '6 sous la forme de l’écran, avant 15 s : aucune phrase', JSON.stringify(avant15));
    dit(!!l && l.vis === 'visible' && l.op > .9 && l.texte.length > 20, '6 après 15 s : la phrase est là', JSON.stringify(l));
    dit(!!l && l.gestes === 1 && l.h >= 44 && l.bas <= 844, '6 UN geste « Recharger », 44 px au moins, dans l’écran', l && (l.gestes + ' geste(s), ' + l.h + ' px'));
    dit(!!l && !/chunk|module|javascript|erreur|error|réseau 4|http/i.test(l.texte), '6 pas un texte technique', l && l.texte);
    await shot(pg, '6-lent-clair');
    // La même attente en sombre (bleu-nuit), pour la regarder.
    { const c2 = await contexte({ sombre: true }); const p2 = await c2.newPage(); await p2.goto(URL0, { waitUntil: 'commit' }); await attendre(1500); await shot(p2, '6-chargement-sombre'); await attendre(15000); await shot(p2, '6-lent-sombre'); await c2.close(); }
    site.bloque = null;
    await pg.click('[data-vrm-boot-recharger]').catch(() => {});
    await pg.waitForEvent('load', { timeout: 20000 }).catch(() => {});
    const t = await attendrePret(pg, 60000);
    dit(vu.navs >= 2 && t != null, '6 « Recharger » relit la page, et l’app s’ouvre', vu.navs + ' chargement(s), prêt ' + t);
    await ctx.close();
  });

  // ── 7. Moins d'animations : rien ne glisse, la sortie est immédiate ───────────────────────────────────
  if (veut(7)) await essaie('7 moins d’animations', async () => {
    site.dist = DIST_A;
    const ctx = await contexte({ reduit: true });
    const { pg, vu } = await nouvellePage(ctx);
    await pg.goto(URL0, { waitUntil: 'commit' });
    await pg.waitForSelector('#vrm-demarrage', { timeout: 20000 }).catch(() => {});
    await attendre(300);
    const r = await pg.evaluate(() => {
      const d = document.getElementById('vrm-demarrage'); if (!d) return null;
      const rail = d.querySelector('.vrm-boot-rail > span');
      const apres = rail ? getComputedStyle(rail, '::after') : null;
      const mot = d.querySelector('.vrm-boot-mot');
      return { reflet: apres ? apres.display : '?', glisse: rail ? getComputedStyle(rail).transitionDuration : '?', mot: mot ? mot.getBoundingClientRect().width : 0, fondu: getComputedStyle(d).transitionDuration };
    }).catch(() => null);
    dit(!!r && r.reflet === 'none' && parseFloat(r.glisse) <= .001 && parseFloat(r.fondu) <= .001, '7 aucun reflet, aucune glissade, aucun fondu', JSON.stringify(r));
    // (1er janv. 2027) Avec une session la forme de l'écran remplace le mot (elle ne bouge pas non plus) ; le mot se lit quand le logo est seul.
    const fixe = await pg.evaluate(() => [...document.querySelectorAll('#vrm-demarrage .vrm-boot-sq i')].filter((e) => e.getClientRects().length).every((e) => { const c = getComputedStyle(e); return c.animationName === 'none' || parseFloat(c.animationDuration) <= .001; })).catch(() => null);
    dit(fixe !== false, '7 la forme de l’écran ne scintille pas', String(fixe));
    { const c2 = await contexte({ reduit: true }), p2 = await c2.newPage(); site.bloque = /\/assets\/App-[\w-]+\.js$/; await p2.goto(`http://localhost:${PORT}/?connexion`, { waitUntil: 'commit' }); await attendre(1500);
      const mot = await p2.evaluate(() => { const m = document.querySelector('#vrm-demarrage .vrm-boot-mot'); return m ? [Math.round(m.getBoundingClientRect().width), m.textContent.trim()] : null; }).catch(() => null); site.bloque = null; await c2.close();
      dit(!!mot && mot[0] > 20 && /VRM/.test(mot[1]), '7 « Ouverture de VRM… » dit en clair sous le logo', JSON.stringify(mot)); }
    await attendrePret(pg);
    const sorties = (await pg.evaluate(() => (window.__ouv && window.__ouv.images) || []).catch(() => [])).filter((x) => x.d === 'sortie').length;
    dit(sorties === 0, '7 l’écran de démarrage part d’un coup (aucune image de fondu)', sorties + ' image(s) en fondu');
    juger(7, vu, await etatPage(pg));
    await ctx.close();
  });

  await nav.close(); srv.close(); srvBase.close();
  console.log(ko ? `\n❌ ouverture : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ouverture : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO  ' + (e && e.stack || e)); process.exit(1); });
