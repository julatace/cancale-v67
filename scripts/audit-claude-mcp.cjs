// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « BRANCHER CLAUDE » — le connecteur MCP en lecture seule (28 déc., lot v18-mcp)
//
//  EXÉCUTE les VRAIES routes (api/compte.js `mode=claude`, api/ship-reminders.js `moment=mcp`) sur une fausse base
//  CLOISONNÉE à deux vendeurs (A et B, des UUID), qui sert les vraies FORMES (projections `select=`, `meta->>`, `owner=eq.`,
//  comparer-et-échanger sur `data->>rev`, la RPC d'accès, le service de connexion). Rien ne quitte la machine.
//   C1 métadonnées : ressource protégée (RFC 9728) et serveur d'autorisation (S256, client public) ;
//   C2 sans jeton / jeton forgé / jeton re-signé pour B ⇒ 401 + WWW-Authenticate, AUCUNE lecture de base ;
//   C3 inscription : une adresse de retour hors Claude est refusée ; celle de claude.ai est acceptée ;
//   C4 autorisation : PKCE S256 obligatoire ; la demande ouvre l'app ; l'accord exige SA session ;
//   C5 jeton : vérificateur faux refusé, bon accepté, code rejoué refusé ; la ligne ne garde que des EMPREINTES ;
//   C6 /mcp : initialize, tools/list (lecture seule partout), notification 202, GET 405 ;
//   C7 les chiffres = la règle de l'APP (`ventesFaites` / `ventesDeclarables` extraites d'App.jsx) sur les mêmes ventes ;
//      toutes les lectures portent owner=eq.A, jamais B ; « owner » en argument ⇒ refusé, rien lu de B ;
//   C8 série : une période pas lue est un TROU (null), jamais 0 ; « au moins 0 » ne se dit jamais ;
//   C9 renouvellement tournant : un ancien jeton rejoué coupe la connexion ; Paramètres → couper ⇒ 401 ;
//   C10 l'offre : gratuit ⇒ ni ventes ni argent (colis oui) ; 9,99 € Vinted ⇒ rien ; abonnement coupé ⇒ rien ;
//   C11 une panne ne fuit pas (message générique, pas de pile) ; au plus 12 fonctions dans api/.
//  Mutations (doivent être ROUGES) : --mutation=signature | empreinte | pkce | zero | offre | args | proprietaire | graceSansBorne | sansGrace
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { Readable } = require('stream');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + String(detail).slice(0, 220) : ''}`); };
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.CRON_SECRET = 'cle-banc-cron';
process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
delete process.env.CLAUDE_MCP_SECRET;
delete process.env.VRM_OWNER_UID;

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T0 = Date.parse('2026-10-07T10:00:00Z');   // un mercredi, midi à Paris
const J = 864e5;
const LUNDI_DERNIER = Date.parse('2026-09-28T12:00:00Z');
const CAPTE = new Date(T0 - 3600e3).toISOString();
const vraiNow = Date.now;
let maintenant = T0;
Date.now = () => maintenant;

// ── Les deux vendeurs (montants distincts pour les reconnaître) ─────────────
const vendeurs = () => ({
  [A]: {
    comptes: [{ vinted_user_id: '11', login: 'vendeuse_a' }],
    main: { vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {}, vrm_colis_retirer: null,
      vrm_benefice_jours: null },
    ventes: { 11: { cap: CAPTE, txns: ['102'], orders: [
      { transaction_id: 101, status: 'Commande finalisée', date: new Date(LUNDI_DERNIER + J).toISOString(), price: { amount: '41.0', currency_code: 'EUR' } },
      { transaction_id: 102, status: 'Le paiement a été validé', date: new Date(LUNDI_DERNIER + 2 * J).toISOString(), price: { amount: '23.5' }, transaction_user_status: 'needs_action' },
      { transaction_id: 103, status: 'Commande finalisée', date: new Date(T0 - J).toISOString(), price: { amount: '70' } },
      { transaction_id: 107, status: 'Remboursée', date: new Date(LUNDI_DERNIER + J).toISOString(), price: { amount: '55' } },
    ] } },
    txn: [{ tx: '101', s: '450', su: new Date(LUNDI_DERNIER + 3 * J).toISOString() }, { tx: '103', s: '450', su: new Date(T0 - 3600e3 * 2).toISOString() }],
    lbc: { L1: { txId: 'L1', isSeller: true, price: 2000, dateVente: new Date(LUNDI_DERNIER + 3 * J).toISOString(), stepStatus: 'done', at: new Date(LUNDI_DERNIER + 3 * J).toISOString() } },
    ebay: [],
    widget: { online: 37, onlineAt: '2026-10-07', unread: 4, updatedAt: new Date(T0 - 3600e3).toISOString() },
    favoris: [{ id: 'favoris_reponses_11_nav1', e: [{ t: T0 - 2 * J, i: '9001', r: T0 - 2 * J + 6e5, o: 1, oa: 1 }, { t: T0 - J, i: '9002' }, { t: LUNDI_DERNIER - 20 * J, i: '9003' }] }],
  },
  [B]: {
    comptes: [{ vinted_user_id: '22', login: 'vendeur_b' }],
    main: { vinted_accounts_hidden: [], vinted_ship_done: {}, vinted_bords_shipped: {} },
    ventes: { 22: { cap: CAPTE, txns: [], orders: [
      { transaction_id: 201, status: 'Commande finalisée', date: new Date(LUNDI_DERNIER + J).toISOString(), price: { amount: '777' } },
    ] } },
    txn: [{ tx: '201', s: '450', su: new Date(LUNDI_DERNIER + J).toISOString() }],
    lbc: {}, ebay: [], widget: { online: 999, onlineAt: '2026-10-07', unread: 99 }, favoris: [],
  },
});

// ── La fausse base ───────────────────────────────────────────────────────────
let V, memos, lus, ecrits, pannes, acces, rpcs, auth;
const reset = () => { V = vendeurs(); memos = { [A]: {}, [B]: {} }; lus = []; ecrits = []; pannes = new Set(); acces = { [A]: true, [B]: true }; rpcs = 0; auth = { 'x.sessA.y': A, 'x.sessB.y': B }; };
const rep = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const chemin = (obj, p) => p.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function projette(ligne, select) {
  if (!select || select === '*') return ligne;
  const out = {};
  for (const item of select.split(',')) {
    const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
    const morceaux = expr.split(/->>?/);
    const base = morceaux.shift();
    let v = base === 'meta' ? ligne.meta : base === 'data' ? ligne.data : ligne[base];
    if (morceaux.length) v = chemin(v, morceaux);
    if (/->>/.test(expr) && v != null) v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v === undefined ? null : v;
  }
  return out;
}
const lignesDe = (o) => {
  const v = V[o]; if (!v) return [];
  const L = [{ id: 'main', data: v.main }];
  for (const [uid, x] of Object.entries(v.ventes)) L.push({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: x.cap, payload: { my_orders: x.orders }, resume: { txns: x.txns } } });
  for (const t of v.txn) L.push({ id: `harvest_${v.comptes[0].vinted_user_id}_txn_${t.tx}`, meta: { id: t.tx, status: t.s, status_updated_at: t.su }, data: {} });
  L.push({ id: 'lbc_ventes', data: { ventes: v.lbc } });
  L.push({ id: 'ebay_orders', data: { orders: v.ebay } });
  L.push({ id: 'widget_stats', data: v.widget });
  for (const f of v.favoris) L.push({ id: f.id, data: { e: f.e } });
  for (const [id, data] of Object.entries(memos[o] || {})) L.push({ id, data });
  return L;
};
const filtreId = (id, q) => {
  const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q);
  if (eq) return id === eq[1];
  if (like) return require('./_like.cjs').likeRegex(like[1]).test(id);
  return true;
};
global.fetch = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), m = (opts.method || 'GET').toUpperCase();
  if (/\/auth\/v1\/user/.test(u)) {
    const h = opts.headers || {}; const t = String(h.Authorization || h.authorization || '').replace(/^Bearer\s+/, '');
    lus.push(u + ' auth');
    return auth[t] ? rep(typeof auth[t] === 'string' ? { id: auth[t], email: 'x@y.z' } : { id: auth[t].id, email: 'x@y.z', factors: auth[t].factors }) : rep({ msg: 'jwt' }, 401);
  }
  if (!u.includes('/rest/v1/')) return rep({}, 404);
  const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
  if (table === 'rpc/vrm_acces_pour') { rpcs++; const b = JSON.parse(opts.body || '{}'); return rep(acces[b.u] === undefined ? null : acces[b.u]); }
  const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
  if (table === 'app_data' && m === 'POST') {
    for (const l of JSON.parse(opts.body || '[]')) {
      ecrits.push({ id: l.id, owner: l.owner || null, data: l.data });
      if (pannes.has(`ecrire:${l.id}`)) return rep('<html>522</html>', 522);
      const deja = memos[l.owner] && memos[l.owner][l.id];
      if (deja && !/merge-duplicates/.test(String((opts.headers || {}).Prefer || ''))) return rep({ code: '23505' }, 409);
      (memos[l.owner] = memos[l.owner] || {})[l.id] = l.data;
    }
    return rep('', 201);
  }
  if (table === 'app_data' && m === 'PATCH') {
    const id = (/(?:^|&)id=eq\.([^&]+)/.exec(q) || [])[1];
    const cur = memos[own] && memos[own][id];
    const revNul = /data->>rev=is\.null/.test(q), revEq = (/data->>rev=eq\.([^&]+)/.exec(q) || [])[1];
    const passe = cur && ((revNul && cur.rev == null) || (revEq != null && String(cur.rev) === revEq));
    if (pannes.has(`ecrire:${id}`)) return rep('<html>522</html>', 522);
    if (!passe) return rep([]);
    const b = JSON.parse(opts.body || '{}');
    ecrits.push({ id, owner: own, data: b.data });
    memos[own][id] = b.data;
    return rep([{ id }]);
  }
  lus.push(u);
  const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
  if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: A }]);
  if (!own) return rep([]);   // lectures sans vendeur (réglages globaux, abonnements…) : vides
  for (const p of pannes) { const [o, motif] = p.split('|'); if (o === own && (table + '?' + q).includes(motif)) return rep('<html>522</html>', 522); }
  if (table === 'vinted_accounts') return rep((V[own] ? V[own].comptes : []).map((c) => projette(c, select)));
  if (table !== 'app_data') return rep([]);
  return rep(lignesDe(own).filter((l) => filtreId(l.id, q)).map((l) => projette({ ...l, owner: own }, select)));
};

// ── Les modules, mutés au besoin (copies voisines, retirées à la fin) ───────
const MUTATIONS = {
  signature: ['api/_lib/claude-acces.js', "if (s.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(attendu))) return null;", ''],
  empreinte: ['api/_lib/claude-acces.js', "if (!c || !accesValable(c, empreinte(t), D.maintenant)) return { ok: false, status: 401 };", "if (!c) return { ok: false, status: 401 };"],
  // (29 déc., revue api-sécurité) le délai de grâce sans borne : un ancien jeton rejoué bien plus tard ne coupe plus.
  graceSansBorne: ['api/_lib/claude-acces.js', "D.maintenant - Number(ci.prec.le) <= GRACE_RENOUV_MS", "D.maintenant - Number(ci.prec.le) <= 9e15"],
  // … et sans délai de grâce : deux renouvellements simultanés coupent la connexion.
  sansGrace: ['api/_lib/claude-acces.js', "if (!courant && !grace) { refus", "if (!courant) { refus"],
  pkce: ['api/_lib/claude-acces.js', "if (!RE_VERIF.test(v) || crypto.createHash('sha256').update(v).digest('base64url') !== k.ch) return err(400, 'invalid_grant', 'vérificateur PKCE faux');", ''],
  zero: ['api/_lib/claude-mcp.js', ": etat === 'partiel' && !(Number(v) > 0) ? null : Number(v));", ': Number(v));'],
  offre: ['api/_lib/claude-mcp.js', 'calculs: plan == null ? null : calculsOuverts(plan),', 'calculs: true,'],
  args: ['api/_lib/claude-mcp.js', "if (inconnu) return { erreur: `Argument inconnu : ${String(inconnu).slice(0, 40)}` };", ''],
  proprietaire: ['api/_lib/claude-acces.js', "return { ok: true, owner: String(a.o).toLowerCase(), x: a.x };", "return { ok: true, owner: String((deps.ownerDemande || a.o)).toLowerCase(), x: a.x };"],
};
const temporaires = [];
async function charger() {
  const libs = { 'api/_lib/claude-acces.js': null, 'api/_lib/claude-mcp.js': null };
  if (MUT) {
    const mu = MUTATIONS[MUT];
    if (!mu) { console.error('mutation inconnue : ' + Object.keys(MUTATIONS).join(', ')); process.exit(2); }
    const t = fs.readFileSync(path.join(R, mu[0]), 'utf8');
    if (!t.includes(mu[1])) { console.error('mutation : texte introuvable'); process.exit(2); }
    const nom = `.mut-${path.basename(mu[0], '.js')}-${process.pid}.mjs`;
    fs.writeFileSync(path.join(R, 'api/_lib', nom), t.replace(mu[1], mu[2]));
    temporaires.push(path.join(R, 'api/_lib', nom));
    libs[mu[0]] = nom;
  }
  const route = (f) => {
    if (!MUT) return path.join(R, f);
    let t = fs.readFileSync(path.join(R, f), 'utf8');
    for (const [lib, nom] of Object.entries(libs)) if (nom) t = t.split(`'./_lib/${path.basename(lib)}'`).join(`'./_lib/${nom}'`);
    // La mutation « proprietaire » : la route passerait l'owner demandé en argument à la vérification.
    if (MUT === 'proprietaire') t = t.replace("const v = await verifierAcces({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', env: process.env, jeton });",
      "const v = await verifierAcces({ base: SUPABASE_URL, cle: process.env.SUPABASE_SERVICE_KEY || '', env: process.env, jeton, ownerDemande: (() => { try { const b = req.body || {}; return (b.params && b.params.arguments && b.params.arguments.owner) || ''; } catch (_) { return ''; } })() });");
    const copie = path.join(R, 'api', `.mut-${path.basename(f, '.js')}-${process.pid}.mjs`);
    fs.writeFileSync(copie, t); temporaires.push(copie); return copie;
  };
  const compte = (await import(pathToFileURL(route('api/compte.js')).href)).default;
  const cron = (await import(pathToFileURL(route('api/ship-reminders.js')).href)).default;
  const mcp = await import(pathToFileURL(MUT && libs['api/_lib/claude-mcp.js'] ? path.join(R, 'api/_lib', libs['api/_lib/claude-mcp.js']) : path.join(R, 'api/_lib/claude-mcp.js')).href);
  const plan = await import(pathToFileURL(path.join(R, 'api/_lib/plan-regle.js')).href);
  return { compte, cron, mcp, plan };
}

const res = () => ({ code: 0, corps: null, h: {}, setHeader(k, v) { this.h[String(k).toLowerCase()] = v; }, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; }, send(x) { this.corps = x; return this; }, end() { return this; } });
const requete = ({ method = 'GET', query = {}, headers = {}, body = null }) => {
  const r = body == null ? Readable.from([]) : Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]);
  Object.assign(r, { method, query, headers, url: '/api/x' });
  return r;
};

// ── La règle de l'APP, extraite d'App.jsx (jamais recopiée) ─────────────────
async function regleApp() {
  // Les mêmes noms et la même extraction que scripts/audit-bilan-semaine.cjs (le miroir serveur y est tenu identique).
  const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
  const src = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const noms = ['classifyOrderStatus', 'tsCommande', 'montantCommande', 'montantCommandeLu', 'lbcAnnulee', 'lbcFinalisee', 'lbcExpediee', 'venteFinalisee', 'commandeEbayEngagee', 'montantRecuEbay', 'ymDeTs', 'indexDeclarations', 'moisDeclare', 'STATUT_FINALISEE_VERSEMENT', 'ETAT_VENTE_DEFINITIF', 'finaliseeAuVersement', 'ventesAuVersement', 'ventesDeclarables', 'ventesFaites', 'compteEcarteChoix', 'compteEcarteRegle', 'datesDeVersement', 'typeCompteVinted'];
  const ctx = vm.createContext({});
  for (const f of ['plan-regle.js', 'vestiaire-regle.js']) { const m = await import(pathToFileURL(path.join(R, 'api', '_lib', f)).href); for (const k of Object.keys(m)) ctx[k] = m[k]; }
  for (const nd of ast.program.body) {
    const d0 = nd.type === 'ExportNamedDeclaration' ? nd.declaration : nd;
    if (d0 && d0.type === 'FunctionDeclaration' && d0.id && noms.includes(d0.id.name)) vm.runInContext(src.slice(d0.start, d0.end) + `\nthis.${d0.id.name} = ${d0.id.name};`, ctx);
    else if (d0 && d0.type === 'VariableDeclaration') for (const d of d0.declarations) if (d.id && noms.includes(d.id.name)) vm.runInContext('const ' + src.slice(d.start, d.end) + `;\nthis.${d.id.name} = ${d.id.name};`, ctx);
  }
  return ctx;
}

(async () => {
  let M;
  try { M = await charger(); } catch (e) { dit(false, 'les routes se chargent', e.stack); temporaires.forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} }); process.exit(1); }
  const { compte, cron, mcp, plan } = M;
  const C = async (etape, o = {}) => { const r = res(); await compte(requete({ ...o, query: { mode: 'claude', etape, ...(o.query || {}) } }), r); return r; };
  const MCP = async (jeton, corps, o = {}) => { const r = res(); const q = requete({ method: o.method || 'POST', query: { moment: 'mcp' }, headers: { ...(jeton ? { authorization: 'Bearer ' + jeton } : {}), ...(o.headers || {}) } }); q.body = corps; await cron(q, r); return r; };
  const appel = (jeton, name, args, id = 1) => MCP(jeton, { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const sortie = (r) => (r.corps && r.corps.result && r.corps.result.structuredContent) || null;
  const texte = (r) => { try { return JSON.parse(r.corps.result.content[0].text); } catch (_) { return null; } };
  const verif = 'v'.repeat(10) + crypto.randomBytes(30).toString('base64url');
  const defi = crypto.createHash('sha256').update(verif).digest('base64url');
  const RETOUR = 'https://claude.ai/api/mcp/auth_callback';
  reset();

  console.log('── C1. métadonnées');
  { const r = await C('ressource'); dit(r.code === 200 && r.corps.resource === 'https://vrm.center/mcp' && r.corps.authorization_servers[0] === 'https://vrm.center', 'ressource protégée : /mcp, serveur vrm.center', JSON.stringify(r.corps)); }
  { const r = await C('serveur'); dit(r.code === 200 && r.corps.code_challenge_methods_supported.join() === 'S256' && r.corps.token_endpoint_auth_methods_supported.join() === 'none' && /\/oauth\/register$/.test(r.corps.registration_endpoint), 'serveur : S256 seul, client public, inscription dynamique'); }

  console.log('── C2. sans jeton valable : 401, rien lu');
  { const l0 = lus.length; const r = await MCP('', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    dit(r.code === 401 && /resource_metadata="https:\/\/vrm\.center\/\.well-known\/oauth-protected-resource\/mcp"/.test(r.h['www-authenticate'] || '') && lus.length === l0, 'sans jeton ⇒ 401 + WWW-Authenticate, aucune lecture', `${r.code} ${r.h['www-authenticate']}`); }
  { const l0 = lus.length; const faux = 'vrma_' + Buffer.from(JSON.stringify({ o: B, x: 'a'.repeat(24), j: 'z', e: T0 + 3600e3 })).toString('base64url') + '.signaturefausse';
    const r = await MCP(faux, { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    dit(r.code === 401 && lus.length === l0, 'jeton forgé (signature fausse, owner B) ⇒ 401, aucune lecture', `${r.code}, ${lus.length - l0} lecture(s)`); }

  console.log('── C3. inscription');
  { const r = await C('inscrire', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { redirect_uris: ['https://evil.example/cb'], client_name: 'Claude' } });
    dit(r.code === 400, 'adresse de retour hors Claude ⇒ 400', r.code); }
  const ins = await C('inscrire', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { redirect_uris: [RETOUR], client_name: 'Claude', token_endpoint_auth_method: 'none' } });
  const clientId = ins.corps && ins.corps.client_id;
  dit(ins.code === 201 && /^vrmc_/.test(clientId || ''), 'claude.ai ⇒ 201, client_id signé', ins.code);

  console.log('── C4. autorisation et accord');
  { const r = await C('autoriser', { query: { response_type: 'code', client_id: clientId, redirect_uri: RETOUR, state: 'st1' } });
    dit(r.code === 302 && /error=invalid_request/.test(r.h.location || '') && /state=st1/.test(r.h.location || ''), 'sans PKCE ⇒ renvoyé à Claude avec invalid_request', r.h.location); }
  { const r = await C('autoriser', { query: { response_type: 'code', client_id: clientId, redirect_uri: 'https://claude.ai/autre', code_challenge: defi, code_challenge_method: 'S256' } });
    dit(r.code === 400, 'adresse de retour pas inscrite ⇒ 400, jamais redirigé', r.code); }
  const az = await C('autoriser', { query: { response_type: 'code', client_id: clientId, redirect_uri: RETOUR, code_challenge: defi, code_challenge_method: 'S256', state: 'st2', scope: 'vrm.lecture', resource: 'https://vrm.center/mcp' } });
  const demande = decodeURIComponent(((az.h.location || '').match(/[?&]claude=([^&]+)/) || [])[1] || '');
  dit(az.code === 302 && /^https:\/\/vrm\.center\/\?claude=vrmd_/.test(az.h.location || ''), 'demande valable ⇒ l’app VRM s’ouvre (/?claude=…)', az.h.location);
  { const r = await C('voir', { query: { d: demande } }); dit(r.code === 200 && r.corps.hote === 'claude.ai' && r.corps.lectureSeule === true, 'l’écran d’accord dit l’hôte (claude.ai) et « lecture seule »', JSON.stringify(r.corps)); }
  { const r = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { demande, decision: 'oui' } }); dit(r.code === 401, 'accord sans session VRM ⇒ 401', r.code); }
  // (29 déc., revue api) la double vérification : un compte avec TOTP vérifié et une session `aal1` (mot de passe seul) n'obtient
  // aucun code (la règle de qr-connexion) ; la même session passée en `aal2` est entendue.
  { const totp = [{ factor_type: 'totp', status: 'verified' }], aal2 = 'x.' + Buffer.from(JSON.stringify({ aal: 'aal2' })).toString('base64url') + '.y';
    auth['x.sessM.y'] = { id: A, factors: totp }; auth[aal2] = { id: A, factors: totp };
    const r1 = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessM.y' }, body: { demande, decision: 'oui' } });
    const r2 = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + aal2 }, body: { demande, decision: 'non' } });
    dit(r1.code === 403 && r1.corps && r1.corps.erreur === 'mfa' && !/code=/.test(String((r1.corps && r1.corps.redirection) || '')) && r2.code === 200 && /error=access_denied/.test((r2.corps && r2.corps.redirection) || ''),
      'double vérification sur le compte : session aal1 ⇒ 403 « mfa », aucun code ; aal2 ⇒ entendue', [r1.code, r1.corps, r2.code]); }
  const acc = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessA.y' }, body: { demande, decision: 'oui' } });
  const redir = acc.corps && acc.corps.redirection || '';
  const code = new URL(redir || 'https://x/').searchParams.get('code') || '';
  dit(acc.code === 200 && redir.startsWith(RETOUR) && /^vrmk_/.test(code) && /state=st2/.test(redir), 'accord du vendeur A ⇒ retour à Claude avec un code', redir.slice(0, 80));
  { const r = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessA.y' }, body: { demande, decision: 'non' } }); dit(/error=access_denied/.test((r.corps && r.corps.redirection) || ''), '« Refuser » ⇒ access_denied'); }

  console.log('── C5. jeton');
  const form = (o) => new URLSearchParams(o).toString();
  const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
  { const r = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: RETOUR, code_verifier: 'w'.repeat(50) }) });
    dit(r.code === 400 && r.corps.error === 'invalid_grant', 'vérificateur PKCE faux ⇒ invalid_grant', JSON.stringify(r.corps)); }
  const tj = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: RETOUR, code_verifier: verif }) });
  const acA = tj.corps && tj.corps.access_token, rfA = tj.corps && tj.corps.refresh_token;
  dit(tj.code === 200 && /^vrma_/.test(acA || '') && /^vrmr_/.test(rfA || '') && tj.corps.token_type === 'Bearer', 'bon vérificateur ⇒ jeton d’accès + renouvellement', tj.code);
  { const r = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: RETOUR, code_verifier: verif }) });
    dit(r.code === 400 && r.corps.error === 'invalid_grant', 'code rejoué ⇒ invalid_grant', JSON.stringify(r.corps)); }
  { const ligne = JSON.stringify(memos[A].vrm_claude || {});
    const h = crypto.createHash('sha256').update(acA || '').digest('hex');
    dit(!!acA && !ligne.includes(acA) && !ligne.includes(rfA) && ligne.includes(h) && !JSON.stringify(memos[B]).includes('vrm_claude'), 'la ligne de A ne garde que des EMPREINTES ; rien chez B'); }

  console.log('── C6. le protocole');
  { const r = await MCP(acA, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'banc', version: '1' } } });
    dit(r.code === 200 && r.corps.result.protocolVersion === '2025-06-18' && r.corps.result.capabilities.tools, 'initialize', JSON.stringify(r.corps).slice(0, 120)); }
  { const r = await MCP(acA, { jsonrpc: '2.0', method: 'notifications/initialized' }); dit(r.code === 202, 'notification ⇒ 202', r.code); }
  { const r = await MCP(acA, null, { method: 'GET' }); dit(r.code === 405, 'GET ⇒ 405 (pas de flux SSE)', r.code); }
  { const r = await MCP(acA, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const t = (r.corps && r.corps.result && r.corps.result.tools) || [];
    const ecrit = t.filter((x) => !(x.annotations && x.annotations.readOnlyHint === true && x.annotations.destructiveHint === false) || /envoy|accept|publi|modif|suppr|ecri|repub/i.test(x.name));
    dit(t.length >= 8 && ecrit.length === 0 && t.every((x) => x.inputSchema && x.inputSchema.additionalProperties === false), `tools/list : ${t.length} outils, tous en lecture seule, arguments fermés`, t.map((x) => x.name).join(', ')); }

  console.log('── C7. les chiffres = la règle de l’app, au nom de A seulement');
  const ctx = await regleApp();
  const vinted = []; for (const [uid, x] of Object.entries(V[A].ventes)) for (const o of x.orders) vinted.push({ ...o, _acc: { vinted_user_id: uid } });
  const vf = ctx.ventesFaites({ vinted, lbc: Object.values(V[A].lbc), ebay: [], cachee: () => false });
  const deb = Date.parse('2026-09-27T22:00:00Z'), fin = Date.parse('2026-10-04T22:00:00Z');
  let nA = 0, eA = 0; for (const l of vf.lignes) if (l.ts >= deb && l.ts < fin) { nA++; eA += l.eur; }
  const versements = {}; for (const t of V[A].txn) versements[t.tx] = t.su;
  const vd = ctx.ventesDeclarables({ vinted, lbc: Object.values(V[A].lbc), ebay: [], versements });
  let rA = 0; for (const l of vd.lignes) if (l.ts >= deb && l.ts < fin) rA += l.eur;
  maintenant = T0 + 5 * 60e3;
  { const l0 = lus.length;
    const r = await appel(acA, 'ventes', { periode: 'semaine_derniere' });
    const s = sortie(r);
    const lectures = lus.slice(l0).filter((u) => /\/rest\/v1\/(app_data|vinted_accounts)/.test(u));
    dit(!!s && s.ventes === nA && Math.abs(s.montantVendu - Math.round(eA * 100) / 100) < 0.001 && s.couverture.etat === 'complet', `ventes semaine dernière = ventesFaites de l’app (${nA} ventes, ${eA} €)`, JSON.stringify(s).slice(0, 200));
    dit(lectures.length > 0 && lectures.every((u) => u.includes('owner=eq.' + A)) && !lectures.some((u) => u.includes(B)), `toutes les lectures portent owner=eq.A (${lectures.length}), aucune de B`);
    dit(!JSON.stringify(r.corps).includes('777') && !JSON.stringify(r.corps).includes('vendeur_b'), 'aucun chiffre ni nom de B dans la réponse');
    const pf = s && s.parPlateforme ? Object.values(s.parPlateforme).reduce((t, x) => t + x.ventes, 0) : -1;
    dit(pf === nA, 'la part de chaque site somme au total', JSON.stringify(s && s.parPlateforme)); }
  { const r = await appel(acA, 'argent', { periode: 'semaine_derniere' }); const s = sortie(r);
    dit(!!s && Math.abs(s.recu.montant - Math.round(rA * 100) / 100) < 0.001, `reçu = ventesDeclarables daté au versement (${rA} €)`, JSON.stringify(s && s.recu));
    dit(!!s && s.beneficeBrut.brut === null && s.beneficeBrut.couverture === 'pas su', 'bénéfice sans publication ⇒ « pas su », jamais 0 €', JSON.stringify(s && s.beneficeBrut)); }
  { const l0 = lus.length; const r = await appel(acA, 'ventes', { periode: 'semaine_derniere', owner: B });
    dit(r.corps.result && r.corps.result.isError === true && /Argument inconnu/.test(r.corps.result.content[0].text) && !lus.slice(l0).some((u) => u.includes(B)), '« owner » en argument ⇒ refusé, rien lu de B', r.corps.result && r.corps.result.content[0].text); }
  { const r = await appel(acA, 'annonces_en_ligne', {}); const s = sortie(r); dit(!!s && s.enLigne === 37, 'annonces en ligne : la photo de l’app de A (37), jamais celle de B', JSON.stringify(s)); }
  { const r = await appel(acA, 'messages', {}); const s = sortie(r); dit(!!s && s.nonLues === 4, 'conversations non lues : 4 (A)', JSON.stringify(s)); }
  { const r = await appel(acA, 'favoris', { periode: '7_jours' }); const s = sortie(r); dit(!!s && s.envoyes === 2 && s.reponses === 1 && s.offresAcceptees === 1 && s.ventesObtenues === null, 'favoris 7 jours : 2 envoyés, 1 réponse, 1 offre acceptée ; ventes obtenues « — » (dit)', JSON.stringify(s).slice(0, 200)); }
  { const r = await appel(acA, 'colis', {}); const s = sortie(r); dit(!!s && s.aEnvoyer && Number.isInteger(s.aEnvoyer.colis) && s.aRetirer && s.aRetirer.colis === null && s.aRetirer.couverture === 'pas su', 'colis : à envoyer compté, à retirer sans publication ⇒ pas su', JSON.stringify(s).slice(0, 200)); }
  { const r = await appel(acA, 'evolution', { grain: 'semaine' }); const s = sortie(r);
    dit(!!s && s.precedenteEntiere.ventes === nA && s.enCours && 'ecartPct' in s, 'évolution : la semaine précédente entière = la même règle', JSON.stringify(s && s.precedenteEntiere)); }

  console.log('── C8. série : un trou n’est jamais un zéro');
  maintenant = T0 + 10 * 60e3;
  pannes.add(`${A}|lbc_ventes`);   // Leboncoin illisible : chaque jour est « au moins »
  { const r = await appel(acA, 'serie', { grain: 'jour', nombre: 14 }); const s = sortie(r);
    const pts = (s && s.points) || [];
    const vides = pts.filter((p) => p.couverture !== 'complet');
    dit(pts.length === 14 && vides.length === 14 && pts.every((p) => p.ventes === null || p.ventes > 0) && !pts.some((p) => p.ventes === 0), 'Leboncoin illisible : jamais « 0 », les jours sans vente lue sont null', JSON.stringify(pts.map((p) => p.ventes))); }
  pannes.clear();
  maintenant = T0 + 15 * 60e3;
  { const r = await appel(acA, 'serie', { grain: 'jour', nombre: 14 }); const s = sortie(r); const pts = (s && s.points) || [];
    const somme = pts.filter((p) => p.du >= '2026-09-28' && p.au <= '2026-10-04').reduce((t, p) => t + (p.ventes || 0), 0);
    dit(somme === nA && pts.some((p) => p.ventes === 0), 'tout lu : les jours de la semaine dernière somment au total, un jour sans vente vaut 0', JSON.stringify(pts.map((p) => p.ventes))); }

  console.log('── C9. renouvellement tournant, couper');
  const rf = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rfA, client_id: clientId }) });
  const acA2 = rf.corps && rf.corps.access_token;
  dit(rf.code === 200 && acA2 && acA2 !== acA, 'renouvellement ⇒ une nouvelle paire', rf.code);
  { const r = await MCP(acA, { jsonrpc: '2.0', id: 3, method: 'tools/list' }); dit(r.code === 401, 'l’ancien jeton d’accès ne sert plus', r.code); }
  // (29 déc., revue api-sécurité) Deux outils en parallèle à l'expiration : le même jeton renouvelé deux fois en quelques
  // secondes (ou une réponse perdue rejouée) ⇒ une paire SŒUR, la connexion survit, les deux jetons d'accès servent.
  maintenant += 5000;
  { const r = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rfA, client_id: clientId }) });
    const acSoeur = r.corps && r.corps.access_token;
    const m1 = await MCP(acA2, { jsonrpc: '2.0', id: 31, method: 'tools/list' }), m2 = acSoeur ? await MCP(acSoeur, { jsonrpc: '2.0', id: 32, method: 'tools/list' }) : { code: 0 };
    dit(r.code === 200 && acSoeur && acSoeur !== acA2 && m1.code === 200 && m2.code === 200, 'C9 renouvellement rejoué dans les 60 s ⇒ paire sœur, la connexion survit (les deux jetons d’accès servent)', `${r.code} ${m1.code} ${m2.code}`);
  }
  maintenant += 61000;   // au-delà du délai de grâce : le jeton qui a servi, rejoué = un vol
  { const r = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rfA, client_id: clientId }) });
    const r2 = await MCP(acA2, { jsonrpc: '2.0', id: 4, method: 'tools/list' });
    dit(r.code === 400 && r2.code === 401, 'ancien renouvellement rejoué ⇒ refusé ET la connexion coupée', `${r.code} ${r2.code}`); }
  // une nouvelle connexion, puis couper depuis Paramètres
  const az2 = await C('autoriser', { query: { response_type: 'code', client_id: clientId, redirect_uri: RETOUR, code_challenge: defi, code_challenge_method: 'S256' } });
  const d2 = decodeURIComponent(((az2.h.location || '').match(/[?&]claude=([^&]+)/) || [])[1] || '');
  const ac2 = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessA.y' }, body: { demande: d2, decision: 'oui' } });
  const code2 = new URL((ac2.corps && ac2.corps.redirection) || 'https://x/').searchParams.get('code');
  const tj2 = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'authorization_code', code: code2, client_id: clientId, code_verifier: verif }) });
  let acA3 = tj2.corps && tj2.corps.access_token;
  // (29 déc., revue api-sécurité) La sœur se renouvelle normalement, et son nouveau jeton d'accès sert.
  { const rf2 = tj2.corps && tj2.corps.refresh_token;
    const n1 = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rf2, client_id: clientId }) });
    maintenant += 3000;
    const so = await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rf2, client_id: clientId }) });
    const rS = so.corps && so.corps.refresh_token;
    const r3 = rS ? await C('jeton', { method: 'POST', headers: FORM, body: form({ grant_type: 'refresh_token', refresh_token: rS, client_id: clientId }) }) : { code: 0 };
    const acA4 = r3.corps && r3.corps.access_token;
    const m = acA4 ? await MCP(acA4, { jsonrpc: '2.0', id: 33, method: 'tools/list' }) : { code: 0 };
    dit(n1.code === 200 && so.code === 200 && r3.code === 200 && m.code === 200, 'C9 le jeton de renouvellement de la sœur se renouvelle normalement, et son jeton d’accès sert', `${n1.code} ${so.code} ${r3.code} ${m.code}`);
    if (acA4) acA3 = acA4; }
  const liste = await C('connexions', { headers: { authorization: 'Bearer x.sessA.y' } });
  const listeB = await C('connexions', { headers: { authorization: 'Bearer x.sessB.y' } });
  dit(liste.code === 200 && liste.corps.connexions.length === 1 && listeB.corps.connexions.length === 0 && !JSON.stringify(liste.corps).includes(acA3), 'Paramètres : A voit SA connexion (sans jeton), B n’en voit aucune', JSON.stringify(liste.corps).slice(0, 160));
  { const r = await C('connexions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessB.y' }, body: { action: 'couper', id: liste.corps.connexions[0].id } });
    const r2 = await MCP(acA3, { jsonrpc: '2.0', id: 5, method: 'tools/list' });
    dit(r2.code === 200, 'B ne peut pas couper la connexion de A', `${r.code} ${r2.code}`); }
  { await C('connexions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessA.y' }, body: { action: 'couper', id: liste.corps.connexions[0].id } });
    const r2 = await MCP(acA3, { jsonrpc: '2.0', id: 6, method: 'tools/list' });
    dit(r2.code === 401, 'A coupe dans Paramètres ⇒ 401 aussitôt', r2.code); }

  console.log('── C10. l’offre');
  const appels = { n: 0 };
  const L = new Proxy({}, { get: () => async () => { appels.n++; return null; } });
  const droits = (p, a = true) => mcp.droitsDeRegle(a, p ? plan.regleVentes({ plan: p, plateformeSolo: 'vinted' }) : null);
  const outil = async (nom, args, d) => (await mcp.traiterMcp({ methode: 'POST', entetes: {}, corps: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nom, arguments: args } }, lecteurs: L, droits: d, maintenant: T0 })).corps.result;
  { appels.n = 0; const r = await outil('ventes', {}, droits('gratuit')); const s = r.structuredContent || {};
    dit(s.disponible === false && appels.n === 0 && !('ventes' in s), 'gratuit : « ventes » dit « pas dans ton offre », rien lu', JSON.stringify(s)); }
  { const r = await outil('argent', {}, droits('gratuit')); dit((r.structuredContent || {}).disponible === false, 'gratuit : « argent » aussi'); }
  { appels.n = 0; const r = await outil('colis', {}, droits('gratuit')); dit(!r.isError && appels.n > 0, 'gratuit : les colis restent lisibles'); }
  { appels.n = 0; const r = await outil('ventes', {}, droits('pro')); dit(!(r.structuredContent && r.structuredContent.disponible === false) && appels.n > 0, '19,99 € : « ventes » lit'); }
  { appels.n = 0; const r = await outil('colis', {}, droits('extension')); dit(r.isError === true && appels.n === 0, '9,99 € Vinted (extension seule) : aucun outil ne lit', r.content[0].text); }
  { appels.n = 0; const r = await outil('colis', {}, droits('pro', false)); dit(r.isError === true && appels.n === 0, 'abonnement coupé : rien', r.content[0].text); }
  { acces[A] = false; maintenant = T0 + 20 * 60e3;
    const az3 = await C('autoriser', { query: { response_type: 'code', client_id: clientId, redirect_uri: RETOUR, code_challenge: defi, code_challenge_method: 'S256' } });
    const d3 = decodeURIComponent(((az3.h.location || '').match(/[?&]claude=([^&]+)/) || [])[1] || '');
    const r = await C('accord', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer x.sessA.y' }, body: { demande: d3, decision: 'oui' } });
    dit(r.code === 402, 'abonnement coupé : aucune nouvelle connexion', r.code); acces[A] = true; }

  console.log('── C11. pannes, fonctions');
  { const Lp = new Proxy({}, { get: () => async () => { throw new Error('secret interne SUPABASE_SERVICE_KEY at /var/task'); } });
    const r = (await mcp.traiterMcp({ methode: 'POST', entetes: {}, corps: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'ventes', arguments: {} } }, lecteurs: Lp, droits: {}, maintenant: T0 })).corps.result;
    dit(r.isError === true && !/secret|SUPABASE|var\/task|Error/.test(r.content[0].text), 'une exception ⇒ message générique, rien d’interne', r.content[0].text); }
  { pannes.add(`${A}|vrm_claude`); maintenant = T0 + 30 * 60e3;
    const r = await C('connexions', { headers: { authorization: 'Bearer x.sessA.y' } }); dit(r.code === 503, 'ligne illisible ⇒ 503, jamais « aucune connexion »', r.code); pannes.clear(); }
  { const f = fs.readdirSync(path.join(R, 'api')).filter((x) => /\.js$/.test(x) && !x.startsWith('.')); dit(f.length <= 12, `api/ : ${f.length} fonction(s) (12 au plus)`, f.join(', ')); }
  { const v = JSON.parse(fs.readFileSync(path.join(R, 'vercel.json'), 'utf8'));
    const rw = (src) => (v.rewrites || []).find((x) => x.source === src);
    dit(rw('/mcp') && /ship-reminders\?moment=mcp$/.test(rw('/mcp').destination) && ['/oauth/token', '/oauth/authorize', '/oauth/register', '/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server'].every(rw), 'vercel.json : /mcp et les routes OAuth réécrites vers des fonctions existantes'); }

  temporaires.forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} });
  Date.now = vraiNow;
  console.log(`\n${ko ? '❌' : '✅'} audit-claude-mcp${MUT ? ' (mutation ' + MUT + ')' : ''} : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { temporaires.forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} }); console.error(e); process.exit(1); });
