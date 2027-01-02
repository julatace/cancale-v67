// ════════════════════════════════════════════════════════════════════════════
//  BANC « TON PREMIER RÉSULTAT » (22 déc. 2026) — le parcours complet d'un compte NEUF, du site public au premier chiffre
//  Récit : docs/passation/2026-12-22-premier-resultat.md ; règle : scripts/audit-premier-resultat.cjs.
//  Sur une base INVENTÉE (aucune donnée réelle, aucune requête hors de la machine), à 390 tactile ET 1512, clair ET sombre :
//   C  la cartographie : site public → inscription → bienvenue du robot → Bien démarrer, page après page (le plein, sinon
//      « Passer »), jusqu'au premier chiffre lu. Compte les écrans et les questions AVANT le premier chiffre, et dit si une
//      demande d'offre (l'étape « Ton offre ») passe avant lui. Jouée sur n'importe quel arbre (`BANC_DIST`) : sur main,
//      l'offre arrive en 2e page ; ici, jamais avant « Ton premier résultat ».
//   R  le premier résultat avec 0, 3 et 200 annonces : la lecture aboutit pendant qu'il regarde ses comptes ⇒ la page
//      s'ouvre seule ; les cinq chiffres sont CEUX de la base inventée (calculés ici indépendamment), « — » pour ce qui
//      n'est pas lu (porte-monnaie absent), jamais 0 inventé ; « VRM peut s'en occuper » avec SES nombres et le quota de
//      Gratuit ; un plein, un seul ; pas d'offre ni de prix sur la page ; « Continuer » ⇒ l'offre (après, seulement).
//   A  avant la lecture : « Passer » sur ses comptes ⇒ la page attend, « Continuer » ⇒ « Tout est prêt », jamais l'offre.
//  K  un compte installé (30 j, plus « premier jour ») : ses chiffres d'abord ; « Ma configuration » (statut, régime) proposée
//     dans Aujourd'hui en une rangée calme, jamais ouverte seule ; un toucher l'ouvre.
//  E  (24 déc.) eBay seul : rien avant la fin de l'import, puis en ligne · à expédier · offres · N° VRM, lus sur les lignes
//     eBay rangées (leur vraie forme) ; Vinted + eBay : les deux, « Un article, deux sites » réunis par identité.
//  Chaque écran : un plein au plus, rien ne déborde, 44 px au doigt (390), aucune clé de traduction, aucun « undefined ».
//  `SHOTS=<dossier>` ; `LARGEURS=390` `THEMES=clair` `PARTIES=C,R,A` `TAILLES=0,3,200` ; `BANC_DIST=<dist>` pour un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4991;
const ORIGINE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'premier-resultat');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const PARTIES = liste('PARTIES', 'C,R,A,K,E');
const THEMES = liste('THEMES', 'clair,sombre');
const TAILLES = liste('TAILLES', '0,3,200').map(Number);
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RAC, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let ko = 0, nOk = 0; const defauts = []; const rapports = [];
const dit = (bon, quoi, det) => { if (bon) nOk++; else { ko++; defauts.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 300) : ''}`); };

// ── Le compte inventé ──
const UID = '0d0d0d0d-5555-4000-8000-00000000eeee';
const EMAIL = 'nouveau.revendeur@exemple.invalid';
const VINTED_UID = '876543210';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated' })}.banc`;
const session = (ancien = false) => ({ access_token: jeton(UID), refresh_token: 'r', totp: [], expires_at: Date.now() + 864e5, user: { id: UID, email: EMAIL, totp: [], created_at: new Date(Date.now() - (ancien ? 30 * 864e5 : 60000)).toISOString() } });

// ── La base inventée : N annonces, des ventes, un porte-monnaie (ou pas) ──
const MAINTENANT = Date.now();
const JOUR = 864e5;
// Mois de Paris, comme la règle (jamais calculé par l'app ici : le banc calcule SES attendus seul).
const ymParis = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(t)).slice(0, 7);
function inventer(N, { porteMonnaie = true } = {}) {
  const items = [];
  for (let i = 0; i < N; i++) {
    const age = (i * 7) % 95 + 1;                       // de 1 à 95 jours
    items.push({ id: 5000000 + i, title: `Article ${i + 1} — taille ${36 + (i % 10)}`, price: { amount: String(20 + (i % 40)), currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor((MAINTENANT - age * JOUR) / 1000), favourite_count: i % 4 === 0 ? 0 : (i % 5), view_count: i * 3 });
  }
  // Ventes : 2 de ce mois (finalisées), 1 annulée ce mois, 1 du mois dernier. Montants lus.
  const debutMois = Date.parse(ymParis(MAINTENANT) + '-01T12:00:00Z');
  const ceMois = (j) => new Date(Math.max(debutMois + 3600e3, MAINTENANT - j * 3600e3)).toISOString();
  const ventes = N ? [
    { transaction_id: 91, id: 91, status: 'Commande finalisée', date: ceMois(5), price: { amount: '45.00', currency_code: 'EUR' }, title: 'Vente A' },
    { transaction_id: 92, id: 92, status: 'Commande finalisée', date: ceMois(9), price: { amount: '32.50', currency_code: 'EUR' }, title: 'Vente B' },
    { transaction_id: 93, id: 93, status: 'Commande annulée', date: ceMois(2), price: { amount: '80.00', currency_code: 'EUR' }, title: 'Vente C' },
    { transaction_id: 94, id: 94, status: 'Commande finalisée', date: new Date(debutMois - 10 * JOUR).toISOString(), price: { amount: '60.00', currency_code: 'EUR' }, title: 'Vente D' },
  ] : [];
  const cap = new Date(MAINTENANT - 60000).toISOString();
  const lignes = [
    { id: `harvest_${VINTED_UID}_listings`, data: { type: 'listings', uid: VINTED_UID, capturedAt: cap, nItems: N, payload: { items, pagination: { total_entries: N } } } },
    { id: `harvest_${VINTED_UID}_orders_sold`, data: { type: 'orders_sold', uid: VINTED_UID, capturedAt: cap, nItems: ventes.length, payload: { my_orders: ventes } } },
  ];
  if (porteMonnaie) lignes.push({ id: `harvest_${VINTED_UID}_billing`, data: { type: 'billing', uid: VINTED_UID, capturedAt: cap, payload: { main: { amount: '10.00', currency_code: 'EUR' }, escrow: { amount: '77.50', currency_code: 'EUR' } } } });
  const enLigne = items.length;
  const dorment = items.filter((it) => MAINTENANT - it.created_at_ts * 1000 > 30 * JOUR).length;
  const favoris = items.filter((it) => it.favourite_count > 0).length;
  const vendu = ventes.filter((v) => !/annul/.test(v.status) && ymParis(Date.parse(v.date)) === ymParis(MAINTENANT)).reduce((s, v) => s + Number(v.price.amount), 0);
  return { lignes, attendu: { enLigne, dorment, favoris, vendu, attente: porteMonnaie ? 77.5 : null } };
}

// ── Le serveur des fichiers construits ──
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.zip': 'application/zip', '.xpi': 'application/x-xpinstall', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── La base (PostgREST inventé) : lignes, projections `data->` / `data->>`, écritures comptées ──
const proj = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    // (1er janv.) La colonne `meta` (migration 004) porte les scalaires de `data` : l'app lit la date de capture par elle (`VERSION_META`).
    // Sans elle le banc servait des lectures sans date, et VRM répondait, à raison, « Rien n'est encore lu ».
    const src = m[2].replace(/^meta(?=->)/, 'data'), al = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[al] = row[src]; continue; }
    if (src === 'data') { out[al] = row.data; continue; }
    if (!/^data/.test(src)) { out[al] = row[src] === undefined ? null : row[src]; continue; }
    let v = row.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s];
    out[al] = v == null ? null : (src.includes('->>') ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
const comme = (motif) => new RegExp('^' + String(motif).replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
function filtrer(rows, q) {
  let r = rows;
  for (const [k, v] of q.entries()) {
    if (['select', 'order', 'limit', 'on_conflict', 'offset'].includes(k)) continue;
    if (k === 'or') {
      const alts = v.replace(/^\(|\)$/g, '').match(/id\.(like|in|eq)\.(\([^)]*\)|[^,]+)/g) || [];
      r = r.filter((x) => alts.some((a) => { const m = /^id\.(like|in|eq)\.(.*)$/.exec(a); if (m[1] === 'like') return comme(m[2]).test(x.id); if (m[1] === 'in') return m[2].replace(/^\(|\)$/g, '').split(',').includes(x.id); return x.id === m[2]; }));
      continue;
    }
    const m = /^(not\.in|eq|like|gte|in)\.(.*)$/.exec(v); if (!m) continue;
    const lire = (x) => { if (!k.startsWith('data')) return x[k]; let o = x.data; for (const s of k.replace(/^data(->>|->)/, '').split(/->>|->/)) o = o == null ? null : o[s]; return o == null ? null : String(o); };
    r = r.filter((x) => { const a = lire(x); if (m[1] === 'eq') return String(a) === m[2]; if (m[1] === 'like') return comme(m[2]).test(String(a)); if (m[1] === 'gte') return String(a) >= decodeURIComponent(m[2]); if (m[1] === 'in') return m[2].replace(/^\(|\)$/g, '').split(',').includes(String(a)); if (m[1] === 'not.in') return !m[2].replace(/^\(|\)$/g, '').split(',').includes(String(a)); return true; });
  }
  return r;
}
function nouvelleBase() { return { lignes: [], comptes: [], ecritures: [], abo: { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false } }, abonnementLu: 0 }; }
async function brancherBase(pg, base) {
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: jeton(UID), refresh_token: 'r', expires_in: 3600, user: { id: UID, email: EMAIL } }) }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = new URL(req.url());
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rpc\//.test(u.pathname)) return json(null);
    if (/vinted_accounts/.test(u.pathname)) return json(m === 'GET' ? base.comptes : []);
    if (!/app_data/.test(u.pathname)) return json([]);
    if (m === 'POST' || m === 'PATCH' || m === 'PUT' || m === 'DELETE') {
      base.ecritures.push(m + ' ' + decodeURIComponent(u.search).slice(0, 160));
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eq = /(?:^|&)id=eq\.([^&]*)/.exec(decodeURIComponent(u.search.slice(1)));
        if (m === 'PATCH' && eq && b && b.data) rows.push({ id: eq[1], data: b.data });
        for (const r of rows) { if (!r || !r.id || /^harvest_/.test(r.id)) continue; const i = base.lignes.findIndex((x) => x.id === r.id); const data = r.id === 'main' && i >= 0 ? { ...base.lignes[i].data, ...r.data } : r.data; if (i >= 0) base.lignes[i] = { id: r.id, data }; else base.lignes.push({ id: r.id, data }); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main', owner: UID }] : [], m === 'POST' ? 201 : 200);
    }
    const q = new URLSearchParams(u.search);
    let rows = filtrer(base.lignes.map((x) => ({ ...x, owner: UID })), q);
    if (q.get('limit')) rows = rows.slice(0, Number(q.get('limit')));
    return json(rows.map((x) => proj(x, q.get('select'))));
  });
  await pg.route('**/api/**', (route) => {
    const u = new URL(route.request().url()); const mode = u.searchParams.get('mode') || '';
    const j = (c, b) => route.fulfill({ status: c, contentType: 'application/json', body: JSON.stringify(b) });
    if (mode === 'confidentialite') return j(200, { ok: true, uid: UID });
    if (mode === 'abonnement') { base.abonnementLu++; return j(base.abo.status, base.abo.corps); }
    if (mode === 'proprietaire') return j(200, { ok: true, proprietaire: false });
    return j(200, {});
  });
}
const main = (base) => (base.lignes.find((l) => l.id === 'main') || {}).data || {};

// L'EXTENSION SIMULÉE (le pont de premier-lancement.cjs) : répond si `localStorage.banc_ext` le dit.
const PONT = ([email, uid, version]) => {
  const etat = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  window.__bancExt = (e) => { try { localStorage.setItem('banc_ext', e); } catch (_) {} post({ __vmr: 'ready', version }); };
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (ev.source !== window || !d || typeof d !== 'object' || !etat()) return;
    const connecte = etat() === 'connectee';
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte, expiree: false, email: connecte ? email : '', user_id: connecte ? uid : '', cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte, email: connecte ? email : '', user_id: connecte ? uid : '' }, vinted: null, cmds: {} } });
  });
};

async function ouvrir(nav, { W, base, sombre = false, avecSession = true, ext = 'connectee', ancien = false }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 945 } }), userAgent: tel ? UA_IPHONE : UA_CHROME, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], horsMachine: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGINE) && !/^(data|blob):/.test(u)) journal.horsMachine.push(r.method() + ' ' + u.slice(0, 120)); });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/supabase\.co|\/api\//.test(u)) return r.fallback(); return r.fulfill({ status: 204, body: '' }); });
  await pg.addInitScript(([s, sombre, avecSession, ext]) => {
    try {
      if (window.top !== window) return;
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.clear();
        if (avecSession) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); }
        localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        if (ext) localStorage.setItem('banc_ext', ext);
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [session(ancien), sombre, avecSession, ext]);
  await pg.addInitScript(PONT, [EMAIL, UID, VERSION_EXT]);
  await brancherBase(pg, base);
  return { ctx, pg, journal, tel };
}

// Ce que la personne voit : pleins visibles, débordement, cibles, textes (la mesure de premier-lancement.cjs).
const MESURE = (pg, sel = '[data-parcours-nouveau]') => pg.evaluate((sel) => {
  const R = document.querySelector(sel);
  if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const pleins = [...R.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const deborde = document.documentElement.scrollWidth > innerWidth + 1 || [...R.querySelectorAll('button, a, h1, p, li, span')].filter(vis).filter((e) => !e.closest('[data-forfait-piste]')).some((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; });
  const petits = [...R.querySelectorAll('button, a[href], [role="switch"]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label') || '?', Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => Math.min(w, h) < 43.5);
  const txt = R.innerText;
  return { pleins, deborde, petits, cles: /\b(dm|pn|pres|pl|pps)\.[a-z][a-zA-Z.]+/.test(txt) || /undefined|NaN|\[object/.test(txt), texte: txt.slice(0, 240) };
}, sel);
const etape = (pg) => pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null);
// (24 déc., accueil-installation) Sur un appareil tactile, « VRM sur ton écran d'accueil » (une page, jamais comptée) vient avant
// « Tout est prêt », une fois : on la traverse par son plein (banc accueil-installation.cjs la juge).
const versPret = async (pg) => { const e = await etape(pg); if (e === 'ecran') { await pg.click('[data-pn-plein]').catch(() => {}); return 'ecran'; } return e; };
const attendre = async (pg, fn, ms = 20000, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await pg.waitForTimeout(pas); } return false; };
async function juger(pg, etq, nom, tel) {
  await pg.waitForTimeout(450);
  const me = await MESURE(pg);
  dit(me && me.pleins === 1, `${etq} ${nom} : un plein, un seul`, me && me.pleins);
  dit(me && !me.deborde, `${etq} ${nom} : rien ne déborde`);
  if (tel) dit(me && me.petits.length === 0, `${etq} ${nom} : chaque cible fait 44 px`, me && JSON.stringify(me.petits));
  dit(me && !me.cles, `${etq} ${nom} : aucune clé de traduction, aucun « undefined »`, me && me.texte);
}
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
const tagT = (W, sombre) => `${W}${sombre ? '-sombre' : ''}`;

// Un chiffre utile est-il visible ? (le premier résultat, ou — sur l'arbre d'avant — les compteurs « annonces lues »)
const CHIFFRE_VU = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.top < innerHeight; };
  const prr = [...document.querySelectorAll('[data-prr-chiffre][data-prr-etat="lu"]')].filter(vis).length;
  const cpt = [...document.querySelectorAll('[data-pl-n]')].filter((e) => vis(e) && e.getAttribute('data-valeur') !== '').length;
  return prr ? 'resultat' : cpt ? 'compteurs' : '';
});

// ════════════════════════════════════════════════════════════════════════════
// C · LA CARTOGRAPHIE : du site public au premier chiffre
async function partieCarte(nav, W, sombre) {
  const etq = `[C ${W}${sombre ? ' sombre' : ''}]`;
  const tel = W < 600;
  const parcours = [];   // { ecran, question }
  // 1-2. Le site public et l'inscription (sans session).
  {
    const b = nouvelleBase();
    const { ctx, pg } = await ouvrir(nav, { W, base: b, sombre, avecSession: false, ext: '' });
    await pg.goto(ORIGINE + '/', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-cta="inscription"], [data-cta-nav="inscription"]', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(800);
    await shot(pg, `c-${tagT(W, sombre)}-1-site`);
    parcours.push({ ecran: 'site public', question: '' });
    await pg.goto(ORIGINE + '/?inscription', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('input[type="email"], input[type="password"]', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(800);
    const champs = await pg.evaluate(() => [...document.querySelectorAll('input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.type !== 'hidden'; }).map((e) => e.type || 'text'));
    await shot(pg, `c-${tagT(W, sombre)}-2-inscription`);
    parcours.push({ ecran: 'inscription', question: `champs : ${champs.join(', ') || '?'}` });
    await ctx.close();
  }
  // 3… Le compte NEUF (session, aucun compte, aucun parcours) : la bienvenue du robot, puis Bien démarrer.
  const base = nouvelleBase();
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const robot = await pg.waitForSelector('[data-pps-accueil], [data-parcours-nouveau]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(robot, `${etq} un compte neuf : Bien démarrer s'ouvre seul`);
  if (!robot) { await shot(pg, `c-${tagT(W, sombre)}-RATE`); await ctx.close(); return; }
  let n = 3;
  if (await pg.$('[data-pps-accueil]')) { await pg.waitForTimeout(600); await shot(pg, `c-${tagT(W, sombre)}-${n++}-bienvenue`); parcours.push({ ecran: 'bienvenue du robot', question: '' }); await pg.click('[data-pps-choisir]'); }
  let offreAvant = false, premier = '', pages = 0;
  const vues = new Set();
  while (pages++ < 12) {
    await pg.waitForSelector('[data-parcours-nouveau]', { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(700);
    const e = await etape(pg);
    if (!e) break;
    const chiffre = await CHIFFRE_VU(pg);
    if (!vues.has(e)) {
      vues.add(e);
      await shot(pg, `c-${tagT(W, sombre)}-${n++}-${e}`);
      parcours.push({ ecran: e, question: e === 'plateformes' ? 'Tu vends où ?' : e === 'offre' ? 'Choisis ton offre (paiement)' : '' });
      if (e === 'offre' && !premier) offreAvant = true;
    }
    if (chiffre === 'resultat') { premier = 'resultat'; break; }
    if (e === 'comptes') {
      // Il ouvre Vinted : son compte est capté, la première lecture arrive (3 annonces).
      if (!base.comptes.length) { base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_neuve', owner: UID, created_at: new Date().toISOString() }); base.lignes.push(...inventer(3).lignes); }
      const ok = await attendre(pg, async () => (await CHIFFRE_VU(pg)) || (await etape(pg)) !== 'comptes', 30000, 500);
      if (!ok) break;
      const c2 = await CHIFFRE_VU(pg);
      if (c2 === 'compteurs' && !premier) { premier = 'compteurs'; await shot(pg, `c-${tagT(W, sombre)}-${n++}-comptes-compteurs`); }
      // Le premier résultat s'ouvre seul (ici) ; sur l'arbre d'avant, les compteurs sont le premier chiffre.
      const vers = await attendre(pg, async () => (await etape(pg)) === 'resultat', 6000, 300);
      if (vers) continue;
      break;
    }
    if (e === 'pret') break;
    // Le plein s'il est un bouton (« Continuer », « Continuer en Gratuit ») ; un lien (installer, ouvrir un site) ⇒ « Passer ».
    const lien = await pg.$('[data-pn-plein][href]');
    if (lien && await pg.$('[data-dm-passer]')) await pg.click('[data-dm-passer]'); else await pg.click('[data-pn-plein]');
    await attendre(pg, async () => (await etape(pg)) !== e, 8000, 250);
  }
  const avant = parcours.findIndex((p) => p.ecran === 'resultat' || p.ecran === 'comptes');
  const ecransAvant = avant < 0 ? parcours.length : avant;
  const questions = parcours.slice(0, ecransAvant).filter((p) => p.question).map((p) => p.question);
  rapports.push(`${etq} ${parcours.map((p) => p.ecran).join(' → ')} | premier chiffre : ${premier || 'aucun'} | écrans avant : ${ecransAvant} | questions avant : ${questions.length} (${questions.join(' ; ')}) | offre avant le chiffre : ${offreAvant ? 'OUI' : 'non'}`);
  dit(!offreAvant, `${etq} aucune demande d'offre avant le premier chiffre`, parcours.map((p) => p.ecran).join(' → '));
  dit(premier === 'resultat', `${etq} le premier chiffre est « Ton premier résultat » (en ligne, vendu, dorment, favoris, attente)`, premier);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
// R · LE PREMIER RÉSULTAT avec N annonces
const fr = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/\u202f|\u00a0/g, ' ');
async function partieResultat(nav, W, sombre, N, ferme = false) {
  const etq = `[R ${W}${sombre ? ' sombre' : ''} · ${N} annonces]`;
  const tel = W < 600;
  const base = nouvelleBase();
  // (1er janv. 2027) « Vendu » et « En attente » sont des SOMMES : au Gratuit un cadenas, aux offres qui ont les calculs le vrai montant. Les montants sont
  // jugés en Pro (0 et 200 annonces, et « — » à 3) ; le Gratuit l'est à part, `ferme` (200 annonces).
  if (!ferme) base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'pro', actif: true, statut: 'active', acces: true, droits: { compta: true } } };
  const sansPM = N === 3;   // à 3 annonces : AUCUN porte-monnaie lu ⇒ « — »
  const inv = inventer(N, { porteMonnaie: !sansPM });
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'comptes', vues: ['plateformes', 'extension', 'comptes'] }, vrm_plateformes_affichees: { sites: ['vinted'], at: new Date().toISOString() } } });
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="comptes"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} reprise à SES comptes`);
  if (!ouvert) { await shot(pg, `r-${tagT(W, sombre)}-${N}-RATE`); await ctx.close(); return; }
  dit(await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang') === '3/4', `${etq} « Étape 3 sur 4 » (l'offre est la 4e, après)`, await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang'));
  const abo0 = base.abonnementLu;
  // Il ouvre Vinted : le compte est capté, puis la lecture arrive.
  base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_neuve', owner: UID, created_at: new Date().toISOString() });
  await pg.waitForTimeout(1500);
  base.lignes.push(...inv.lignes);
  const seul = await attendre(pg, async () => (await etape(pg)) === 'resultat', 30000, 400);
  dit(seul, `${etq} la lecture aboutit ⇒ « Ton premier résultat » s'ouvre seul`, await etape(pg));
  if (!seul) { await shot(pg, `r-${tagT(W, sombre)}-${N}-RATE2`); await ctx.close(); return; }
  await attendre(pg, async () => (await pg.$$('[data-prr-chiffre][data-prr-etat="lecture"]')).length === 0 && (await pg.$$('[data-prr-chiffre]')).length === 5, 20000, 300);
  await pg.waitForTimeout(500);
  const ch = await pg.$$eval('[data-prr-chiffre]', (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-prr-chiffre'), { etat: x.getAttribute('data-prr-etat'), v: x.getAttribute('data-valeur'), txt: x.innerText.replace(/\s+/g, ' ').trim() }])));
  if (ferme) {
    for (const k of ['vendu', 'attente']) dit(ch[k] && ch[k].etat === 'ferme' && !/\d/.test(ch[k].txt) && !/\d/.test(ch[k].v || ''), `${etq} GRATUIT : « ${k} » sous cadenas, aucun chiffre`, JSON.stringify(ch[k]));
    await shot(pg, `r-${tagT(W, sombre)}-gratuit`); await ctx.close(); return;
  }
  const a = inv.attendu;
  const num = (k) => ch[k] && ch[k].etat === 'lu' ? Number(ch[k].v) : NaN;
  dit(num('enLigne') === a.enLigne, `${etq} en ligne = ${a.enLigne} (lu)`, JSON.stringify(ch.enLigne));
  dit(num('dorment') === a.dorment, `${etq} dorment depuis plus de 30 jours = ${a.dorment}`, JSON.stringify(ch.dorment));
  dit(num('favoris') === a.favoris, `${etq} mis en favori = ${a.favoris}`, JSON.stringify(ch.favoris));
  dit(Math.abs(num('vendu') - a.vendu) < 0.005, `${etq} vendu ce mois = ${a.vendu} € (annulée et mois dernier écartés)`, JSON.stringify(ch.vendu));
  if (a.attente == null) dit(ch.attente && ch.attente.etat === 'passu' && /—/.test(ch.attente.txt) && !/0,00/.test(ch.attente.txt), `${etq} aucun porte-monnaie lu ⇒ « — », jamais 0 €`, JSON.stringify(ch.attente));
  else dit(Math.abs(num('attente') - a.attente) < 0.005 && /77,50/.test(ch.attente.txt), `${etq} argent en attente = 77,50 € (l'escrow, pas le disponible)`, JSON.stringify(ch.attente));
  dit(Object.values(ch).every((c) => c.etat !== 'lu' || /\d/.test(c.txt)) && !Object.values(ch).some((c) => /NaN|undefined/.test(c.txt)), `${etq} chaque chiffre lu s'écrit en chiffres, aucun « NaN »`);
  // « VRM peut s'en occuper » : SES nombres, le quota de Gratuit.
  const acts = await pg.$$eval('[data-prr-action]', (l) => l.map((x) => ({ cle: x.getAttribute('data-prr-action'), n: x.getAttribute('data-n'), txt: x.innerText.replace(/\s+/g, ' ') })));
  if (a.dorment > 0) { const r = acts.find((x) => x.cle === 'republier'); dit(!!r && Number(r.n) === a.dorment && r.txt.includes(fr(a.dorment)) && (a.dorment > 5 ? /Gratuit : 5 par mois/.test(r.txt) : /compris dans Gratuit/.test(r.txt)), `${etq} « ${a.dorment} articles dorment : VRM peut les republier » + ce que fait Gratuit`, JSON.stringify(r)); }
  if (a.favoris > 0) { const r = acts.find((x) => x.cle === 'favoris'); dit(!!r && Number(r.n) === a.favoris && (a.favoris > 10 ? /Gratuit : 10 messages par mois/.test(r.txt) && /sans limite/.test(r.txt) : /compris dans Gratuit/.test(r.txt)), `${etq} « ${a.favoris} articles ont des favoris » + Gratuit / Extension`, JSON.stringify(r)); }
  if (!a.dorment && !a.favoris) dit(acts.length === 1 && acts[0].cle === 'rien', `${etq} rien à faire ⇒ une ligne calme, aucune promesse chiffrée`, JSON.stringify(acts));
  const page = await pg.evaluate(() => document.querySelector('[data-parcours-nouveau] .dm-corps').innerText);
  dit(!/\d+[,.]\d{2}\s?€\s?\/\s?mois|par mois\s*€|10,00 €|20,00 €|S’abonner|Abonne-toi|data-tuile/.test(page) && (await pg.$$('[data-pn-etape="resultat"] [data-tuile], [data-pn-etape="resultat"] [data-offres-vitrine]')).length === 0, `${etq} aucune offre ni prix sur la page du résultat`);
  // Le titre est CELUI du premier résultat (une clé posée deux fois s'écrase : on a vu « Retours et litiges par compte »).
  const titreAttendu = (() => { const m = /"pres\.titre":\s*"([^"]+)"/.exec(fs.readFileSync(path.join(RAC, 'src/i18n/langues/fr/premierResultat.js'), 'utf8')); return m ? m[1] : '?'; })();
  const titreVu = await pg.evaluate(() => { const h = document.querySelector('[data-parcours-nouveau] h1, [data-parcours-nouveau] h2'); return h ? h.textContent.trim() : ''; });
  dit(titreVu === titreAttendu, `${etq} le titre est « ${titreAttendu} »`, titreVu);
  const coupe = await pg.$$eval('[data-prr-action]', (l) => l.some((x) => [...x.querySelectorAll('*')].some((e) => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis')));
  dit(!coupe, `${etq} aucune ligne « VRM peut s'en occuper » coupée par « … »`);
  dit(await pg.getAttribute('[data-pn-plein]', 'data-prr-suite') === 'offre', `${etq} le plein « Continuer » mène à l'offre — APRÈS le résultat`);
  await juger(pg, etq, 'premier résultat', tel);
  await shot(pg, `r-${tagT(W, sombre)}-${N}-resultat`);
  if (tel) { await pg.evaluate(() => { const c = document.querySelector('.dm-corps'); if (c) c.scrollTop = c.scrollHeight; }); await pg.waitForTimeout(300); await shot(pg, `r-${tagT(W, sombre)}-${N}-resultat-bas`); }
  await pg.click('[data-pn-plein]');
  dit(await attendre(pg, async () => (await etape(pg)) === 'offre', 8000), `${etq} « Continuer » ⇒ « Choisis ton offre »`);
  dit(await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang') === '4/4', `${etq} l'offre est « Étape 4 sur 4 »`);
  dit(base.abonnementLu >= abo0, `${etq} (le serveur des offres est lu à part, rien ne change dans les offres)`);
  await shot(pg, `r-${tagT(W, sombre)}-${N}-offre-apres`);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
// A · AVANT LA LECTURE : « Passer » ne mène jamais à l'offre
async function partieAvant(nav, W, sombre) {
  const etq = `[A ${W}${sombre ? ' sombre' : ''}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'comptes', vues: ['plateformes', 'extension', 'comptes'] }, vrm_plateformes_affichees: { sites: ['vinted'], at: new Date().toISOString() } } });
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="comptes"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} reprise à SES comptes, rien de lu`);
  if (!ouvert) { await ctx.close(); return; }
  await pg.waitForTimeout(800);
  await pg.click('[data-dm-passer]');
  dit(await attendre(pg, async () => (await etape(pg)) === 'resultat', 8000), `${etq} « Passer » ⇒ le premier résultat, qui attend (jamais l'offre)`, await etape(pg));
  dit(!!(await pg.$('[data-prr-attend="attend"]')) && (await pg.$$('[data-prr-chiffre]')).length === 0, `${etq} rien de lu ⇒ « J'attends ta première lecture », aucun chiffre`);
  await juger(pg, etq, 'résultat en attente', tel);
  await shot(pg, `a-${tagT(W, sombre)}-attend`);
  dit(['pret', 'ecran'].includes(await pg.getAttribute('[data-pn-plein]', 'data-prr-suite')), `${etq} « Continuer » ⇒ « Tout est prêt » (ou d'abord l'écran d'accueil, non compté ; l'offre reste au sommaire)`);
  await pg.click('[data-pn-plein]');
  dit(await attendre(pg, async () => (await versPret(pg)) === 'pret', 8000), `${etq} « Tout est prêt », sans offre poussée`, await etape(pg));
  // Le sommaire : « Reprendre » ne mène pas à l'offre non plus.
  await pg.click('[data-dm-retour]').catch(() => {});
  await pg.waitForTimeout(500);
  const avantClic = await etape(pg);
  if (avantClic === 'sommaire') { await pg.click('[data-pn-plein]'); await pg.waitForTimeout(600); dit((await etape(pg)) !== 'offre', `${etq} « Reprendre » au sommaire n'ouvre pas l'offre avant le résultat`, await etape(pg)); await shot(pg, `a-${tagT(W, sombre)}-reprendre`); }
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
// K · UN COMPTE QUI N'EST PLUS « PREMIER JOUR » : ses chiffres d'abord, « Ma configuration » proposée, jamais ouverte seule
async function partieConfig(nav, W, sombre) {
  const etq = `[K ${W}${sombre ? ' sombre' : ''}]`;
  const base = nouvelleBase();
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'pro', actif: true, statut: 'active' } };
  base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_installee', owner: UID, created_at: new Date(Date.now() - 40 * JOUR).toISOString() });
  base.lignes.push(...inventer(30).lignes);
  base.lignes.push({ id: 'main', data: { vrm_bienvenue_vue: { at: new Date(Date.now() - 30 * JOUR).toISOString() }, vrm_visite_vue: { at: new Date(Date.now() - 30 * JOUR).toISOString() } } });
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: true });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const prop = await pg.waitForSelector('[data-reprendre-configuration] [data-configuration-ouvrir]', { timeout: 40000 }).then(() => true).catch(() => false);
  await pg.waitForTimeout(3000);
  dit(!(await pg.$('[data-configuration]')) && !(await pg.$('[data-parcours-nouveau]')), `${etq} rien ne s'ouvre seul par-dessus Aujourd'hui (ni « Ma configuration », ni Bien démarrer)`);
  if (!prop && process.env.DEBUG) { await pg.evaluate(() => window.scrollTo(0, 99999)); await pg.waitForTimeout(500); await shot(pg, `k-${tagT(W, sombre)}-DEBUG-bas`); console.log(await pg.evaluate(() => JSON.stringify({ tb: [...document.querySelectorAll('[data-tb]')].map((e) => e.getAttribute('data-tb')), parrain: document.querySelectorAll('[data-parrainage], [data-carte-parrainage]').length, cles: Object.keys(localStorage).filter((k) => /plateforme|configuration/.test(k)).map((k) => k + '=' + String(localStorage.getItem(k)).slice(0, 80)) }))); }
  dit(prop, `${etq} « Ma configuration » est proposée dans Aujourd'hui`);
  const pos = await pg.evaluate(() => { const r = document.querySelector('[data-reprendre-configuration]'); const b = r && r.getBoundingClientRect(); const plein = r && r.querySelector('[data-n-variante="plein"]'); const vis = (e) => { const q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1; }; const pleins = [...document.querySelectorAll('main [data-n-variante="plein"], .vrm-main [data-n-variante="plein"]')].filter(vis).length; return { haut: b ? Math.round(b.top + scrollY) : -1, plein: !!plein, pleins }; });
  dit(pos.haut > 0 && !pos.plein, `${etq} une rangée calme, sans bouton plein`, JSON.stringify(pos));
  await pg.evaluate(() => { const r = document.querySelector('[data-reprendre-configuration]'); if (r) r.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(400);
  await shot(pg, `k-${tagT(W, sombre)}-proposee`);
  await pg.click('[data-reprendre-configuration] [data-configuration-ouvrir]').catch(() => {});
  dit(await pg.waitForSelector('[data-configuration]', { timeout: 10000 }).then(() => true).catch(() => false), `${etq} un toucher l'ouvre`);
  await shot(pg, `k-${tagT(W, sombre)}-ouverte`);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}


// ════════════════════════════════════════════════════════════════════════════
// E · eBAY (24 déc., proposition 51) : le MÊME moment pour un vendeur qui n'a QUE eBay, et les deux sites regroupés par
// article. La VRAIE forme des lignes eBay rangées : `ebay_comptes.comptes`, `ebay_listings.items` (tels qu'`extraireItem`,
// api/ebay.js, les écrit : qty / vendus en TEXTE, sku `VRM-{n°}`, fin ISO), `ebay_orders.orders` (API Fulfillment),
// `ebay_offres.items[itemId]` (la lecture de `lectureRegleDe` : `lu`, `offresFaites`), `import_ebay_annonces` (`fini`).
const isoJ = (j) => new Date(MAINTENANT + j * JOUR).toISOString();
const itemEbay = (id, o = {}) => ({ itemId: String(id), title: `Article eBay ${id} — taille 42`, price: '79.00', currency: 'EUR', qty: '1', vendus: '0', vues: '4', observateurs: 2, sku: '', photo: 'https://i.ebayimg.com/images/g/x/s-l140.jpg', depuis: isoJ(-12), fin: isoJ(18), url: '', ...o });
const cmdEbay = (id, o = {}) => ({ orderId: `12-0000${id}-0000${id}`, creationDate: isoJ(-1), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  lineItems: [{ title: 'Article vendu', sku: '', legacyItemId: '3300' + id, lineItemFulfillmentInstructions: { shipByDate: isoJ(2) } }], fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }], ...o });
function inventerEbay({ avecVinted = false } = {}) {
  const items = avecVinted
    ? [itemEbay(7001, { sku: 'VRM-3' }), itemEbay(7002), itemEbay(7003, { sku: 'VRM-12' }), itemEbay(7004), itemEbay(7005, { fin: isoJ(-3) }), itemEbay(7006, { qty: '1', vendus: '1' })]
    : [itemEbay(7001, { sku: 'VRM-3' }), itemEbay(7002, { sku: 'VRM-4' }), itemEbay(7003), itemEbay(7004), itemEbay(7005, { fin: isoJ(-3) }), itemEbay(7006, { qty: '1', vendus: '1' })];
  const lect = (n) => ({ lu: true, offresActives: true, accepte: null, refuse: null, devise: 'EUR', prix: 79, offresFaites: n, lueA: MAINTENANT - 3600e3, par: 'sync' });
  const offres = { 7001: lect(1), 7002: lect(3), 7003: { lu: false, raison: 'budget', lueA: MAINTENANT - 3600e3, par: 'sync' } };
  const orders = [cmdEbay(1), cmdEbay(2), cmdEbay(3, { orderFulfillmentStatus: 'FULFILLED' }), cmdEbay(4, { cancelStatus: { cancelState: 'CANCELED' } })];
  const cap = new Date(MAINTENANT - 120e3).toISOString();
  const enLigne = items.filter((x) => !(Date.parse(x.fin) < MAINTENANT) && !(Number(x.vendus) > 0 && Number(x.qty) - Number(x.vendus) <= 0));
  return {
    registre: { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: '', pseudo: 'boutique_ebay', ajouteLe: MAINTENANT - 864e5 }] } },
    importEnCours: { id: 'import_ebay_annonces', data: { v: 1, type: 'import-annonces', plateforme: 'ebay', fini: false, page: 2, lues: 200, total: null, items: [] } },
    lignes: [
      { id: 'ebay_listings', data: { items, ack: 'Success', status: 200, complet: true, capturedAt: cap } },
      { id: 'ebay_orders', data: { orders, capturedAt: cap } },
      { id: 'ebay_offres', data: { items: offres, capturedAt: MAINTENANT - 3600e3 } },
    ],
    importFini: { id: 'import_ebay_annonces', data: { v: 1, type: 'import-annonces', plateforme: 'ebay', fini: true, complet: true, page: 1, lues: items.length, total: items.length, items: [], fin: MAINTENANT - 60e3 } },
    // Les attendus, calculés ICI (jamais par l'app) : en ligne, à poster (payée, pas partie, pas annulée, SHIP_TO), offres lues.
    attendu: { enLigne: enLigne.length, aExpedier: 2, offres: 4, offresAuMoins: true, ids: enLigne.map((x) => x.itemId), skuNum: enLigne.filter((x) => /^VRM-\d+$/.test(x.sku)).map((x) => x.itemId) },
  };
}
const poser = (base, ligne) => { const i = base.lignes.findIndex((x) => x.id === ligne.id); if (i >= 0) base.lignes[i] = ligne; else base.lignes.push(ligne); };
const lireTuiles = (pg, site) => pg.$$eval(`[data-prr-chiffre][data-prr-site="${site}"]`, (l) => Object.fromEntries(l.map((x) => [x.getAttribute('data-prr-chiffre'), { etat: x.getAttribute('data-prr-etat'), v: x.getAttribute('data-valeur'), sur: x.getAttribute('data-sur'), am: x.getAttribute('data-au-moins'), txt: x.innerText.replace(/\s+/g, ' ').trim() }])));
async function partieEbayAttente(nav, W, sombre) {
  const etq = `[E ${W}${sombre ? ' sombre' : ''} · eBay seul, import en cours]`;
  const base = nouvelleBase();
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] } };
  const eb = inventerEbay();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'comptes', vues: ['plateformes', 'comptes'] }, vrm_plateformes_affichees: { sites: ['ebay'], at: new Date().toISOString() } } }, eb.registre, eb.importEnCours);
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ext: '' });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="comptes"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} reprise à SES comptes`);
  if (!ouvert) { await ctx.close(); return; }
  await pg.waitForTimeout(800);
  if (await pg.$('[data-dm-passer]')) await pg.click('[data-dm-passer]'); else await pg.click('[data-pn-plein]');
  dit(await attendre(pg, async () => (await etape(pg)) === 'resultat', 8000), `${etq} « Passer » ⇒ le premier résultat, qui attend`, await etape(pg));
  dit(!!(await pg.$('[data-prr-attend="attend"]')) && (await pg.$$('[data-prr-chiffre]')).length === 0, `${etq} import en cours ⇒ « J'attends… », aucun chiffre`);
  const sous = await pg.evaluate(() => (document.querySelector('[data-prr-attend]') || {}).innerText || '');
  dit(/eBay/.test(sous) && !/vinted/i.test(sous), `${etq} l'attente parle d'eBay, jamais de Vinted`, sous);
  // (24 déc., accueil-installation) Sur un appareil tactile, « VRM sur ton écran d'accueil » vient une fois avant « Tout est prêt ».
  const suite = await pg.getAttribute('[data-pn-plein]', 'data-prr-suite');
  dit(suite === (W < 600 ? 'ecran' : 'pret'), `${etq} « Continuer » ⇒ « Tout est prêt » (par l'écran d'accueil au doigt ; jamais l'offre avant le résultat)`, suite);
  await juger(pg, etq, 'résultat en attente (eBay)', W < 600);
  await shot(pg, `e-${tagT(W, sombre)}-seul-attend`);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}
async function partieEbay(nav, W, sombre, mode) {
  const deux = mode === 'deux';
  const etq = `[E ${W}${sombre ? ' sombre' : ''} · ${deux ? 'Vinted + eBay' : 'eBay seul'}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] } };
  const eb = inventerEbay({ avecVinted: deux });
  const sites = deux ? ['vinted', 'ebay'] : ['ebay'];
  const vuesP = deux ? ['plateformes', 'extension', 'comptes'] : ['plateformes', 'comptes'];
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'comptes', vues: vuesP }, vrm_plateformes_affichees: { sites, at: new Date().toISOString() },
    ...(deux ? { vinted_annonce_numeros: { 5000000: { numero: '3', title: 'Article 1' }, 5000001: { numero: '8', title: 'Article 2' }, 5000002: { numero: '9', title: 'Article 3' } }, vrm_ebay_liens: { 7002: { pairId: '5000001', at: new Date().toISOString() } } } : {}) } });
  base.lignes.push(eb.registre);
  if (deux) base.lignes.push(...eb.lignes, eb.importFini); else base.lignes.push(eb.importEnCours);
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ext: deux ? 'connectee' : '' });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="comptes"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} reprise à SES comptes`);
  if (!ouvert) { await shot(pg, `e-${tagT(W, sombre)}-${mode}-RATE`); await ctx.close(); return; }
  if (!deux) {
    // L'import des annonces tourne : RIEN n'est montré (ni « Voir mon premier résultat », ni chiffre).
    await pg.waitForTimeout(6500);
    dit((await etape(pg)) === 'comptes' && !(await pg.$('[data-prr-voir]')) && (await pg.$$('[data-prr-chiffre]')).length === 0, `${etq} import eBay en cours ⇒ rien n'est montré avant la fin`, await etape(pg));
    // L'import finit : la liste est rangée, la page s'ouvre seule.
    for (const l of eb.lignes) poser(base, l);
    poser(base, eb.importFini);
  } else {
    base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_deux', owner: UID, created_at: new Date().toISOString() });
    await pg.waitForTimeout(1500);
    base.lignes.push(...inventer(3).lignes);
  }
  const seul = await attendre(pg, async () => (await etape(pg)) === 'resultat', 35000, 400);
  dit(seul, `${etq} la lecture aboutit ⇒ « Ton premier résultat » s'ouvre seul`, await etape(pg));
  if (!seul) { await shot(pg, `e-${tagT(W, sombre)}-${mode}-RATE2`); await ctx.close(); return; }
  await attendre(pg, async () => (await pg.$$('[data-prr-chiffre][data-prr-etat="lecture"]')).length === 0 && (await pg.$$('[data-prr-chiffre][data-prr-site="ebay"]')).length === 4, 25000, 300);
  await pg.waitForTimeout(600);
  const ch = await lireTuiles(pg, 'ebay');
  const a = eb.attendu;
  const num = (k) => (ch[k] && ch[k].etat === 'lu' ? Number(ch[k].v) : NaN);
  dit(num('enLigne') === a.enLigne, `${etq} eBay en ligne = ${a.enLigne} (terminée et épuisée écartées)`, JSON.stringify(ch.enLigne));
  dit(num('aExpedier') === a.aExpedier, `${etq} à expédier = ${a.aExpedier} (partie et annulée écartées)`, JSON.stringify(ch.aExpedier));
  dit(num('offres') === a.offres && ch.offres.am === '1' && /au moins/.test(ch.offres.txt), `${etq} offres reçues = « au moins ${a.offres} » (une annonce sans lecture d'offres)`, JSON.stringify(ch.offres));
  // Le N° VRM posé : les SKU `VRM-{n°}` ; un vendeur sans Vinted peut en recevoir un de VRM pendant le banc (vrm_ebay_liens, propre).
  const liens = (main(base).vrm_ebay_liens) || {};
  const propres = a.ids.filter((id) => !a.skuNum.includes(id) && liens[id] && liens[id].propre && liens[id].numero).length;
  const nAttendu = deux ? 2 : a.skuNum.length + propres;   // deux sites : VRM-3 (fiche) + le lien posé ; VRM-12 ne désigne aucune fiche
  dit(num('numeros') === nAttendu && Number(ch.numeros.sur) === a.enLigne && ch.numeros.txt.includes(`${nAttendu} sur ${a.enLigne}`), `${etq} N° VRM posé = « ${nAttendu} sur ${a.enLigne} »`, JSON.stringify(ch.numeros) + ' propres=' + propres);
  dit(Object.values(ch).every((c) => c.etat !== 'lu' || /\d/.test(c.txt)) && !Object.values(ch).some((c) => /NaN|undefined/.test(c.txt)), `${etq} chaque chiffre lu s'écrit en chiffres`);
  const nVinted = (await pg.$$('[data-prr-chiffre][data-prr-site="vinted"]')).length;
  dit(deux ? nVinted === 5 : nVinted === 0, `${etq} ${deux ? 'les tuiles Vinted ET eBay' : 'aucune tuile Vinted (il ne vend pas sur Vinted)'}`, nVinted);
  const acts = await pg.$$eval('[data-prr-action]', (l) => l.map((x) => ({ cle: x.getAttribute('data-prr-action'), n: x.getAttribute('data-n'), txt: x.innerText.replace(/\s+/g, ' ') })));
  const ex = acts.find((x) => x.cle === 'ebayExpedier');
  dit(!!ex && Number(ex.n) === a.aExpedier && /2 ventes eBay à expédier/.test(ex.txt), `${etq} « 2 ventes eBay à expédier : VRM les range dans Colis »`, JSON.stringify(acts));
  dit(deux || !acts.some((x) => x.cle === 'republier' || x.cle === 'favoris'), `${etq} eBay seul : aucun geste Vinted proposé`, JSON.stringify(acts));
  if (deux) {
    const art = await pg.$eval('[data-prr-articles]', (e) => ({ v: e.getAttribute('data-prr-articles'), deux: e.querySelector('[data-prr-deux]') && e.querySelector('[data-prr-deux]').getAttribute('data-prr-deux'), n: e.querySelectorAll('[data-prr-article]').length, nums: [...e.querySelectorAll('[data-prr-article]')].map((x) => x.getAttribute('data-prr-article')), txt: e.innerText.replace(/\s+/g, ' ') })).catch(() => null);
    dit(art && art.deux === '2' && art.n === 2 && art.nums.includes('3') && /au moins 2/.test(art.txt), `${etq} « Un article, deux sites » : 2, réunis par le N° 3 et par le lien posé, « au moins » (une annonce sans identité)`, JSON.stringify(art));
    dit(acts.some((x) => x.cle === 'ebayRelier'), `${etq} une annonce eBay sans N° est « à relier » (jamais un 2ᵉ N°)`, JSON.stringify(acts));
  }
  const titre = await pg.evaluate(() => (document.querySelector('[data-parcours-nouveau] .dm-phrase') || {}).textContent || '');
  dit(deux ? /Vinted et ton eBay/.test(titre) : /eBay/.test(titre) && !/Vinted/.test(titre), `${etq} la phrase dit d'où viennent les chiffres`, titre);
  dit(await pg.getAttribute('[data-pn-plein]', 'data-prr-suite') === 'offre', `${etq} le même geste suivant : « Continuer » ⇒ l'offre, après le résultat`);
  await juger(pg, etq, 'premier résultat', tel);
  await shot(pg, `e-${tagT(W, sombre)}-${mode}-resultat`);
  if (tel) { await pg.evaluate(() => { const c = document.querySelector('.dm-corps'); if (c) c.scrollTop = c.scrollHeight; }); await pg.waitForTimeout(300); await shot(pg, `e-${tagT(W, sombre)}-${mode}-resultat-bas`); }
  const ecritEbay = base.ecritures.filter((e) => /ebay_(listings|orders|offres)|import_ebay/.test(e));
  dit(ecritEbay.length === 0, `${etq} le premier résultat n'écrit rien dans les lignes eBay`, ecritEbay.join(' | '));
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist absent : npm run build'); process.exit(2); }
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const t of THEMES) {
      const sombre = t === 'sombre';
      if (PARTIES.includes('C')) await partieCarte(nav, W, sombre);
      if (PARTIES.includes('R')) { for (const N of TAILLES) await partieResultat(nav, W, sombre, N); await partieResultat(nav, W, sombre, 200, true); }
      if (PARTIES.includes('A')) await partieAvant(nav, W, sombre);
      if (PARTIES.includes('K')) await partieConfig(nav, W, sombre);
      if (PARTIES.includes('E')) { await partieEbayAttente(nav, W, sombre); await partieEbay(nav, W, sombre, 'seul'); await partieEbay(nav, W, sombre, 'deux'); }
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close(); srv.close();
  console.log('\n── Le parcours mesuré ──\n' + rapports.join('\n'));
  console.log(`\n${nOk} OK, ${ko} KO${ko ? '\n  ' + defauts.join('\n  ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
