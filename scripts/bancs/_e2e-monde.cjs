// ════════════════════════════════════════════════════════════════════════════
//  LE MONDE DU BANC E2E (11 nov.) — faux vinted.fr, faux Supabase, vrm.center
//
//  Un seul serveur HTTPS LOCAL qui répond sous les VRAIS noms (le DNS de
//  Chromium est redirigé par `--host-resolver-rules`, rien ne sort) :
//    · lgonxzrzjcqthjtbdpzo.supabase.co : GoTrue (mot de passe, renouvellement,
//      `/user`) et un PostgREST À ÉTAT (`_minipgrest.cjs` pour les lectures :
//      projection `select=`, filtres, `or=`, `Range`) ; les écritures portent
//      l'`owner` du jeton (RLS), une lecture ne rend que les lignes du vendeur ;
//    · vrm.center : le vrai `dist/` (l'app construite) et des routes `api/`
//      réduites à ce que l'app attend pour démarrer ;
//    · www.vinted.fr : des pages HTML et l'API v2 à la forme RÉELLE (reprise des
//      audits : `users/current`, `wardrobe/{id}/items`, `my_orders`, `inbox`,
//      `item_upload/items/{id}`). Le compte qui parle est celui du cookie
//      `access_token_web` (JWT, `account_id`) — comme Vinted, et comme la garde
//      de l'extension le lit. Chaque requête est NOTÉE (méthode, chemin, compte
//      du cookie, `Authorization`), avec combien sont EN VOL en même temps.
//  Données INVENTÉES (le dépôt est public). Aucun jeton réel.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), https = require('https');
const { execFileSync } = require('child_process');
const { servir } = require('./_minipgrest.cjs');
const { metaVersData } = require('./_meta.cjs');

const SUPA = 'lgonxzrzjcqthjtbdpzo.supabase.co';
const HOTES = ['vrm.center', SUPA, 'www.vinted.fr', 'images1.vinted.net', 'kops.gg', 'api.kops.gg'];   // (1er janv. 2027) kops : servis quand le banc pose `st.kops`

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (p) => `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u(p)}.c2lnbmF0dXJl`;
const lireJwt = (t) => { try { return JSON.parse(Buffer.from(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); } catch (_) { return null; } };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.zip': 'application/zip', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.wasm': 'application/wasm' };

function certificat(dir) {
  const k = path.join(dir, 'cle.pem'), c = path.join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '/CN=vrm.center',
    '-addext', 'subjectAltName=' + HOTES.map((h) => 'DNS:' + h).join(',')], { stdio: 'ignore' });
  return { key: fs.readFileSync(k), cert: fs.readFileSync(c) };
}

// Le jeton de session Vinted (cookie `access_token_web`) : un JWT dont
// `account_id` est le compte connecté — la seule chose que l'extension en lit.
const jetonVinted = (uid) => jwt({ account_id: Number(uid), sub: String(uid), exp: Math.floor(Date.now() / 1000) + 7200, scope: 'user' });

// ── Les données Vinted inventées, À LA FORME RÉELLE ─────────────────────────
// (formes reprises de audit-baisse-prix, audit-moisson-dressing, audit-forme-capture)
function annonceVinted(id, { titre, prix, uid, login, cree, photos }) {
  return {
    id: Number(id), title: titre, price: { amount: String(prix.toFixed ? prix.toFixed(1) : prix), currency_code: 'EUR' },
    brand_title: 'Nike', size_title: '42', status: 'Très bon état', is_closed: false, is_hidden: false, is_draft: false, is_reserved: false,
    url: `https://www.vinted.fr/items/${id}-annonce`, favourite_count: 3, view_count: 40,
    // (19 déc.) `photos` : les adresses de SES photos (le banc des gestes : la même annonce partout), sinon une seule.
    photos: Array.isArray(photos) && photos.length ? photos.map((u, k) => ({ id: Number(id) * 10 + k, url: u, full_size_url: u, is_main: k === 0 })) : [{ id: Number(id) * 10, url: `https://images1.vinted.net/t/${id}/f800/photo.jpeg`, full_size_url: `https://images1.vinted.net/t/${id}/f800/photo.jpeg`, is_main: true }],
    user: { id: Number(uid), login }, created_at_ts: cree != null ? cree : Math.floor(Date.now() / 1000) - 86400,
  };
}
function venteVinted(tx, { titre, prix, itemId, statut = 'Commande payée', status = 220 }) {
  return {
    transaction_id: Number(tx), conversation_id: Number(tx) + 1, title: titre, status: statut, transaction_user_status: 'needs_action',
    date: '2026-11-10T09:12:00+01:00', price: { amount: String(prix.toFixed(1)), currency_code: 'EUR' },
    photo: { url: `https://images1.vinted.net/t/${itemId}/f800/photo.jpeg` }, item_id: Number(itemId), status_code: status,
  };
}

function monde({ tls, port, dist, comptes, journal, vintedPlus, pagePlus, bearer }) {
  // comptes : { [uid]: { login, annonces:[{id,titre,prix}], ventes:[{tx,titre,prix,itemId}] } }
  const st = {
    tables: { app_data: [], vinted_accounts: [] }, n: 0,
    vinted: [], enVol: 0, maxEnVol: 0,
    // réglages injectables : réponse forcée par chemin (429…)
    forcer: [],                 // [{ m:'PUT', re:/item_upload/, status:429, fois:1 }]
    prix: {},                   // id → prix courant (PUT le change)
    ecritures: [],              // chaque écriture PostgREST (table, ids, src)
    api: [],                    // appels vrm.center/api
  };
  for (const [uid, c] of Object.entries(comptes)) for (const a of c.annonces || []) st.prix[a.id] = a.prix;
  const noter = (e) => { if (journal) journal.push(Object.assign({ t: Date.now() }, e)); };
  const quiParle = (req) => { const o = String(req.headers.origin || ''); return /^chrome-extension:/.test(o) ? 'ext' : /vrm\.center/.test(o) ? 'app' : o || 'serveur'; };
  const qui = (req) => { const p = lireJwt(String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')); return p && p.role === 'authenticated' && p.exp * 1000 > Date.now() ? p : null; };
  const rep = (res, code, corps, en = {}) => {
    if (res.writableEnded || res.destroyed) return;
    const b = typeof corps === 'string' || Buffer.isBuffer(corps) ? corps : JSON.stringify(corps);
    res.writeHead(code, Object.assign({ 'content-type': typeof corps === 'string' && /^\s*</.test(corps) ? 'text/html; charset=utf-8' : 'application/json',
      'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': 'content-range' }, en, res.__cors ? { 'access-control-allow-origin': res.__cors, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'accept, content-type, x-csrf-token, x-anon-id, x-banc-site' } : {}));
    res.end(b);
  };
  // ── GoTrue ──
  const USERS = new Map();      // email → { id, email, mdp }
  const session = (u) => ({ access_token: jwt({ sub: u.id, email: u.email, role: 'authenticated', session_id: 's' + (++st.n), exp: Math.floor(Date.now() / 1000) + 3600 }), refresh_token: 'r-' + u.id + '-' + (++st.n), expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: { id: u.id, email: u.email, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {} } });
  const jetons = new Map();     // refresh → user
  const ouvrir = (u) => { const s = session(u); jetons.set(s.refresh_token, u); return s; };
  const cle = (t) => (t === 'vinted_accounts' ? 'vinted_user_id' : 'id');
  const supabase = (req, res, url, corps) => {
    const q = url.searchParams, p = url.pathname, m = req.method, src = quiParle(req);
    if (m === 'OPTIONS') return rep(res, 204, '');
    if (p === '/auth/v1/settings') return rep(res, 200, { external: { email: true, google: false, discord: false }, disable_signup: false });
    if (p === '/auth/v1/token') {
      let j = {}; try { j = JSON.parse(corps || '{}'); } catch (_) {}
      if (q.get('grant_type') === 'password') {
        const u = USERS.get(String(j.email || '').toLowerCase());
        if (!u || u.mdp !== j.password) return rep(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
        noter({ k: 'auth', src, action: 'mot de passe' });
        return rep(res, 200, ouvrir(u));
      }
      if (q.get('grant_type') === 'refresh_token') {
        // (21 nov., banc connexion-extension) une panne passagère de GoTrue : 503 tant que `panneRenouv` > 0.
        if (st.panneRenouv > 0) { st.panneRenouv--; noter({ k: 'auth', src, action: 'PANNE 503' }); return rep(res, 503, { message: 'upstream unavailable' }); }
        const u = jetons.get(j.refresh_token);
        if (!u) return rep(res, 400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        return rep(res, 200, ouvrir(u));
      }
    }
    if (p === '/auth/v1/user') { const u = qui(req); return u ? rep(res, 200, { id: u.sub, email: u.email, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', identities: [], app_metadata: { provider: 'email' }, user_metadata: {} }) : rep(res, 401, { msg: 'invalid JWT' }); }
    if (p.startsWith('/auth/v1/')) return rep(res, 200, {});
    if (p.startsWith('/rest/v1/rpc/')) return rep(res, 200, null);
    const t = p.replace('/rest/v1/', ''), u = qui(req);
    if (!st.tables[t]) st.tables[t] = [];
    const rows = st.tables[t];
    const k = cle(t);
    const miens = () => rows.filter((r) => u && r.owner === u.sub);
    if (m === 'GET' || m === 'HEAD') {
      if (!u) return rep(res, 200, []);
      // `meta->>k` (colonne calculée par la base, migration 004) : relu dans `data`, même règle que le SQL.
      const r = servir(miens(), metaVersData(url.toString()), req.headers);
      // `select=*` : TOUTE la ligne (le mini PostgREST ne rend que les colonnes d'app_data).
      const sel = q.get('select');
      if (!sel || sel === '*') {
        const l = miens(); const ref = l.map((x, i) => Object.assign({ __ref: i }, x));
        const u2 = new URL(metaVersData(url.toString())); u2.searchParams.set('select', '__ref');
        r.body = servir(ref, u2.toString(), req.headers).body.map((x) => Object.assign({}, l[x.__ref]));
      }
      noter({ k: 'rest', src, m, t, q: url.search.slice(0, 160), n: r.body.length });
      return rep(res, 200, r.body, { 'content-range': r.range });
    }
    if (!u) return rep(res, 401, { code: '42501', message: 'new row violates row-level security policy' });
    let corpsJ = null; try { corpsJ = corps ? JSON.parse(corps) : null; } catch (_) {}
    if (m === 'POST') {
      const arr = Array.isArray(corpsJ) ? corpsJ : corpsJ ? [corpsJ] : [];
      // `on_conflict=owner,id` (cloisonné) : la ligne est celle du vendeur du jeton.
      const conflit = (q.get('on_conflict') || k).split(',').filter((x) => x !== 'owner')[0] || k;
      for (const r0 of arr) {
        if (!r0 || r0[conflit] == null) continue;
        const i = rows.findIndex((x) => String(x[conflit]) === String(r0[conflit]));
        if (i >= 0 && rows[i].owner !== u.sub) return rep(res, 403, { code: '42501', message: 'row-level security' });
        // Les défauts de la vraie table (`id` par séquence pour vinted_accounts, schema-exemple.sql).
        const defauts = i < 0 && t === 'vinted_accounts' ? { id: ++st.n, login: null } : {};
        const ligne = Object.assign(defauts, i >= 0 ? rows[i] : {}, r0, { owner: u.sub, updated_at: new Date().toISOString() });
        if (i >= 0) rows[i] = ligne; else rows.push(ligne);
        st.ecritures.push({ t, id: String(r0[conflit]), src, at: Date.now() });
      }
      noter({ k: 'rest', src, m, t, ids: arr.map((x) => x && x[conflit]).join(',').slice(0, 200) });
      const pref = String(req.headers.prefer || '');
      return rep(res, 201, /return=representation/.test(pref) ? arr : '');
    }
    if (m === 'PATCH' || m === 'DELETE') {
      const vis = servir(miens(), metaVersData(url.toString()).replace(/([?&])select=[^&]*/, '$1'), {}).body.map((r) => r[k]);
      const touches = rows.filter((r) => r.owner === u.sub && vis.includes(r[k]));
      if (m === 'DELETE') { st.tables[t] = rows.filter((r) => !touches.includes(r)); }
      else for (const r of touches) { Object.assign(r, corpsJ || {}, { owner: u.sub, updated_at: new Date().toISOString() }); st.ecritures.push({ t, id: String(r[k]), src, at: Date.now() }); }
      noter({ k: 'rest', src, m, t, n: touches.length });
      return rep(res, m === 'DELETE' ? 204 : 200, /return=representation/.test(String(req.headers.prefer || '')) ? touches : '');
    }
    return rep(res, 200, []);
  };
  // ── vrm.center ──
  const vrm = (req, res, url, corps) => {
    const p = url.pathname;
    if (p.startsWith('/api/')) {
      st.api.push({ p, q: url.search, m: req.method, src: quiParle(req), corps: String(corps || '').slice(0, 4000) });
      if (req.method === 'OPTIONS') return rep(res, 204, '');
      if (p === '/api/sante') return rep(res, 200, { ok: true });
      const u = qui(req);
      if (st.compte && p === '/api/compte' && st.compte(req, res, url, corps, { u, rep, noter })) return undefined;   // (1er janv. 2027) une vraie route de api/, posée par le banc
      if (p === '/api/compte' && url.searchParams.get('mode') === 'equipe') return rep(res, 200, { ok: false, erreur: 'non-installe' });
      if (p === '/api/compte' && url.searchParams.get('mode') === 'abonnement') return rep(res, 200, { ok: true, proprietaire: true, acces: true, statut: 'active', configure: true });
      if (p === '/api/compte' && url.searchParams.get('mode') === 'session-extension') {
        // Le serveur fabrique une session À PART pour le même compte (lien magique
        // échangé côté serveur en production) : une famille de jetons à elle.
        const usr = u && [...USERS.values()].find((x) => x.id === u.sub);
        if (req.method !== 'POST' || !usr) return rep(res, 401, { erreur: 'session' });
        const s = ouvrir(usr);
        st.sessionsExtension = (st.sessionsExtension || 0) + 1;
        return rep(res, 200, { ok: true, session: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user_id: usr.id, email: usr.email } });
      }
      if (p === '/api/compte') return rep(res, 200, { ok: true, uid: u ? u.sub : undefined, acces: true, statut: 'active', abonne: true, plan: 'pro', offre: 'pro' });
      return rep(res, 200, { ok: true });
    }
    if (p === '/sw.js') return rep(res, 404, '');
    let f = p; if (f === '/' || !path.extname(f)) f = '/index.html';
    const fp = path.join(dist, f);
    if (!fp.startsWith(dist) || !fs.existsSync(fp)) return rep(res, 404, '');
    res.writeHead(200, { 'content-type': TYPES[path.extname(fp)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(fp).pipe(res);
  };
  // ── www.vinted.fr ──
  const cookieUid = (req) => {
    const c = String(req.headers.cookie || '');
    const m = /(?:^|;\s*)access_token_web=([^;]+)/.exec(c);
    const pl = m && lireJwt(m[1]);
    if (pl && pl.account_id) return String(pl.account_id);
    // (19 déc., `bearer`) comme vinted.fr : le jeton du cookie envoyé en `Authorization: Bearer` (la lecture du fond, sans cookie)
    //   identifie aussi le compte. Sur demande du banc seulement (les autres bancs jugent qu'il ne sert à rien).
    const b = bearer && /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ''));
    const pb = b && lireJwt(b[1]);
    return pb && pb.account_id ? String(pb.account_id) : null;
  };
  // (19 déc.) le jeton CSRF de la page, comme vinted.fr le tient (meta) — les écritures « par les requêtes de la page » le lisent.
  const PAGE = (titre) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="csrf-token" content="jeton-page-banc-0123456789"><title>${titre} | Vinted</title></head><body><main id="app"><h1>${titre}</h1><p>Faux vinted.fr du banc (aucune donnée réelle).</p></main></body></html>`;
  const vinted = async (req, res, url, corps) => {
    const p = url.pathname, m = req.method;
    // Se connecter sur vinted.fr : le SITE pose le cookie de session (hôte seul,
    // comme Vinted) — `chrome.cookies.onChanged` part comme chez lui.
    if (p === '/banc/connexion') {
      const uid = url.searchParams.get('uid');
      res.writeHead(302, { location: '/', 'set-cookie': [`access_token_web=${jetonVinted(uid)}; Path=/; Secure; HttpOnly; SameSite=Lax`, `refresh_token_web=rt-${uid}-${Date.now()}; Path=/; Secure; HttpOnly; SameSite=Lax`, `anon_id=anon-banc; Path=/; Secure; SameSite=Lax`] });
      return res.end();
    }
    // Le dressing d'un membre : la page (une SPA, comme Vinted) charge ses annonces.
    const mb = /^\/member\/(\d+)/.exec(p);
    if (mb) return rep(res, 200, PAGE('Dressing').replace('</main>', `</main><script>fetch('/api/v2/wardrobe/${mb[1]}/items?page=1&per_page=20&order=relevance',{credentials:'include',headers:{'x-banc-site':'1'}});</script>`));
    // (25 nov., e2e-extension-vert) La page « Modifier » d'une annonce, à la forme que le VRAI vrm-formulaire.js lit (depuis la
    // 5.414 l'extension n'envoie plus aucune écriture : elle TAPE le prix et touche « Enregistrer », c'est la PAGE qui envoie
    // SA requête — `#price`, `upload-form-save-button`, comme scripts/bancs/interface-vinted.cjs). Le prix montré est celui
    // de Vinted ; le corps envoyé est celui de la page (aucun `x-banc-site` : c'est le geste de l'extension).
    const ed = /^\/items\/(\d+)\/edit$/.exec(p);
    if (ed && m === 'GET') {
      const uidC = cookieUid(req), c0 = uidC && comptes[uidC];
      const a = c0 && (c0.annonces || []).find((x) => String(x.id) === ed[1]);
      if (!a) return rep(res, 200, PAGE('Annonce introuvable'));
      const prixTxt = String(st.prix[a.id]).replace('.', ',');
      return rep(res, 200, PAGE('Modifier').replace('</main>', `<form id="f" onsubmit="return false"><input id="title" value="${a.titre}"><input id="price" inputmode="decimal" value="${prixTxt}"><button type="button" data-testid="upload-form-save-button">Enregistrer</button></form></main><script>
document.querySelector('[data-testid=upload-form-save-button]').addEventListener('click', () => {
  const amount = document.getElementById('price').value.replace(/[\\s€]/g, '').replace(',', '.');
  fetch('/api/v2/item_upload/items/${a.id}', { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ item: { id: ${a.id}, title: document.getElementById('title').value, description: 'Très bon état', price: { amount, currency_code: 'EUR' }, catalog_id: 1234, assigned_photos: [{ id: ${a.id * 10}, orientation: 0 }] } }) });
});
</script>`));
    }
    // (19 déc.) `pagePlus(p, req, url)` : une page HTML propre au banc (conversation, annonce…) ; null ⇒ la page générique.
    if (!p.startsWith('/api/') && pagePlus) { const h = pagePlus(p, req, url, cookieUid(req)); if (h != null) return rep(res, 200, PAGE(h.titre || 'Vinted').replace('</main>', (h.corps || '') + '</main>')); }
    if (!p.startsWith('/api/') && !res.__cors) return rep(res, 200, PAGE(p === '/' ? 'Accueil' : p.split('/')[1] || 'Vinted'));
    const uidCookie = cookieUid(req);
    const e = { m, p, h: url.hostname, q: url.search, uid: uidCookie, auth: !!req.headers.authorization, origine: String(req.headers.origin || req.headers.referer || ''), mode: String(req.headers['sec-fetch-mode'] || '') + '/' + String(req.headers['sec-fetch-site'] || ''), corps: corps || '', t: Date.now() };
    // `x-banc-site` : une requête du SITE lui-même (sa page, son enregistrement) —
    // hors de la règle « une requête de l'extension à la fois ».
    e.site = !!req.headers['x-banc-site'];
    st.vinted.push(e);
    if (!e.site) { st.enVol++; if (st.enVol > st.maxEnVol) { st.maxEnVol = st.enVol; st.chevauchement = st.vinted.filter((x) => !x.site && x.status == null).map((x) => `${x.m} ${x.p}${x.q} [${x.origine || 'sans origine'} · ${x.mode}]`); } }
    const fin = (code, corpsR) => { if (!e.site) st.enVol--; e.status = code; rep(res, code, corpsR); };
    await new Promise((r) => setTimeout(r, 40));     // une requête prend un peu de temps : le « en vol » se mesure
    // (19 déc., extension-simulee) `apres` : la règle ne mord qu'après N requêtes qui lui correspondent (la page 4 d'un
    // dressing) ; `html` : un corps de page (le défi DataDome, la forme d'un captcha), sinon le JSON d'avant.
    const f = st.forcer.find((x) => x.m === m && x.re.test(p + (url.search || '')) && x.fois > 0 && (!(x.apres > 0) || (x.apres--, false)));
    if (f) { f.fois--; if (!e.site) st.enVol--; e.status = f.status; return rep(res, f.status, f.html || f.json || { message: 'Too Many Requests', code: f.status }, Object.assign(f.html ? { 'content-type': 'text/html', 'x-datadome': '1' } : {}, f.entetes || {})); }
    const c = uidCookie && comptes[uidCookie];
    if (!c) return fin(401, { code: 100, message: 'Token is invalid' });
    // (19 déc.) `vintedPlus` : les routes d'ÉCRITURE à la forme réelle (republication, offres, masquer…) servies par le banc.
    if (vintedPlus) { const r = await vintedPlus({ m, p, q: url.search, url, corps, uid: uidCookie, c, e, req }); if (r) return fin(r.status, r.body); }
    if (p === '/api/v2/users/current') return fin(200, { user: { id: Number(uidCookie), login: c.login, business: false, item_count: (c.annonces || []).length } });
    let mm = /^\/api\/v2\/wardrobe\/(\d+)\/items$/.exec(p);
    if (mm) {
      const cible = comptes[mm[1]];
      // (19 déc.) PAGINÉ comme Vinted : `per_page` plafonné à 96 (mesuré), `page` à partir de 1, total annoncé.
      const tous = cible ? cible.annonces : [];
      const per = Math.max(1, Math.min(96, Number(url.searchParams.get('per_page')) || 20));
      const pg = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const items = tous.slice((pg - 1) * per, pg * per).map((a) => annonceVinted(a.id, { titre: a.titre, prix: st.prix[a.id], uid: mm[1], login: cible.login, cree: a.cree, photos: a.photos }));
      return fin(200, { items, pagination: { current_page: pg, total_pages: Math.max(1, Math.ceil(tous.length / per)), total_entries: tous.length, per_page: per } });
    }
    if (p === '/api/v2/my_orders') {
      const type = url.searchParams.get('type');
      const tous = type === 'sold' ? (c.ventes || []).map((v) => venteVinted(v.tx, v)) : type === 'purchased' ? (c.achats || []).map((v) => venteVinted(v.tx, v)) : [];
      const per = Math.max(1, Math.min(100, Number(url.searchParams.get('per_page')) || 100));
      const pg = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const l = tous.slice((pg - 1) * per, pg * per);
      return fin(200, { my_orders: l, pagination: { current_page: pg, total_pages: Math.max(1, Math.ceil(tous.length / per)), total_entries: tous.length, per_page: per } });
    }
    if (p === '/api/v2/inbox') { const cv = c.conversations || []; return fin(200, { conversations: cv, pagination: { current_page: 1, total_pages: 1, total_entries: cv.length } }); }
    mm = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(p);
    if (mm) {
      const a = (c.annonces || []).find((x) => String(x.id) === mm[1]);
      if (!a) return fin(404, { code: 404, message: 'not found' });
      if (m === 'PUT') { try { const b = JSON.parse(corps); const px = b.item.price; st.prix[a.id] = Number(px && typeof px === 'object' ? px.amount : px); } catch (_) {} return fin(200, { item: { id: a.id } }); }   // (19 déc.) le prix part en texte (« 55 », mesuré chez Vintex) ou en objet
      return fin(200, { item: { id: a.id, title: a.titre, description: 'Très bon état', price: { amount: String(st.prix[a.id]), currency_code: 'EUR' }, photos: [{ id: a.id * 10 }], catalog_id: 1234, user_id: Number(uidCookie) } });
    }
    return fin(200, {});
  };
  const srv = https.createServer(tls, (req, res) => {
    const host = String(req.headers.host || '').split(':')[0];
    const url = new URL(req.url, 'https://' + host);
    let corps = '';
    req.on('data', (ch) => { corps += ch; });
    req.on('end', () => {
      try {
        if (host === SUPA) return supabase(req, res, url, corps);
        if (host === 'vrm.center') return vrm(req, res, url, corps);
        if (/^(api\.)?kops\.gg$/.test(host)) { if (!st.kops) return req.socket.destroy(); return st.kops(req, res, url, corps, rep); }
        if (host === 'www.vinted.fr') return vinted(req, res, url, corps);
        // (27 déc.) L'hôte d'API de Vinted, à la demande du banc (`st.api`) : le même serveur, avec le CORS de la page ; sinon injoignable, comme avant.
        if (/^api(\.www)?\.vinted\.fr$/.test(host)) { if (!st.api) return req.socket.destroy(); res.__cors = String(req.headers.origin || 'https://www.vinted.fr'); if (req.method === 'OPTIONS') return rep(res, 204, ''); return vinted(req, res, url, corps); }
        if (host === 'images1.vinted.net' && st.fichiers && st.fichiers[url.pathname]) { const f = st.fichiers[url.pathname]; res.writeHead(200, { 'content-type': f.type, 'access-control-allow-origin': '*' }); return res.end(f.corps); }   // (19 déc.) un fichier posé par le banc (le PDF d'un bordereau)
        if (host === 'images1.vinted.net' && st.photo) { res.writeHead(200, { 'content-type': 'image/jpeg', 'access-control-allow-origin': '*' }); return res.end(st.photo); }   // (19 déc.) une vraie photo (JPEG) quand le banc en pose une
        if (host === 'images1.vinted.net') { res.writeHead(200, { 'content-type': 'image/svg+xml', 'access-control-allow-origin': '*' }); return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#ccc"/></svg>'); }
        return rep(res, 404, '');
      } catch (e2) { noter({ k: 'rest', src: quiParle(req), m: req.method, t: 'ERREUR ' + String(e2 && e2.message).slice(0, 120), q: url.search.slice(0, 200), n: 500 }); try { rep(res, 500, { e: String(e2) }); } catch (_) {} }
    });
  });
  return {
    st, srv, USERS, ouvrir, jwt, lireJwt,
    // Repart de zéro pour mesurer « en vol » sur une fenêtre (une commande).
    remiseEnVol: () => { st.maxEnVol = st.enVol; st.chevauchement = []; },
    lignes: (t = 'app_data') => st.tables[t] || [],
    ligne: (id) => (st.tables.app_data || []).find((r) => r.id === id) || null,
    ecouter: () => new Promise((r, x) => { srv.once('error', x); srv.listen(port, '127.0.0.1', r); }),
    fermer: () => new Promise((r) => { srv.closeAllConnections && srv.closeAllConnections(); srv.close(() => r()); }),
  };
}

module.exports = { monde, certificat, jetonVinted, jwt, lireJwt, HOTES, SUPA };
