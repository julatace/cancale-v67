// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA PAGE VINTED TIENT AVEC L'EXTENSION » (29 déc.)
//
//  Julien (29 déc., extension 5.818.0) : « quand j'ajoute l'extension, la page crache totalement, ça ne marche plus du tout ;
//  sans l'extension, Vinted marche parfaitement ». Ce banc charge la VRAIE extension (`--load-extension`) dans un vrai Chromium,
//  sur des pages vinted.fr INVENTÉES qui se comportent comme l'application de Vinted (rendu par le script de la page, squelette
//  puis grille relue par fetch /api/v2/…, rendus continus, navigation par history.pushState). Rien ne sort : `--host-resolver-rules`
//  et `route` (toute autre adresse est refusée). Pour chaque page :
//    V1 la page ne plante pas (`crash`) ;
//    V2 aucune erreur non rattrapée venue d'un script de l'extension (page et monde isolé : `pageerror`, `weberror`, console) ;
//    V3 le fil principal n'est jamais bloqué plus de 500 ms une fois la page posée (battement toutes les 50 ms dans la page) ;
//    V4 l'extension ne touche pas sans fin l'arbre de la page (mutations DANS l'application, hors des nœuds de la page, ≤ 20/s) ;
//    V5 la page reste visible (html, body, #__next, main) et rien de l'extension ne la recouvre (point au centre = la page) ;
//    (Le panneau ouvert par SON toucher recouvre la page par dessein : le banc survole le logo, il ne l'ouvre pas.)
//    V6 l'application de la page vit toujours : son rendu a lieu, un lien touché navigue (pushState) et la page se redessine.
//    V7 CONNECTÉ À VRM (29 déc., la vraie cause) : une session VRM (inventée) dans le stockage de l'extension, un compte Vinted
//       connecté (cookie `access_token_web` inventé) et son compte rendu par la base (réponse servie par le banc) : la page répond
//       toujours (évaluée en ≤ 4 s, trois fois sur 15 s), ne plante pas et n'est pas rechargée. 5.818.0 : la question des jetons,
//       posée avant les fichiers du panneau (<panneau-a-la-demande>), relançait `rendre()` par l'observateur de la carte sans fin.
//    `BANC_CONNECTE_SEUL=1` : seulement V7.
//  `BANC_PROFIL=1` : un échantillonnage CDP (1 ms, page et monde isolé : même fil) pendant chaque mesure ; le banc dit le plus grand
//    trou entre deux échantillons, (program)/(idle)/(garbage collector), et les 15 fonctions de l'extension les plus lourdes
//    (temps propre · total, fichier:ligne). Un blocage tenu par l'extension y est NOMMÉ ; un trou du fil sans fonction = machine.
//  §6.1 : `BANC_EXT=<dossier>` mesure un autre paquet (par exemple un zip d'avant décompressé).
//  Usage : node scripts/bancs/ext-page-vinted-tient.cjs [--json sortie.json]
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const EXT = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const borne = (p, ms = 30000) => Promise.race([Promise.resolve(p).catch(() => null), attendre(ms).then(() => null)]);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const BLOQUE_MAX = 500, MUTATIONS_MAX = 20, POSE_MS = 3500, MESURE_MS = 9000;
const PAGES = { accueil: '/', notifications: '/member/notifications', catalogue: '/catalog?search_text=baskets', article: '/items/4242424242-baskets-banc', dressing: '/member/424242-banc' };

// La page inventée : l'application (#__next) est dessinée par SON script, comme celle de Vinted.
const HTML = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vinted (banc)</title>
<style>.sk{height:14px;background:#eee;margin:10px}.grille{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}main{min-height:600px}</style></head>
<body><div id="__next"><header><a data-testid="header-notification-button" href="/member/notifications" aria-label="2 nouvelles notifications">Notifications</a>
<a data-testid="header-conversations-button" href="/inbox" aria-label="1 nouveaux messages">Messages</a> <span id="compteur">0</span></header>
<main id="main"><div class="sk"></div><div class="sk"></div></main></div>
<script>
(() => {
  const f = window.__banc = { battements: 0, bloqueMax: 0, dernier: performance.now(), rendus: 0, mutExt: 0, longues: [] };
  setInterval(() => { const n = performance.now(), g = n - f.dernier; if (f.pose && g > f.bloqueMax) f.bloqueMax = g; f.dernier = n; f.battements++; }, 50);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) f.longues.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  const app = document.getElementById('__next');
  let parLaPage = false;   // les mutations faites par le script de la page ne comptent pas
  new MutationObserver((rs) => { if (parLaPage) return; for (const r of rs) if (app.contains(r.target)) f.mutExt++; }).observe(app, { childList: true, subtree: true, attributes: true, characterData: true });
  const page = (fn) => { parLaPage = true; try { fn(); } finally { Promise.resolve().then(() => { parLaPage = false; }); } };
  async function rendre() {
    const m = document.getElementById('main');
    page(() => { m.innerHTML = '<div class="sk"></div><div class="sk"></div>'; });
    const r = await fetch('/api/v2/catalog/items?page=1'); const j = await r.json();
    page(() => {
      const g = document.createElement('div'); g.className = 'grille';
      for (const it of j.items) { const d = document.createElement('div'); d.className = 'feed-grid__item'; d.innerHTML = '<a href="/items/' + it.id + '-banc" data-testid="product-item-id-' + it.id + '"><p>' + it.title + '</p><p>' + it.price + ' €</p></a>'; g.appendChild(d); }
      m.replaceChildren(g); f.rendus++;
    });
  }
  rendre();
  let k = 0;
  setInterval(() => page(() => { document.getElementById('compteur').textContent = String(++k); }), 100);   // les rendus continus de la page
  document.addEventListener('click', (e) => { const a = e.target && e.target.closest && e.target.closest('a'); if (!a || !app.contains(a)) return; const h = a.getAttribute('href') || ''; if (!h.startsWith('/')) return; e.preventDefault(); history.pushState({}, '', h); rendre(); });
  window.addEventListener('popstate', rendre);
  setTimeout(() => { f.pose = true; f.dernier = performance.now(); }, ${POSE_MS});
})();
</script></body></html>`;
const UID_BANC = 4242424, OWNER_BANC = '00000000-0000-4000-8000-00000000b4c0';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwtBanc = (p) => b64u({ alg: 'HS256', typ: 'JWT' }) + '.' + b64u(p) + '.banc';
// BANC_PROFIL : temps propre et temps total par fonction (ms), seules les fonctions des scripts de l'extension, les 15 plus lourdes.
function profilHaut(pf) {
  const parId = new Map(pf.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of pf.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const self = new Map(), total = new Map(), cle = (n) => { const f = n.callFrame; return `${f.functionName || '(anonyme)'} ${String(f.url).split('/').pop()}:${f.lineNumber + 1}:${f.columnNumber + 1}`; };
  const ext = (n) => /^chrome-extension:/.test(n.callFrame.url);
  pf.samples.forEach((id, i) => {
    const dt = (pf.timeDeltas[i + 1] || pf.timeDeltas[i] || 0) / 1000; let n = parId.get(id); if (!n) return;
    if (ext(n)) self.set(cle(n), (self.get(cle(n)) || 0) + dt);
    const vus = new Set(); for (let x = n; x; x = parId.get(parent.get(x.id))) { if (!ext(x)) continue; const k = cle(x); if (vus.has(k)) continue; vus.add(k); total.set(k, (total.get(k) || 0) + dt); }
  });
  const sp = new Map(); let trou = 0; pf.samples.forEach((id, i) => { const n = parId.get(id), dt = (pf.timeDeltas[i + 1] || 0) / 1000; if (dt > trou) trou = dt; const nm = n && n.callFrame.functionName; if (n && !n.callFrame.url && /^\(/.test(nm)) sp.set(nm, (sp.get(nm) || 0) + dt); });
  const pg = new Map(); pf.samples.forEach((id, i) => { const n = parId.get(id), dt = (pf.timeDeltas[i + 1] || 0) / 1000; if (n && n.callFrame.url && !ext(n)) { const k = cle(n); pg.set(k, (pg.get(k) || 0) + dt); } });
  const t = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  return [`plus grand trou entre deux échantillons ${Math.round(trou)} ms · ` + [...sp.entries()].map(([k, v]) => `${k} ${Math.round(v)}`).join(' · '),
    'page : ' + [...pg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${Math.round(v)}`).join(' · ')]
    .concat(t.map(([k, v]) => `${Math.round(self.get(k) || 0)} · ${Math.round(v)}  ${k}`));
}
const API = JSON.stringify({ items: Array.from({ length: 24 }, (_, i) => ({ id: 1000 + i, title: 'Article ' + i, price: '10.00' })), pagination: { total_pages: 1 }, code: 0 });

(async () => {
  if (!pw) { console.log('❌ playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(EXT, 'manifest.json'))) { console.log('❌ pas de manifest.json dans ' + EXT); process.exit(1); }
  const version = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
  console.log(`Extension mesurée : ${path.relative(RACINE, EXT) || EXT} · ${version}`);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-page-tient-'));
  const ctx = await pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 950 },
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND', '--use-angle=swiftshader', '--disable-gpu', '--disable-dev-shm-usage', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const res = { ext: version, pages: {} };
  const errExt = [];
  ctx.on('weberror', (e) => { const m = String((e.error() && (e.error().stack || e.error().message)) || ''); if (/chrome-extension:\/\//.test(m)) errExt.push('weberror ' + m.split('\n')[0]); });
  let connecte = false;
  try {
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      // V7 : la base de VRM et vrm.center, servies par le banc (jamais la vraie) — seulement pour la page connectée.
      if (connecte && /\.supabase\.co$/.test(u.hostname)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: u.pathname.endsWith('/vinted_accounts') ? JSON.stringify([{ id: 1, vinted_user_id: UID_BANC, login: 'banc', domain: 'www.vinted.fr', owner: OWNER_BANC }]) : '[]' });
      if (connecte && /(^|\.)vrm\.center$/.test(u.hostname)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      if (!/(^|\.)vinted\.(fr|com)$/.test(u.hostname)) return r.abort();
      if (u.pathname.startsWith('/api/')) return r.fulfill({ status: 200, contentType: 'application/json', body: API });
      if (r.request().resourceType() === 'document') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
      return r.abort();
    });
    await attendre(2500);   // le fond réveillé
    for (const [nom, chemin] of Object.entries(process.env.BANC_CONNECTE_SEUL ? {} : PAGES)) {
      console.log(`— ${nom} (${chemin}) —`);
      const p = await borne(ctx.newPage()); if (!p) { dit(false, `${nom} : une page s'ouvre`); continue; }
      let plante = false; const erreurs = [];
      p.on('crash', () => { plante = true; });
      p.on('pageerror', (e) => { const m = String(e.stack || e.message || ''); if (/chrome-extension:\/\//.test(m)) erreurs.push('pageerror ' + m.split('\n')[0]); });
      p.on('console', (m) => { if (m.type() !== 'error') return; const l = m.location() || {}; if (/^Failed to load resource/.test(m.text())) return; if (/^chrome-extension:\/\//.test(String(l.url || ''))) erreurs.push('console ' + m.text().slice(0, 200)); });
      await borne(p.goto('https://www.vinted.fr' + chemin, { waitUntil: 'load', timeout: 30000 }), 35000);
      await attendre(POSE_MS);
      // BANC_PROFIL=1 : un échantillonnage CDP (page ET monde isolé : même fil) pendant la mesure ; les fonctions qui tiennent le fil sont dites.
      const prof = process.env.BANC_PROFIL ? await borne((async () => { const s = await ctx.newCDPSession(p); await s.send('Profiler.enable'); await s.send('Profiler.setSamplingInterval', { interval: 1000 }); await s.send('Profiler.start'); return s; })(), 8000) : null;
      const m0 = await borne(p.evaluate(() => ({ mut: window.__banc.mutExt, t: performance.now() })), 5000);
      // le logo SURVOLÉ (5.818 : les fichiers du panneau sont chargés à ce moment), puis la souris repart sur la page
      const logo = await borne(p.evaluate(() => { const h = document.getElementById('vrm-badge'); if (!h) return null; const b = h.getBoundingClientRect(); return b.width ? { x: b.right - 22, y: b.bottom - 22 } : null; }), 5000);
      if (logo) { await borne(p.mouse.move(logo.x, logo.y)); await attendre(2500); await borne(p.mouse.move(400, 400)); }
      await attendre(MESURE_MS - (logo ? 2500 : 0));
      const rendus0 = await borne(p.evaluate(() => window.__banc.rendus), 5000);
      await borne(p.click('[data-testid="header-conversations-button"]', { timeout: 4000, force: true }), 6000);
      await attendre(1500);
      const m1 = await borne(p.evaluate(() => {
        const f = window.__banc, vis = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
        const app = document.getElementById('__next'), main = document.getElementById('main');
        const quoi = (e) => e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ([...e.attributes].filter((a) => /^data-/.test(a.name)).map((a) => '[' + a.name + ']').join('')) : 'rien';
        const recouvre = [];
        const points = [[0.3, 0.4], [0.5, 0.5], [0.4, 0.3]].map(([x, y]) => { const e = document.elementFromPoint(innerWidth * x, innerHeight * y); const bon = !!e && app.contains(e); if (!bon) recouvre.push(quoi(e)); return bon; });
        return { mut: f.mutExt, t: performance.now(), bloqueMax: Math.round(f.bloqueMax), longues: f.longues.slice(-20), rendus: f.rendus, chemin: location.pathname,
          visible: vis(document.documentElement) && vis(document.body) && vis(app) && vis(main), couvert: points.filter((x) => !x).length, recouvre, grille: !!document.querySelector('.grille') };
      }), 8000);
      if (prof) { const pr = await borne(prof.send('Profiler.stop'), 20000); if (pr && pr.profile) { const top = profilHaut(pr.profile); console.log('  profil (ms, self · total, chrome-extension) :\n' + top.map((x) => '    ' + x).join('\n')); } }
      const r = { plante, erreurs: erreurs.slice(0, 5) };
      if (!m1 || !m0) { dit(false, `${nom} : la page répond au banc`, plante ? 'page plantée' : 'muette'); res.pages[nom] = r; await borne(p.close(), 10000); continue; }
      const parS = (m1.mut - m0.mut) / ((m1.t - m0.t) / 1000);
      Object.assign(r, { bloqueMax: m1.bloqueMax, mutationsParS: Math.round(parS * 10) / 10, visible: m1.visible, couvert: m1.couvert, rendus: m1.rendus, navigue: m1.chemin === '/inbox' && m1.rendus > rendus0 });
      res.pages[nom] = r;
      console.log(`  fil bloqué au plus ${m1.bloqueMax} ms · ${r.mutationsParS} mutations/s par l'extension · rendus ${m1.rendus} · tâches longues ${JSON.stringify(m1.longues)}`);
      dit(!plante, `V1 ${nom} : la page ne plante pas`);
      dit(erreurs.length === 0, `V2 ${nom} : aucune erreur de l'extension`, erreurs.join(' | '));
      dit(m1.bloqueMax <= BLOQUE_MAX, `V3 ${nom} : fil principal jamais bloqué plus de ${BLOQUE_MAX} ms`, m1.bloqueMax + ' ms');
      dit(parS <= MUTATIONS_MAX, `V4 ${nom} : l'extension ne réécrit pas la page sans fin (≤ ${MUTATIONS_MAX}/s)`, r.mutationsParS + '/s');
      dit(m1.visible && m1.couvert === 0, `V5 ${nom} : la page est visible et rien ne la recouvre`, `visible=${m1.visible} points couverts=${m1.couvert}/3 par ${(m1.recouvre || []).join(', ')}`);
      dit(m1.grille && r.navigue, `V6 ${nom} : l'application de la page vit (rendu, lien touché ⇒ navigation)`, `grille=${m1.grille} chemin=${m1.chemin} rendus ${rendus0}→${m1.rendus}`);
      await borne(p.close(), 10000);
    }
    // ── V7 : connecté à VRM et à Vinted ──
    console.log('— connecté à VRM (session, compte Vinted, compte rendu par la base) —');
    connecte = true;
    const sw = ctx.serviceWorkers()[0] || await borne(ctx.waitForEvent('serviceworker', { timeout: 15000 }), 16000);
    const maintenant = Date.now();
    const seme = sw ? await borne(sw.evaluate(async ({ jv, sess }) => {
      await chrome.storage.local.set({ vrmSession: sess });
      for (const d of ['www.vinted.fr', 'www.vinted.com']) await chrome.cookies.set({ url: 'https://' + d, name: 'access_token_web', value: jv, domain: d.replace(/^www/, ''), path: '/', secure: true, expirationDate: Date.now() / 1000 + 7200 });
      return true;
    }, { jv: jwtBanc({ account_id: UID_BANC, sub: String(UID_BANC), exp: Math.floor(maintenant / 1000) + 7200 }),
      sess: { access_token: jwtBanc({ sub: OWNER_BANC, role: 'authenticated', exp: Math.floor(maintenant / 1000) + 3600 }), refresh_token: 'banc', expires_at: maintenant + 3600e3, user_id: OWNER_BANC, email: 'banc@example.invalid' } }), 10000) : null;
    dit(seme === true, 'V7 la session VRM et le compte Vinted (inventés) sont posés');
    const pc = await borne(ctx.newPage());
    if (pc && seme === true) {
      let plante = false, chargements = 0;
      pc.on('crash', () => { plante = true; });
      pc.on('framenavigated', (f) => { if (f === pc.mainFrame()) chargements++; });
      await borne(pc.goto('https://www.vinted.fr/', { waitUntil: 'load', timeout: 30000 }), 35000);
      const reponses = [];
      for (let i = 0; i < 3; i++) { await attendre(5000); reponses.push(await borne(pc.evaluate(() => !!(window.__banc && window.__banc.battements > 0)), 4000)); }
      console.log(`  réponses de la page ${JSON.stringify(reponses)} · chargements ${chargements}`);
      res.connecte = { plante, reponses, chargements };
      dit(!plante && reponses.every((x) => x === true), 'V7 connecté : la page répond toujours et ne plante pas', `plantée=${plante} réponses=${JSON.stringify(reponses)} (null = muette en 4 s)`);
      dit(chargements <= 1, 'V7 connecté : la page n’est pas rechargée par l’extension', chargements + ' chargements');
      await borne(pc.close(), 10000);
    } else dit(false, 'V7 une page connectée s’ouvre');
    dit(errExt.length === 0, 'V2 aucune erreur de l’extension hors des pages (fond, cadres)', errExt.slice(0, 5).join(' | '));
  } catch (e) { dit(false, 'le banc va au bout', e && e.message); }
  finally { await borne(ctx.close(), 15000); try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch (_) {} }
  const j = arg('--json'); if (j) fs.writeFileSync(j, JSON.stringify(res, null, 2));
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
