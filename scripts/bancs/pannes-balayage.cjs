// ════════════════════════════════════════════════════════════════════════════
//  PANNES : CE QUE VOIT UN CLIENT QUAND ÇA TOMBE (12 déc., lot « pannes »)
//
//    node scripts/bancs/pannes-balayage.cjs [dist] [port]
//    MODES=p500,p503,p401,p429,quota,lent,api,coupe (défaut : tous) · TAILLES=390,1512
//    ECRANS=journee,ventes (défaut : les écrans principaux ; ECRANS=tous ⇒ ONGLETS_LIENS)
//    PARTIES=balayage,retour,horsligne (défaut : les trois) · SHOTS=<dossier> · JSON=<fichier>
//
//  Données INVENTÉES (`_base-volume`), aucune ligne réelle, rien ne sort. Trois parties :
//
//  A. BALAYAGE — chaque écran principal sous chaque panne, injectée par interception Playwright :
//     p500 / p503 (toutes les lectures de la base), p401 (« JWT expired », jeton jamais renouvelé),
//     p429 (trop de requêtes), quota (402 « exceed egress quota »), lent (10 s par lecture),
//     api (les routes `/api/*.js` en 500, la base saine), coupe (chaque lecture paginée s'arrête à
//     la première page de 1 000 lignes, `content-range` qui annonce plus).
//     Relève : erreur JS, erreur React, garde-fou affiché, écran blanc, requête en boucle,
//     MÊME message de panne affiché deux fois, « 0,00 € » / « au moins 0 » montré comme une vérité
//     quand AUCUNE lecture n'a répondu, et surtout ÉCRITURE en base pendant que les lectures
//     échouent (§5 « lecture KO, écriture OK » : le cas qui détruit).
//  B. RETOUR — la base tombe AVANT l'ouverture (503), puis revient : le bandeau « VRM ne répond
//     pas » doit partir tout seul (sans recharger), et les comptes revenir. (Rouge sur le code
//     d'avant : le bandeau restait jusqu'au rechargement, les comptes vides.)
//  C. HORS LIGNE — réseau coupé en cours d'usage puis rendu : aucune erreur, aucune écriture
//     perdue en silence, l'app revient seule.
//
//  Un banc ne meurt pas, il rapporte. Sort 1 s'il relève quelque chose.
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST = process.argv[2] || path.join(RACINE, 'dist'), PORT = +(process.argv[3] || process.env.BANC_PORT || (28000 + Math.floor(Math.random() * 4000)));
const MODES = (process.env.MODES || 'p500,p503,p401,p429,quota,lent,api,coupe').split(',');
const TAILLES = (process.env.TAILLES || '390,1512').split(',');
const PARTIES = (process.env.PARTIES || 'balayage,retour,horsligne').split(',');
const SHOTS = process.env.SHOTS || '';
const PRINCIPAUX = ['journee', 'ventes', 'annonces', 'achats', 'messages', 'colis', 'dashboard', 'compta', 'garage', 'favoris', 'emails', 'plat_vinted', 'plat_ebay', 'plat_leboncoin', 'settings', 'vintedaccounts'];
function ecransDeLaSource() {
  const src = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = src.match(/const ONGLETS_LIENS=\[([^\]]*)\]/); return m ? [...new Set([...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]))] : [];
}
const ECRANS = !process.env.ECRANS ? PRINCIPAUX : process.env.ECRANS === 'tous' ? ecransDeLaSource() : process.env.ECRANS.split(',');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p))); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); r.end(gz.get(p)); }
  else { r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(p)); }
}).listen(PORT);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// Le bruit attendu d'une panne servie (la console du navigateur dit chaque statut refusé) n'est pas un défaut.
const BRUIT = /net::ERR_|Failed to load resource|vrm-hors-ligne|favicon|ResizeObserver loop|the server responded with a status of (40[0-9]|429|5\d\d)|Failed to fetch|Load failed|NetworkError|AbortError|signal is aborted|TimeoutError/i;
const baseVolume = fabriquer({ volumeReel: true, qr: true });
const trouvailles = [];
const noter = (t) => { trouvailles.push(t); console.log(`  ❌ [${t.partie}${t.mode ? ' · ' + t.mode : ''} · ${t.taille}] ${t.ecran || ''} — ${t.sorte} : ${String(t.detail).slice(0, 300)}`); };
let controles = 0; const ok = (m) => { controles++; if (process.env.VERBEUX) console.log('  ✓ ' + m); };

// Les réponses de panne, à la VRAIE forme de PostgREST / Supabase.
const PANNES = {
  p500: { status: 500, body: { code: 'XX000', message: 'internal error' } },
  p503: { status: 503, body: { message: 'Service Unavailable' } },
  p401: { status: 401, body: { code: 'PGRST301', message: 'JWT expired' } },
  p429: { status: 429, body: { message: 'Too Many Requests' } },
  quota: { status: 402, body: { message: 'exceed_egress_quota' } },
};
const ECHEC_TOTAL = new Set(['p500', 'p503', 'p401', 'p429', 'quota']);
// Écritures qu'une panne de LECTURE ne rend pas dangereuses : journal des plantages et sondes de santé.
const ECRITURE_SANS_RISQUE = /rpc\/(vrm_plantage|vrm_sante|vrm_sonde)|vrm_crash|plantages/i;

async function nouveauContexte(b, taille) {
  const tel = taille === '390';
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, isMobile: tel, hasTouch: tel, colorScheme: 'dark' });
  await ctx.addInitScript(() => { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    window.__rejets = []; window.addEventListener('unhandledrejection', (e) => { try { window.__rejets.push(String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 400)); } catch (_) {} }); });
  return ctx;
}
// La base : `etat.mode` décide (changeable en cours de route pour la partie RETOUR).
async function brancherBase(pg, etat, reqs) {
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/\.(jpe?g|png|webp)(\?|$)/i.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort()));
  await pg.route('**/rest/v1/**', async (route) => {
    const rq = route.request(); const u = decodeURIComponent(rq.url()).replace(/^.*\/rest\/v1\//, '');
    reqs.push({ t: Date.now(), m: rq.method(), u, mode: etat.mode });
    const p = PANNES[etat.mode];
    if (rq.method() !== 'GET' && rq.method() !== 'HEAD') {
      if (p) return route.fulfill({ status: p.status, contentType: 'application/json', body: JSON.stringify(p.body) });
      return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    }
    if (p) return route.fulfill({ status: p.status, contentType: 'application/json', body: JSON.stringify(p.body) });
    if (etat.mode === 'lent') await attendre(10000);
    const h = await rq.allHeaders();
    // `coupe` : la base ne sert QUE la première page (1 000 lignes) et annonce le vrai total.
    const range = etat.mode === 'coupe' ? '0-999' : h.range;
    const rep = repondre(rq.url(), range, baseVolume);
    let body = rep.body, headers = { ...(rep.headers || {}) };
    if (etat.mode === 'coupe' && Array.isArray(body) && body.length > 1000) { const n = body.length; body = body.slice(0, 1000); headers['content-range'] = `0-999/${n}`; }
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers, body: JSON.stringify(body) }).catch(() => {});
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=confidentialite/.test(u)) return r.fallback();
    reqs.push({ t: Date.now(), m: r.request().method(), u: u.replace(/^.*\/api\//, 'api/'), mode: etat.mode });
    if (etat.mode === 'api' || ECHEC_TOTAL.has(etat.mode)) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false,"error":"panne du banc"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}
async function ouvrir(pg, ecran) {
  await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'commit' }).catch(() => {});
  const f = Date.now() + 120000;
  while (Date.now() < f && !(await pg.evaluate(() => !!document.querySelector('.vrm-app-shell') && !document.getElementById('vrm-demarrage')).catch(() => false))) await attendre(250);
}
const aller = (pg, ecran) => pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), ecran).catch(() => {});
// Ce que voit le client, lu dans le DOM.
const lireEcran = (pg) => pg.evaluate(() => {
  const vis = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
  const m = document.querySelector('.vrm-app-shell > .vrm-main') || document.querySelector('.vrm-main') || document.body;
  const garde = [...document.querySelectorAll('[data-garde-ecran]')].filter(vis).map((x) => (x.getAttribute('data-garde-ecran') || '') + ' : ' + (x.innerText || '').replace(/\s+/g, ' ').slice(0, 160));
  const texte = (m.innerText || '').replace(/\s+/g, ' ').trim();
  const images = [...m.querySelectorAll('img, svg, canvas')].filter(vis).length;
  // Les boîtes de panne : un même texte deux fois à l'écran est un doublon (§7 : une phrase une fois).
  const boites = [...document.querySelectorAll('[data-base-injoignable], .vrm-etat-panne, [data-etat-panne], [role="alert"]')].filter(vis)
    .filter((x) => !x.parentElement || !x.parentElement.closest('[data-base-injoignable], .vrm-etat-panne, [data-etat-panne], [role="alert"]'))
    .map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90)).filter(Boolean);
  // Un zéro affirmé : « 0,00 € », « 0 € », « au moins 0 » — dans la zone principale, hors champs de saisie.
  const zeros = (texte.match(/(?:au moins|at least)\s+0(?:[,.]00)?\s?€?|(?<![\d,.])0,00\s?€|(?<![\d,.])0\s€/gi) || []);
  const r = window.__rejets.splice(0);
  return { coque: !!document.querySelector('.vrm-app-shell'), demarrage: !!document.getElementById('vrm-demarrage'), garde, texte: texte.length, images, rejets: r, boites, zeros,
    bandeau: !!document.querySelector('[data-base-injoignable]') };
}).catch((x) => ({ erreur: String(x) }));

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  console.log(`pannes : ${ECRANS.length} écrans × ${MODES.length} modes × ${TAILLES.length} tailles — build ${DIST}`);

  // ── A. BALAYAGE ───────────────────────────────────────────────────────────
  if (PARTIES.includes('balayage')) for (const mode of MODES) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille); const pg = await ctx.newPage();
    const etat = { mode }; const reqs = []; let ici = '(démarrage)';
    const base = { partie: 'balayage', mode, taille };
    pg.on('pageerror', (e) => noter({ ...base, ecran: ici, sorte: 'erreur JavaScript', detail: (e.stack || e.message || '').split('\n').slice(0, 3).join(' ⏎ ') }));
    pg.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text(); if (BRUIT.test(t)) return; noter({ ...base, ecran: ici, sorte: 'erreur console', detail: t }); });
    await brancherBase(pg, etat, reqs);
    const calme = async (ms = 1500, max = mode === 'lent' ? 45000 : 20000) => { const f = Date.now() + max; let n = reqs.length, tc = Date.now(); while (Date.now() - tc < ms && Date.now() < f) { await attendre(200); if (reqs.length !== n) { n = reqs.length; tc = Date.now(); } } return Date.now() >= f; };
    const t0 = Date.now(); let n = 0;
    for (const ecran of ECRANS) {
      ici = ecran; const i0 = reqs.length;
      if (!n) await ouvrir(pg, ecran); else await aller(pg, ecran);
      n++; await attendre(mode === 'lent' ? 2500 : 700);
      // `lent` : pendant l'attente, l'écran n'est jamais blanc.
      if (mode === 'lent') { const e0 = await lireEcran(pg); if (!e0.erreur && (!e0.coque || (e0.texte < 12 && e0.images < 1))) noter({ ...base, ecran, sorte: 'écran blanc pendant la lecture lente', detail: JSON.stringify(e0) }); else ok(`${mode}/${taille}/${ecran} : pas blanc pendant l'attente`); }
      await calme();
      const e = await lireEcran(pg);
      const lot = reqs.slice(i0);
      if (!e || e.erreur) { noter({ ...base, ecran, sorte: 'page morte', detail: e && e.erreur }); continue; }
      for (const g of e.garde) noter({ ...base, ecran, sorte: 'garde-fou d’erreur affiché', detail: g });
      for (const r of e.rejets) if (!BRUIT.test(r)) noter({ ...base, ecran, sorte: 'promesse rejetée', detail: r });
      if (!e.coque || e.demarrage || (e.texte < 12 && e.images < 1)) noter({ ...base, ecran, sorte: 'écran blanc', detail: JSON.stringify({ coque: e.coque, demarrage: e.demarrage, texte: e.texte }) }); else ok(`${mode}/${taille}/${ecran} : rendu`);
      const par = new Map(); for (const r of lot.filter((x) => x.m === 'GET')) par.set(r.u, (par.get(r.u) || 0) + 1);
      for (const [u, k] of par) if (k > 6) noter({ ...base, ecran, sorte: 'requête en boucle', detail: k + '× ' + u.slice(0, 140) });
      const vus = new Map(); for (const t of e.boites) vus.set(t, (vus.get(t) || 0) + 1);
      for (const [t, k] of vus) if (k > 1) noter({ ...base, ecran, sorte: 'message de panne en double', detail: k + '× « ' + t + ' »' });
      if (ECHEC_TOTAL.has(mode)) {
        for (const z of new Set(e.zeros)) noter({ ...base, ecran, sorte: 'zéro affirmé sans aucune lecture', detail: z });
        const ecr = lot.filter((x) => x.m !== 'GET' && x.m !== 'HEAD' && !/^api\//.test(x.u) && !ECRITURE_SANS_RISQUE.test(x.u));
        for (const w of ecr) noter({ ...base, ecran, sorte: 'ÉCRITURE pendant que les lectures échouent', detail: w.m + ' ' + w.u.slice(0, 160) });
        if (!ecr.length) ok(`${mode}/${taille}/${ecran} : aucune écriture`);
      }
      if (SHOTS && trouvailles.length && trouvailles[trouvailles.length - 1].ecran === ecran) { try { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${mode}-${taille}-${ecran}.png`) }); } catch (_) {} }
    }
    console.log(`[${mode} · ${taille}] ${n} écrans en ${Math.round((Date.now() - t0) / 1000)} s · ${reqs.length} requêtes`);
    await ctx.close();
  }

  // ── B. RETOUR : la base revient, l'app aussi (sans recharger) ─────────────
  if (PARTIES.includes('retour')) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille); const pg = await ctx.newPage();
    const etat = { mode: 'p503' }; const reqs = [];
    const base = { partie: 'retour', mode: 'p503→ok', taille, ecran: 'journee' };
    pg.on('pageerror', (e) => noter({ ...base, sorte: 'erreur JavaScript', detail: (e.message || '').slice(0, 200) }));
    await brancherBase(pg, etat, reqs);
    await ouvrir(pg, 'journee'); await attendre(3000);
    const avant = await lireEcran(pg);
    if (!avant.bandeau) noter({ ...base, sorte: 'panne au démarrage non dite', detail: 'aucun [data-base-injoignable]' }); else ok('retour : panne dite');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `retour-${taille}-avant.png`) }); }
    // La base revient. Le client ne touche à rien (il attend, l'écran ouvert).
    etat.mode = 'ok'; const tRetour = Date.now(); let parti = false;
    while (Date.now() - tRetour < 70000) { await attendre(1000); if (!(await pg.evaluate(() => !!document.querySelector('[data-base-injoignable]')).catch(() => true))) { parti = true; break; } }
    if (!parti) noter({ ...base, sorte: 'la base est revenue, le bandeau « ne répond pas » reste', detail: 'toujours là après 70 s sans rechargement' });
    else {
      ok(`retour : bandeau parti en ${Math.round((Date.now() - tRetour) / 1000)} s`);
      await attendre(2500);
      const comptes = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_accounts') || '[]').length; } catch (_) { return -1; } });
      if (!(comptes > 0)) noter({ ...base, sorte: 'comptes pas revenus après la panne', detail: String(comptes) }); else ok('retour : comptes revenus');
    }
    const apres = await lireEcran(pg);
    for (const g of apres.garde || []) noter({ ...base, sorte: 'garde-fou après retour', detail: g });
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `retour-${taille}-apres.png`) });
    await ctx.close();
  }

  // ── C. HORS LIGNE en cours d'usage, puis retour ───────────────────────────
  if (PARTIES.includes('horsligne')) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille); const pg = await ctx.newPage();
    const etat = { mode: 'ok' }; const reqs = [];
    const base = { partie: 'horsligne', mode: 'coupé→rendu', taille };
    let ici = 'journee';
    pg.on('pageerror', (e) => noter({ ...base, ecran: ici, sorte: 'erreur JavaScript', detail: (e.message || '').slice(0, 200) }));
    pg.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text(); if (BRUIT.test(t)) return; noter({ ...base, ecran: ici, sorte: 'erreur console', detail: t }); });
    await brancherBase(pg, etat, reqs);
    await ouvrir(pg, 'journee'); await attendre(4000);
    await ctx.setOffline(true);
    for (const ecran of ['ventes', 'colis', 'annonces', 'journee']) {
      ici = ecran; await aller(pg, ecran); await attendre(2500);
      const e = await lireEcran(pg);
      if (e.erreur || !e.coque || (e.texte < 12 && e.images < 1)) noter({ ...base, ecran, sorte: 'écran blanc hors ligne', detail: JSON.stringify(e).slice(0, 200) }); else ok(`hors ligne ${ecran} : rendu`);
      for (const g of e.garde || []) noter({ ...base, ecran, sorte: 'garde-fou hors ligne', detail: g });
      const vus = new Map(); for (const t of e.boites || []) vus.set(t, (vus.get(t) || 0) + 1);
      for (const [t, k] of vus) if (k > 1) noter({ ...base, ecran, sorte: 'message en double hors ligne', detail: k + '× « ' + t + ' »' });
    }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `horsligne-${taille}.png`) }); }
    await ctx.setOffline(false);
    let revenu = false; const t1 = Date.now();
    while (Date.now() - t1 < 30000) { await attendre(1000); const e = await lireEcran(pg); if (!e.bandeau && !(await pg.evaluate(() => !!document.querySelector('[data-hors-ligne], .vrm-hors-ligne')).catch(() => true))) { revenu = true; break; } }
    if (!revenu) noter({ ...base, ecran: 'journee', sorte: 'réseau rendu, l’app reste « hors ligne »', detail: '30 s' }); else ok('hors ligne : revenu');
    await ctx.close();
  }

  await b.close(); srv.close();
  const par = new Map();
  for (const t of trouvailles) { const k = t.sorte + ' — ' + String(t.detail).replace(/\d+/g, 'N').slice(0, 140); const o = par.get(k) || { n: 0, ou: new Set() }; o.n++; o.ou.add(`${t.partie}/${t.mode || ''}/${t.taille}/${t.ecran || ''}`); par.set(k, o); }
  console.log(`\n══ BILAN : ${controles} contrôles verts, ${trouvailles.length} relevé(s), ${par.size} défaut(s) distinct(s)`);
  for (const [k, o] of [...par].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${o.n}× ${k}\n      où : ${[...o.ou].slice(0, 8).join(' · ')}${o.ou.size > 8 ? ' … (' + o.ou.size + ')' : ''}`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(trouvailles, null, 1));
  process.exit(trouvailles.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
