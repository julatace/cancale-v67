// ════════════════════════════════════════════════════════════════════════════
//  BANC « PREMIER LANCEMENT » (21 déc. 2026) — Bien démarrer en 4 étapes et les places des comptes Vinted
//  Récit : docs/passation/2026-12-21-premier-lancement.md ; règle : scripts/audit-premier-lancement.cjs.
//  Sur une base INVENTÉE (aucune donnée réelle, aucune requête hors de la machine), à 390 tactile ET 1512, clair ET sombre :
//   O  l'étape « Ton offre » (4 sur 4 depuis le 22 déc. : après le premier résultat, banc premier-resultat.cjs) : le serveur muet ⇒ « Pas pu vérifier » (jamais fait) ; lu Gratuit ⇒ à faire ;
//      Extension choisie ⇒ le parcours se ferme SANS être écarté, Paramètres → Abonnement s'ouvre, le choix est RANGÉ ;
//      le serveur montre l'abonnement ⇒ l'étape est faite (« Extension »). Puis l'étape Vinted : ses données arrivent EN
//      DIRECT (« Lecture en cours… », puis « 12 » annonces lues, « — » pour ce qui n'est pas lu, jamais 0).
//   L  Paramètres → Abonnement (Extension, 5 places) : les comptes qui ont une place, « Libérer cette place » CONFIRMÉ
//      (annuler n'envoie rien), la route reçoit CE compte, la réponse est dite ; places pas lues ⇒ « pas su », aucun bouton.
//  Chaque écran : un plein au plus, rien ne déborde, 44 px au doigt (390), aucune clé de traduction.
//  `SHOTS=<dossier>` ; `LARGEURS=390` `THEMES=clair` `PARTIES=O,L` ; `BANC_DIST=<dist>` pour juger un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4997;
const ORIGINE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'premier-lancement');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const PARTIES = liste('PARTIES', 'O,L,D');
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

async function ouvrir(nav, { W, ua, kagi = false, base, sombre = false, ancien = true }) {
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
  const p = me && me.plein;
  dit(!!p && p.classe && p.variante === 'plein' && p.rayon <= 12 && p.h >= 44 && p.fond === p.attendu.fond && p.encre === p.attendu.encre && p.fond !== 'rgb(255, 255, 255)' && p.fond !== 'rgb(245, 245, 247)',
    `${etq} ${nom} : le plein est LE bouton plein de l'app (rayon ≤ 12, --n-plein / --n-sur-plein, jamais une pilule blanche)`, p && JSON.stringify(p));
}
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png') });


// ════════════════════════════════════════════════════════════════════════════
async function partieOffre(nav, W, sombre) {
  const etq = `[O ${W}${sombre ? ' sombre' : ''}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'offre', vues: ['plateformes', 'offre'] }, vrm_plateformes_affichees: { sites: ['vinted'], at: new Date().toISOString() } } });
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="offre"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} un compte neuf reprend à SON étape : « Choisis ton offre »`);
  if (!ouvert) { await shot(pg, `o-${W}-RATE`); await ctx.close(); return; }
  dit(await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang') === '4/4', `${etq} « Étape 4 sur 4 » (22 déc. : l'offre en dernier)`, await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang'));
  // Le serveur devient muet pendant qu'il regarde : « Pas pu vérifier », jamais « fait ».
  base.abo = { status: 503, corps: { erreur: 'base-injoignable' } };
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat')) === 'passu', 15000), `${etq} le serveur muet ⇒ « Pas pu vérifier » (jamais « fait »)`, await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat'));
  dit(await pg.locator('[data-pl-offre-note="passu"]').isVisible().catch(() => false) && (await pg.locator('[data-offre-actuelle]').count()) === 0, `${etq} « pas su » : la ligne le dit, aucune offre marquée actuelle`);
  await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-0-passu`);
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false } };
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat')) === 'afaire', 15000), `${etq} lu Gratuit, rien choisi ⇒ « À faire », l'offre d'aujourd'hui dite`, await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat'));
  // (21 déc., décision de Julien) UN dessin : l'étape rend le composant des offres de l'Abonnement (tuiles, une carte par offre).
  dit((await pg.locator('[data-pn-etape="offre"] [data-offres-vitrine]').count()) === 1 && (await pg.locator('[data-pn-etape="offre"] [role="radio"][data-co-choisir]').count()) === 3
    && (await pg.locator('[data-pn-etape="offre"] [data-offre="gratuit"]').count()) === 1 && (await pg.locator('[data-pn-etape="offre"] [data-offre="pro"] [data-mention-pro]').count()) === 1, `${etq} le composant des offres de l'Abonnement (dessin du 26 déc.) : trois cartes, Gratuit dessous, la mention sur Pro`);
  dit((await pg.locator('[data-pn-etape="offre"] .dm-corps [data-n-famille="rangee"], [data-pn-etape="offre"] .dm-corps .n-groupe').count()) === 0, `${etq} aucune liste ni capsule à elle (« Ce que VRM voit » replié dans le composant)`);
  dit(await attendre(pg, async () => (await pg.locator('[data-offre-actuelle]').count()) === 1 && (await pg.locator('[data-offre="gratuit"] [data-offre-actuelle]').count()) === 1, 8000), `${etq} « Ton offre actuelle » marquée UNE fois, sur Gratuit`);
  dit((await pg.getAttribute('[data-pl-choisir="gratuit"]', 'aria-pressed')) === 'true' && (await pg.locator('[role="radio"][data-co-choisir][aria-checked="true"]').count()) === 0, `${etq} Gratuit coché par défaut (sans carte)`);
  dit((await pg.locator('[data-pn-etape="offre"] [data-vf-plein]').count()) === 0, `${etq} le composant ne pose aucun plein : le seul est « Continuer en Gratuit »`);
  dit(/Gratuit/.test(await pg.locator('[data-pn-plein]').innerText()), `${etq} le plein : « Continuer en Gratuit »`);
  await juger(pg, etq, 'offre', tel); await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-1-offre`);
  await pg.click('[data-co-choisir="extension"]');
  const lib = await pg.locator('[data-pn-plein]').innerText();
  dit(/Starter/.test(lib), `${etq} Starter coché ⇒ le plein nomme Starter`, lib);
  await pg.click('[data-pn-plein]');
  dit(await pg.waitForSelector('[data-parcours-nouveau]', { state: 'detached', timeout: 8000 }).then(() => true).catch(() => false), `${etq} payer ferme le parcours`);
  await attendre(pg, async () => !!(main(base).vrm_parcours_nouveau && main(base).vrm_parcours_nouveau.offre), 8000);
  const pos = main(base).vrm_parcours_nouveau || {};
  dit(pos.offre === 'extension' && !pos.plusTard && !pos.fini && pos.etape === 'offre', `${etq} SON choix est rangé, le parcours n'est PAS écarté (il reprend à l'offre)`, JSON.stringify(pos));
  dit(await pg.waitForSelector('[data-abonnement]', { timeout: 12000 }).then(() => true).catch(() => false), `${etq} Paramètres → Abonnement s'ouvre (le paiement se fait là)`);
  await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-2-abonnement`);
  // Il a payé : le serveur montre l'abonnement. Le parcours repris dit « fait ».
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'extension', actif: true } };
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: 'offre' })));
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat')) === 'fait', 20000), `${etq} l'abonnement vu par le serveur ⇒ l'étape est faite`, await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-etat').catch(() => null));
  dit(await pg.getAttribute('[data-pl-offre-etat]', 'data-pl-offre-actuelle').catch(() => null) === 'extension'
    && (await pg.locator('[data-offre="extension"] [data-offre-actuelle]').count()) === 1 && (await pg.locator('[data-offre-actuelle]').count()) === 1, `${etq} « Ton offre actuelle » passe sur Extension`);
  await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-3-offre-faite`);
  await pg.click('[data-pn-plein]');
  // (22 déc., premier résultat) L'offre est la dernière étape : « Continuer » ⇒ « Tout est prêt ».
  dit(await attendre(pg, async () => (await versPret(pg)) === 'pret', 6000), `${etq} « Continuer » ⇒ « Tout est prêt » (l'offre est la dernière étape)`, await etape(pg));
  // L'étape Vinted : ses données arrivent EN DIRECT.
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:parcours-nouveau', { detail: 'comptes' })));
  await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="comptes"]', { timeout: 8000 }).catch(() => {});
  dit(await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang') === '3/4', `${etq} « Étape 3 sur 4 »`);
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-donnees]', 'data-pl-donnees')) === 'afaire', 8000), `${etq} aucun compte ⇒ « J'attends ton compte Vinted »`, await pg.getAttribute('[data-pl-donnees]', 'data-pl-donnees').catch(() => null));
  base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_exemple', owner: UID, created_at: new Date().toISOString() });
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-donnees]', 'data-pl-donnees')) === 'attente', 20000, 500), `${etq} compte relié, rien encore lu ⇒ « Lecture en cours… »`, await pg.getAttribute('[data-pl-donnees]', 'data-pl-donnees').catch(() => null));
  const zero = await pg.$$eval('[data-pl-n]', (l) => l.map((x) => x.getAttribute('data-valeur') + ':' + x.innerText.replace(/\s+/g, ' ')));
  dit(zero.every((x) => /^:.*—/.test(x)), `${etq} rien de lu ⇒ « — », jamais 0`, zero.join(' | '));
  await juger(pg, etq, 'comptes (lecture)', tel); await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-4-lecture`);
  base.lignes.push({ id: `harvest_${VINTED_UID}_listings`, data: { nItems: 12, capturedAt: new Date().toISOString() } });
  dit(await attendre(pg, async () => (await pg.getAttribute('[data-pl-n="annonces"]', 'data-valeur')) === '12', 20000, 500), `${etq} « 12 annonces lues », le chiffre LU, sans recharger`);
  dit(await pg.getAttribute('[data-pl-n="ventes"]', 'data-valeur') === '' && await pg.getAttribute('[data-pl-donnees]', 'data-pl-donnees') === 'fait', `${etq} les ventes pas encore lues restent « — »`);
  await shot(pg, `o-${W}${sombre ? '-sombre' : ''}-5-donnees`);
  // (22 déc.) La lecture aboutie ouvre seule « Ton premier résultat » (jugé par scripts/bancs/premier-resultat.cjs).
  dit(await attendre(pg, async () => (await etape(pg)) === 'resultat', 8000), `${etq} la lecture aboutie ⇒ « Ton premier résultat » s'ouvre seul`, await etape(pg));
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

async function partiePlaces(nav, W, sombre) {
  const etq = `[L ${W}${sombre ? ' sombre' : ''}]`;
  const base = nouvelleBase();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'pret', fini: true, vues: [] } } });
  base.comptes.push({ vinted_user_id: VINTED_UID, login: 'boutique_exemple', owner: UID, created_at: new Date().toISOString() });
  const places = { plafond: 5, utilises: 3, places: [{ compte: VINTED_UID, rang: 1 }, { compte: '555000111', rang: 2 }], gelees: [{ rang: 3, jusqua: '2026-12-27T12:00:00.000Z' }] };
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, configure: true, actif: true, plan: 'extension', statut: 'active', comptesVinted: places, quotas: null, offres: { extension: { ouvert: true }, pro: { ouvert: true } } } };
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre });
  await pg.goto(ORIGINE + '/?tab=settings&vue=abonnement', { waitUntil: 'domcontentloaded' });
  const vu = await pg.waitForSelector('[data-places="lu"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(vu, `${etq} « Comptes qui ont une place » sous « Comptes Vinted »`);
  if (!vu) { await shot(pg, `l-${W}-RATE`); await ctx.close(); return; }
  const l = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-place]').length, g: document.querySelectorAll('[data-place-gelee]').length, nom: (document.querySelector('[data-place="987654321"]') || {}).innerText || '', regle: !!document.querySelector('[data-places-regle]'),
    deborde: document.documentElement.scrollWidth - innerWidth, petits: [...document.querySelectorAll('[data-place-liberer]')].map((b) => b.getBoundingClientRect()).filter((r) => Math.min(r.width, r.height) < 43.5).length,
    pleins: [...document.querySelectorAll('[data-places] [data-vrm-variante="primaire"], [data-places] [data-n-variante="plein"]')].length }));
  dit(l.n === 2 && l.g === 1 && /boutique_exemple/.test(l.nom) && l.regle, `${etq} deux comptes (le nom de SES comptes), une place gelée avec sa date, la règle des 7 jours dite`, JSON.stringify(l));
  dit(l.deborde <= 0 && (W > 600 || l.petits === 0) && l.pleins === 0, `${etq} rien ne déborde, 44 px, « Libérer » n'est pas un plein`, JSON.stringify(l));
  await pg.locator('[data-places]').scrollIntoViewIfNeeded().catch(() => {});
  await shot(pg, `l-${W}${sombre ? '-sombre' : ''}-1-places`);
  // Annuler : rien ne part.
  await pg.click('[data-place-liberer="555000111"]');
  const conf = await pg.waitForSelector('text=Libérer la place', { timeout: 6000 }).then(() => true).catch(() => false);
  dit(conf, `${etq} « Libérer cette place » demande confirmation`);
  await shot(pg, `l-${W}${sombre ? '-sombre' : ''}-2-confirmation`);
  const txt = await pg.evaluate(() => document.body.innerText);
  dit(/n’agira plus pour ce compte/.test(txt) && /7 jours/.test(txt), `${etq} la confirmation dit ce qui s'arrête et le délai`);
  await pg.getByRole('button', { name: 'Annuler' }).last().click().catch(() => {});
  await pg.waitForTimeout(600);
  dit(base.liberations.length === 0, `${etq} « Annuler » n'envoie rien`, JSON.stringify(base.liberations));
  await pg.click('[data-place-liberer="555000111"]');
  await pg.waitForSelector('text=Libérer la place', { timeout: 6000 }).catch(() => {});
  await pg.getByRole('button', { name: 'Libérer', exact: true }).last().click().catch(() => {});
  dit(await attendre(pg, async () => base.liberations.length === 1, 6000), `${etq} confirmé ⇒ la route reçoit CE compte`, JSON.stringify(base.liberations));
  dit(base.liberations[0] && base.liberations[0].compte === '555000111' && Object.keys(base.liberations[0]).join() === 'compte', `${etq} seul l'identifiant du compte part (le propriétaire est celui de la session)`, JSON.stringify(base.liberations[0]));
  dit(await pg.waitForSelector('text=Place libérée', { timeout: 6000 }).then(() => true).catch(() => false), `${etq} « Place libérée », avec la date où elle resservira`);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
  // Places pas lues (065 absente, base muette) : « pas su », aucun bouton.
  const b2 = nouvelleBase(); b2.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'pret', fini: true, vues: [] } } });
  b2.abo = { status: 200, corps: { ...base.abo.corps, comptesVinted: { plafond: 5, utilises: null, places: null, gelees: null } } };
  const o2 = await ouvrir(nav, { W, base: b2, sombre });
  await o2.pg.goto(ORIGINE + '/?tab=settings&vue=abonnement', { waitUntil: 'domcontentloaded' });
  const ps = await o2.pg.waitForSelector('[data-places="passu"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ps && await o2.pg.locator('[data-place-liberer]').count() === 0, `${etq} places pas lues ⇒ « pas su », aucun bouton « Libérer »`);
  await o2.ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
// D (23 déc., ext-accueil) — le tuto d'installation tant que la fiche du Chrome Web Store n'est pas posée (zip à l'ordinateur,
// Orion au téléphone), coché seulement quand le pont VOIT l'extension ; trois étapes visibles au plus ; les premiers gestes.
async function partieDemarrage(nav, W, sombre) {
  const etq = `[D ${W}${sombre ? ' sombre' : ''}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  base.lignes.push({ id: 'main', data: { vrm_parcours_nouveau: { etape: 'extension', vues: ['plateformes', 'offre', 'extension'] }, vrm_plateformes_affichees: { sites: ['vinted'], at: new Date().toISOString() } } });
  base.abo = { status: 200, corps: { ok: true, proprietaire: false, plan: 'gratuit', actif: false } };
  const { ctx, pg, journal } = await ouvrir(nav, { W, base, sombre, ancien: false });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="extension"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} repris à SON étape : l'extension`);
  if (!ouvert) { await shot(pg, `d-${W}-RATE`); await ctx.close(); return; }
  await pg.waitForSelector('[data-dm-pas]', { timeout: 8000 }).catch(() => {});
  const pas = await pg.getAttribute('[data-dm-pas]', 'data-dm-pas').catch(() => null);
  dit(pas === (tel ? 'appstore,ouvrirVrm,fichier' : 'telecharger,dezipper,extensions,charger'), `${etq} fiche de la boutique pas posée ⇒ le pas-à-pas ${tel ? 'd’Orion (iPhone)' : 'du zip'}, en images`, pas);
  // (24 déc., parcours-inconnu) Le pas-à-pas du zip nomme des choix techniques : replié derrière « Comment l’installer ? »,
  // il s'ouvre sur CE geste ; celui d'Orion (aucun mot technique) reste ouvert.
  const replie = (await pg.locator('[data-dm-pas-replie]').count()) === 1;
  dit(replie === !tel && (tel || (await pg.locator('[data-dm-pas-image]').count()) === 0), `${etq} ${tel ? 'Orion : le pas-à-pas ouvert' : 'zip : le pas-à-pas replié, aucune image avant le geste'}`);
  if (replie) { await pg.click('[data-dm-pas-ouvrir]'); await pg.waitForSelector('[data-dm-pas-image]', { timeout: 5000 }).catch(() => {}); }
  dit((await pg.locator('[data-dm-pas-image]').count()) === (tel ? 3 : 4), `${etq} une image par pas`);
  if (!tel) dit((await pg.getAttribute('[data-pn-plein]', 'data-ajouter-extension').catch(() => null)) === 'paquet', `${etq} « Ajouter l’extension » télécharge le zip`);
  await pg.locator('[data-dm-pas]').scrollIntoViewIfNeeded().catch(() => {});
  await juger(pg, etq, 'pas-à-pas', tel);
  await shot(pg, `d-${W}${sombre ? '-sombre' : ''}-1-pas`);
  // L'extension apparaît (le pont s'annonce) : le pas-à-pas se tait, l'étape est cochée par la PREUVE.
  await pg.evaluate(() => window.__bancExt && window.__bancExt('connectee'));
  const parti = await attendre(pg, async () => (await pg.locator('[data-dm-pas]').count()) === 0, 15000);
  dit(parti, `${etq} extension VUE par le pont ⇒ le pas-à-pas se tait`);
  // Le sommaire : trois étapes visibles au plus.
  await pg.click('[data-dm-retour]').catch(() => {});
  await pg.waitForSelector('[data-dm-sommaire]', { timeout: 8000 }).catch(() => {});
  const vis = await pg.evaluate(() => { const g = document.querySelector('[data-dm-sommaire]'); return g ? { n: g.querySelectorAll('[data-dm-etape]').length, v: g.getAttribute('data-dm-visibles'), f: g.getAttribute('data-dm-faites') } : null; });
  dit(vis && vis.n <= 3 && String(vis.n) === vis.v, `${etq} sommaire : trois étapes visibles au plus, les faites en une ligne`, JSON.stringify(vis));
  await juger(pg, etq, 'sommaire', tel);
  await shot(pg, `d-${W}${sombre ? '-sombre' : ''}-2-sommaire`);
  // « Tout est prêt » : les premiers gestes ; un toucher FINIT le parcours puis ouvre l'écran du geste.
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:parcours')));
  const posAvant = main(base).vrm_parcours_nouveau || {};
  base.lignes.find((l) => l.id === 'main').data.vrm_parcours_nouveau = { ...posAvant, etape: 'pret' };
  await ctx.close();
  const o2 = await ouvrir(nav, { W, base, sombre, ancien: false });
  await o2.pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  await o2.pg.evaluate(() => {});
  const pret = await o2.pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="pret"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(pret, `${etq} « Tout est prêt » repris à son étape (position dans le nuage)`);
  if (pret) {
    const g = await o2.pg.getAttribute('[data-dm-gestes]', 'data-dm-gestes').catch(() => null);
    dit(g === 'expedier,annonces' || g === 'expedier,republier,favoris', `${etq} premiers gestes : trois au plus, ceux de l’extension seulement si elle répond`, g);
    const nP = await o2.pg.evaluate(() => { const g = document.querySelector('[data-dm-pret]'); return g ? g.querySelectorAll('[data-dm-reste]').length : null; });
    dit(nP !== null && nP <= 3, `${etq} « Tout est prêt » : trois étapes visibles au plus`, nP);
    await o2.pg.locator('[data-dm-gestes]').scrollIntoViewIfNeeded().catch(() => {});
    await shot(o2.pg, `d-${W}${sombre ? '-sombre' : ''}-3-gestes`);
    await o2.pg.click('[data-dm-geste="expedier"]').catch(() => {});
    dit(await attendre(o2.pg, async () => (main(base).vrm_parcours_nouveau || {}).fini === true, 8000), `${etq} un premier geste FINIT le parcours (jamais réimposé)`, JSON.stringify(main(base).vrm_parcours_nouveau || {}));
    dit(await attendre(o2.pg, async () => (await o2.pg.locator('[data-parcours-nouveau]').count()) === 0, 8000), `${etq} le parcours se ferme sur l’écran du geste`);
  }
  dit(!journal.erreurs.length && !o2.journal.erreurs.length, `${etq} aucune erreur`, JSON.stringify([...journal.erreurs, ...o2.journal.erreurs]).slice(0, 300));
  await o2.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist absent : npm run build'); process.exit(2); }
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const t of THEMES) {
      const sombre = t === 'sombre';
      if (PARTIES.includes('O')) await partieOffre(nav, W, sombre);
      if (PARTIES.includes('L')) await partiePlaces(nav, W, sombre);
      if (PARTIES.includes('D')) await partieDemarrage(nav, W, sombre);
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close(); srv.close();
  console.log(`\n${nOk} OK, ${ko} KO${ko ? '\n  ' + defauts.join('\n  ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
