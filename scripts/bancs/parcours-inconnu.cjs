require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA PREMIÈRE DEMI-HEURE D'UN INCONNU » (22 déc., parcours-inconnu)
//
//  Julien : « la première demi-heure d'un nouveau client refaite comme un inconnu ».
//  Un visiteur qui ne connaît RIEN de VRM, sur une base INVENTÉE (aucune donnée réelle,
//  aucune requête hors de la machine), servie à la forme réelle (GoTrue : fragment, 400
//  `email_not_confirmed`, /verify ; PostgREST : projections `data->>`, `content-range` ;
//  /api/compte?mode=parrainage { ok, ouvert, connu, nom }), à 390 tactile puis 1512 :
//    1 la page d'accueil → 2 les tarifs → 3 l'inscription (sans code, puis avec le lien de
//    parrainage) → 4 l'e-mail de confirmation (le code) → 5 le premier écran → 6 installer
//    l'extension (simulée, elle apparaît EN DIRECT) → 7 relier Vinted (un compte capté) →
//    8 premières ventes lues → 9 première publication accompagnée → 10 première offre.
//  À chaque écran, la même mesure (`MESURE`) : pleins visibles, « paire » dans un texte
//  visible, nom d'un concurrent, choix technique montré, blocs de plus de 8 mots.
//  Ce banc juge la RÈGLE (attributs data-*, nombres), jamais une formulation — sauf les mots
//  INTERDITS (paire, concurrents, vocabulaire technique), qui sont la règle elle-même.
//  Défauts corrigés le 22 déc. (chacun rouge sur l'arbre d'avant, docs/passation/2026-12-22-parcours-inconnu.md) :
//    voir les lignes « [Dn] » plus bas.
//  `SHOTS=<dossier>` (défaut : un dossier temporaire) ; `LARGEURS=390,1512` ; `BANC_DIST=<dist>` ;
//  `EXPLORER=1` imprime en plus le relevé complet de chaque écran (sans juger).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4871;
// `BANC_ORIGINE` : un serveur déjà lancé (exploration sur `vite` en développement) ; sinon dist/ servi ici.
const ORIGINE = process.env.BANC_ORIGINE || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-parcours-inconnu');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const EXPLORER = process.env.EXPLORER === '1';
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RAC, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let ko = 0, nOk = 0; const defauts = [];
const dit = (bon, quoi, det) => { if (bon) nOk++; else { ko++; defauts.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 400) : ''}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const attendre = async (pg, fn, ms = 20000, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await pg.waitForTimeout(pas); } return false; };

// ── L'inconnue (inventée) ──
const UID = '0e0e0e0e-5555-4000-8000-0000000000ee';
const EMAIL = 'camille.inconnue@exemple.invalid';
const MDP = 'Baskets-2026!';
const CODE_PARRAIN = 'K7M4QX2P';            // forme de CODE_PARRAIN_RE (8 signes, sans I, O, 0, 1)
const VINTED_UID = '765432109';
const PSEUDO = 'camille_baskets';
// La longueur du code de l'e-mail vient de LA règle (src/codeEmail/regle.js), jamais écrite en dur.
const N_CODE = Number((fs.readFileSync(path.join(RAC, 'src', 'codeEmail', 'regle.js'), 'utf8').match(/export const LONGUEUR_CODE = (\d+)/) || [])[1]) || 6;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 86400 })}.banc`;
const utilisateur = () => ({ id: UID, aud: 'authenticated', email: EMAIL, email_confirmed_at: new Date().toISOString(), created_at: new Date(Date.now() - 60000).toISOString(), identities: [{ provider: 'email' }], factors: [], user_metadata: {} });
const sessionGoTrue = () => ({ access_token: jeton(UID), refresh_token: 'r', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, token_type: 'bearer', user: utilisateur() });

// ── Le serveur des fichiers construits ──
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.zip': 'application/zip', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── La base inventée : PostgREST à la forme réelle (projections, filtres id, écritures notées) ──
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
const nouvelleBase = () => ({ lignes: [], comptes: [], ecritures: [], signup: [], verify: [], parrainLu: [], confirme: false });
const main = (base) => (base.lignes.find((l) => l.id === 'main') || {}).data || {};

async function brancher(ctx, base) {
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/supabase\.co|\/api\//.test(u)) return r.fallback(); return r.fulfill({ status: 204, body: '' }); });
  await ctx.route('**/auth/v1/**', async (route) => {
    const req = route.request(), u = new URL(req.url());
    let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) { base.signup.push(corps); return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: corps.data || {} }); }
    if (/\/resend$/.test(u.pathname)) return j(200, {});
    if (/\/verify$/.test(u.pathname)) { base.verify.push(corps.token || ''); base.confirme = true; return j(200, sessionGoTrue()); }
    if (/\/token$/.test(u.pathname) && u.searchParams.get('grant_type') === 'password') return base.confirme ? j(200, sessionGoTrue()) : j(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
    if (/\/token$/.test(u.pathname)) return j(200, sessionGoTrue());
    if (/\/user$/.test(u.pathname)) return j(200, utilisateur());
    if (/\/factors/.test(u.pathname)) return j(200, []);
    return j(200, {});
  });
  await ctx.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method(), u = new URL(req.url());
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rpc\//.test(u.pathname)) return json(null);
    if (/vinted_accounts/.test(u.pathname)) return json(m === 'GET' ? base.comptes : []);
    if (!/app_data/.test(u.pathname)) return json([]);
    if (m === 'POST' || m === 'PATCH' || m === 'PUT' || m === 'DELETE') {
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eq = /(?:^|&)id=eq\.([^&]*)/.exec(decodeURIComponent(u.search.slice(1)));
        if (m === 'PATCH' && eq && b && b.data) rows.push({ id: eq[1], data: b.data });
        for (const r of rows) { if (!r || !r.id) continue; base.ecritures.push(r.id); const i = base.lignes.findIndex((x) => x.id === r.id); const data = r.id === 'main' && i >= 0 ? { ...base.lignes[i].data, ...r.data } : r.data; if (i >= 0) base.lignes[i] = { id: r.id, data }; else base.lignes.push({ id: r.id, data }); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main', owner: UID }] : [], m === 'POST' ? 201 : 200);
    }
    const q = new URLSearchParams(u.search);
    let rows = filtrer(base.lignes.map((x) => ({ ...x, owner: UID })), q);
    if (q.get('limit')) rows = rows.slice(0, Number(q.get('limit')));
    return json(rows.map((x) => proj(x, q.get('select'))));
  });
  await ctx.route('**/api/**', (route) => {
    const u = new URL(route.request().url()); const mode = u.searchParams.get('mode') || '';
    const j = (c, b) => route.fulfill({ status: c, contentType: 'application/json', body: JSON.stringify(b) });
    if (mode === 'parrainage') { const c = u.searchParams.get('code') || ''; base.parrainLu.push(c); return j(200, c ? { ok: true, ouvert: true, connu: c === CODE_PARRAIN, nom: c === CODE_PARRAIN ? 'Sami' : null } : { ok: true, ouvert: true }); }
    if (mode === 'confidentialite') return j(200, { ok: true, uid: UID });
    if (mode === 'abonnement') return j(200, { ok: true, configure: true, obligatoire: false, proprietaire: false, acces: true, etat: 'gratuit', plan: 'gratuit', essaiDispo: true });
    if (mode === 'proprietaire') return j(200, { ok: true, proprietaire: false });
    return j(200, {});
  });
}

// L'EXTENSION SIMULÉE (même pont que demarrage-parcours) : muette tant que `localStorage.banc_ext` est vide ;
// `window.__bancExt('pasconnectee'|'connectee')` la fait APPARAÎTRE sans recharger.
const PONT = ([email, uid, version]) => {
  const etat = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  // (23 déc.) Comme la vraie : quand elle se LIE au compte VRM, elle le dit à la page (`notifierApp({ type: 'session', etat: 'liee' })`,
  // background.js, relayé par bridge.js en `{ __vmr: 'evt', evt }`) — l'app relit son état tout de suite. Sans ce signal, l'app ne
  // l'apprenait qu'au battement suivant (20 s) : rouge une fois sur deux à 1512 (« n'est pas encore branchée »).
  window.__bancExt = (e) => { try { localStorage.setItem('banc_ext', e); } catch (_) {} post({ __vmr: 'ready', version }); if (e === 'connectee') post({ __vmr: 'evt', evt: { type: 'session', etat: 'liee', email } }); };
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (ev.source !== window || !d || typeof d !== 'object' || !etat()) return;
    const connecte = etat() === 'connectee';
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte, expiree: false, email: connecte ? email : '', user_id: connecte ? uid : '', cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte, email: connecte ? email : '', user_id: connecte ? uid : '' }, vinted: null, cmds: {} } });
  });
};

// ── LA MESURE d'un écran : ce que l'inconnue VOIT (dans la fenêtre), jamais une formulation ──
// Les mots interdits SONT la règle : « paire » (décision du 11 déc.), les concurrents, le vocabulaire technique.
const MESURE = (pg, racine) => pg.evaluate((sel) => {
  const R = (sel && document.querySelector(sel)) || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && !e.closest('[aria-hidden="true"],[inert]'); };
  const pleins = [...R.querySelectorAll('[data-n-variante="plein"], .sb-btn-plein, .av-btn:not(.av-btn-exemple), .vrm-b-primaire, [data-pn-plein], [data-auth-valider]')]
    .filter((e, i, a) => vis(e) && !a.some((o) => o !== e && o.contains(e)));
  // Les blocs de texte : un élément dont le texte PROPRE (ses nœuds texte directs + ses <b>, <a> en ligne) dépasse 8 mots.
  const blocs = [];
  for (const e of R.querySelectorAll('p, li, span, div, h1, h2, h3, label, small, dd, figcaption')) {
    if (!vis(e) || e.closest('details:not([open])')) continue;
    if ([...e.children].some((c) => !/^(B|STRONG|EM|A|I|SPAN|CODE|SMALL|BR|SUP|ABBR|TIME|MARK)$/.test(c.tagName) || getComputedStyle(c).display === 'block' || getComputedStyle(c).display === 'flex')) continue;
    const t = (e.innerText || '').replace(/\s+/g, ' ').trim();
    const n = t ? t.split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)).length : 0;
    if (n > 8 && !blocs.some((b) => b.t === t)) blocs.push({ n, t: t.slice(0, 140) });
  }
  const texte = [...R.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0).map((e) => e.innerText || '').join(' \n ').replace(/\s+/g, ' ');
  // (24 déc., train app 7) Les bots d'achat que VRM LIT (Kops, Souk) sont nommés sous la ligne « lecture des achats » des
  // offres (`data-noms-bots`, décision de Julien citée dans src/abonnement/catalogueOffres.js) : une compatibilité, pas un concurrent.
  const nomsBots = [...R.querySelectorAll('[data-noms-bots]')].map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const tout = nomsBots.reduce((t, n) => t.split(n).join(' '), (R.innerText || '').replace(/\s+/g, ' '));
  const trouve = (re) => [...new Set((tout.match(re) || []).map((x) => x.toLowerCase()))];
  return {
    pleins: pleins.map((e) => (e.innerText || e.getAttribute('aria-label') || '?').trim().slice(0, 40)),
    paire: trouve(/\bpaires?\b/gi),
    concurrents: trouve(/\b(vintex|bleam|v-?tools|vtools|dotb|vinted ?pro ?tools|souk|reloop)\b/gi),
    technique: trouve(/\b(zip|json|api|supabase|jeton|token|localstorage|mode d[ée]veloppeur|non empaquet[ée]e?|webhook|cl[ée] api|chrome:\/\/extensions|manifest)\b/gi),
    blocs: blocs.sort((a, b) => b.n - a.n).slice(0, 8),
    deborde: document.documentElement.scrollWidth > innerWidth + 1,
    cles: /\b(dm|pn|tvb|ext|etq|pl|pps|auth|accueil|tarifs)\.[a-z][a-zA-Z]+\.[a-zA-Z.]+/.test(texte) || /undefined|NaN|\[object/.test(texte),
    titre: ((R.querySelector('h1') || {}).innerText || '').trim().slice(0, 60),
  };
}, racine || null);

const releves = [];
async function ecran(pg, etq, nom, racine, opts = {}) {
  await pg.waitForTimeout(opts.attente || 500);
  const me = await MESURE(pg, racine);
  releves.push({ etq, nom, ...me });
  await pg.screenshot({ path: path.join(SHOTS, `${etq.replace(/\W+/g, '')}-${nom}.png`) }).catch(() => {});
  if (EXPLORER) console.log(`   · ${etq} ${nom} :: ${JSON.stringify(me)}`);
  // Les règles de TOUS les écrans du parcours (§7, CLAUDE.md) :
  dit(me.paire.length === 0, `${etq} ${nom} : « article », jamais « paire »`, me.paire.join(','));
  dit(me.concurrents.length === 0, `${etq} ${nom} : aucun nom de concurrent`, me.concurrents.join(','));
  dit(!me.deborde, `${etq} ${nom} : rien ne déborde`);
  dit(!me.cles, `${etq} ${nom} : aucune clé de traduction ni « undefined »`);
  if (opts.unPlein !== false) dit(me.pleins.length <= 1, `${etq} ${nom} : un bouton plein au plus`, me.pleins.join(' | '));
  if (opts.technique !== false) dit(me.technique.length === 0, `${etq} ${nom} : aucun choix technique montré`, me.technique.join(','));
  return me;
}

async function contexte(nav, W, base, { sombre = false } = {}) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 945 } }), userAgent: tel ? UA_IPHONE : UA_CHROME, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await brancher(ctx, base);
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);   // (23 déc.) la case 18 ans, cochée comme la personne
  const journal = { erreurs: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 200)));
  // Un INCONNU n'a rien vu : la porte des bancs (`_porte-banc.cjs`) marque Bienvenue, la visite et « Tu vends quoi ? » comme
  // vues pour les autres bancs — ici on retire SES marques (valeur « banc ») et on pose les drapeaux qui la font taire.
  await pg.addInitScript(() => {
    try {
      for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue', 'vrm_je_vends']) { const v = localStorage.getItem(k); if (v && /"(?:at|vu)":"banc"/.test(v)) localStorage.removeItem(k); }
      for (const k of ['vrm_banc_bienvenue', 'vrm_banc_visite', 'vrm_banc_vends']) localStorage.setItem(k, '1');
    } catch (_) {}
  });
  await pg.addInitScript(PONT, [EMAIL, UID, VERSION_EXT]);
  // Chrome à l'ordinateur : l'IA du navigateur (l'API Prompt, `LanguageModel`) SIMULÉE, prête. Le téléphone n'en a pas.
  if (!tel) await pg.addInitScript(() => { window.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: async () => '{}', destroy() {} }) }; });
  return { ctx, pg, journal, tel };
}

// ════════════════════════════════════════════════════════════════════════════
//  1-4 : accueil → tarifs → inscription → le code de l'e-mail
// ════════════════════════════════════════════════════════════════════════════
async function avantCompte(nav, W, { parrain }) {
  const etq = `[${W}${parrain ? ' parrain' : ''}]`;
  const base = nouvelleBase();
  const { ctx, pg, journal, tel } = await contexte(nav, W, base);
  // 1. La page d'accueil (ou le lien de parrainage reçu d'un ami).
  await pg.goto(ORIGINE + (parrain ? `/r/${CODE_PARRAIN}` : '/'), { waitUntil: 'domcontentloaded' });
  // Le lien de parrainage (/r/CODE) mène tout droit à « Créer ton compte » ; l'adresse nue, à la page d'accueil.
  const accueil = await pg.waitForSelector(parrain ? '[data-connexion]' : '[data-accueil]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(accueil, `${etq} 1 ${parrain ? 'le lien de parrainage ouvre « Créer ton compte »' : "la page d'accueil s'ouvre"}`);
  if (!parrain) {
    await ecran(pg, etq, '01-accueil', '[data-accueil]', { attente: 1200 });
    // 2. Les tarifs : le lien du pied (ou de « Prix »).
    await pg.goto(ORIGINE + '/tarifs', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('h1', { timeout: 20000 }).catch(() => {});
    await ecran(pg, etq, '02-tarifs', null, { attente: 1200 });
    // [D1] Chaque offre porte SON geste (avant : aucune carte ne se touchait, il fallait remonter en haut de page).
    const cartes = await pg.$$eval('[data-offre]', (l) => l.map((c) => { const a = c.matches('a[data-offre-cta]') ? c : c.querySelector('a[data-offre-cta]');   /* (23 déc.) la ligne compacte EST son lien */ const r = a && a.getBoundingClientRect();
      return { offre: c.getAttribute('data-offre'), href: a ? a.getAttribute('href') : '', h: r ? Math.round(r.height) : 0, plein: !!(a && a.matches('[data-n-variante="plein"], .vrm-b-primaire')) }; }));
    dit(cartes.length === 4 && cartes.every((c) => /inscription/.test(c.href) && c.h >= 44 && !c.plein), `${etq} 2 [D1] chaque offre (quatre, 22 déc.) a son bouton « Commencer » (contour, 44 px) vers l'inscription`, JSON.stringify(cartes));
    const cta = pg.locator('[data-offre-cta]').first().or(pg.locator('a[href*="inscription"]').first()).first();
    const aCta = await cta.count();
    dit(aCta > 0, `${etq} 2 les tarifs mènent à l'inscription`);
    if (aCta) await cta.click(); else await pg.goto(ORIGINE + '/?inscription');
  } else {
  }
  // 3. L'inscription.
  const form = await pg.waitForSelector('#vrm-cx-password', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(form, `${etq} 3 le formulaire d'inscription s'ouvre`);
  if (!form) { await pg.screenshot({ path: path.join(SHOTS, `${etq.replace(/\W+/g, '')}-03-RATE.png`) }); await ctx.close(); return; }
  await pg.waitForTimeout(800);
  await ecran(pg, etq, '03-inscription', '[data-connexion]');
  // [D3] « Créer mon compte » se voit sans défiler (390 × 844), lien de parrainage compris.
  const basBouton = await pg.$eval('[data-auth-valider]', (b) => Math.round(b.getBoundingClientRect().bottom)).catch(() => 9999);
  dit(basBouton <= (tel ? 844 : 945), `${etq} 3 [D3] « Créer mon compte » visible sans défiler`, basBouton);
  if (parrain) {
    const offert = await pg.getAttribute('[data-parrain-offert]', 'data-parrain-offert').catch(() => null);
    dit(offert === 'Sami', `${etq} 3 le lien de parrainage : « Offert par Sami » se voit avant de créer le compte`, offert);
    const mots = await pg.$eval('.vrm-cx-parrain-texte', (e) => e.innerText.trim().split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length).catch(() => 99);
    dit(mots <= 8, `${etq} 3 [D2] l'avantage du parrainage en une phrase de 8 mots au plus`, mots);
  }
  await pg.fill('input[type="email"]', EMAIL);
  await pg.fill('#vrm-cx-password', MDP);
  await pg.click('[data-auth-valider]');
  // 4. L'e-mail de confirmation : l'étape du code.
  const code = await pg.waitForSelector('[data-code-email]', { timeout: 15000 }).then(() => true).catch(() => false);
  dit(code, `${etq} 4 après l'inscription : « Vérifie ton e-mail » (le code)`);
  const s = base.signup[0] || {};
  dit(parrain ? (s.data && s.data.parrain) === CODE_PARRAIN : !(s.data && s.data.parrain), `${etq} 3 le code de parrainage suit le compte ${parrain ? '(user_metadata.parrain)' : '(aucun sans lien)'}`, JSON.stringify(s.data || {}));
  await ecran(pg, etq, '04-code-email', '[data-code-email]', { attente: 800 });
  // Le code reçu par e-mail : 6 chiffres tapés (la vraie forme : POST /verify type signup).
  await pg.locator('[data-code-champ]').first().focus().catch(() => {});
  await pg.keyboard.type('48291736051'.slice(0, N_CODE), { delay: 40 });
  const dedans = await attendre(pg, async () => !(await pg.locator('[data-code-email]').count()) && !(await pg.locator('[data-connexion]').count()), 20000);
  dit(dedans && base.verify.length >= 1, `${etq} 4 le code juste ouvre VRM`, JSON.stringify({ verify: base.verify, dedans }));
  dit(!journal.erreurs.length, `${etq} 1-4 aucune erreur JavaScript`, journal.erreurs.slice(0, 2).join(' | '));
  if (!parrain) await apresCompte(pg, etq, base, journal, tel);
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
//  5-10 : le premier écran → extension → Vinted → ventes lues → publication → offre
// ════════════════════════════════════════════════════════════════════════════
async function apresCompte(pg, etq, base, journal, tel) {
  // 5. Le premier écran : la bienvenue (une fois), puis « Bien démarrer ».
  const bienvenue = await pg.waitForSelector('[data-pps-accueil], [data-parcours-nouveau]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(bienvenue, `${etq} 5 le premier écran accueille (bienvenue ou « Bien démarrer »)`);
  // Un compte neuf ne reçoit pas l'ancien questionnaire (« Tu vends quoi ? 1 sur 7 », Ma configuration) : un seul accueil.
  dit(!(await pg.locator('[data-configuration]').count()), `${etq} 5 aucun questionnaire de 7 questions (Ma configuration) pour un compte neuf`);
  if (!bienvenue) {
    await pg.screenshot({ path: path.join(SHOTS, `${etq.replace(/\W+/g, '')}-05-RATE.png`) }).catch(() => {});
    console.log('   · 05 base : ' + JSON.stringify({ ecritures: [...new Set(base.ecritures)], main: Object.keys(main(base)), pn: main(base).vrm_parcours_nouveau || null, bv: main(base).vrm_bienvenue_vue || null, cf: main(base).vrm_configuration || null, pl: main(base).vrm_plateformes || null }).slice(0, 1500));
    console.log('   · 05 local : ' + JSON.stringify(await pg.evaluate(() => Object.keys(localStorage).filter((k) => /parcours|bienvenue|config|plateforme|premier|proprio|pps|demarr/i.test(k)).map((k) => k + '=' + String(localStorage.getItem(k)).slice(0, 80)))).slice(0, 1500));
    console.log('   · 05 vu : ' + JSON.stringify(await pg.evaluate(() => ({ url: location.href, session: !!localStorage.getItem('vrm_session'), texte: document.body.innerText.slice(0, 300), attrs: [...document.querySelectorAll('[data-parcours-nouveau],[data-pps-accueil],[data-bienvenue],[data-connexion],[data-code-email]')].map((e) => e.outerHTML.slice(0, 80)) }))).slice(0, 900));
  }
  if (await pg.locator('[data-pps-accueil]').count()) {
    await ecran(pg, etq, '05-bienvenue', '[data-pps-accueil]', { attente: 900 });
    await pg.click('[data-pps-passer]').catch(() => {});
  }
  const sommaire = await pg.waitForSelector('[data-parcours-nouveau]', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(sommaire, `${etq} 5 « Bien démarrer » s'ouvre seul`);
  if (!sommaire) return;
  await ecran(pg, etq, '05-sommaire', '[data-parcours-nouveau]');
  const etape = () => pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null);
  const suivant = async (vers, ms = 8000) => { await pg.click('[data-pn-plein]'); return attendre(pg, async () => (await etape()) === vers, ms); };
  // (23 déc.) Un plein qui est un LIEN (« Installer Orion » au téléphone, « Ajouter l'extension ») mène hors de VRM : l'inconnue
  // avance alors par « Passer cette étape » / « Plus tard » (`data-pn-continuer`), qui doit SE VOIR (≥ 44 px, dans l'écran).
  const pleinEstLien = () => pg.$eval('[data-pn-plein]', (b) => b.tagName === 'A').catch(() => false);
  const continuerVisible = () => pg.$eval('[data-pn-continuer]', (b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(b).visibility !== 'hidden'; }).catch(() => false);
  dit(await suivant('plateformes'), `${etq} 5 « Commencer » : « Tu vends où ? »`);
  await ecran(pg, etq, '05-plateformes', '[data-parcours-nouveau]');
  // 6. L'extension. (22 déc., « Ton premier résultat » — la vidéo que Julien veut appliquer : un premier résultat avant
  // l'offre ; l'offre vient APRÈS les comptes et le résultat, docs/passation/2026-12-22-premier-resultat.md.)
  dit(await suivant('extension'), `${etq} 5 « Continuer » : l'extension (l'offre vient après le premier résultat)`);
  await ecran(pg, etq, '06-extension', '[data-parcours-nouveau]', { attente: 900 });
  if (!tel) {
    await pg.evaluate(() => window.__bancExt('pasconnectee'));
    await attendre(pg, async () => ['brancher', 'attente', 'pasconnectee'].includes(await pg.getAttribute('[data-dm-ext-etat]', 'data-dm-ext-etat')), 15000);
    await ecran(pg, etq, '06-extension-la', '[data-parcours-nouveau]');
    await pg.evaluate(() => window.__bancExt('connectee'));
    await attendre(pg, async () => (await pg.getAttribute('[data-dm-ext-etat]', 'data-dm-ext-etat')) === 'fait', 15000);
    await ecran(pg, etq, '06-extension-branchee', '[data-parcours-nouveau]');
  }
  // 7. Relier Vinted.
  let versComptes;
  if (await pleinEstLien()) {
    // Au téléphone l'extension s'installe ailleurs (Orion, l'ordinateur) : « Passer cette étape » se voit et fait avancer.
    dit(await continuerVisible(), `${etq} 6 le plein est un lien (${tel ? 'Orion' : 'l’extension'}) : « Passer cette étape » se voit sans défiler`);
    await pg.click('[data-pn-continuer]');
    versComptes = await attendre(pg, async () => (await etape()) !== 'extension', 10000);
  } else versComptes = await suivant('comptes', 10000);
  dit(versComptes, `${etq} 7 après l'extension, le parcours avance (${await etape()})`);
  if (await etape() === 'comptes') {
    await ecran(pg, etq, '07-vinted-attente', '[data-parcours-nouveau]', { attente: 900 });
    // Un compte Vinted capté par l'extension (vinted_accounts), puis ses ventes lues.
    base.comptes.push({ id: VINTED_UID, owner: UID, login: PSEUDO, username: PSEUDO, vinted_user_id: VINTED_UID, updated_at: new Date().toISOString() });
    await attendre(pg, async () => (await pg.locator('[data-parcours-nouveau]').innerText()).includes(PSEUDO), 20000);
    await ecran(pg, etq, '07-vinted-relie', '[data-parcours-nouveau]');
    // 8. Les premières ventes lues : la page de vinted.fr ouverte, l'extension écrit ses lignes (forme réelle, harvest_*).
    semerVinted(base);
    const lu = await attendre(pg, async () => (await pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape')) !== 'comptes' || /\b3\b/.test(await pg.locator('[data-parcours-nouveau]').innerText()), 25000);
    dit(lu, `${etq} 8 les premières ventes lues se voient (3)`);
    await ecran(pg, etq, '08-ventes-lues', '[data-parcours-nouveau]');
  }
  // Fin du parcours : les pleins jusqu'à VRM.
  const vues = [];
  for (let i = 0; i < 8 && await pg.locator('[data-parcours-nouveau]').count(); i++) {
    const e = await etape(); if (e && vues[vues.length - 1] !== e) vues.push(e);
    if (e === 'resultat') await ecran(pg, etq, '08-resultat', '[data-parcours-nouveau]', { attente: 900 });
    if (e === 'offre') await ecran(pg, etq, '08-offre', '[data-parcours-nouveau]', { attente: 900 });
    if ((await etape()) === 'pret' || (await etape()) === 'fin') {
      await ecran(pg, etq, '08-pret', '[data-parcours-nouveau]');
      // [D4] (Julien, 22 déc.) Les fonctions IA découvertes une fois : ordinateur + Chrome ; au téléphone la phrase et le lien.
      const ia = await pg.evaluate(() => { const g = document.querySelector('[data-ia-ordi]'); return g ? { ici: g.getAttribute('data-ia-ordi'), fonctions: g.querySelectorAll('[data-ia-fonction]').length,
        phrase: !!document.querySelector('[data-ia-ordi-phrase]'), offre: !!document.querySelector('[data-ia-ordi-offre]'), lien: !!document.querySelector('[data-ia-ordi-lien]'), detourage: /d[ée]tour|retouch/i.test(g.closest('section, div').innerText) } : null; });
      dit(ia && ia.fonctions === 2, `${etq} 8 [D4] les deux fonctions IA se découvrent sur « Tout est prêt »`, JSON.stringify(ia));
      dit(ia && (tel ? ia.phrase && ia.lien && ia.ici === 'ailleurs' : !ia.phrase && !ia.lien && ia.ici === 'ici'), `${etq} 8 [D4] ${tel ? 'téléphone : « ordinateur, avec Chrome » + le lien pour l’ordinateur' : 'Chrome avec l’IA : aucune phrase'}`, JSON.stringify(ia));
      // (23 déc.) En Gratuit (le parcours continue en Gratuit), l'IA n'est pas dans l'offre : dit par la phrase du PLAN, jamais par
      // celle de l'appareil (le Chrome de l'ordinateur sait). Au téléphone, la phrase de l'appareil seule.
      dit(ia && (tel ? !ia.offre : ia.offre), `${etq} 8 [D4] ${tel ? 'téléphone : pas de seconde phrase' : 'Gratuit sur Chrome : « Comprise dans l’offre Tout VRM »'}`, JSON.stringify(ia));
      dit(ia && !ia.detourage, `${etq} 8 [D4] le détourage n'est pas rangé avec l'IA (il marche partout)`, JSON.stringify(ia));
      if (tel && ia && ia.lien) {
        await pg.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
        await pg.click('[data-ia-ordi-lien]');
        const copie = await attendre(pg, async () => ['copie', 'passu'].includes(await pg.getAttribute('[data-ia-ordi-lien]', 'data-ia-ordi-lien')), 4000);
        dit(copie, `${etq} 8 [D4] « M'envoyer le lien » copie l'adresse (aucun e-mail)`);
      }
    }
    if (await pleinEstLien()) await pg.click('[data-pn-continuer]').catch(() => {}); else await pg.click('[data-pn-plein]').catch(() => {});
    await pg.waitForTimeout(900);
  }
  // L'offre n'est jamais montrée avant le premier résultat (`avantOffre`) ; vue, elle vient après lui.
  dit(!vues.includes('offre') || (vues.includes('resultat') && vues.indexOf('resultat') < vues.indexOf('offre')), `${etq} 8 le premier résultat avant l'offre`, vues.join(' → '));
  dit(!(await pg.locator('[data-parcours-nouveau]').count()), `${etq} 8 « Bien démarrer » se ferme sur VRM`);
  await ecran(pg, etq, '08-premier-vrm', null, { attente: 2500, unPlein: false });
  await pg.goto(ORIGINE + '/?tab=ventes', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3500);
  await ecran(pg, etq, '08-ventes', null, { unPlein: false });
  // 9. La première publication accompagnée (« Publier ailleurs » : un article Vinted vers Leboncoin).
  await pg.goto(ORIGINE + '/?tab=annonces', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3500);
  await ecran(pg, etq, '09-annonces', null, { unPlein: false });
  await fermerCompteRelie(pg, etq);
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:publier-ailleurs', { detail: {} })));
  const pa = await pg.waitForSelector('[data-publier-ailleurs]', { timeout: 10000 }).then(() => true).catch(() => false);
  dit(pa, `${etq} 9 « Publier ailleurs » s'ouvre`);
  if (pa) {
    await ecran(pg, etq, '09-publier-choix', '[data-publier-ailleurs]');
    const premier = pg.locator('[data-publier-ailleurs] [data-pa-choix-liste] button').first();
    if (await premier.count()) { await premier.click(); await pg.waitForTimeout(1500); await ecran(pg, etq, '09-publier-fiche', '[data-publier-ailleurs]'); }
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
  }
  // 10. La première offre d'une acheteuse : Messages, puis la conversation.
  await pg.goto(ORIGINE + '/?tab=messages', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3500);
  await ecran(pg, etq, '10-messages', null, { unPlein: false });
  // (23 déc.) La rangée d'une conversation porte `data-conv` (liste par compte, src/ecrans/Comptabilite.jsx) ou, dans le fil
  // « Tous » (src/ecrans/FilsTous.jsx, l'écran actuel), `data-fil` + `data-cible` qui nomme ses conversations — l'ancien
  // sélecteur (`data-conv-id`, `data-conversation`) ne désignait rien.
  // ⚠️ (24 déc., finitions-offres) RÈGLE À JOUR : depuis le 23 déc. (Julien, « arbitrages n° 2 et inventaire final » :
  // « Messages lus NETS, ses réponses à la main permises par le serveur ») le Gratuit voit ses Messages NETS, pas en aperçu
  // (src/abonnement/offresApp.js `ECRANS_DETAIL_GRATUIT` inclut 'messages'). Toucher une conversation ouvre donc LE VRAI FIL
  // (`.vrm-chat-panel` : l'offre lisible, ses gestes), plus une carte d'aperçu `[data-carte-apercu]`. Avant (décision du 21 déc.)
  // Messages était flouté et la conversation ouvrait la carte d'offre — ce banc jugeait cet ancien état. On juge maintenant
  // le fil net : l'offre lisible, au moins un geste, et JAMAIS les mots d'un abonnement fini (une nouvelle cliente n'a rien perdu).
  const conv = pg.locator(`[data-conv="${CONV}"], [data-fil][data-cible*="${CONV}"]`).first();
  const aConv = await attendre(pg, async () => (await conv.count()) > 0, 10000);
  dit(aConv, `${etq} 10 la conversation de l'offre se trouve dans Messages`, aConv ? '' : JSON.stringify(await pg.evaluate(() => ({ convs: [...document.querySelectorAll('[data-conv], [data-fil][data-cible]')].map((e) => e.getAttribute('data-conv') || e.getAttribute('data-cible')).slice(0, 5), rangs: document.querySelectorAll('.vrm-inbox-row').length, vide: (document.querySelector('[data-attente-ecran="messages"]') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300) }))));
  if (aConv) {
    await conv.click({ force: true }).catch(() => {}); await pg.waitForTimeout(1500);
    const fil = await pg.evaluate(() => { const p = document.querySelector('.vrm-chat-panel'); if (!p) return null; const t = (p.innerText || '').replace(/\s+/g, ' ');
      const gestes = p.querySelectorAll('button:not([disabled]), [data-agir], [data-rr-utiliser], .vrm-mp-envoyer, [data-chat-accepter]').length;
      return { texte: t.slice(0, 220), gestes, offre: /70/.test(t), apercu: !!document.querySelector('[data-carte-apercu]') }; });
    dit(fil && fil.offre && !/pris fin|reprends l.abonnement|reprendre l.abonnement/i.test(fil.texte), `${etq} 10 en Gratuit, la conversation s'ouvre NETTE (l'offre lisible), jamais « abonnement a pris fin »`, JSON.stringify(fil));
    await ecran(pg, etq, '10-offre', null, { unPlein: false });
    dit(fil && fil.gestes >= 1, `${etq} 10 la conversation nette porte au moins un geste (répondre, accepter…)`, fil && fil.gestes);
  }
  dit(!journal.erreurs.length, `${etq} 5-10 aucune erreur JavaScript`, journal.erreurs.slice(0, 2).join(' | '));
}

// (23 déc.) « camille_baskets est relié à VRM » (src/CompteRelie.jsx, une fois par compte neuf) s'ouvre par-dessus le premier
// écran après « Bien démarrer » : l'inconnue la lit (mesurée comme tout écran) puis la ferme, comme elle le ferait.
async function fermerCompteRelie(pg, etq) {
  const sel = '[data-compte-relie-feuille]';
  if (!(await pg.locator(sel).count())) return;
  await ecran(pg, etq, '09-compte-relie', sel);
  const fermer = pg.locator(`${sel} [data-cr-fermer], ${sel} button:has-text("Fermer")`).first();
  if (await fermer.count()) await fermer.click().catch(() => {}); else await pg.keyboard.press('Escape');
  dit(await attendre(pg, async () => !(await pg.locator(sel).count()), 5000), `${etq} 9 la feuille « compte relié » se ferme`);
}

// Ce que l'extension écrit après la première visite de vinted.fr (forme réelle, cf. agir-si-connecte, _base-demo-v4) :
// 12 annonces, 3 ventes (1 à envoyer), une conversation avec une offre en attente.
const CONV = '7300777', TX_OFFRE = '8800777', OFFRE = '9900777';
function semerVinted(base) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), u = VINTED_UID;
  const MODELES = ['Nike Dunk Low', 'Adidas Samba OG', 'New Balance 550', 'Asics Gel-1130', 'Salomon XT-6', 'Vans Old Skool'];
  const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Salomon', 'Vans'];   // la marque entière (« New Balance », jamais « New »)
  const items = Array.from({ length: 12 }, (_, i) => ({ id: 92000001 + i, title: `${MODELES[i % 6]} taille ${38 + (i % 6)}`, brand_title: MARQUES[i % 6], size_title: String(38 + (i % 6)), status: 'Très bon état',
    price: { amount: String(45 + i * 5) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, is_reserved: false, favourite_count: i % 4, view_count: 10 + i, created_at_ts: iso(t - (i + 1) * 864e5),
    photo: { url: `https://images1.vinted.net/t/${92000001 + i}/f800/p.jpeg?s=banc`, high_resolution: { timestamp: Math.floor((t - (i + 1) * 864e5) / 1000) } } }));
  const order = (tx, title, status, tus, prix, j) => ({ transaction_id: Number(tx), title, status, transaction_user_status: tus, price: { amount: String(prix) + '.0', currency_code: 'EUR' }, date: iso(t - j * 864e5), item_id: 93000000 + Number(tx) % 1000, photo: { url: `https://images1.vinted.net/t/o${tx}.jpg` } });
  const rows = [
    { id: `harvest_${u}_listings`, data: { uid: u, type: 'listings', capturedAt: iso(t - 60000), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
    { id: `harvest_${u}_enligne`, data: { capturedAt: iso(t - 60000), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } },
    { id: `harvest_${u}_orders_sold`, data: { uid: u, type: 'orders_sold', capturedAt: iso(t - 60000), nItems: 3, payload: { order_details_enabled: true, pagination: {}, my_orders: [
      order('8800701', 'Nike Dunk Low taille 40', 'Le paiement a été validé', 'needs_action', 85, 0), order('8800702', 'Adidas Samba OG taille 41', 'Colis en cours d\'acheminement', 'waiting', 70, 3), order('8800703', 'Vans Old Skool taille 42', 'Commande finalisée', 'completed', 40, 9)] } } },
    { id: `harvest_${u}_orders_purchased`, data: { uid: u, type: 'orders_purchased', capturedAt: iso(t - 60000), nItems: 0, payload: { my_orders: [] } } },
    { id: `harvest_${u}_profile`, data: { capturedAt: iso(t - 60000), payload: { user: { id: Number(u), login: PSEUDO, feedback_reputation: 1 } } } },
    { id: `harvest_${u}_inbox`, data: { uid: u, type: 'inbox', domain: 'www.vinted.fr', nItems: 1, capturedAt: iso(t - 60000), payload: { conversations: [{ id: Number(CONV), unread: true, updated_at: iso(t - 4 * 60000), description: 'Je vous propose 70 €', opposite_user: { id: 5077, login: 'acheteuse_nina' }, item_photos: [] }], pagination: {} } } },
    { id: `harvest_${u}_conv_${CONV}`, data: { uid: u, type: 'conv', capturedAt: iso(t - 60000), payload: { conversation: { id: Number(CONV), allow_reply: true, opposite_user: { id: 5077, login: 'acheteuse_nina' }, transaction: { id: Number(TX_OFFRE), item_id: items[0].id, item_title: items[0].title, offer_price: { amount: '70.0', currency_code: 'EUR' } },
      messages: [
        { entity_type: 'message', created_at_ts: Math.round((t - 30 * 60000) / 1000), entity: { id: 1, body: 'Bonjour, toujours disponible ?', user_id: 5077 } },
        { entity_type: 'offer_request_message', created_at_ts: Math.round((t - 5 * 60000) / 1000), entity: { offer_request_id: Number(OFFRE), transaction_id: Number(TX_OFFRE), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5077, status_title: 'En attente' } },
      ] } } } },
  ];
  for (const r of rows) { const i = base.lignes.findIndex((x) => x.id === r.id); if (i >= 0) base.lignes[i] = r; else base.lignes.push(r); }
}

(async () => {
  if (!process.env.BANC_ORIGINE && !fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance d’abord `npm run build` (ou BANC_DIST).'); process.exit(1); }
  if (!process.env.BANC_ORIGINE) await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      for (const parrain of liste('PARRAIN', '0,1').map((x) => x === '1')) { try { await avantCompte(nav, W, { parrain }); } catch (e) { dit(false, `[${W}] parcours (parrain=${parrain})`, e.message.slice(0, 300)); } }
    }
  } finally { await nav.close(); srv.close(); }
  if (EXPLORER) fs.writeFileSync(path.join(SHOTS, 'releves.json'), JSON.stringify(releves, null, 1));
  console.log(`\n${nOk} OK · ${ko} KO — captures : ${SHOTS}`);
  if (ko) console.log('Défauts :\n - ' + [...new Set(defauts)].join('\n - '));
  process.exit(ko ? 1 : 0);
})();
