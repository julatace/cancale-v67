// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCUEIL — VRM SUR L'ÉCRAN D'ACCUEIL » (24 déc. 2026)   —   node scripts/bancs/accueil-installation.cjs
//  Julien, 24 déc. : « comment installer sur l'écran d'accueil quand on est sur iPhone […] pareil pour ordi ». Le premier
//  lancement JOUÉ jusqu'au bout, sur une base INVENTÉE (aucune donnée réelle, aucune requête hors de la machine) :
//   I  iPhone (Safari, 390 tactile) : « Continuer en Gratuit » ⇒ la page « VRM sur ton écran d'accueil » (non comptée, une fois),
//      les trois gestes dessinés (Partager · Sur l'écran d'accueil · Ajouter) ; « Continuer » ⇒ « Tout est prêt » ; la position
//      la note vue, la ligne `vrm_installer_app` du compte est écrite (l'aide d'après le premier geste ne la redira pas) ;
//      repris ⇒ jamais reproposée (aucune rangée, aucune page).
//   A  Android (Chrome, 390 tactile, pas d'invite) : le menu ⋮ puis « Installer l'application ».
//   O  ordinateur Chrome (1512) AVEC l'invite native (`beforeinstallprompt` simulée) : le plein « Installer VRM » l'appelle DANS
//      le toucher ; acceptée ⇒ « Installée », puis « Tout est prêt ». Refusée ⇒ les gestes à la main (icône de la barre).
//   P  ordinateur Chrome SANS invite : jamais poussée ; une rangée de « Tout est prêt » ouvre la page (icône de la barre, fenêtre).
//   R  iPad (iPadOS se dit Mac, tactile) : Partager en HAUT.
//   S  déjà installée (`display-mode: standalone`) : rien, ni page ni rangée.
//  Chaque page : un plein au plus, rien ne déborde, 44 px au doigt (390), aucune clé de traduction. Captures REGARDÉES.
//  `SHOTS=<dossier>` ; `THEMES=clair` ; `PARTIES=I,O` ; `BANC_DIST=<dist>` pour juger un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4983;
// `BANC_DEV=http://localhost:5173` : juger le serveur de développement (vite) au lieu de dist/ (machine trop chargée pour un build).
const ORIGINE = process.env.BANC_DEV || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'accueil-installation');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PARTIES = liste('PARTIES', 'I,A,O,P,R,S');
const THEMES = liste('THEMES', 'clair,sombre');
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RAC, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let ko = 0, nOk = 0; const defauts = [];
const dit = (bon, quoi, det) => { if (bon) nOk++; else { ko++; defauts.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 300) : ''}`); };

// ── Le compte inventé ──
const UID = '0d0d0d0d-4444-4000-8000-00000000dddd';
const EMAIL = 'nouvelle.vendeuse@exemple.invalid';
const VINTED_UID = '987654321';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated' })}.banc`;
const session = (ancien = false) => ({ access_token: jeton(UID), refresh_token: 'r', totp: [], expires_at: Date.now() + 864e5, user: { id: UID, email: EMAIL, totp: [], created_at: new Date(Date.now() - (ancien ? 30 * 864e5 : 60000)).toISOString() } });

// ── Le serveur des fichiers construits ──
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.zip': 'application/zip', '.xpi': 'application/x-xpinstall' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── La base (PostgREST inventé) : lignes, projections `data->>`, écritures comptées ──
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
function nouvelleBase() { return { lignes: [], comptes: [], ecritures: [], requetes: 0, abo: { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false } }, liberations: [], reponseLiberer: { status: 200, corps: { ok: true, rang: 2, libreLe: '2026-12-28T12:00:00.000Z', jours: 7 } } }; }
async function brancherBase(pg, base) {
  await pg.route('**/auth/v1/**', (r) => { base.requetes++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: jeton(UID), refresh_token: 'r', expires_in: 3600, user: { id: UID, email: EMAIL } }) }); });
  await pg.route('**/rest/v1/**', (route) => {
    base.requetes++;
    const req = route.request(), m = req.method();
    const u = new URL(req.url());
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rpc\//.test(u.pathname)) return json(null);
    if (/vinted_accounts/.test(u.pathname)) return json(m === 'GET' ? base.comptes : []);
    if (!/app_data/.test(u.pathname)) return json([]);
    if (m === 'POST' || m === 'PATCH' || m === 'PUT' || m === 'DELETE') {
      base.ecritures.push(m + ' ' + decodeURIComponent(u.search).slice(0, 160) + ' ' + (() => { try { const b = JSON.parse(req.postData() || 'null'); return (Array.isArray(b) ? b : [b]).map((x) => (x && x.id) || '').join(','); } catch (_) { return ''; } })());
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
    base.requetes++;
    const u = new URL(route.request().url()); const mode = u.searchParams.get('mode') || '';
    const j = (c, b) => route.fulfill({ status: c, contentType: 'application/json', body: JSON.stringify(b) });
    if (mode === 'confidentialite') return j(200, { ok: true, uid: UID });
    if (mode === 'abonnement') { const a = typeof base.abo === 'function' ? base.abo() : base.abo; return j(a.status, a.corps); }
    if (mode === 'liberer-place') { let b = null; try { b = JSON.parse(route.request().postData() || 'null'); } catch (_) {} base.liberations.push(b); return j(base.reponseLiberer.status, base.reponseLiberer.corps); }
    if (mode === 'proprietaire') return j(200, { ok: true, proprietaire: false });
    return j(200, {});
  });
}
const main = (base) => (base.lignes.find((l) => l.id === 'main') || {}).data || {};

// L'EXTENSION SIMULÉE : un pont qui ne répond que si `localStorage.banc_ext` le dit ('pasconnectee' | 'connectee').
// `window.__bancExt(etat)` la fait APPARAÎTRE sans recharger (comme une extension qu'on vient d'installer, dont
// le pont s'annonce de lui-même).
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

async function ouvrir(nav, { W, ua, kagi = false, base, sombre = false, ancien = true, simul = {} }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 945 } }), userAgent: ua || (tel ? UA_IPHONE : UA_CHROME), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const journal = { erreurs: [], horsMachine: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGINE) && !/^(data|blob):/.test(u)) journal.horsMachine.push(r.method() + ' ' + u.slice(0, 120)); });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/supabase\.co|\/api\//.test(u)) return r.fallback(); return r.fulfill({ status: 204, body: '' }); });
  await pg.addInitScript(([s, sombre, kagi]) => {
    try {
      if (kagi) window.KAGI = {};
      if (window.top !== window) return;
      if (!sessionStorage.getItem('banc_init')) { localStorage.clear(); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); sessionStorage.setItem('banc_init', '1'); }
    } catch (_) {}
  }, [session(ancien), sombre, kagi]);
  await pg.addInitScript(PONT, [EMAIL, UID, VERSION_EXT]);
  await pg.addInitScript(SIMUL, simul);
  await brancherBase(pg, base);
  return { ctx, pg, journal, tel };
}

// Ce que la personne voit dans le parcours : pleins visibles, débordement, cibles, textes.
const MESURE = (pg) => pg.evaluate(() => {
  const R = document.querySelector('[data-parcours-nouveau]');
  if (!R) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const pleins = [...R.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const deborde = document.documentElement.scrollWidth > innerWidth + 1 || [...R.querySelectorAll('button, a, h1, p, li, span')].filter(vis).filter((e) => !e.closest('[data-forfait-piste]')).some((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; })
    // La piste des offres défile de côté (une carte à la fois au téléphone) : ses cartes se coupent DANS elle ; elle, jamais hors de l'écran.
    || [...R.querySelectorAll('[data-forfait-piste]')].some((p) => { const r = p.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; });
  const petits = [...R.querySelectorAll('button, a[href], [role="switch"]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label') || '?', Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => Math.min(w, h) < 43.5);
  // (21 déc., revue du coordinateur) LE plein du bas est le bouton plein de l'app : `.n-bouton[data-n-variante="plein"]`, rayon ≤ 12,
  // ses couleurs = les jetons --n-plein / --n-sur-plein (lus par une sonde dans la même page), jamais la pilule blanche du v4.
  const pl = R.querySelector('[data-pn-plein]'); let plein = null;
  if (pl) {
    const cs = getComputedStyle(pl); const r = pl.getBoundingClientRect();
    const sonde = document.createElement('span'); sonde.style.cssText = 'position:absolute;background:var(--n-plein);color:var(--n-sur-plein)'; R.appendChild(sonde);
    const sc = getComputedStyle(sonde); const attendu = { fond: sc.backgroundColor, encre: sc.color }; sonde.remove();
    plein = { classe: pl.classList.contains('n-bouton'), variante: pl.getAttribute('data-n-variante'), rayon: parseFloat(cs.borderTopLeftRadius) || 0, h: Math.round(r.height),
      fond: cs.backgroundColor, encre: cs.color, attendu };
  }
  const txt = R.innerText;
  return { plein, pleins, deborde, petits, cles: /\b(dm|pn|tvb|ext|etq)\.[a-z][a-zA-Z.]+/.test(txt) || /undefined|NaN|\[object/.test(txt), texte: txt.slice(0, 200) };
});
const etape = (pg) => pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null);
const attendre = async (pg, fn, ms = 20000, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await pg.waitForTimeout(pas); } return false; };
async function juger(pg, etq, nom, tel) {
  await pg.waitForTimeout(450);
  const me = await MESURE(pg);
  dit(me && me.pleins === 1, `${etq} ${nom} : un plein, un seul`, me && me.pleins);
  dit(me && !me.deborde, `${etq} ${nom} : rien ne déborde`);
  if (tel) dit(me && me.petits.length === 0, `${etq} ${nom} : chaque cible fait 44 px`, me && JSON.stringify(me.petits));
  dit(me && !me.cles, `${etq} ${nom} : aucune clé de traduction, aucun « undefined »`, me && me.texte);
  const p = me && me.plein;
  dit(!!p && p.classe && p.variante === 'plein' && p.rayon <= 12 && p.h >= 44 && p.fond === p.attendu.fond && p.encre === p.attendu.encre && p.fond !== 'rgb(255, 255, 255)' && p.fond !== 'rgb(245, 245, 247)',
    `${etq} ${nom} : le plein est LE bouton plein de l'app (rayon ≤ 12, --n-plein / --n-sur-plein, jamais une pilule blanche)`, p && JSON.stringify(p));
}
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png') });


// L'appareil SIMULÉ : l'invite native (`beforeinstallprompt`, que src/main.jsx garde), l'app déjà installée, l'iPad tactile.
const SIMUL = (o) => {
  try {
    if (o.toucherMax) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => o.toucherMax, configurable: true });
    if (o.installee) { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); }
    if (o.invite) {
      window.__bancPrompt = 0;
      const lancer = () => {
        const e = new Event('beforeinstallprompt', { cancelable: true });
        e.prompt = () => { window.__bancPrompt++; return Promise.resolve(); };
        e.userChoice = Promise.resolve({ outcome: o.invite === 'refuse' ? 'dismissed' : 'accepted', platform: 'web' });
        window.dispatchEvent(e);
      };
      window.addEventListener('load', () => setTimeout(lancer, 300));
    }
  } catch (_) {}
};

const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
// Un compte neuf arrivé à l'offre (dernière étape comptée), Gratuit au serveur.
const baseOffre = () => {
  const base = nouvelleBase();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'offre', vues: ['plateformes', 'extension', 'comptes', 'resultat'] }, vrm_plateformes_affichees: { sites: ['vinted'], at: new Date().toISOString() } } });
  return base;
};
const installerEcrit = (base) => base.ecritures.some((e) => /vrm_installer_app/.test(e));
async function versOffre(pg, etq) {
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ok = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="offre"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ok, `${etq} le compte neuf reprend à « Ton offre »`);
  if (!ok) return false;
  await attendre(pg, async () => /Gratuit/.test(await pg.locator('[data-pn-plein]').innerText()), 12000);
  return true;
}
const pasMontres = (pg) => pg.getAttribute('[data-dm-ecran-pas]', 'data-dm-ecran-pas').catch(() => null);
const nomShot = (lettre, W, sombre, n) => `${lettre}-${W}${sombre ? '-sombre' : ''}-${n}`;

// I · iPhone Safari : poussée une fois, les trois gestes, jamais reproposée.
async function partieIphone(nav, sombre) {
  const W = 390, etq = `[I iPhone${sombre ? ' sombre' : ''}]`;
  const base = baseOffre();
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false });
  if (!(await versOffre(pg, etq))) { await shot(pg, nomShot('i', W, sombre, 'RATE')); await ctx.close(); return; }
  await pg.click('[data-pn-plein]');
  dit(await attendre(pg, async () => (await etape(pg)) === 'ecran', 10000), `${etq} « Continuer en Gratuit » ⇒ « VRM sur ton écran d'accueil »`, await etape(pg));
  dit(await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang') === 'ecran' && (await pg.locator('.dm-segments').count()) === 0, `${etq} la page n'est pas comptée (ni « Étape N sur 4 », ni segments)`);
  dit(await pasMontres(pg) === 'partager,surEcran,ajouter', `${etq} les trois gestes de l'iPhone : Partager · Sur l'écran d'accueil · Ajouter`, await pasMontres(pg));
  dit((await pg.locator('[data-dm-ecran-pas] svg[data-dm-pas-image]').count()) === 3, `${etq} chaque geste a son dessin`);
  dit((await pg.locator('[data-dm-ecran-installer]').count()) === 0, `${etq} aucune invite native sur iPhone (le plein dit « Continuer »)`);
  await juger(pg, etq, 'écran d’accueil', true); await shot(pg, nomShot('i', W, sombre, '1-ecran'));
  dit(await attendre(pg, async () => installerEcrit(base), 6000), `${etq} montrée ⇒ la ligne « vrm_installer_app » de SON compte est écrite (l'aide d'après le premier geste se tait)`, base.ecritures.join(' | ').slice(0, 300));
  await pg.click('[data-pn-plein]');
  dit(await attendre(pg, async () => (await etape(pg)) === 'pret', 8000), `${etq} « Continuer » ⇒ « Tout est prêt »`, await etape(pg));
  dit(await attendre(pg, async () => ((main(base).vrm_parcours_nouveau || {}).vues || []).includes('ecran'), 6000), `${etq} la position la note vue`, JSON.stringify(main(base).vrm_parcours_nouveau));
  dit((await pg.locator('[data-dm-reste="ecran"]').count()) === 0, `${etq} « Tout est prêt » ne la repropose pas (aucune rangée)`);
  await shot(pg, nomShot('i', W, sombre, '2-pret'));
  // Repris plus tard à l'offre (position rangée) : « Continuer » ne la repousse jamais.
  const m = base.lignes.find((l) => l.id === 'main');
  m.data.vrm_parcours_nouveau = { ...m.data.vrm_parcours_nouveau, etape: 'offre' };
  await ctx.close();
  const o2 = await ouvrir(nav, { W, base, sombre, ancien: false });
  if (await versOffre(o2.pg, etq + ' repris')) {
    await o2.pg.click('[data-pn-plein]');
    dit(await attendre(o2.pg, async () => (await etape(o2.pg)) === 'pret', 10000), `${etq} repris ⇒ « Tout est prêt » directement : vue une fois, jamais reproposée`, await etape(o2.pg));
  }
  dit(!journal.erreurs.length && !o2.journal.erreurs.length, `${etq} aucune erreur`, JSON.stringify([...journal.erreurs, ...o2.journal.erreurs]).slice(0, 300));
  await o2.ctx.close();
}

// A · Android sans invite : le menu ⋮.
async function partieAndroid(nav, sombre) {
  const W = 390, etq = `[A Android${sombre ? ' sombre' : ''}]`;
  const base = baseOffre();
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false, ua: UA_ANDROID });
  if (await versOffre(pg, etq)) {
    await pg.click('[data-pn-plein]');
    dit(await attendre(pg, async () => (await etape(pg)) === 'ecran', 10000), `${etq} ⇒ « VRM sur ton écran d'accueil »`, await etape(pg));
    dit(await pasMontres(pg) === 'menuAndroid,installerAndroid,confirmerAndroid', `${etq} sans invite : ⋮ · Installer l'application · Confirmer`, await pasMontres(pg));
    await juger(pg, etq, 'écran d’accueil', true); await shot(pg, nomShot('a', W, sombre, '1-ecran'));
  }
  dit(!journal.erreurs.length, `${etq} aucune erreur`, journal.erreurs.join(' | '));
  await ctx.close();
}

// O · ordinateur Chrome avec l'invite native : acceptée, puis refusée.
async function partieInvite(nav, sombre) {
  const W = 1512;
  for (const issue of ['accepte', 'refuse']) {
    const etq = `[O ordinateur, invite ${issue}${sombre ? ' sombre' : ''}]`;
    const base = baseOffre();
    const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false, simul: { invite: issue } });
    if (await versOffre(pg, etq)) {
      await attendre(pg, async () => pg.evaluate(() => !!window.__vrmInviteInstallation), 8000);
      await pg.click('[data-pn-plein]');
      dit(await attendre(pg, async () => (await etape(pg)) === 'ecran', 10000), `${etq} l'invite prête ⇒ la page est poussée`, await etape(pg));
      dit((await pg.locator('[data-dm-ecran-invite]').count()) === 1 && /Installer VRM/.test(await pg.locator('[data-pn-plein]').innerText()), `${etq} le plein : « Installer VRM », aucun geste à la main`);
      dit((await pg.locator('[data-dm-passer]').count()) === 1, `${etq} « Passer cette étape » la referme (jamais bloquante)`);
      if (issue === 'accepte') { await juger(pg, etq, 'invite', false); await shot(pg, nomShot('o', W, sombre, '1-invite')); }
      dit(await pg.evaluate(() => window.__bancPrompt) === 0, `${etq} rien n'est demandé au montage`);
      await pg.click('[data-pn-plein]');
      dit(await attendre(pg, async () => (await pg.evaluate(() => window.__bancPrompt)) === 1, 5000), `${etq} l'invite du navigateur est appelée DANS le toucher`);
      if (issue === 'accepte') {
        dit(await attendre(pg, async () => (await pg.getAttribute('[data-dm-ecran-resultat]', 'data-dm-ecran-resultat')) === 'accepte', 5000), `${etq} « Installée. Ouvre VRM depuis son icône. »`);
        await shot(pg, nomShot('o', W, sombre, '2-installee'));
        dit(await attendre(pg, async () => (await etape(pg)) === 'pret', 8000), `${etq} puis « Tout est prêt »`, await etape(pg));
      } else {
        dit(await attendre(pg, async () => (await pg.getAttribute('[data-dm-ecran-resultat]', 'data-dm-ecran-resultat')) === 'refuse', 5000), `${etq} refusée : dit, sans reproche`);
        dit(await pasMontres(pg) === 'barre,fenetre', `${etq} refusée ⇒ les gestes à la main (icône de la barre, « Installer »)`, await pasMontres(pg));
        await juger(pg, etq, 'refusée', false); await shot(pg, nomShot('o', W, sombre, '3-refusee'));
      }
    }
    dit(!journal.erreurs.length, `${etq} aucune erreur`, journal.erreurs.join(' | '));
    await ctx.close();
  }
}

// P · ordinateur Chrome sans invite : jamais poussée, une rangée de « Tout est prêt ».
async function partieOrdiSansInvite(nav, sombre) {
  const W = 1512, etq = `[P ordinateur sans invite${sombre ? ' sombre' : ''}]`;
  const base = baseOffre();
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false });
  if (await versOffre(pg, etq)) {
    await pg.click('[data-pn-plein]');
    dit(await attendre(pg, async () => (await etape(pg)) === 'pret', 10000), `${etq} jamais poussée : « Continuer » ⇒ « Tout est prêt »`, await etape(pg));
    dit((await pg.locator('[data-dm-reste="ecran"]').count()) === 1, `${etq} une rangée « Écran d'accueil » dans « Tout est prêt »`);
    await pg.locator('[data-dm-reste="ecran"]').scrollIntoViewIfNeeded().catch(() => {});
    await shot(pg, nomShot('p', W, sombre, '1-pret'));
    await pg.click('[data-dm-reste="ecran"]');
    dit(await attendre(pg, async () => (await etape(pg)) === 'ecran', 6000), `${etq} la rangée ouvre la page`);
    dit(await pasMontres(pg) === 'barre,fenetre', `${etq} l'icône d'installation de la barre d'adresse, puis « Installer »`, await pasMontres(pg));
    await juger(pg, etq, 'écran d’accueil', false); await shot(pg, nomShot('p', W, sombre, '2-ecran'));
  }
  dit(!journal.erreurs.length, `${etq} aucune erreur`, journal.erreurs.join(' | '));
  await ctx.close();
}

// R · iPad (iPadOS se présente comme un Mac, tactile) : Partager en haut.
async function partieIpad(nav, sombre) {
  const etq = `[R iPad${sombre ? ' sombre' : ''}]`;
  const base = baseOffre();
  const { ctx, pg, journal } = await ouvrir(nav, { W: 1512, base, sombre, ancien: false, ua: UA_IPAD, simul: { toucherMax: 5 } });
  if (await versOffre(pg, etq)) {
    await pg.click('[data-pn-plein]');
    dit(await attendre(pg, async () => (await etape(pg)) === 'ecran', 10000), `${etq} ⇒ la page est poussée (tactile)`, await etape(pg));
    dit(await pasMontres(pg) === 'partagerIpad,surEcran,ajouter', `${etq} Partager EN HAUT, puis Sur l'écran d'accueil, Ajouter`, await pasMontres(pg));
    await shot(pg, nomShot('r', 1512, sombre, '1-ecran'));
  }
  dit(!journal.erreurs.length, `${etq} aucune erreur`, journal.erreurs.join(' | '));
  await ctx.close();
}

// S · déjà installée : rien.
async function partieInstallee(nav, sombre) {
  const W = 390, etq = `[S déjà installée${sombre ? ' sombre' : ''}]`;
  const base = baseOffre();
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false, simul: { installee: true } });
  if (await versOffre(pg, etq)) {
    await pg.click('[data-pn-plein]');
    dit(await attendre(pg, async () => (await etape(pg)) === 'pret', 10000), `${etq} ouverte depuis l'icône ⇒ « Tout est prêt », aucune page`, await etape(pg));
    dit((await pg.locator('[data-dm-reste="ecran"]').count()) === 0, `${etq} aucune rangée non plus`);
    dit(!installerEcrit(base), `${etq} rien n'est écrit`);
  }
  dit(!journal.erreurs.length, `${etq} aucune erreur`, journal.erreurs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!process.env.BANC_DEV) {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist absent : npm run build'); process.exit(2); }
    await new Promise((r) => srv.listen(PORT, r));
  }
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const t of THEMES) {
      const sombre = t === 'sombre';
      if (PARTIES.includes('I')) await partieIphone(nav, sombre);
      if (PARTIES.includes('A')) await partieAndroid(nav, sombre);
      if (PARTIES.includes('O')) await partieInvite(nav, sombre);
      if (PARTIES.includes('P')) await partieOrdiSansInvite(nav, sombre);
      if (PARTIES.includes('R')) await partieIpad(nav, sombre);
      if (PARTIES.includes('S')) await partieInstallee(nav, sombre);
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close(); if (!process.env.BANC_DEV) srv.close();
  console.log(`\n${nOk} OK, ${ko} KO${ko ? '\n  ' + defauts.join('\n  ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
