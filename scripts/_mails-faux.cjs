// ── UN FAUX MONDE POUR LES E-MAILS (26 déc.) ── données INVENTÉES, aucun appel réel ──
// La VRAIE route (api/email-rattacher.js) et le VRAI bloc du fond de l'extension (<mails-ext-regle>) contre une base en mémoire qui LIT
// vraiment les filtres PostgREST (`data->>a=eq.`, `in.`, `or=(…)`, null compris) : un filtre faux rend une fausse liste, donc un rouge.
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), vm = require('vm');
const MOI = '11111111-1111-4111-8111-111111111111', URLB = 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const JETON = `${b64({ alg: 'x' })}.${b64({ sub: MOI })}.sig`;
const id = (n) => 'email_reception_' + String(n).padStart(2, '0') + 'ab'.repeat(12);
// ── Le petit lecteur de PostgREST ──
const val = (l, chemin) => { const m = chemin.replace(/->>/g, '->').split('->'); let v = l; for (const k of m) v = v == null ? null : v[k]; if (v === undefined) v = null; return chemin.includes('->>') && v != null && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v; };
const decoupe = (s) => { const out = []; let p = 0, g = false, c = ''; for (const x of s) { if (x === '"') g = !g; if (!g && x === '(') p++; if (!g && x === ')') p--; if (!g && p === 0 && x === ',') { out.push(c); c = ''; } else c += x; } if (c) out.push(c); return out; };
const nu = (s) => s.replace(/^"|"$/g, '');
// Trois valeurs, comme SQL : null op x ⇒ null (jamais vrai, même nié).
function op(v, e) {
  if (e.startsWith('not.')) { const r = op(v, e.slice(4)); return r === null ? null : !r; }
  const i = e.indexOf('.'), o = e.slice(0, i), a = e.slice(i + 1);
  if (o === 'is') return v === null;   // `is.null` seul est utilisé ici : jamais « inconnu »
  if (v === null) return null;
  if (o === 'eq') return String(v) === nu(a); if (o === 'neq') return String(v) !== nu(a); if (o === 'gt') return String(v) > nu(a);
  if (o === 'in') return decoupe(a.slice(1, -1)).map(nu).includes(String(v)); if (o === 'cs') return JSON.parse(a).every((x) => (v || []).includes(x));
  if (o === 'like' || o === 'ilike') return new RegExp('^' + nu(a).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', o === 'ilike' ? 'i' : '').test(String(v));
  throw Error('opérateur ' + e);
}
const terme = (l, t) => { let m; if ((m = /^(or|and)\((.*)\)$/s.exec(t))) return logique(l, m[1], m[2]); m = /^(.*?[^.])\.((?:not\.)?(?:is|eq|neq|gt|in|cs|like|ilike)\..*)$/s.exec(t); if (!m) throw Error('terme ' + t); return op(val(l, m[1]), m[2]) === true; };
const logique = (l, k, s) => { const r = decoupe(s).map((t) => terme(l, t)); return k === 'or' ? r.some(Boolean) : r.every(Boolean); };
function requete(lignes, u) {
  let r = lignes, ordre = null, limite = 1000, debut = 0, sel = null;
  for (const [k, v] of u.searchParams) {
    if (k === 'select') sel = v; else if (k === 'order') ordre = v; else if (k === 'limit') limite = +v; else if (k === 'offset') debut = +v; else if (k === 'on_conflict') continue;
    else if (k === 'or' || k === 'and') r = r.filter((l) => logique(l, k, v.slice(1, -1))); else r = r.filter((l) => op(val(l, k), v) === true);
  }
  if (ordre) { const [c, sens] = ordre.split(',')[0].split('.'); r = [...r].sort((a, b) => (String(val(a, c)) < String(val(b, c)) ? -1 : 1) * (sens === 'desc' ? -1 : 1)); }
  r = r.slice(debut, debut + limite);
  return sel ? r.map((l) => Object.fromEntries(decoupe(sel).map((c) => { const m = /^(\w+):(.*)$/.exec(c) || [0, c, c]; return [m[1], val(l, m[2])]; }))) : r;
}
// ── Les e-mails inventés : un de chaque sorte, puis des cas limites ──
const T0 = Date.now(), H = 3600e3, le = (h) => new Date(T0 - h * H).toISOString(), jour = (d) => new Date(T0 + d * 24 * H).toISOString().slice(0, 10);
const V = 'Vinted <no-reply@vinted.fr>', A1 = 'boutique.une@exemple.test', A2 = 'boutique.deux@exemple.test';
const EMAILS = [
  ['suivi', 'Votre colis vous attend', 'Mondial Relay <suivi@mondialrelay.test>', 2, { t: 'suivi', tr: 'mondialrelay', s: '31234567', st: 'available', code: '418205', lieu: 'RELAIS DU MARCHÉ, 12 RUE DES EMBRUNS, 35000 EXEMPLEVILLE', lim: jour(1) }, A1],
  ['bordereau', 'Bordereau pour Nike Air Max 90', V, 3, { t: 'bordereau', tx: '900001', n: '142', pdf: 1, a: 'Nike Air Max 90 blanches 42' }, A1],
  ['vente', 'Tu as vendu un article', V, 4, { t: 'vente', a: 'Trench beige Burberry M', px: '65.00', n: '87' }, A1],
  ['offre', 'Nouvelle offre', V, 6, { t: 'offre', mt: '38.00', de: 'marine_35', a: 'New Balance 550 grises 41' }, A2],
  ['suivi', 'Votre colis est en route', 'Chronopost <info@chronopost.test>', 8, { t: 'suivi', tr: 'chronopost', s: 'XY998877665FR', st: 'transit' }, A1],
  ['action', "L'acheteur a signalé un problème avec la commande", V, 20, { t: 'action', f: "litige ouvert par l'acheteur" }, A1],
  ['achat', 'Reçu de ta commande', V, 26, { t: 'achat', tx: '700010', a: 'Adidas Samba noires 40', px: '32.00', pdf: 1 }, A2],
  ['connu-sans-action', 'La commande "Salomon XT-6" a été remboursée !', V, 28, { t: 'connu-sans-action', f: "remboursement d'un de tes achats" }, A1],
  ['message', 'Nouveau message', V, 30, { t: 'message', de: 'theo.b', a: 'Trench beige Burberry M' }, A1],
  ['finalisation', 'La vente est finalisée', V, 32, { t: 'finalisation', mt: '48.00', a: 'Asics Gel-1130 43' }, A1],
  ['suivi', 'Ton acheteur peut retirer son colis', V, 50, { t: 'suivi', tr: 'autre', s: '31230000', st: 'available', sens: 'sortant' }, A1],
  ['suivi', 'Colis renvoyé à l’expéditeur', 'Mondial Relay <suivi@mondialrelay.test>', 52, { t: 'suivi', tr: 'mondialrelay', s: '31239999', st: 'retour' }, A1],
  ['suivi', 'Commande mise à jour pour Sac Longchamp', V, 54, { t: 'suivi', tr: 'autre', st: 'available', av: 'sans-suivi' }, A1],
  ['bordereau', 'Bordereau pour Veste Carhartt', V, 56, { t: 'bordereau', tx: '900002', n: '55', nt: 1, av: 'num-titre', pdf: 1, a: 'Veste Carhartt L' }, A1, 'a-verifier'],
  ['information', 'Nouveautés de la semaine', V, 70, null, A1],
  ['bordereau-retour', 'Ton bordereau de retour', V, 72, { t: 'information' }, A1],
];
const HOSTILE = '<div data-vrm-corps=""><script>window.top.__pirate=1<\/script><img src="x" onerror="window.top.__pirate=2"><img data-vrm-src="https://pisteur.exemple.test/ouvert.gif?u=1" alt=""><h1>Votre colis vous attend</h1><p>Code de retrait : <b>418 205</b></p><p>RELAIS DU MARCHÉ, 12 rue des Embruns</p><form action="https://vol.exemple.test"><input name="mdp"></form><a href="javascript:window.top.__pirate=3">Voir</a> <a href="https://exemple.test/suivi" target="_blank">Suivre mon colis</a></div>';
function monde({ plan = 'extension', vide = false, obligatoire = true, proprietaire = false } = {}) {
  const m = { plan, obligatoire, proprietaire, panne: false, planKo: false, appels: [], ecrits: [], lignes: [] };
  const app = m.lignes; const pose = (i, data, owner = MOI) => app.push({ owner, id: i, data });
  if (!vide) EMAILS.forEach(([type, subject, from, h, resume, adr, etat], n) => { pose(id(n), { at: le(h), sourceDate: le(h), etat: etat || 'integre', type, subject, from, adresses: [adr], resume, pieces: [] }); pose(id(n).replace('reception', 'texte'), { texte: `Bonjour,\n\n${subject}.\n\nÀ bientôt <script>alert(1)</script>` }); });
  if (!vide) pose(id(0).replace('reception', 'html'), { html: HOSTILE, at: le(2), octets: HOSTILE.length });
  pose('vrm_email_owners', { adresses: { [A1]: {}, [A2]: {} } }); pose('main', { vinted_account_emails: { 111: A1, 222: A2 }, vinted_account_labels: {} });
  pose('email_reception_ff' + 'cd'.repeat(12), { at: le(1), etat: 'integre', type: 'vente', subject: 'AUTRE VENDEUR', from: V, adresses: [], resume: { t: 'vente', a: 'SECRET' } }, '22222222-2222-4222-8222-222222222222');
  const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
  m.fetch = async (url, o = {}) => {
    const u = new URL(String(url)), p = u.pathname, meth = String(o.method || 'GET').toUpperCase(); m.appels.push(meth + ' ' + decodeURIComponent(p + u.search));
    if (p === '/auth/v1/user') return /Bearer .+\..+\./.test(String((o.headers || {}).Authorization)) ? rep({ id: MOI, email: 'moi@exemple.test', email_confirmed_at: le(999) }) : rep({}, 401);
    if (p.endsWith('/rpc/vrm_acces')) return m.planKo ? rep('<html>', 522) : rep({ obligatoire: m.obligatoire, proprietaire: m.proprietaire, acces: true });
    if (p.endsWith('/abonnements')) return m.planKo ? rep('<html>', 522) : rep(m.plan === 'gratuit' ? [] : [{ statut: 'active', plan: m.plan, comptes_vendeurs: { plateforme: m.site || 'vinted' }, fin_periode: jour(20) }]);
    if (p.endsWith('/vinted_accounts')) return rep([{ vinted_user_id: '111', login: 'shop_sophie' }, { vinted_user_id: '222', login: 'atelier_deux' }]);
    if (!p.endsWith('/app_data')) return rep([]);
    if (m.panne && !/select=owner&/.test(u.search)) return rep('<html>522</html>', 522);
    if (meth === 'GET') return rep(requete(app, u));
    m.ecrits.push(meth + ' ' + decodeURIComponent(u.search) + ' ' + (o.body || ''));
    const c = JSON.parse(o.body || 'null');
    if (meth === 'POST') { for (const l of [].concat(c)) { const v = app.find((x) => x.owner === l.owner && x.id === l.id); if (v) { if (!/ignore/.test(String((o.headers || {}).Prefer))) v.data = l.data; } else app.push({ owner: l.owner, id: l.id, data: l.data }); } return new Response('', { status: 201 }); }
    if (meth === 'PATCH') { const s = new URL(u); s.searchParams.delete('select'); const r = requete(app, s); r.forEach((l) => { l.data = c.data; }); return rep(r.map((l) => ({ id: l.id }))); }
    return rep([]);
  };
  m.arrive = (sorte, d) => { const i = m.ids[sorte]; const v = app.find((x) => x.id === i); if (v) v.data = d; else pose(i, d); };
  return m;
}
// La vraie route, sur ce monde.
async function chargerRoute(racine) {
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'service'; process.env.SUPABASE_URL = URLB; process.env.DOMAINE_RECEPTION = 'recu.exemple.test';
  const mod = await import(pathToFileURL(path.join(racine, 'api/email-rattacher.js')).href), AR = await import(pathToFileURL(path.join(racine, 'api/_lib/adresse-reception.js')).href);
  return async (m, { query = {}, method = 'GET', body, jeton = JETON } = {}) => {
    const avant = globalThis.fetch; globalThis.fetch = m.fetch; m.ids = { vu: AR.ID_VU, code: AR.ID_CODE, essai: AR.ID_ESSAI };
    let code = 200, corps = null; const res = { setHeader() {}, status(c) { code = c; return this; }, json(o) { corps = o; return this; }, end() { return this; } };
    try { await mod.default({ method, query, headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, body }, res); } finally { globalThis.fetch = avant; }
    return { code, corps };
  };
}
// Le vrai bloc du fond de l'extension, dont chaque requête va à la vraie route.
function fondMails(racine, appeler, m) {
  const s = fs.readFileSync(path.join(racine, 'vinted-sync-extension/background.js'), 'utf8'), a = s.indexOf('<mails-ext-regle>'), z = s.indexOf('// </mails-ext-regle>'); if (a < 0) throw Error('bloc <mails-ext-regle> absent');
  const ctx = { URLSearchParams, JSON, String, Number, Math, Array, Object, console, loadSession: async () => (m.deconnecte ? null : { user_id: MOI, access_token: JETON }), signalDelai: () => undefined,
    fetch: async (url, o = {}) => { m.vers = (m.vers || []).concat(String(url)); if (m.reseau) throw Error('reseau'); const u = new URL(url); const r = await appeler(m, { query: Object.fromEntries(u.searchParams), method: o.method, body: o.body ? JSON.parse(o.body) : undefined, jeton: String(o.headers.Authorization).slice(7) }); return { ok: r.code < 400, status: r.code, json: async () => JSON.parse(JSON.stringify(r.corps)) }; } };
  vm.createContext(ctx); vm.runInContext(s.slice(s.indexOf('\n', a), z) + '\nthis.F = { mailsLire, mailsOuvrir, mailsLus, mailsAdresse };', ctx);
  return ctx.F;
}
module.exports = { monde, chargerRoute, fondMails, requete, EMAILS, id, MOI, A1, A2, HOSTILE };
