// scripts/_banc-abonnements.cjs — LE MONDE SIMULÉ des audits des défauts d'abonnement (24 déc., D4 · D5 · D6 · D9).
// Un faux Supabase à la forme PostgREST (abonnements, app_data en comparer-et-échanger sur `data->>rev`, RPC), un faux
// Stripe (abonnements, coupons, paiements, clés d'idempotence), un faux serveur SMTP (le crochet `_banc.connecter`
// d'api/_lib/smtp.js) et l'appel du VRAI api/compte.js (route ou webhook SIGNÉ). Aucune donnée réelle : tout est inventé.
// `racine` : l'arbre jugé (l'arbre courant, un arbre d'avant extrait par `git archive`, ou une copie MUTÉE — voir `copieMutee`).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto'), { EventEmitter } = require('events');

const PROP = '99999999-9999-4999-8999-999999999999';
const SECRET = 'whsec_banc_abonnements';
const uid = (n) => `${String(n).padStart(8, '0')}-1111-4111-8111-${String(n).padStart(12, '0')}`;
const rep = (corps, status = 200, entetes = {}) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json', ...entetes } });

function monde() {
  const m = {
    abos: {}, app: new Map(), users: {}, jetons: {}, obligatoire: true,
    stripe: [], subs: {}, coupons: {}, charges: {}, idem: new Map(),
    rpcLancement: null,            // (owner) => { status, corps } ; null = 404 (063 absente)
    panne: null,                   // (url, methode) => Response | null : une panne posée par le banc
    smtp: [],                      // les messages REÇUS par le faux serveur SMTP : { a, data }
    appels: [],                    // toutes les requêtes (url, méthode) — pour juger « jamais écrit »
  };
  const cleApp = (o, id) => `${o}|${id}`;
  m.lireApp = (o, id) => (m.app.has(cleApp(o, id)) ? m.app.get(cleApp(o, id)) : null);
  m.fetch = async (url, opts = {}) => {
    const u = String(url), meth = String(opts.method || 'GET').toUpperCase(), h = opts.headers || {};
    m.appels.push({ u, meth, corps: opts.body == null ? '' : String(opts.body) });
    if (m.panne) { const p = m.panne(u, meth, opts); if (p) return p; }
    const jwt = String(h.Authorization || h.authorization || '').replace('Bearer ', '');
    const qui = m.jetons[jwt];
    if (u.includes('/auth/v1/admin/users/')) { const id = decodeURIComponent(u.split('/auth/v1/admin/users/')[1].split('?')[0]); const x = m.users[id]; return x ? rep({ id, email: x.email, email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', user_metadata: { langue: x.langue || 'fr' } }) : rep({}, 404); }
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({ msg: 'invalid' }, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: m.obligatoire, proprietaire: qui.id === PROP, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/rpc/vrm_lancement_place')) {
      if (!m.rpcLancement) return rep({ message: 'not found' }, 404);
      const b = JSON.parse(opts.body || '{}'); const r = m.rpcLancement(b.p_owner, b.p_places);
      return rep(r.corps, r.status || 200);
    }
    if (u.includes('/rest/v1/rpc/')) return rep(null);
    if (u.includes('/rest/v1/vrm_reglages')) { if (/cle=eq\.proprietaire/.test(u)) return rep([{ valeur: PROP }]); return rep([]); }
    if (u.includes('/rest/v1/abonnements')) {
      if (meth === 'POST') { for (const l of JSON.parse(opts.body)) m.abos[l.owner] = { ...(m.abos[l.owner] || {}), ...l }; return rep('', 201); }
      if (meth === 'PATCH') {
        const c = JSON.parse(opts.body);
        const o = decodeURIComponent((/owner=eq\.([^&]+)/.exec(u) || [])[1] || ''), l = m.abos[o];
        const cond = [...u.matchAll(/[?&](evenement_ts|maj)=(eq\.[^&]*|is\.null)/g)].every(([, k, v]) => (v === 'is.null' ? !l || l[k] == null : String(l[k]) === decodeURIComponent(v.slice(3))));
        if (!l || !cond) return rep([]);
        m.abos[o] = { ...l, ...c }; return rep([{ owner: o }]);
      }
      const proj = (l, o) => { const sel = decodeURIComponent((/select=([^&]+)/.exec(u) || [])[1] || ''); if (!sel || sel === '*') return { ...l, owner: o }; const x = {}; for (const k of sel.split(',')) x[k] = k === 'owner' ? o : (l[k] === undefined ? null : l[k]); return x; };
      if (qui) return rep(m.abos[qui.id] ? [proj(m.abos[qui.id], qui.id)] : []);
      const o = (/owner=eq\.([^&]+)/.exec(u) || [])[1], c = (/client_stripe=eq\.([^&]+)/.exec(u) || [])[1];
      if (o) { const id = decodeURIComponent(o); return rep(m.abos[id] ? [proj(m.abos[id], id)] : []); }
      if (c) { const e = Object.entries(m.abos).find(([, l]) => l.client_stripe === decodeURIComponent(c)); return rep(e ? [proj(e[1], e[0])] : []); }
      return rep([]);
    }
    if (u.includes('/rest/v1/app_data')) {
      const o = decodeURIComponent((/owner=eq\.([^&]+)/.exec(u) || [])[1] || ''), id = decodeURIComponent((/[?&]id=eq\.([^&]+)/.exec(u) || [])[1] || '');
      if (meth === 'GET') { if (!o || !id) return rep([]); const d = m.lireApp(o, id); return rep(d ? [{ data: d, owner: o, id }] : []); }
      if (meth === 'POST') {
        const lignes = JSON.parse(opts.body || '[]'); const ignorer = /ignore-duplicates/.test(String(h.Prefer || ''));
        const faites = [];
        for (const l of lignes) { if (m.app.has(cleApp(l.owner, l.id))) { if (ignorer) continue; return rep({ code: '23505' }, 409); } m.app.set(cleApp(l.owner, l.id), l.data); faites.push({ owner: l.owner, id: l.id }); }
        return /return=representation/.test(String(h.Prefer || '')) ? rep(faites, 201) : rep('', 201);
      }
      if (meth === 'PATCH') {
        const d = m.lireApp(o, id); if (!d) return rep([]);
        const mr = /data->>rev=(eq\.([^&]+)|is\.null)/.exec(u);
        if (mr && (mr[1] === 'is.null' ? d.rev != null : String(d.rev) !== decodeURIComponent(mr[2]))) return rep([]);
        const c = JSON.parse(opts.body || '{}'); m.app.set(cleApp(o, id), c.data); return rep([{ id, owner: o }]);
      }
      return rep([]);
    }
    if (u.includes('/rest/v1/offre_lancement')) return rep([], 200, { 'content-range': '0-0/0' });
    if (u.includes('/rest/v1/')) return meth === 'GET' ? rep([]) : meth === 'POST' ? rep([], 201) : rep([]);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const [chemin] = u.slice('https://api.stripe.com/v1/'.length).split('?');
      const corps = new URLSearchParams(opts.body || '');
      const cle = h['Idempotency-Key'] || h['idempotency-key'];
      m.stripe.push({ meth, chemin, corps, cle });
      if (meth === 'POST' && cle && m.idem.has(cle)) return rep(m.idem.get(cle));
      const garder = (r) => { if (meth === 'POST' && cle) m.idem.set(cle, r); return rep(r); };
      let x;
      if ((x = /^coupons\/(.+)$/.exec(chemin))) { const c = m.coupons[decodeURIComponent(x[1])]; return c ? rep(c) : rep({ error: { code: 'resource_missing' } }, 404); }
      if ((x = /^charges\/(.+)$/.exec(chemin))) { const c = m.charges[decodeURIComponent(x[1])]; return c ? rep(c) : rep({ error: { code: 'resource_missing' } }, 404); }
      if ((x = /^subscriptions\/([^/]+)$/.exec(chemin))) {
        const s = m.subs[decodeURIComponent(x[1])]; if (!s) return rep({ error: { code: 'resource_missing' } }, 404);
        if (meth === 'POST') {
          if (corps.has('discounts') && corps.get('discounts') === '') s.discounts = [];
          const d0 = corps.get('discounts[0][coupon]'); if (d0) s.discounts = [{ coupon: { id: d0 } }];
          for (const [k, v] of corps) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) s.metadata = { ...(s.metadata || {}), [mm[1]]: v }; }
          if (corps.has('cancel_at_period_end')) s.cancel_at_period_end = corps.get('cancel_at_period_end') === 'true';
          return garder(s);
        }
        return rep(s);
      }
      if (chemin === 'prices') return rep({ data: [] });
      if (chemin === 'subscriptions' || chemin === 'invoices' || chemin === 'checkout/sessions') return rep({ object: 'list', data: [], has_more: false });
      return rep({ error: { message: 'inconnu ' + chemin } }, 404);
    }
    return rep({}, 404);
  };
  return m;
}

// Le faux serveur SMTP : parle le protocole (220, EHLO, AUTH PLAIN, MAIL, RCPT, DATA) et note chaque message reçu.
function fauxSmtp(m) {
  return async () => {
    const s = new EventEmitter();
    let enData = false, tampon = '', dest = '';
    const dire = (l) => setImmediate(() => s.emit('data', Buffer.from(l + '\r\n')));
    s.setTimeout = () => {}; s.destroy = () => {}; s.end = () => {};
    s.write = (txt) => {
      const t = String(txt);
      if (enData) { tampon += t; if (/\r\n\.\r\n$/.test(tampon)) { enData = false; m.smtp.push({ a: dest, data: tampon }); tampon = ''; dire('250 ok banc'); } return true; }
      const l = t.replace(/\r\n$/, '');
      if (/^EHLO/i.test(l)) { setImmediate(() => s.emit('data', Buffer.from('250-banc\r\n250 AUTH PLAIN LOGIN\r\n'))); }
      else if (/^AUTH PLAIN/i.test(l)) dire('235 ok');
      else if (/^MAIL FROM/i.test(l)) dire('250 ok');
      else if (/^RCPT TO:<(.+)>/i.test(l)) { dest = /^RCPT TO:<(.+)>/i.exec(l)[1]; dire('250 ok'); }
      else if (/^DATA/i.test(l)) { enData = true; dire('354 go'); }
      else if (/^QUIT/i.test(l)) dire('221 bye');
      else dire('250 ok');
      return true;
    };
    setImmediate(() => s.emit('data', Buffer.from('220 banc.exemple.test\r\n')));
    return s;
  };
}

function env() {
  process.env.STRIPE_WEBHOOK_SECRET = SECRET; process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  process.env.VRM_OWNER_UID = PROP;
  process.env.RELANCES_SMTP_HOTE = 'smtp.exemple.test'; process.env.RELANCES_SMTP_PORT = '465';
  process.env.RELANCES_SMTP_UTILISATEUR = 'banc'; process.env.RELANCES_SMTP_MOT_DE_PASSE = 'banc'; process.env.RELANCES_EXPEDITEUR = 'vrm@exemple.test';
  delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRICE_LOOKUP;
}

const faireRes = () => { const r = { code: null, corps: null, entetes: {} }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = (k, v) => { r.entetes[k] = v; }; r.end = () => r; r.send = (x) => { r.corps = x; return r; }; Object.defineProperty(r, 'statusCode', { set: (n) => { r.code = n; }, get: () => r.code }); return r; };
const requete = ({ method = 'GET', mode, headers = {}, corps = null, query = {} }) => {
  const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
  return { method, query: { mode, ...query }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
};

// Charge le VRAI api/compte.js de `racine` (une instance neuve) et rend { appel, webhook, mod }.
async function charger(racine, m) {
  env();
  global.fetch = m.fetch;
  const smtp = await import('file://' + path.join(racine, 'api', '_lib', 'smtp.js'));
  if (smtp._banc) smtp._banc.connecter = fauxSmtp(m);
  const mod = await import('file://' + path.join(racine, 'api', 'compte.js'));
  const compte = mod.default;
  const appel = async (o) => { const r = faireRes(); await compte(requete(o), r); return r; };
  const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
  const webhook = async ({ type, objet, prev = null, id, livemode = true, created = Math.floor(Date.now() / 1000) }) => {
    const c = JSON.stringify({ id: id || 'evt_' + crypto.randomBytes(6).toString('hex'), type, created, livemode, data: { object: objet, ...(prev ? { previous_attributes: prev } : {}) } });
    return appel({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c });
  };
  return { appel, webhook, mod, smtp };
}

// Une copie de `racine` où `fichier` (relatif) est réécrit par `muter(texte)` : `api/` est COPIÉ (les imports relatifs
// d'api/ restent dans la copie), le reste est un lien. Rend le chemin de la copie, ou null si la mutation ne mord pas.
function copieMutee(racine, fichier, muter) {
  const src = fs.readFileSync(path.join(racine, fichier), 'utf8');
  const mute = muter(src);
  if (!mute || mute === src) return null;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mutant-'));
  for (const n of fs.readdirSync(racine)) {
    if (n === 'api' || n === '.git') continue;
    try { fs.symlinkSync(fs.realpathSync(path.join(racine, n)), path.join(d, n)); } catch (_) {}
  }
  fs.cpSync(path.join(racine, 'api'), path.join(d, 'api'), { recursive: true });
  // (26 déc.) Un fichier hors d'api/ vit sous un dossier LIÉ : écrire dedans changeait le VRAI fichier. Chaque dossier du chemin devient
  // un vrai dossier (ses voisins liés), et le fichier muté une vraie copie. Le vrai fichier n'est jamais touché.
  const bouts = path.normalize(fichier).split(path.sep);
  if (bouts[0] !== 'api') for (let i = 1; i <= bouts.length; i++) {
    const rel = path.join(...bouts.slice(0, i)), ici = path.join(d, rel);
    fs.rmSync(ici, { force: true });   // le LIEN, jamais sa cible
    if (i === bouts.length) break;
    fs.mkdirSync(ici);
    for (const n of fs.readdirSync(path.join(racine, rel))) fs.symlinkSync(fs.realpathSync(path.join(racine, rel, n)), path.join(ici, n));
  }
  fs.writeFileSync(path.join(d, fichier), mute);
  return d;
}

// Lance le script `audit` sur chaque mutation (un processus neuf : un module ESM ne se recharge pas) et rend la liste
// des mutations qui sont restées VERTES (= qui n'ont pas été vues). Chaque mutation doit rendre du rouge.
function prouverMutations(audit, racine, mutations) {
  const { spawnSync } = require('child_process');
  const restees = [];
  for (const [nom, fichier, muter] of mutations) {
    const d = copieMutee(racine, fichier, muter);
    if (!d) { restees.push(`${nom} (la mutation ne mord pas)`); continue; }
    const r = spawnSync(process.execPath, [audit], { env: { ...process.env, AUDIT_RACINE: d, AUDIT_SILENCE: '1' }, encoding: 'utf8', timeout: 240000 });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » : ${rouge ? 'vue (rouge)' : 'PAS vue (resté vert)'}`);
    if (!rouge) restees.push(nom);
    try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {}
  }
  return restees;
}

module.exports = { PROP, uid, monde, charger, copieMutee, prouverMutations };
