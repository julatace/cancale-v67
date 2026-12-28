// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « LE PARCOURS CLIENT, D'UNE TRAITE » (28 déc. 2026, v18-demarrage — Julien : « jouer le parcours complet, de
//  l'inscription à la première annonce, dans un vrai navigateur » ; et l'onglet Administration → « Parcours client »).
//
//  UN inconnu, UNE session continue, sur une base et un serveur d'authentification INVENTÉS (aucune donnée réelle, aucune
//  requête hors de la machine), à 390 tactile (iPhone) ET 1512, clair ET sombre :
//    vitrine → « Essayer » → l'inscription (formulaire rempli, envoyé) → « Plus qu'une étape » → le CODE de l'e-mail tapé
//    → l'app s'ouvre (session du code) → la bienvenue du robot → « Bien démarrer » : chaque page jusqu'à « Tout est prêt »
//    → « Ouvrir VRM » → Aujourd'hui → le « + » → « Préparer une annonce » → une photo → la fiche de SA première annonce.
//  À CHAQUE étape : l'écran attendu est là (un geste qui ne fait rien = un bouton mort, rouge), rien ne déborde, aucune clé
//  de traduction ni « undefined », cibles 44 px au doigt (390), aucune erreur de page ; une capture par étape (`SHOTS`).
//  P1 les étapes vues sont, dans l'ordre, celles de src/admin/parcoursClient/etapes.js (l'onglet de Julien) ;
//  P2 chaque étape que l'onglet dit « OK » est vue OK ici (l'onglet ne promet rien que ce banc n'ait vu) ;
//  A  l'onglet « Parcours client » : le propriétaire le voit, une ligne par étape, « Voir » ouvre le vrai écran (cadre bac à
//     sable, aucune écriture ne part) ; un vendeur ordinaire n'a NI la section NI son contenu.
//  `VUES=390-sombre,390-clair,1512-clair,1512-sombre` · `PARTIES=P,A` · `SHOTS=dossier` · `BANC_DIST=`.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 15000));
// `BANC_ORIGINE=http://localhost:5199` : un serveur de développement (vite) à la place de dist/ — pour regarder, jamais pour juger une livraison.
const ORIGINE = process.env.BANC_ORIGINE || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390-sombre,390-clair,1512-clair,1512-sombre');
const PARTIES = liste('PARTIES', 'P,A');
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RAC, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// La liste de l'onglet, LUE dans sa source (jamais recopiée ici).
const SRC_ETAPES = fs.readFileSync(path.join(RAC, 'src', 'admin', 'parcoursClient', 'etapes.js'), 'utf8');
const ETAPES_ONGLET = [...SRC_ETAPES.matchAll(/^\s+\{ id: '([a-z0-9-]+)',([^\n]*)etat: '([a-z]+)'/gm)].map((m) => ({ id: m[1], tel: /\btel: true\b/.test(m[2]), ordi: /\bordi: true\b/.test(m[2]), voir: ((/\bvoir: '([^']+)'/.exec(m[2]) || [])[1]) || '', etat: m[3] }));

let ko = 0, nOk = 0;
const dit = (bon, quoi, det) => { if (bon) nOk++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 400) : ''}`); };

const UID = '0e0e0e0e-6666-4000-8000-00000000c11e';
const EMAIL = 'nouveau.client@exemple.invalid';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 86400 })}.banc`;
const utilisateur = () => ({ id: UID, aud: 'authenticated', role: 'authenticated', email: EMAIL, email_confirmed_at: new Date().toISOString(), created_at: new Date(Date.now() - 90000).toISOString(), user_metadata: {}, identities: [{ id: UID }] });
const sessionGoTrue = () => ({ access_token: jeton(UID), token_type: 'bearer', refresh_token: 'r-banc', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: utilisateur() });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.zip': 'application/zip', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── La base (PostgREST inventé, la forme de nouveau-vendeur-parcours.cjs) ──
const proj = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], al = m[1] || src.split(/->>|->/).pop();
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
    const m = /^(eq|like|gte|in)\.(.*)$/.exec(v); if (!m) continue;
    const lire = (x) => { if (!k.startsWith('data')) return x[k]; let o = x.data; for (const s of k.replace(/^data(->>|->)/, '').split(/->>|->/)) o = o == null ? null : o[s]; return o == null ? null : String(o); };
    r = r.filter((x) => { const a = lire(x); if (m[1] === 'eq') return String(a) === m[2]; if (m[1] === 'like') return comme(m[2]).test(String(a)); if (m[1] === 'gte') return String(a) >= decodeURIComponent(m[2]); if (m[1] === 'in') return m[2].replace(/^\(|\)$/g, '').split(',').includes(String(a)); return true; });
  }
  return r;
}
const nouvelleBase = () => ({ lignes: [], comptes: [], ecritures: 0, auth: [], proprio: false });
const main = (base) => (base.lignes.find((l) => l.id === 'main') || {}).data || {};
async function brancher(pg, base) {
  await pg.route('**/auth/v1/**', (route) => {
    const req = route.request(), u = new URL(req.url());
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    base.auth.push(req.method() + ' ' + u.pathname.replace(/.*\/auth\/v1/, '') + (u.search ? u.search.slice(0, 40) : ''));
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: {}, created_at: new Date().toISOString() });
    if (/\/resend$/.test(u.pathname)) return j(200, {});
    if (/\/verify$/.test(u.pathname)) {
      let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (_) {}
      if (String(b.token || '') !== '12345678' && !b.token_hash) return j(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      return j(200, sessionGoTrue());
    }
    if (/\/user$/.test(u.pathname)) return j(200, utilisateur());
    if (/\/token$/.test(u.pathname)) return j(200, sessionGoTrue());
    if (/\/logout$/.test(u.pathname)) return j(204, {});
    return j(200, {});
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = new URL(req.url());
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rpc\//.test(u.pathname)) return json(null);
    if (/vinted_accounts/.test(u.pathname)) return json(m === 'GET' ? base.comptes : []);
    if (!/app_data/.test(u.pathname)) return json([]);
    if (m !== 'GET') {
      base.ecritures++;
      try { const fr = req.frame(); (base.ecrites = base.ecrites || []).push({ cadre: /apercu-nouveau/.test(fr.url()), ou: fr.url().slice(0, 80), quoi: m + ' ' + decodeURIComponent(u.search).slice(0, 120), t: Date.now(), corps: (() => { try { const b = JSON.parse(req.postData() || 'null'); const r = Array.isArray(b) ? b : [b]; return r.map((x) => x && x.id + ':' + Object.keys((x && x.data) || {}).slice(0, 12).join(',')).join(' | '); } catch (_) { return ''; } })() }); } catch (_) {}
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eq = /(?:^|&)id=eq\.([^&]*)/.exec(decodeURIComponent(u.search.slice(1)));
        if (m === 'PATCH' && eq && b && b.data) rows.push({ id: eq[1], data: b.data });
        for (const r of rows) { if (!r || !r.id) continue; const i = base.lignes.findIndex((x) => x.id === r.id); const data = r.id === 'main' && i >= 0 ? { ...base.lignes[i].data, ...r.data } : r.data; if (i >= 0) base.lignes[i] = { id: r.id, data }; else base.lignes.push({ id: r.id, data }); }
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
    if (mode === 'abonnement') return j(200, { ok: true, proprietaire: base.proprio, acces: true, etat: 'essai', jours: 7 });
    if (mode === 'proprietaire') return j(200, { ok: true, proprietaire: base.proprio });
    if (mode === 'confidentialite') return j(200, { ok: true, uid: UID });
    // La forme réelle de api/email-rattacher.js `preuves` pour un vendeur neuf sur la base cloisonnée : aucune adresse encore.
    if (mode === 'preuves') return j(200, { ok: true, cloisonnee: true, installation: false, adresses: {}, collecteur: null, plafondJour: 200 });
    return j(200, {});
  });
}
// L'extension simulée : un pont qui répond, branché à CE compte (la forme de nouveau-vendeur-parcours.cjs).
const PONT = ([email, uid, version]) => {
  const etat = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (ev.source !== window || !d || typeof d !== 'object' || !etat()) return;
    const connecte = etat() === 'connectee';
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte, expiree: false, email: connecte ? email : '', user_id: connecte ? uid : '', cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte, email: connecte ? email : '', user_id: connecte ? uid : '' }, vinted: null, cmds: {} } });
  });
};

async function ouvrir(nav, { W, sombre, base, connecte = false, ext = 'connectee', neuf = true }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 945 } }), userAgent: tel ? UA_IPHONE : UA_CHROME, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(); pg.setDefaultTimeout(20000); await require('./_case-majeur.cjs').cocherMajeur(pg);
  const journal = { erreurs: [], horsMachine: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGINE) && !/^(data|blob):/.test(u)) journal.horsMachine.push(r.method() + ' ' + u.slice(0, 120)); });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/supabase\.co|\/api\//.test(u)) return r.fallback(); return r.fulfill({ status: 204, body: '' }); });
  await pg.addInitScript(([s, sombre, connecte, ext, neuf]) => {
    try {
      if (window.top !== window) return;
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.clear();
        if (connecte) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('schema_cloisonne', '1'); }
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        if (ext) localStorage.setItem('banc_ext', ext);
        // Le parcours d'un VRAI nouveau : la bienvenue du robot et la visite ne sont pas marquées vues par la porte des bancs.
        if (neuf) { localStorage.setItem('vrm_banc_bienvenue', '1'); localStorage.setItem('vrm_banc_visite', '1'); }
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [{ access_token: jeton(UID), refresh_token: 'r', totp: [], expires_at: Date.now() + 864e5, user: { id: UID, email: EMAIL, totp: [], created_at: new Date(Date.now() - 90000).toISOString() } }, sombre, connecte, ext, neuf]);
  // À CHAQUE chargement (l'app vide l'appareil à la connexion d'un autre vendeur, drapeaux compris) : ce banc juge la bienvenue
  // et la visite d'un vrai nouveau, la porte des bancs ne doit pas les marquer vues.
  if (neuf) await pg.addInitScript(() => { try { if (window.top === window) { localStorage.setItem('vrm_banc_bienvenue', '1'); localStorage.setItem('vrm_banc_visite', '1');
    for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue']) if (/"at":"banc"/.test(localStorage.getItem(k) || '')) localStorage.removeItem(k); } } catch (_) {} });
  await pg.addInitScript(PONT, [EMAIL, UID, VERSION_EXT]);
  await brancher(pg, base);
  return { ctx, pg, journal, tel };
}
const attendre = async (pg, fn, ms = 20000, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await pg.waitForTimeout(pas); } return false; };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); const st = getComputedStyle(e); return b.width > 0 && b.height > 0 && st.visibility !== 'hidden'; }), sel).catch(() => false);
const toucher = async (pg, sel) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 5000 }).catch(() => {}); return true; };
const RAW = /\b(dm|pn|tvb|oanv|accueil|auth|cx|v2v|pc|ea|nv|pp|pps|anim)\.[a-z][a-zA-Z]*(\.[a-zA-Z]+)+\b|\bundefined\b|\bNaN\b|\[object|Invalid Date/;

// Ce que vaut l'écran : rien ne déborde, aucune clé brute, cibles 44 px (téléphone), dans la zone voulue (sinon toute la page).
const MESURE = (pg, zone) => pg.evaluate((zone) => {
  const Z = (zone && document.querySelector(zone)) || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  // Ce qu'on touche : une case dans son <label> se touche par le label entier ; un contenu d'un <details> fermé n'est pas affiché.
  const cible = (e) => (e.matches('input[type="checkbox"]') && e.closest('label')) || e;
  const cache = (e) => { const d = e.closest('details:not([open])'); return !!d && !e.closest('summary'); };
  const petits = [...Z.querySelectorAll('button, a[href], [role="switch"], [role="radio"], [role="tab"], input[type="checkbox"]')].filter((e) => vis(e) && !cache(e))
    .map((e) => { const r = cible(e).getBoundingClientRect(); return [(e.textContent || '').trim().slice(0, 24) || e.getAttribute('aria-label') || e.tagName, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => Math.min(w, h) < 43.5);
  // Un texte coupé : un élément qui cache ce qu'il porte (ellipsis ou overflow hidden), feuille de texte seulement.
  const coupes = [...Z.querySelectorAll('h1, h2, h3, p, button, a, span, b, strong, label')].filter((e) => vis(e) && e.children.length === 0 && (e.textContent || '').trim().length > 2)
    .filter((e) => { const s = getComputedStyle(e); return (s.overflow === 'hidden' || s.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2; }).map((e) => e.textContent.trim().slice(0, 40));
  return { deborde: document.documentElement.scrollWidth > innerWidth + 1, petits, coupes: coupes.slice(0, 6), texte: (Z.innerText || '').slice(0, 6000) };
}, zone || null);

const VU = [];   // [{ vue, id, ok, defauts: [] }]
async function etape(pg, journal, { vue, id, tel, zone, attendu, shotNom }) {
  const defauts = [];
  const la = attendu ? await attendre(pg, () => visible(pg, attendu), 25000) : true;
  if (!la) defauts.push('écran attendu absent (' + attendu + ')');
  await pg.waitForTimeout(500);
  const me = await MESURE(pg, zone);
  if (me.deborde) defauts.push('la page déborde');
  if (RAW.test(me.texte)) defauts.push('texte brut : ' + (me.texte.match(RAW) || [''])[0]);
  if (tel && me.petits.length) defauts.push('cibles < 44 px : ' + JSON.stringify(me.petits.slice(0, 4)));
  if (me.coupes.length) defauts.push('texte coupé : ' + me.coupes.join(' | '));
  if (journal.erreurs.length) { defauts.push('erreur de page : ' + journal.erreurs.join(' | ')); journal.erreurs.length = 0; }
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${vue}-${String(VU.filter((x) => x.vue === vue).length + 1).padStart(2, '0')}-${shotNom || id}.png`) }).catch(() => {}); }
  VU.push({ vue, id, ok: !defauts.length, defauts });
  dit(!defauts.length, `[${vue}] ${id}`, defauts.join(' ; '));
  return la;
}

// Une photo inventée (un carré de couleurs), en JPEG, faite dans la page (aucun fichier du dépôt, aucune vraie photo).
const PHOTO_INVENTEE = async (pg) => Buffer.from(await pg.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 800; c.height = 800; const x = c.getContext('2d');
  x.fillStyle = '#d9dde3'; x.fillRect(0, 0, 800, 800); x.fillStyle = '#3d4b5b'; x.beginPath(); x.ellipse(400, 470, 280, 120, 0, 0, Math.PI * 2); x.fill();
  const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85)); return [...new Uint8Array(await b.arrayBuffer())];
}));

async function parcours(nav, vueNom) {
  const [w, theme] = vueNom.split('-'); const W = Number(w), sombre = theme === 'sombre';
  const base = nouvelleBase();
  const { ctx, pg, journal, tel } = await ouvrir(nav, { W, sombre, base });
  const E = (id, o = {}) => etape(pg, journal, { vue: vueNom, id, tel, ...o });
  try {
    // 1. La vitrine
    await pg.goto(ORIGINE + '/', { waitUntil: 'domcontentloaded' });
    await E('vitrine', { attendu: '[data-section="hero"] h1' });
    // 2. « Essayer » ⇒ l'inscription
    await toucher(pg, '[data-section="hero"] [data-cta="inscription"]');
    if (!(await E('inscription', { attendu: '#vrm-cx-password' }))) return;
    await pg.fill('input[type="email"]', EMAIL);
    await pg.fill('#vrm-cx-password', 'Un-mot-de-passe-solide-42');
    // Une case à cocher (CGU, majorité) que l'inscription demande : cochée comme un vrai client.
    for (const c of await pg.locator('.vrm-cx input[type="checkbox"], form input[type="checkbox"]').all()) { if (await c.isVisible().catch(() => false) && !(await c.isChecked().catch(() => true))) await c.check({ force: true }).catch(() => {}); }
    await toucher(pg, '[data-auth-valider]');
    // 3. Le code de l'e-mail
    if (!(await E('code-email', { attendu: '[data-code-email], .vrm-code-email, input[autocomplete="one-time-code"]' }))) return;
    if (tel) {   // « Pourquoi ? » ouvert : le lien de connexion et « Confirmer avec ce lien » se touchent au doigt (44 px)
      await pg.evaluate(() => { const d = document.querySelector('[data-code-pourquoi]'); if (d) d.open = true; });
      const mp = await MESURE(pg, '[data-code-pourquoi]');
      dit(!mp.petits.length, `[${vueNom}] code-email, « Pourquoi ? » ouvert : 44 px au doigt`, JSON.stringify(mp.petits));
      await pg.evaluate(() => { const d = document.querySelector('[data-code-pourquoi]'); if (d) d.open = false; });
    }
    const champ = pg.locator('input[autocomplete="one-time-code"]').first();
    if (await champ.count()) { await champ.click().catch(() => {}); await pg.keyboard.type('12345678', { delay: 40 }); }
    await pg.waitForTimeout(400);
    await toucher(pg, '[data-code-valider], [data-code-email] button[type="submit"]');
    // 4. L'app s'ouvre : la bienvenue du robot
    const bienvenue = await E('robot-bienvenue', { attendu: '[data-pps-accueil]' });
    dit(base.auth.some((x) => /^POST \/verify/.test(x)), `[${vueNom}] le code tapé est vérifié par le serveur d'authentification (POST /verify)`, base.auth.join(' · '));
    if (!bienvenue && process.env.DIAG) console.log('DIAG', JSON.stringify(await pg.evaluate(() => Object.keys(localStorage).filter((k) => /parcours|bienvenue|proprio|visite|exemple/.test(k)).map((k) => [k, String(localStorage.getItem(k)).slice(0, 120)]))), base.lignes.map((l) => l.id).join(','), JSON.stringify(main(base)).slice(0, 600), base.auth.join(' · ').slice(0, 400));
    if (bienvenue) await toucher(pg, '[data-pps-passer]');
    // 5. « Bien démarrer » : le sommaire, puis chaque page
    if (!(await E('parcours-sommaire', { attendu: '[data-parcours-nouveau][data-pn-etape="sommaire"]', zone: '[data-parcours-nouveau]' }))) return;
    await toucher(pg, '[data-pn-plein]');
    let vuEtiq = false;
    for (let k = 0; k < 14; k++) {
      const e = await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null);
      if (!e || e === 'sommaire') break;
      await E('parcours-' + e, { attendu: `[data-parcours-nouveau][data-pn-etape="${e}"]`, zone: '[data-parcours-nouveau]' });
      if (e === 'pret') {
        // « Quand tu veux » : l'étiquetage, comme le ferait un nouveau (puis retour sur « Tout est prêt »).
        if (!vuEtiq && await visible(pg, '[data-dm-reste="etiquetage"]')) { vuEtiq = true; await toucher(pg, '[data-dm-reste="etiquetage"]'); continue; }
        await toucher(pg, '[data-pn-plein]'); break;
      }
      if (e === 'plateformes') { const coche = await pg.$eval('[data-pn-site="vinted"]', (x) => !!x.querySelector('.n-rangee-coche, [data-dm-coche="1"]')).catch(() => true); if (!coche) await toucher(pg, '[data-pn-site="vinted"]'); }
      if (e === 'etiquetage') { await toucher(pg, '[data-etiquetage-choix="qui:vrm"]'); await toucher(pg, '[data-etiquetage-choix="support:main"]'); await pg.waitForTimeout(400); await toucher(pg, '[data-pn-plein]'); }
      // Le geste d'un vrai nouveau : le bouton plein (« Continuer »), sauf là où il ouvre un autre site (« Ouvrir vinted.fr ») :
      // là, « Passer cette étape » (le banc n'a pas de vinted.fr).
      else if (e === 'comptes' && await visible(pg, '[data-dm-passer]')) await toucher(pg, '[data-dm-passer]');
      else await toucher(pg, '[data-pn-plein]');
      const bouge = await attendre(pg, async () => (await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null)) !== e, 8000);
      dit(bouge, `[${vueNom}] « ${e} » : le geste de la page mène à la suivante (aucun bouton mort)`);
      if (!bouge) break;
    }
    const ferme = await pg.waitForSelector('[data-parcours-nouveau]', { state: 'detached', timeout: 10000 }).then(() => true).catch(() => false);
    dit(ferme, `[${vueNom}] « Ouvrir VRM » ferme le parcours`);
    // 6. « Ouvrir VRM » mène aux Premiers pas ; le retour, à Aujourd'hui
    await E('premiers-pas', { attendu: '[data-premiers-pas], .vrm-main h1' });
    // Les visites d'un compte neuf (une fois chacune) : celle du robot (les onglets), puis la visite en bulles. Chaque « Suivant »
    // avance, la dernière ferme ; un nouveau les suit jusqu'au bout.
    const VISITES = [['visite-robot', '[data-pps-visite]', 'data-pps-visite', '[data-pps-visite-suivant]'], ['visite', '[data-visite]', 'data-visite', '[data-visite-suivant]']];
    const vues = new Set();
    for (let tour = 0; tour < 4; tour++) {
      let v = null;
      await attendre(pg, async () => { for (const x of VISITES) if (await visible(pg, x[1])) { v = x; return true; } return false; }, tour ? 5000 : 12000);
      if (!v) break;
      const [nom, sel, attr, suiv] = v;
      if (!vues.has(nom)) { vues.add(nom); await E(nom, { attendu: sel }); }
      let n = 0, fermee = false;
      for (; n < 12; n++) {
        const avant = await pg.getAttribute(sel, attr).catch(() => null);
        if (!avant) { fermee = true; break; }
        await toucher(pg, suiv);
        const bouge = await attendre(pg, async () => (await pg.getAttribute(sel, attr).catch(() => null)) !== avant, 6000);
        if (!bouge) break;
      }
      dit(fermee || !(await visible(pg, sel)), `[${vueNom}] « ${nom} » : chaque « Suivant » avance, la dernière ferme (${n} touchers)`);
    }
    // La visite du robot vient pour TOUT nouveau, et rien ne se pose par-dessus (mesuré à 1512 sombre : l'étape « La communauté
    // VRM » s'ouvrait 1,5 s après l'arrivée, pendant la visite, qui disparaissait sous elle).
    dit(vues.has('visite-robot'), `[${vueNom}] la visite du robot est jouée (rien ne l'a couverte)`, [...vues].join(', ') || 'aucune');
    // L'onglet « Aujourd'hui » de la barre (en bas au téléphone, à gauche à l'ordinateur), comme le toucherait un nouveau.
    dit(await toucher(pg, '[data-n-onglet="journee"], [data-n-entree="journee"]'), `[${vueNom}] l'onglet « Aujourd'hui » se touche depuis les Premiers pas`);
    await E('aujourdhui', { attendu: '.vrm-main h1' });
    // L'étape « La communauté VRM » (26 déc., une fois, sur Aujourd'hui) : regardée, puis « Plus tard » (rien ne part).
    if (await attendre(pg, () => visible(pg, '[data-rc-etape]'), 4000)) {
      await E('communaute', { attendu: '[data-rc-etape]' });
      dit(await toucher(pg, '[data-rc-plus-tard]'), `[${vueNom}] « La communauté VRM » : « Plus tard » la ferme`);
      await pg.waitForSelector('[data-rc-etape]', { state: 'detached', timeout: 6000 }).catch(() => {});
    }
    const nAide = await pg.evaluate(() => [...document.querySelectorAll('[data-aide-ouvrir="journee"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length);
    dit(nAide === 1, `[${vueNom}] Aujourd'hui : UN « ? » (jamais deux fois le même geste)`, nAide);
    // 7. La première annonce. Ordinateur : le « + » d'en haut ⇒ « Nouveau » ⇒ « Créer » ⇒ les photos. Téléphone (12 déc.,
    // studio-ouverture) : le Menu (la grille) ⇒ « Photos » ⇒ le Studio.
    if (tel) {
      dit(await toucher(pg, '[data-v4-grille-menu]'), `[${vueNom}] la grille du haut ouvre le Menu`);
      await E('menu', { attendu: '[data-menu-studio]' });
      await toucher(pg, '[data-menu-studio]');
      if (!(await E('studio', { attendu: '[data-atv-ecran]' }))) return;
    } else {
      dit(await toucher(pg, '[data-nv-ouvrir]'), `[${vueNom}] le « + » (Nouveau) est en haut`);
      await E('nouveau', { attendu: '[data-na-creer="plus"]' });
      await toucher(pg, '[data-na-creer="plus"]');   // le bouton de la feuille « Nouveau » (pas celui de la colonne, dessous)
      if (!(await E('premiere-annonce', { attendu: '[data-na-sources]' }))) return;
      await pg.waitForTimeout(1500);
      // Une bulle de guide ne pointe jamais dans le vide : son bouton (data-visite-cible) est à l'écran.
      const vide = await pg.evaluate(() => [...document.querySelectorAll('[data-visite-mode="guide"]')].filter((g) => {
        const sel = g.getAttribute('data-visite-cible') || ''; let ok = false;
        try { ok = [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length && !e.closest('[hidden], [inert], [aria-hidden="true"]')); } catch (_) {}
        return !ok; }).map((g) => g.getAttribute('data-guide') + ' → ' + g.getAttribute('data-visite-cible')));
      dit(!vide.length, `[${vueNom}] « Créer une nouvelle annonce » : aucune bulle de guide posée dans le vide`, vide.join(' | '));
    }
    // 8. Une photo, puis la fiche
    // La galerie de CET écran (« Préparer mes photos » : data-na-source-galerie ; le Studio : son entrée), pas une autre de la page.
    const entree = pg.locator(tel ? '[data-atv-ecran] input[type="file"], input[type="file"]' : '[data-na-source-galerie]').first();
    if (await entree.count()) {
      await entree.setInputFiles({ name: 'photo-exemple.jpg', mimeType: 'image/jpeg', buffer: await PHOTO_INVENTEE(pg) }).catch((e) => dit(false, `[${vueNom}] la photo se donne`, e.message));
      await pg.waitForTimeout(2500);
      await E('premiere-annonce-photo', { attendu: 'img[src^="blob:"], img[src^="data:"]' });
      // « Reste à remplir » (l'aperçu de l'ordinateur) : des rangées pleine largeur, sans cadre de bouton du navigateur.
      if (!tel) {
        const mal = await pg.evaluate(() => [...document.querySelectorAll('[data-na-reste-champ]')].filter((b) => {
          const st = getComputedStyle(b), li = b.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect();
          return parseFloat(st.borderTopWidth) > 0 || r.width < li.width - 2; }).map((b) => b.getAttribute('data-na-reste-champ')));
        dit(!mal.length, `[${vueNom}] « Reste à remplir » : des rangées pleine largeur, sans cadre`, mal.join(', '));
        if (mal.length && process.env.DIAG) {
          const cdp = await pg.context().newCDPSession(pg); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
          const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
          const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-na-reste-champ]' });
          const m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId });
          for (const r of m.matchedCSSRules || []) console.log('DIAG règle', r.rule.origin, r.rule.selectorList.text.slice(0, 200), '·', (r.rule.layers || []).map((l) => l.text).join('>'), '·', String(r.rule.style.cssText || (r.rule.style.cssProperties || []).filter((p) => p.value).map((p) => p.name + ':' + p.value).join(';')).slice(0, 200));
        }
      }
    } else dit(false, `[${vueNom}] « Préparer une annonce » propose de choisir une photo`);
  } finally {
    dit(journal.horsMachine.filter((x) => !/supabase\.co|\/api\//.test(x)).every((x) => /^GET /.test(x)), `[${vueNom}] rien n'est ENVOYÉ hors de la machine`, journal.horsMachine.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

// A — l'onglet de Julien (le propriétaire), et un vendeur ordinaire qui ne l'a pas.
async function onglet(nav, vueNom) {
  const [w, theme] = vueNom.split('-'); const W = Number(w), sombre = theme === 'sombre';
  for (const proprio of [true, false]) {
    const base = nouvelleBase(); base.proprio = proprio;
    const { ctx, pg, journal } = await ouvrir(nav, { W, sombre, base, connecte: true, neuf: false });   // l'administrateur, pas un nouveau
    // L'administrateur a déjà vu sa bienvenue et sa visite (ce banc les juge pour un nouveau, partie P).
    await pg.addInitScript(() => { try { localStorage.setItem('vrm_parcours_nouveau_banc', '1');
      for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue']) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ at: 'banc' })); } catch (_) {} });
    base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { fini: true, at: Date.now() }, vrm_premiers_pas_sites_vu: true } });
    await pg.goto(ORIGINE + '/?tab=administration&onglet=parcours-client', { waitUntil: 'domcontentloaded' });
    const T = `[A ${vueNom} ${proprio ? 'propriétaire' : 'vendeur'}]`;
    if (proprio) {
      // L'adresse ?onglet= ouvre la section ; sinon, son entrée de la liste « Sections » (le geste de l'administrateur).
      let la = await attendre(pg, () => visible(pg, '[data-parcours-client]'), 15000);
      if (!la && await toucher(pg, '[data-admin-onglet="parcours-client"]')) la = await attendre(pg, () => visible(pg, '[data-parcours-client]'), 15000);
      dit(la, `${T} l'onglet « Parcours client » s'ouvre`);
      if (!la) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `onglet-${vueNom}-RATE.png`) }); await ctx.close(); continue; }
      const lignes = await pg.$$eval('[data-pc-etape]', (l) => l.map((x) => ({ id: x.getAttribute('data-pc-etape'), etat: x.getAttribute('data-pc-etat') })));
      dit(JSON.stringify(lignes.map((x) => x.id)) === JSON.stringify(ETAPES_ONGLET.map((x) => x.id)), `${T} une ligne par étape, dans l'ordre (${ETAPES_ONGLET.length})`, JSON.stringify(lignes));
      const me = await MESURE(pg, '[data-parcours-client]');
      dit(!me.deborde && !RAW.test(me.texte) && (W > 600 || !me.petits.length), `${T} rien ne déborde, aucune clé brute, 44 px`, JSON.stringify({ d: me.deborde, raw: (me.texte.match(RAW) || [''])[0], p: me.petits.slice(0, 3) }));
      if (SHOTS) { await pg.screenshot({ path: path.join(SHOTS, `onglet-${vueNom}-liste.png`) }); }
      // « Voir » : le vrai écran, dans le cadre du bac à sable ; aucune écriture ne part.
      const avant = base.ecritures;
      for (const id of ['inscription', 'parcours-plateformes', 'premiere-annonce']) {
        await toucher(pg, `[data-pc-voir="${id}"]`);
        const cadre = await attendre(pg, () => visible(pg, '[data-pc-lecteur] iframe'), 8000);
        const f = await attendre(pg, async () => { const fr = pg.frames().find((x) => /apercu-nouveau/.test(x.url())); if (!fr) return false; return fr.evaluate(() => document.body && document.body.innerText.trim().length > 20).catch(() => false); }, 25000);
        dit(cadre && f, `${T} « Voir » ${id} : le vrai écran se rend dans le cadre`);
        await pg.waitForTimeout(1500);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `onglet-${vueNom}-voir-${id}.png`) });
        // L'écran attendu est DANS le cadre (pas seulement du texte) : l'étape de l'ordinateur s'y joue en ordinateur.
        const e = ETAPES_ONGLET.find((x) => x.id === id) || {};
        if (e.voir) {
          const vu = await attendre(pg, async () => { const fr = pg.frames().find((x) => /apercu-nouveau/.test(x.url())); return !!fr && fr.evaluate((s) => !!document.querySelector(s), e.voir).catch(() => false); }, 15000);
          dit(vu, `${T} « Voir » ${id} : le cadre montre ${e.voir}`);
        }
        // Fermer par la croix du lecteur (la touche Échap, le focus dans le cadre, va à l'écran montré).
        await toucher(pg, '[data-pc-lecteur] [data-anim-fermer]');
        dit(await attendre(pg, async () => !(await visible(pg, '[data-pc-lecteur]')), 4000), `${T} la croix ferme le lecteur`);
      }
      // Seules écritures permises pendant ce temps : le ménage de l'app de l'ADMINISTRATEUR (hors cadre), nommé ici — sa mesure de
      // fiabilité et sa sauvegarde automatique. Tout le reste (le cadre, ou la ligne `main`) est une fuite de l'aperçu.
      const MENAGE = /^(vrm_fiabilite|restore_\d+):/;
      const fuites = (base.ecrites || []).slice(avant).filter((x) => x.cadre || !x.corps || x.corps.split(' | ').some((r) => !MENAGE.test(r)));
      dit(!fuites.length, `${T} l'aperçu n'écrit rien dans la base (hors ménage de l'app : ${(base.ecrites || []).length - avant - fuites.length})`, JSON.stringify(fuites));
      dit(!journal.erreurs.length, `${T} aucune erreur de page`, journal.erreurs.join(' | '));
    } else {
      await attendre(pg, async () => (await pg.getAttribute('[data-admin-ecran]', 'data-admin-ecran').catch(() => null)) === 'non', 25000);
      const r = await pg.evaluate(() => ({ ecran: (document.querySelector('[data-admin-ecran]') || {}).getAttribute && document.querySelector('[data-admin-ecran]').getAttribute('data-admin-ecran'), section: !!document.querySelector('[data-admin-onglet="parcours-client"]'), contenu: !!document.querySelector('[data-parcours-client]') }));
      dit(r.ecran === 'non' && !r.section && !r.contenu, `${T} un vendeur ordinaire n'a NI la section NI son contenu`, JSON.stringify(r));
    }
    await ctx.close();
  }
}

(async () => {
  if (!process.env.BANC_ORIGINE) await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    dit(ETAPES_ONGLET.length >= 12, `la liste de l'onglet est lue dans src/admin/parcoursClient/etapes.js (${ETAPES_ONGLET.length})`);
    if (PARTIES.includes('P')) for (const v of VUES) await parcours(nav, v);
    if (PARTIES.includes('P')) {
      // P1 / P2 : l'onglet ne promet rien que ce banc n'ait vu.
      for (const v of VUES) {
        const vus = VU.filter((x) => x.vue === v);
        const ids = vus.map((x) => x.id);
        const manquent = ETAPES_ONGLET.filter((e) => !ids.includes(e.id) && !(e.tel && !/^390/.test(v)) && !(e.ordi && /^390/.test(v))).map((e) => e.id);
        dit(!manquent.length, `[${v}] P1 chaque étape de l'onglet est jouée`, manquent.join(', '));
        const faux = ETAPES_ONGLET.filter((e) => e.etat === 'ok' && vus.some((x) => x.id === e.id && !x.ok)).map((e) => e.id);
        dit(!faux.length, `[${v}] P2 chaque étape dite « OK » par l'onglet est vue OK`, faux.join(', '));
      }
    }
    if (PARTIES.includes('A')) for (const v of VUES) await onglet(nav, v);
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} v18-parcours-client : ${nOk} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
