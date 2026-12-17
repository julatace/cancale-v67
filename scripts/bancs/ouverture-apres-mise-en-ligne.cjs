// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'OUVERTURE INSTANTANÉE APRÈS UNE MISE EN LIGNE (17 déc., « Ouverture instantanée »
//  choisie par Julien : « l'app s'affiche tout de suite avec les dernières données gardées sur
//  l'appareil, puis se met à jour sans que rien bouge » — il disait : « ça prend du temps au
//  chargement et ça bouge encore »).
//
//  VRM est mis en ligne 20 à 27 fois par jour. Une copie d'écran (src/copieEcran.js) prise par
//  la version d'avant était refusée pour son seul build (10 déc.) : à presque chaque ouverture de
//  Julien, l'app retombait sur l'attente. Ce banc ouvre l'app COMME SON TÉLÉPHONE après une visite :
//
//    · vrais serveurs locaux (l'app, /api/, la base sous son vrai nom en https) et AUCUNE route
//      Playwright (elle couperait le cache du service worker — passation du 14 nov.) ; service
//      worker ACTIF ; 390 px tactile ; processeur ×4 par rapport à la machine au repos (étalon) ;
//    · la base est TENUE (réseau lent) : aucune réponse avant que le banc la relâche — ce qui est
//      montré avant vient de l'appareil ;
//    · trois versions de l'app : A (celle de la visite), B (une mise en ligne qui ne change rien
//      de visible : nouveau build, chaque fichier renommé), C (comme B, mais le morceau de la
//      feuille principale change de NOM : la mise en page a pu changer).
//
//  Contrôles (une ligne par défaut, code de sortie 1) :
//    O1 · même version, puis après la mise en ligne B : Ma journée (la copie, ou l'écran vrai)
//         est à l'écran avant la première réponse de la base, et tôt (< 2 s à ×4) ;
//    O2 · aucun layout-shift, de la navigation à l'écran vrai relu (+ 2 s) ;
//    O3 · aucun repère (un texte du premier écran) ne bouge de plus d'1 px quand les données
//         fraîches arrivent (la copie cède sa place à l'écran vrai au même endroit) ;
//    O4 · version C (un nom de feuille disparu) : la copie n'est JAMAIS montrée ;
//    O5 · un autre compte VRM sur le même appareil (session changée sans déconnexion) : aucune
//         copie du premier n'est montrée, même un instant ;
//    O7 · chaque feuille du build est nommée dans index.html (data-css-noms) ;
//    O6 · ce qui est gardé sur l'appareil ne porte aucun jeton (ni le jeton d'accès, ni le
//         jeton de rafraîchissement).
//  Et les temps (rapportés) : première image, contenu, écran vrai, lectures avant le contenu.
//  Bande d'images : SHOTS/<scénario>-bande.png (0,2 → 8 s).
//
//    npm run build && node scripts/bancs/ouverture-apres-mise-en-ligne.cjs [dist]
//    SHOTS=<dossier> · CPU_MESURE=4 (×4 brut) · SCENARIOS=meme,deploie,renomme,autre
//  Données inventées (_base-volume.cjs) ; rien ne sort de la machine (garde réseau des bancs).
// ════════════════════════════════════════════════════════════════════════════
// (17 déc.) Le VRAI design (celui du vendeur) : sans lui, _garde-reseau sert le DOM d'avant le 17 nov. (double titre « Messages »).
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST_A = path.resolve(process.argv[2] || process.env.BANC_DIST || path.join(RACINE, 'dist'));
const PORT = Number(process.env.BANC_PORT || (20000 + Math.floor(Math.random() * 20000)));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ouverture-apres-mise-en-ligne');
// (17 déc.) `ONGLET=messages` : le même parcours sur un autre écran (la copie de Messages n'était jamais prise : audit §4).
const ONGLET = String(process.env.ONGLET || 'journee');
// (17 déc., squelette-entete) `BANC_LARGEUR=1512` : l'ordinateur (barre latérale) ; 390 par défaut (téléphone).
const LARGEUR = Number(process.env.BANC_LARGEUR || 390);
const VISITE_MS = Number(process.env.VISITE_MS || (ONGLET === 'journee' ? 9000 : 20000));
const SCENARIOS = String(process.env.SCENARIOS || 'meme,deploie,renomme,autre').split(',').filter(Boolean);
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}
const UID = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b';   // la session de banc (_porte-banc.cjs)
const AUTRE = '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c';
const base = fabriquer({ comptes: 4, volumeReel: true, ventes: 400, achats: 400, annonces: 300 });

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 220)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── LES VERSIONS B ET C, fabriquées depuis A (fichiers renommés, nouveau build) ──────────────
// Le build est l'horodatage ISO de vite.config.js (`__BUILD__`) : le plus fréquent dans le morceau principal.
function deriver(nom, { renommerApp = false } = {}) {
  const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-oaml-' + nom + '-'));
  const tous = [];
  (function copier(s, d) { for (const f of fs.readdirSync(s)) { const ps = path.join(s, f), pd = path.join(d, f); if (fs.statSync(ps).isDirectory()) { fs.mkdirSync(pd, { recursive: true }); copier(ps, pd); } else tous.push([ps, pd]); } })(DIST_A, dst);
  const assets = fs.readdirSync(path.join(DIST_A, 'assets'));
  // nouvelle empreinte : le dernier caractère de l'empreinte change (même longueur, même alphabet)
  const ren = new Map();
  for (const f of assets) {
    const m = /^(.+)-([\w-]{8})\.(js|css|woff2)$/.exec(f); if (!m) continue;
    const h = m[2].slice(0, 7) + (m[2][7] === 'Z' ? 'Y' : 'Z');
    const n = (renommerApp && m[3] === 'css' && m[1] === 'App' ? 'Appx' : m[1]) + '-' + h + '.' + m[3];
    ren.set(f, n);
  }
  const texte = (b) => /\.(js|css|html|json|webmanifest)$/.test(b);
  const iso = (() => { const app = assets.find((f) => /^App-.*\.js$/.test(f)) || assets.find((f) => /^index-.*\.js$/.test(f)); const t = app ? fs.readFileSync(path.join(DIST_A, 'assets', app), 'utf8') : ''; const c = {}; for (const m of t.matchAll(/"(20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)"/g)) c[m[1]] = (c[m[1]] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map((x) => x[0])[0] || ''; })();
  const isoNeuf = iso ? new Date(Date.parse(iso) + 3600e3 * (nom === 'C' ? 2 : 1)).toISOString() : '';
  for (const [ps, pd] of tous) {
    const b = path.basename(ps);
    let cible = pd;
    if (path.dirname(ps) === path.join(DIST_A, 'assets') && ren.has(b)) cible = path.join(path.dirname(pd), ren.get(b));
    if (!texte(b)) { fs.copyFileSync(ps, cible); continue; }
    let t = fs.readFileSync(ps, 'utf8');
    for (const [a, n] of ren) if (t.includes(a)) t = t.split(a).join(n);
    if (iso) t = t.split(iso).join(isoNeuf);
    // les noms des feuilles sans `assets/` ni `.css` (`data-css-noms`)
    for (const [a, n] of ren) { if (!/\.css$/.test(a)) continue; const x = a.slice(0, -4), y = n.slice(0, -4); t = t.replace(new RegExp('([",])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[",])', 'g'), '$1' + y); }
    fs.writeFileSync(cible, t);
  }
  return { dir: dst, iso, isoNeuf };
}

// ── LES SERVEURS ──────────────────────────────────────────────────────────────
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const etat = { dist: DIST_A, tenir: false, file: [], premiereReponse: null, lectures: [] };
const servi = (r, statut, entetes, corps) => { try { r.writeHead(statut, entetes); r.end(corps); } catch (_) {} };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f.startsWith('/api/')) {
    const corps = /mode=equipe/.test(q.url) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(q.url) ? { ok: true, acces: true, statut: 'active', configure: true } : { ok: true, pret: true };
    q.resume(); return servi(r, 200, { 'content-type': 'application/json', 'cache-control': 'no-store' }, JSON.stringify(corps));
  }
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const D = etat.dist, p = path.join(D, f);
  if (!p.startsWith(D) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return servi(r, 404, {}, '');
  const t = types[path.extname(p)] || 'application/octet-stream'; let b = fs.readFileSync(p);
  const gz = /javascript|css|html|json|svg/.test(t); if (gz) b = zlib.gzipSync(b, { level: 1 });
  servi(r, 200, { 'content-type': t, ...(gz ? { 'content-encoding': 'gzip' } : {}), 'cache-control': f.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' }, b);
});
const HOTE_BASE = 'lgonxzrzjcqthjtbdpzo.supabase.co';
const PORT_BASE = PORT < 50000 ? PORT + 15000 : PORT - 15000;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer, range, range-unit, x-client-info, accept-profile, content-profile, x-vrm-equipe', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS, HEAD', 'access-control-expose-headers': 'Content-Range' };
function certificat() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-oaml-cert-'));
  const k = path.join(dir, 'cle.pem'), c = path.join(dir, 'cert.pem');
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=' + HOTE_BASE, '-addext', 'subjectAltName=DNS:' + HOTE_BASE], { stdio: 'ignore' });
  const x = { key: fs.readFileSync(k), cert: fs.readFileSync(c) }; try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return x;
}
const srvBase = require('https').createServer(certificat(), (q, r) => {
  if (q.method === 'OPTIONS') return servi(r, 204, CORS, '');
  if (/\/auth\/v1\//.test(q.url)) { q.resume(); return servi(r, 200, { ...CORS, 'content-type': 'application/json' }, '{}'); }
  if (!/\/rest\/v1\//.test(q.url)) { q.resume(); return servi(r, 404, CORS, ''); }
  let corpsRecu = ''; q.on('data', (d) => { corpsRecu += d; });
  q.on('end', () => {
    const repondreMaintenant = () => {
      if (etat.premiereReponse == null) etat.premiereReponse = Date.now();
      if (q.method !== 'GET' && q.method !== 'HEAD') { let d = []; try { const x = JSON.parse(corpsRecu || '[]'); d = Array.isArray(x) ? x : [x]; } catch (_) {} return servi(r, 201, { ...CORS, 'content-type': 'application/json' }, JSON.stringify(d)); }
      const rep = repondre('https://' + HOTE_BASE + q.url, q.headers.range, base);
      servi(r, rep.status, { ...CORS, ...(rep.headers || {}), 'content-type': 'application/json', 'content-encoding': 'gzip' }, zlib.gzipSync(JSON.stringify(rep.body)));
    };
    etat.lectures.push({ t: Date.now(), m: q.method });
    if (etat.tenir) etat.file.push(repondreMaintenant); else repondreMaintenant();
  });
});
const relacher = () => { etat.tenir = false; const f = etat.file.splice(0); for (const x of f) x(); };

// ── L'ÉTALON DU PROCESSEUR (même règle que ouverture-instantanee.cjs) ─────────
function encombrement() {
  const charge = () => { let x = 0; for (let i = 0; i < 2e7; i++) x = (x * 31 + i) % 1000003; const o = []; for (let i = 0; i < 1e5; i++) o.push({ a: i, b: String(i) }); return JSON.stringify(o.slice(0, 2e4)).length + (x & 0); };
  const r = [];
  for (let i = 0; i < 3; i++) { const t = process.hrtime.bigint(); const c = process.cpuUsage(); charge(); const mur = Number(process.hrtime.bigint() - t) / 1e6; const u = process.cpuUsage(c); const cpu = (u.user + u.system) / 1000; r.push(cpu > 0 ? mur / cpu : 1); }
  return Math.round(r.sort((a, b) => a - b)[1] * 100) / 100;
}
const tauxCpu = (enc) => (process.env.CPU_MESURE ? Number(process.env.CPU_MESURE) : Math.max(1, Math.min(4, Math.round((4 / Math.max(1, enc)) * 100) / 100)));
const ramene = (ms, taux, enc) => (ms == null ? null : Math.round(ms * Math.min(1, 4 / Math.max(1e-6, (taux || 1) * Math.max(1, enc || 1)))));

// ── LA SONDE, dans la page, à chaque image ─────────────────────────────────────
const SONDE = ([uid, onglet]) => {
  const t0 = performance.now();
  const S = window.__oa = { contenu: null, copie: null, copieVue: false, vrai: null, cls: 0, shifts: [], bouges: [], vus: {}, comptes: null, geste: false, apercu: '', copieOwner: [] };
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { S.geste = true; }, true);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; S.cls += e.value; if (S.shifts.length < 5) S.shifts.push(Math.round(e.startTime) + 'ms ' + (e.sources || []).slice(0, 2).map((s) => { const n = s.node; return (n && n.nodeType === 1 ? n.tagName.toLowerCase() + '.' + String(n.className || '').split(' ')[0] : '#texte') + ` y${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}`; }).join(' ; ')); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const opac = (e) => { let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) { op *= parseFloat(getComputedStyle(q).opacity); if (op < 0.05) return 0; } return op; };
  const visible = (e) => { if (!e || !e.getClientRects().length || e.closest('[hidden],.vrm-attente-cache,.n-feuille,[role="dialog"],[aria-hidden="true"],.n-onglets,.vrm-ce-mention,[data-etat-lecture-flottante]')) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight - 90) return false; return opac(e) > 0.05; };
  const propre = (e) => { let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.nodeValue; return t.replace(/[\d\s.,:€%–—+−-]+/g, ' ').trim().slice(0, 30); };
  // Les textes visibles du haut de l'écran (220 px), chacun avec la boîte de ses glyphes.
  const textesDuHaut = () => {
    const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n && out.length < 80; n = w.nextNode()) {
      const s = (n.nodeValue || '').trim(); if (!/[A-Za-zÀ-ÿ]{2}/.test(s)) continue;
      const e = n.parentElement; if (!e || e.closest('[hidden],[aria-hidden="true"] .vrm-sr,.vrm-attente-cache')) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.top > 220 || r.bottom < 0) continue;
      out.push({ txt: s.slice(0, 40), x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, h: Math.round(r.height) });
    }
    return out;
  };
  window.__oaTextes = textesDuHaut;
  const tour = () => {
    const t = Math.round(performance.now() - t0);
    try {
      // La copie (avant l'app, dans l'écran de démarrage ; ou dans l'app) — de quel compte ?
      const cop = [...document.querySelectorAll('[data-copie-ecran]')].find((e) => visible(e.querySelector('.vrm-ce-zone, [data-copie-contenu]') || e) && (e.textContent || '').trim());
      if (cop) { S.copieVue = true; if (S.copie == null) S.copie = t; }
      const inst = [...document.querySelectorAll('[data-journee-instantane] [data-ji-case] b')].find((e) => visible(e) && e.textContent.trim());
      const vrai = onglet === 'journee' ? document.querySelector('[data-attente-ecran="journee"][data-attente="pret"] .vrm-fu-journee, [data-attente-ecran="journee"][data-attente="pret"] [data-fu-case]')
        : [...document.querySelectorAll('[data-attente-ecran="' + onglet + '"][data-attente="pret"] > :last-child')].find((e) => !e.classList.contains('vrm-attente-cache') && (e.textContent || '').trim());
      const vraiVu = vrai && visible(vrai) && !vrai.closest('[data-copie-ecran]');
      if (vraiVu && S.vrai == null) S.vrai = t;
      if (S.contenu == null && (cop || inst || vraiVu)) { S.contenu = t; S.contenuDe = cop ? 'copie' : inst ? 'instantane' : 'vrai'; }
      // Les repères (textes du premier écran) : une fois vus, ils ne bougent plus de plus d'1 px sans geste.
      if (!S.geste) {
        const rang = {}, compte = {}; let n = 0;
        const tous = [...document.body.querySelectorAll('*')].filter((e) => /[A-Za-zÀ-ÿ]{2}/.test(propre(e)) && visible(e));
        for (const e of tous) { const k = propre(e); compte[k] = (compte[k] || 0) + 1; }
        const recaler = new Set(Object.keys(compte).filter((k) => S.comptes && S.comptes[k] !== undefined && S.comptes[k] !== compte[k]));
        for (const k of Object.keys(S.comptes || {})) if (!(k in compte)) recaler.add(k);
        S.comptes = compte;
        for (const e of tous) {
          if (n++ > 120) break;
          const txt = propre(e); const k = txt + '#' + (rang[txt] = (rang[txt] || 0) + 1);
          const r = e.getBoundingClientRect(); const p = { x: Math.round(r.left), y: Math.round(r.top), h: Math.round(r.height) };
          const avant = S.vus[k];
          if (!avant || recaler.has(txt)) { S.vus[k] = p; continue; }
          const d = Math.max(Math.abs(p.x - avant.x), Math.abs(p.y - avant.y), Math.abs(p.h - avant.h));
          if (d > 1) { if (S.bouges.length < 10) S.bouges.push(`${t} ms « ${k} » ${avant.x},${avant.y} → ${p.x},${p.y}${p.h !== avant.h ? ` (h ${avant.h}→${p.h})` : ''}`); S.vus[k] = p; }
        }
      }
      S.apercu = String(window.__vrmApercuCopie || '');
      // T1 · (17 déc., Julien : « pourquoi tu mets pas les choses qui sont là d'office ? ») la PREMIÈRE image peinte (le squelette
      // de démarrage, une copie ou l'app) : ses textes du haut de l'écran, à leur place (le titre doit y être, à sa place finale).
      // Une forme encore invisible (à moitié écrite par l'analyseur, index.html `data-vrm-boot-attend`) n'est pas une image peinte.
      if (!S.premiere) {
        const sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
        const peint = (sq && sq.getClientRects().length && getComputedStyle(sq).display !== 'none' && getComputedStyle(sq).visibility !== 'hidden') || document.querySelector('[data-copie-ecran], [data-squelette], [data-attente-ecran]');
        if (peint) S.premiere = { t, textes: textesDuHaut() };
      }
    } catch (_) {}
    if (t < 30000) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
};

// Ce qui est rangé sur l'appareil (copies d'écran, index, instantanés).
const stockage = (pg) => pg.evaluate(async () => {
  const ls = Object.keys(localStorage).filter((k) => /copie|instantan/i.test(k)).map((k) => k + '=' + localStorage.getItem(k)).join('\n');
  let idb = '';
  try {
    for (const b of (indexedDB.databases ? await indexedDB.databases() : []).filter((x) => /copie/i.test(x.name))) {
      const db = await new Promise((r) => { const q = indexedDB.open(b.name); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
      if (!db) continue;
      for (const s of [...db.objectStoreNames]) { const tout = await new Promise((r) => { const q = db.transaction(s, 'readonly').objectStore(s).getAll(); q.onsuccess = () => r(q.result); q.onerror = () => r([]); }); idb += JSON.stringify(tout); }
      db.close();
    }
  } catch (_) {}
  const s = JSON.parse(localStorage.getItem('vrm_session') || '{}');
  return { ls, idb, jetons: [s.access_token, s.refresh_token].filter((x) => x && String(x).length > 3) };
});

// Une ouverture mesurée : base tenue, bande d'images, puis relâchée quand le contenu est là (ou à 6 s).
async function ouvrir(ctx, nom, { tenir = true, cpu = null } = {}) {
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 200)));
  const cdp = await ctx.newCDPSession(pg);
  const enc = encombrement(); const taux = cpu || tauxCpu(enc);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: taux });
  await pg.addInitScript(SONDE, [UID, ONGLET]);
  const images = [];
  cdp.on('Page.screencastFrame', (f) => { images.push({ t: Date.now(), data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: 390, maxHeight: 844, everyNthFrame: 1 }).catch(() => {});
  etat.tenir = tenir; etat.file.length = 0; etat.premiereReponse = null; etat.lectures.length = 0;
  const t0 = Date.now();
  await pg.goto(`http://localhost:${PORT}/?tab=${ONGLET}`, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  let relache = null;
  const fin = Date.now() + 45000;
  while (Date.now() < fin) {
    const o = await pg.evaluate(() => window.__oa).catch(() => null);
    if (etat.tenir && (Date.now() - t0 > 8000 || (o && o.contenu != null && Date.now() - t0 > o.contenu + 1200))) { relache = Date.now() - t0; relacher(); }
    if (!etat.tenir && o && o.vrai != null && relache != null && Date.now() - t0 > Math.max(o.vrai, relache) + 2500) break;
    if (!tenir && o && o.vrai != null && Date.now() - t0 > o.vrai + 2500) break;
    await attendre(120);
  }
  if (etat.tenir) { relache = Date.now() - t0; relacher(); }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('Page.stopScreencast').catch(() => {});
  // Le titre de l'écran vrai, à la fin (hors démarrage et hors copie) : son texte et la boîte de ses glyphes.
  const titreFinal = await pg.evaluate(() => {
    const e = [...document.querySelectorAll('.n-v3-titre, h1')].find((x) => x.getClientRects().length && (x.textContent || '').trim() && !x.closest('#vrm-demarrage, [data-copie-ecran], .vrm-attente-cache, [hidden]') && x.getBoundingClientRect().top < 220);
    if (!e) return null; const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect();
    return { txt: e.textContent.trim(), x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10 };
  }).catch(() => null);
  const m = await pg.evaluate(() => { const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime; return { ...window.__oa, vus: undefined, comptes: undefined, fcp: fcp == null ? null : Math.round(fcp) }; }).catch(() => ({}));
  m.titreFinal = titreFinal;
  m.relache = relache; m.taux = taux; m.enc = enc; m.erreurs = erreurs;
  m.premiereReponse = etat.premiereReponse == null ? null : etat.premiereReponse - t0;
  await bande(images, t0, nom);
  return { pg, m };
}
// La bande : une image par instant (la dernière image reçue avant cet instant).
async function bande(images, t0, nom) {
  try {
    const instants = [200, 400, 600, 800, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
    const dir = path.join(SHOTS, nom); fs.mkdirSync(dir, { recursive: true });
    const fichiers = [];
    for (const ms of instants) {
      const im = images.filter((x) => x.t - t0 <= ms).pop(); if (!im) continue;
      const f = path.join(dir, String(ms).padStart(5, '0') + 'ms.jpg'); fs.writeFileSync(f, Buffer.from(im.data, 'base64')); fichiers.push([f, ms]);
    }
    if (fichiers.length) {
      const args = []; for (const [f, ms] of fichiers) args.push('-label', (ms / 1000).toFixed(1) + ' s', f);
      require('child_process').execFileSync('montage', [...args, '-tile', fichiers.length + 'x1', '-geometry', '195x422+3+3', '-pointsize', '16', '-background', '#222', '-fill', '#eee', path.join(SHOTS, nom + '-bande.png')], { stdio: 'ignore' });
    }
  } catch (_) {}
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  await new Promise((r) => srvBase.listen(PORT_BASE, '127.0.0.1', r));
  if (!fs.existsSync(path.join(DIST_A, 'index.html'))) { console.log('❌ pas de build dans ' + DIST_A); process.exit(1); }
  // O7 · chaque feuille du build est nommée dans index.html (`data-css` + `data-css-noms`, ou un <link>) — la feuille d'entrée
  //      oubliée rendait toute copie d'une autre version « pas montrable » (vu au premier passage de ce banc).
  {
    const ix = fs.readFileSync(path.join(DIST_A, 'index.html'), 'utf8');
    const att = (n) => ((new RegExp(n + '="([^"]*)"').exec(ix) || [])[1] || '');
    const noms = new Set([...att('data-css').split(','), ...att('data-css-noms').split(',').map((x) => '/assets/' + x + '.css')].filter(Boolean).map((h) => h.split('/').pop()));
    const manque = fs.readdirSync(path.join(DIST_A, 'assets')).filter((f) => /\.css$/.test(f) && !noms.has(f));
    dit(manque.length === 0, 'O7 chaque feuille du build est nommée pour la copie d’une autre version', manque.length ? manque.slice(0, 4).join(', ') : att('data-css-noms') ? '' : 'pas de data-css-noms');
  }
  const B = deriver('B'), C = deriver('C', { renommerApp: true });
  console.log(`   versions : A ${DIST_A} · B ${B.dir} · C ${C.dir} (build ${B.iso || '?'} → ${B.isoNeuf || '?'})`);
  const regles = `MAP ${HOTE_BASE} 127.0.0.1:${PORT_BASE}, MAP *.supabase.co ~NOTFOUND, MAP *.supabase.in ~NOTFOUND, MAP vrm.center ~NOTFOUND, MAP *.vrm.center ~NOTFOUND, MAP * ~NOTFOUND, EXCLUDE localhost`;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader'] });
  const mesures = {};
  // Un appareil par scénario : une visite sur A (la copie se range), puis l'ouverture mesurée.
  const appareil = async () => {
    const ctx = await nav.newContext({ viewport: LARGEUR < 760 ? { width: LARGEUR, height: 844 } : { width: LARGEUR, height: 982 }, isMobile: LARGEUR < 760, hasTouch: LARGEUR < 760, deviceScaleFactor: LARGEUR < 760 ? 2 : 1, colorScheme: 'dark', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    await ctx.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.setItem('vinted_dark', 'true'); } catch (_) {} });
    etat.dist = DIST_A;
    const v = await ouvrir(ctx, '_visite', { tenir: false, cpu: 1 });
    await attendre(VISITE_MS);   // la capture : 4 s après l'écran montré, puis 2,5 s de calme (Messages : plus de lectures)
    await v.pg.evaluate(() => new Promise((r) => { try { window.dispatchEvent(new Event('pagehide')); } catch (_) {} setTimeout(r, 600); }));
    const s = await stockage(v.pg);
    await attendre(1500);
    await v.pg.close();
    return { ctx, s };
  };
  try {
    // T1, dans chaque parcours où la forme d'attente ou la copie est la première image (meme, deploie, autre).
    const t1 = (sc, m) => {
      const f = m.titreFinal; const p = m.premiere;
      const vu = f && p && p.textes.find((x) => x.txt === f.txt);
      const ok = !!(vu && Math.abs(vu.x - f.x) <= 1 && Math.abs(vu.y - f.y) <= 1);
      dit(ok, `${sc} · T1 le titre « ${f ? f.txt : '?'} » est sur la première image, à sa place finale (± 1 px)`, !f ? 'titre final introuvable' : !p ? 'aucune première image' : !vu ? `absent de la première image (${p.t} ms : ${p.textes.slice(0, 5).map((x) => x.txt).join(' · ') || 'aucun texte'})` : `première ${vu.x},${vu.y} · finale ${f.x},${f.y}`);
      if ((sc === 'meme' || sc === 'autre') && p) console.log(`   T1 ${sc} : première image ${p.t} ms — ${p.textes.slice(0, 8).map((x) => `${x.txt}@${x.x},${x.y}`).join(' | ')} · titre final ${f ? `${f.txt}@${f.x},${f.y}` : '—'}`);
    };
    for (const sc of SCENARIOS) {
      await essaie(sc, async () => {
        const { ctx, s } = await appareil();
        dit(s.idb.includes(UID) && s.idb.includes('"ecran":"' + ONGLET + '"'), `${sc} · visite : la copie de ${ONGLET} est rangée pour CE compte`);
        if (sc === 'meme') etat.dist = DIST_A;
        else if (sc === 'renomme') etat.dist = C.dir;
        else etat.dist = B.dir;
        if (sc === 'autre') {
          const pv = await ctx.newPage();
          await pv.goto(`http://localhost:${PORT}/manifest.webmanifest`).catch(() => {});
          await pv.evaluate((autre) => {
            const s = JSON.parse(localStorage.getItem('vrm_session') || '{}');
            const b = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').split('+').join('-').split('/').join('_');
            s.access_token = b({ alg: 'none', typ: 'JWT' }) + '.' + b({ sub: autre, role: 'authenticated', aud: 'authenticated' }) + '.banc2';
            s.user = { id: autre, email: 'autre@vrm.test', totp: [] };
            localStorage.setItem('vrm_session', JSON.stringify(s));
          }, AUTRE);
          await pv.close();
        }
        const { pg, m } = await ouvrir(ctx, sc);
        const x4 = (v) => ramene(v, m.taux, m.enc);
        mesures[sc] = { fcp: x4(m.fcp), contenu: x4(m.contenu), contenuDe: m.contenuDe, copie: x4(m.copie), vrai: x4(m.vrai), cls: Number((m.cls || 0).toFixed(4)), premiereReponse: m.premiereReponse, relache: m.relache, taux: m.taux, machine: m.enc, apercu: m.apercu };
        console.log(`   ⏱  ${sc} : première image ${x4(m.fcp) ?? '—'} ms · contenu ${x4(m.contenu) ?? '—'} ms (${m.contenuDe || '—'}) · copie ${x4(m.copie) ?? '—'} ms · écran vrai ${x4(m.vrai) ?? '—'} ms · base relâchée à ${m.relache} ms · ×${m.taux} (machine ×${m.enc}) · décision « ${m.apercu || '—'} »`);
        if (sc === 'meme' || sc === 'deploie') {
          dit(m.contenu != null && m.relache != null && m.contenu < m.relache, `${sc} · O1 Ma journée est à l'écran avant toute réponse de la base`, `contenu ${m.contenu ?? '—'} ms (${m.contenuDe || 'rien'}), base relâchée à ${m.relache} ms`);
          dit(m.copieVue && x4(m.copie) != null && x4(m.copie) < 2000, `${sc} · O1 la copie de la dernière visite est montrée tôt (< 2 s à ×4)`, m.copieVue ? `${x4(m.copie)} ms` : `jamais montrée (décision « ${m.apercu || '—'} »)`);
          dit((m.cls || 0) === 0, `${sc} · O2 aucun layout-shift jusqu'à l'écran vrai relu`, m.cls ? `${m.cls.toFixed(4)} (${(m.shifts || []).join(' | ')})` : '');
          dit(!(m.bouges || []).length, `${sc} · O3 aucun repère ne bouge quand les données fraîches arrivent`, (m.bouges || []).slice(0, 4).join(' ; '));
          t1(sc, m);
          dit(m.vrai != null, `${sc} · l'écran vrai prend la place une fois la base relâchée`, m.vrai == null ? 'jamais' : '');
        }
        if (sc === 'renomme') dit(!m.copieVue, 'renomme · O4 une feuille disparue sous son nom : la copie n\'est jamais montrée', m.copieVue ? `montrée à ${m.copie} ms` : `décision « ${m.apercu || '—'} »`);
        if (sc === 'autre') t1(sc, m);
        if (sc === 'autre') dit(!m.copieVue, 'autre · O5 un autre compte : aucune copie du premier, même un instant', m.copieVue ? `copie montrée à ${m.copie} ms` : '');
        const s2 = await stockage(pg);
        const fuite = [...s.jetons, ...s2.jetons].filter((j) => s.idb.includes(j) || s.ls.includes(j) || s2.idb.includes(j) || s2.ls.includes(j));
        dit(!fuite.length && !/access_token|refresh_token/.test(s.idb + s.ls + s2.idb + s2.ls), `${sc} · O6 aucune copie ne porte de jeton`, fuite.length ? 'jeton trouvé dans une copie' : '');
        if (m.erreurs.length) dit(false, `${sc} · erreurs de page`, m.erreurs.slice(0, 2).join(' | '));
        await pg.screenshot({ path: path.join(SHOTS, sc + '-fin.png') }).catch(() => {});
        await ctx.close().catch(() => {});
      });
    }
  } finally {
    await nav.close().catch(() => {}); srv.close(); srvBase.close();
    for (const d of [B.dir, C.dir]) try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {}
  }
  console.log('MESURES ' + JSON.stringify(mesures));
  console.log(`\n${ko ? '❌' : '✅'} ouverture-apres-mise-en-ligne : ${ok} verts, ${ko} rouges — bandes : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
