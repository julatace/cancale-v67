require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// scripts/audit-notif-retraits.cjs
// ────────────────────────────────────────────────────────────────────────────
// (29 déc. 2026, lot notif-retraits) « COLIS RETIRÉ — VU SUR … » ET LES RETRAITS PAR JOUR.
// Julien : « c'est pareil pour les retraits : que l'application dise "J'ai vu sur le site du transporteur que le colis a été
// retiré", ou "J'ai vu sur Vinted que tu as retiré le colis" […] et je veux des statistiques des retraits par jour ».
// EXÉCUTE le code serveur (api/_lib/retrait-notif.js, les routes api/push.js { action: suivi }, api/relais.js transp,
// api/email-inbound.js) dans une fausse base PostgREST À ÉTAT, un faux transporteur et un faux Web Push (le banc de
// scripts/audit-transp-notif.cjs, recopié), puis la règle des statistiques (src/achats/retraitsParJour.js).
// Données INVENTÉES — aucun vrai n°, aucun vrai lieu, aucun vrai compte.
//   R1  un retrait prouvé sonne UNE fois, dit sa source (« Vu sur le site de Mondial Relay · <point> · <compte> ») ; la
//       même identité (n° OU transaction) vue par une autre voie se tait ; deux colis au même titre : deux ;
//   R2  dans la langue du compte (fr, en, es, it, de) ;
//   R3  rien sans preuve : sans identité, sans date, futur, plus de 72 h, une conversation, une absence ; « livré » seul ;
//   R4  « pas su » (push_dedup illisible ou pas écrit) n'envoie rien, et le retrait sonne au passage suivant ;
//   R5  heures calmes : rangé dans la cloche, rien ne sonne ; « Colis retirés » coupé : rien ;
//   R6  les trois routes réelles : Vinted puis transporteur puis e-mail = UNE ; chaque voie seule = UNE, sa source ;
//   R7  les retraits par jour : jour de Paris, semaine depuis lundi, 30 jours, par source, sans date nommé.
// `--prouve` : réaffaiblit chaque règle, chaque mutation doit rendre ROUGE. `--seul=R1,R3`. §6.1 : lancé depuis l'arbre
// d'avant (AUDIT_RACINE), il est rouge.
// ────────────────────────────────────────────────────────────────────────────
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'sans-dedup': ['R1', 'api/_lib/retrait-notif.js', '    if (ks.some((x) => cles.voir.includes(x))) return undefined;\n', ''],
  'cle-par-voie': ['R1', 'api/_lib/retrait-notif.js', "  const ecrire = [...ns.map((n) => `retire-${n}`), ...ts.map((t) => `retire-tx${t}`), ...ts.map((t) => `vs-retire-tx${t}`)];", "  const ecrire = [...ns.map((n) => `retire-${n}`)];"],
  'source-tue': ['R1', 'api/_lib/retrait-notif-textes.js', "  if (source === 'transporteur') return t ? W.site(t) : W.siteSans;", "  if (source === 'transporteur') return W.siteSans;"],
  'toujours-francais': ['R2', 'api/_lib/notif-sortes.js', 'redigerRetire(d, ctx.langue)', "redigerRetire(d, 'fr')"],
  'titre-vaut-numero': ['R3', 'api/_lib/retrait-notif.js', '/^(?=[A-Z]*\\d)[A-Z0-9]{6,40}$/', '/^[A-Z0-9]{6,40}$/'],
  'sans-identite-sonne': ['R3', 'api/_lib/retrait-notif.js', "  if (!(identites > 0)) return { ok: false, raison: 'sans-identite' };\n", ''],
  'sans-garde-72h': ['R3', 'api/_lib/retrait-notif.js', "  if (maintenant - ms > RETRAIT_AGE_MAX_MS) return { ok: false, raison: 'ancien' };\n", ''],
  'futur-sonne': ['R3', 'api/_lib/retrait-notif.js', "  if (ms > maintenant + RETRAIT_FUTUR_TOLERE_MS) return { ok: false, raison: 'futur' };\n", ''],
  'livre-vaut-retire': ['R3', 'api/_lib/retrait-notif-textes.js', '|collecte|picked\\s+up|collected)\\b/', '|collecte|picked\\s+up|collected|livre)\\b/'],
  'negation-ignoree': ['R3', 'api/_lib/retrait-notif-textes.js', "  if (/\\b(?:pas|non|sans)\\s+(?:encore\\s+)?(?:ete\\s+)?(?:retire|recupere|reclame)/.test(s)) return null;\n", ''],
  'pas-su-sonne': ['R4', 'api/_lib/retrait-notif.js', "  if (r === null) return { envoye: false, raison: 'pas-su' };\n", ''],
  // Deux portes (la famille demandée avant, puis le pipeline commun) : les retirer ENSEMBLE refait le défaut.
  'famille-ignoree': ['R5', [['api/_lib/retrait-notif.js', "  if (!(await pushCategorieActive(CAT_RETRAIT))) return { envoye: false, raison: 'preference' };\n", ''], ['api/_lib/notif-textes.js', "  retire: 'retires',", '']]],
  'route-vinted-muette': ['R6', 'api/_lib/suivi-vinted.js', '  const finV = relais ? null : finVintedDuTexte(dernier.t);', '  const finV = null;'],
  'route-email-muette': ['R6', 'api/email-inbound.js', "      if (track.status === 'delivered' && sensLigne !== 'sortant' && !retourLie", "      if (false && sensLigne !== 'sortant' && !retourLie"],
  'route-transp-muette': ['R6', 'api/_lib/transporteurs-notif.js', "ch.etape === 'retire'", "ch.etape === 'jamais'"],
  'stats-sans-date-au-jour': ['R7', 'src/achats/retraitsParJour.js', '    const ms = Number(r.ms);', '    const ms = Number(r.ms) || maintenant;'],
  'stats-semaine-dimanche': ['R7', 'src/achats/retraitsParJour.js', '-((d.getUTCDay() + 6) % 7)', '-d.getUTCDay()'],
  'stats-heure-utc': ['R7', 'src/achats/retraitsParJour.js', '    const j = jourParis(ms);', '    const j = new Date(ms).toISOString().slice(0, 10);'],
  'vinted-ms-ignore': ['R7', 'src/achats/retraitsParJour.js', "typeof nv.at === 'number' ? nv.at : Date.parse", 'Date.parse'],
  'stats-doublons': ['R7', 'src/achats/retraitsParJour.js', '    if (id && vus.has(id)) continue;\n', ''],
};
const ARG_PROUVE = process.argv.find((x) => x.startsWith('--prouve'));
if (ARG_PROUVE) {
  let ok = 0;
  const seules = ARG_PROUVE.includes('=') ? ARG_PROUVE.split('=')[1].split(',') : null;
  const choisies = Object.entries(MUTATIONS).filter(([nom]) => !seules || seules.includes(nom));
  for (const [nom, def] of choisies) {
    const scen = def[0];
    const changes = Array.isArray(def[1]) ? def[1] : [def.slice(1)];
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-nr-'));
    // Le disque est compté : `api` copié ; `src` en liens, sauf le dossier de premier niveau qu'une mutation change (copié).
    for (const x of ['api', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    const aCopier = new Set(changes.filter(([f]) => f.startsWith('src/')).map(([f]) => f.split('/')[1]));
    fs.mkdirSync(path.join(t, 'src'));
    for (const e of fs.readdirSync(path.join(R, 'src'))) {
      if (aCopier.has(e)) fs.cpSync(path.join(R, 'src', e), path.join(t, 'src', e), { recursive: true });
      else fs.symlinkSync(fs.realpathSync(path.join(R, 'src', e)), path.join(t, 'src', e));
    }
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    let ancreKo = '';
    for (const [f, de, vers] of changes) {
      const src = fs.readFileSync(path.join(t, f), 'utf8');
      if (src.split(de).length !== 2) { ancreKo = `ancre ${src.includes(de) ? 'pas unique' : 'introuvable'} dans ${f}`; break; }
      fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    }
    if (ancreKo) { console.log(`❌ mutation ${nom} : ${ancreKo}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename, `--seul=${scen}`], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
    const rouges = (String(r.stdout || '').match(/^❌/gm) || []).length;
    const tombe = r.status !== 0 && rouges > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » (${scen}) ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    if (!tombe) console.log(String(r.stdout || '').split('\n').filter((l) => /^[✅❌]/.test(l)).slice(-8).join('\n'));
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = choisies.length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}
const SEUL = (() => { const a = process.argv.find((x) => x.startsWith('--seul=')); return a ? a.split('=')[1].split(',') : null; })();
const veut = (n) => !SEUL || SEUL.includes(n);

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 2).join(' ').slice(0, 300)); } };

// ══ LE BANC : fausse PostgREST à état, faux transporteurs, faux Web Push ══════
const A = '11111111-2222-3333-4444-555555555555';
const B = '99999999-8888-7777-6666-555555555555';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = A;
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.CRON_SECRET = 'cle-banc-cron';
process.env.EMAIL_INBOUND_SECRET = 'cle-banc-suivi';
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
const webpush = require(path.join(R, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body), _t: Date.now() }); return { statusCode: 201 }; };
const base = new Map();
const H = { langue: 'fr', pannes: new Set(), pannesN: {}, gates: [], gatesApres: [], ecrits: [], transporteur: [], carrier: null, latence: 0, comptes: [] };
const rep = (c, s = 200, ct = 'application/json') => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': ct } });
const chemin = (obj, ch) => { let v = obj; for (const seg of ch.split(/->>|->/)) v = v == null ? undefined : v[seg]; return v; };
const metaDe = (d) => { const m = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) { if (v == null || typeof v === 'object') continue; const s = String(v); if (s.length <= 600) m[k] = s; } return m; };
const valeur = (l, k) => {
  if (k === 'id') return l.id; if (k === 'owner') return l.owner;
  if (k.startsWith('meta->>')) return metaDe(l.data)[k.slice(7)];
  if (k.startsWith('data->>') || k.startsWith('data->')) { const v = chemin(l.data, k.replace(/^data(->>|->)/, '')); return v == null ? undefined : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
  return undefined;
};
const teste = (x, op) => {
  const i = op.indexOf('.'); const o = op.slice(0, i), v = op.slice(i + 1);
  if (o === 'eq') return x === v;
  if (o === 'neq') return x !== v;
  if (o === 'like' || o === 'ilike') { const re = require('./_like.cjs').likeRegex(v, o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') return !teste(x, v);
  return true;
};
const decoupeOr = (s) => { const out = []; let p = 0, cur = ''; for (const ch of s.replace(/^\(|\)$/g, '')) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && !p) { out.push(cur); cur = ''; } else cur += ch; } if (cur) out.push(cur); return out; };
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) {
    if (['select', 'on_conflict', 'limit', 'order', 'offset'].includes(k)) continue;
    if (k === 'or') { const alts = decoupeOr(v).map((e) => { const j = e.indexOf('.'); return [e.slice(0, j), e.slice(j + 1)]; }); conds.push((l) => alts.some(([kk, op]) => teste(valeur(l, kk), op))); continue; }
    conds.push((l) => teste(valeur(l, k), v));
  }
  return [...base.entries()].map(([cle, d]) => { const i = cle.indexOf('|'); return { owner: cle.slice(0, i), id: cle.slice(i + 1), data: d }; }).filter((l) => conds.every((c) => c(l)));
};
const projeter = (l, sel) => {
  if (!sel || sel === '*') return { owner: l.owner, id: l.id, data: l.data };
  const o = {};
  for (const part of sel.split(',')) {
    const [alias, ch] = part.includes(':') ? part.split(/:(.+)/) : [part.split(/->>|->/).pop(), part];
    if (ch === 'id' || ch === 'owner') { o[alias] = l[ch]; continue; }
    if (ch === 'data') { o[alias] = l.data; continue; }
    if (ch.startsWith('meta->>')) { const v = metaDe(l.data)[ch.slice(7)]; o[alias] = v == null ? null : v; continue; }
    const v = chemin(l.data, ch.replace(/^data(->>|->)/, ''));
    o[alias] = v === undefined ? null : (/->>[^>]*$/.test(ch) && v != null && typeof v !== 'object' ? String(v) : v);
  }
  return o;
};
const enTete = (opts, k) => { const h = (opts && opts.headers) || {}; for (const [kk, v] of Object.entries(h)) if (kk.toLowerCase() === k.toLowerCase()) return String(v); return ''; };
const JETONS = { 'aaa.bbb.ccc': A, 'bbb.ccc.ddd': B };
const attendreGate = async (liste, quoi) => { for (const g of liste) if (!g.fini && g.test(quoi)) { g.compte = (g.compte || 0) + 1; if (g.compte < (g.rang || 1)) continue; g.vu = true; g.fini = g.une; await g.p; } };
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (u.hostname === 'lgonxzrzjcqthjtbdpzo.supabase.co') {
    if (u.pathname === '/auth/v1/user') { const a = enTete(opts, 'Authorization').replace(/^Bearer /, ''); const id = JETONS[a]; return id ? rep({ id, email: 'banc@exemple.invalid', email_confirmed_at: '2026-01-01T00:00:00Z' }) : rep({ msg: 'non' }, 401); }
    if (u.pathname.startsWith('/auth/v1/admin/users/')) return rep({ id: A, user_metadata: { langue: H.langue || 'fr' } });
    if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
    if (u.pathname === '/rest/v1/vinted_accounts') {
      const own = (u.searchParams.get('owner') || '').replace(/^eq\./, ''), vid = (u.searchParams.get('vinted_user_id') || '').replace(/^eq\./, '');
      return rep((H.comptes || []).filter((c) => (!own || c.owner === own) && (!vid || c.vinted_user_id === vid)).map((c) => ({ vinted_user_id: c.vinted_user_id, login: c.login || null })));
    }
    if (u.pathname !== '/rest/v1/app_data') return rep([]);
    const brut = decodeURIComponent(u.pathname + u.search);
    if (H.latence) await new Promise((r) => setTimeout(r, H.latence));
    if (m === 'POST') {
      const prefer = enTete(opts, 'Prefer');
      const ins = [];
      for (const r of JSON.parse(opts.body || '[]')) {
        H.ecrits.push({ id: r.id, owner: r.owner || A, at: Date.now(), m: 'POST' });
        if (H.pannes.has('ecrire:' + r.id)) return rep('<html>522</html>', 522, 'text/html');
        const cle = `${r.owner || A}|${r.id}`;
        if (/ignore-duplicates/.test(prefer) && base.has(cle)) continue;
        base.set(cle, r.data); ins.push({ id: r.id });
      }
      return /return=representation/.test(prefer) ? rep(ins, 201) : new Response('', { status: 201 });
    }
    if (m === 'PATCH') {
      const corps = JSON.parse(opts.body || '{}');
      const t = filtrer(u);
      for (const l of t) { H.ecrits.push({ id: l.id, owner: l.owner, at: Date.now(), m: 'PATCH' }); if (H.pannes.has('ecrire:' + l.id)) return rep('<html>522</html>', 522, 'text/html'); base.set(`${l.owner}|${l.id}`, corps.data); }
      return rep(t.map((l) => ({ id: l.id })));
    }
    if (m === 'DELETE') { for (const l of filtrer(u)) base.delete(`${l.owner}|${l.id}`); return new Response('', { status: 204 }); }
    await attendreGate(H.gates, 'lire:' + brut);
    for (const p of H.pannes) if (p.startsWith('lire:') && brut.includes(p.slice(5))) { if (H.pannesN[p] != null) { if (H.pannesN[p] <= 0) continue; H.pannesN[p]--; } return new Response('<html>522</html>', { status: 522, headers: { 'content-type': 'text/html' } }); }
    const sel = u.searchParams.get('select') || '';
    if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
    const corps = filtrer(u).map((l) => projeter(l, sel));
    // Une réponse CALCULÉE puis retenue (une lecture « en vol » qui arrive tard).
    await attendreGate(H.gatesApres, 'lire:' + brut);
    return rep(corps);
  }
  if (/mondialrelay|chronopost|vintedgo/.test(u.hostname)) {
    const n = u.searchParams.get('NumeroExpedition') || u.searchParams.get('skybillNumber') || (u.pathname.match(/tracking_events\/([^/]+)/) || [])[1] || '';
    const e = { url: String(url), hote: u.hostname, n, at: Date.now() };
    H.transporteur.push(e);
    if (H.carrier) return H.carrier(u, n, e);
    return rep('<html>404</html>', 404, 'text/html');
  }
  throw new Error('réseau coupé : ' + u.hostname);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };
const importer = (p) => import('file://' + path.join(R, p));
const iso = (ms) => new Date(ms).toISOString();
const cpEv = (code, ms, libelle, extra = {}) => ({ code, ms, libelle, office: extra.office || 'VANNES - FR - TABAC TEST', zip: extra.zip || '99999', infos: extra.infos || {} });
const cpXml = (sky, evs) => `<?xml version="1.0"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><ns1:trackSkybillV2Response xmlns:ns1="http://cxf.tracking.soap.chronopost.fr/"><return><errorCode>0</errorCode><listEventInfoComp>${evs.map((e) => `<events><code>${e.code}</code><eventDate>${iso(e.ms)}</eventDate><eventLabel>${e.libelle}</eventLabel><officeLabel>${e.office}</officeLabel><zipCode>${e.zip}</zipCode>${Object.entries(e.infos).map(([k, v]) => `<infoCompList><name>${k}</name><value>${v}</value></infoCompList>`).join('')}</events>`).join('')}<skybillNumber>${sky}</skybillNumber></listEventInfoComp></return></ns1:trackSkybillV2Response></soap:Body></soap:Envelope>`;
const vgJson = (evs, meta = {}) => JSON.stringify({ tracking_events: evs.map((e, i) => ({ id: 'ev' + i, message: e.message || e.group, timestamp: iso(e.ms), metadata: { address: e.address || '' }, banner_message: null, group_header: null, group: e.group, state: e.state || 'delivery' })), meta });
const gate = (re, { apres = false, une = true, rang = 1 } = {}) => { let ouvrir; const p = new Promise((r) => { ouvrir = r; }); const g = { test: (q) => re.test(q), p, ouvrir, vu: false, une, fini: false, rang }; (apres ? H.gatesApres : H.gates).push(g); return g; };
const reset = () => {
  base.clear(); H.pannes = new Set(); H.pannesN = {}; H.gates = []; H.gatesApres = []; pushes.length = 0; H.ecrits.length = 0; H.transporteur.length = 0; H.carrier = null; H.latence = 0; H.comptes = [];
  for (const o of [A, B]) {
    base.set(`${o}|main`, { vrm_points_relais: [], vrm_colis_collected: [] });
    base.set(`${o}|push_subs`, { subs: [{ endpoint: `https://web.push.apple.com/${o === A ? 'iphoneA' : 'iphoneB'}` }] });
    base.set(`${o}|push_prefs`, { colis: true, suivi: true });
  }
};
let L = null;
const oublis = async () => {
  try { const p = await importer('api/_lib/push.js'); if (typeof p.oublierPrefsVues === 'function') p.oublierPrefsVues(); } catch (_) {}
  try { const a = await importer('api/_lib/abonnement.js'); if (typeof a.oublierAcces === 'function') a.oublierAcces(); } catch (_) {}
  try { const p = await importer('api/_lib/push.js'); if (typeof p.oublierLangues === 'function') p.oublierLangues(); } catch (_) {}
  try { const i = await importer('api/email-inbound.js'); if (typeof i.oublierMemoEnAttente === 'function') i.oublierMemoEnAttente(); } catch (_) {}
  if (L && typeof L._oublierPauseInstance === 'function') L._oublierPauseInstance();
};
const pause = (o) => base.get(`${NEUTRE}|transp_pause`) || base.get(`${o || A}|transp_pause`) || null;
const AUTH_A = { authorization: 'Bearer aaa.bbb.ccc' }, AUTH_B = { authorization: 'Bearer bbb.ccc.ddd' };
const lignEmail = (N, carrier, o = {}) => { const t0 = o.t0 || iso(Date.now() - 60 * 3600000); return { suivi: N, carrier, status: 'transit', sens: 'entrant', subject: 'Votre colis est en route', statusLabel: 'En transit', receivedAt: t0, emailAt: t0, ...o }; };
const vieillir = (owner, id, h = 3) => { const k = `${owner}|${id}`; const d = base.get(k); if (d) base.set(k, { ...d, essai: iso(Date.now() - h * 3600000) }); };

(async () => {
  const now = Date.now(), h = (x) => now - x * 3600000;
  const own = await importer('api/_lib/owner.js');
  let RN = null;
  try { RN = await importer('api/_lib/retrait-notif.js'); } catch (e) { dit(false, 'la règle des retraits existe (api/_lib/retrait-notif.js)', String(e.message || e).slice(0, 160)); }
  const pushLib = await importer('api/_lib/push.js');
  const chez = (f) => own.contexteVendeur.run({ owner: A }, f);
  const annonce = (o) => { if (!RN) throw new Error('api/_lib/retrait-notif.js absent'); return chez(() => RN.annoncerRetrait(o)); };
  const retire = () => pushes.filter((p) => /retiré|livré|picked up|recogido|ritirato|abgeholt/i.test(p.title || ''));
  const langueFixe = async (l) => { H.langue = l; if (typeof pushLib.oublierLangues === 'function') pushLib.oublierLangues(); };
  const TX = '30000000901', N = 'MR0000000901FR';
  const base1 = { source: 'transporteur', suivis: [N], txs: [TX], at: iso(h(1)), transporteur: 'Mondial Relay', article: 'Veste en jean banc', compte: 'compte_banc', lieu: 'Tabac Test (Vannes)' };

  // ══ R1 — UNE FOIS, LA BONNE SOURCE, PAR IDENTITÉ TOUTES VOIES CONFONDUES ══
  if (veut('R1')) await essaie('R1 · une fois, sa source', async () => {
    reset(); await oublis(); await langueFixe('fr');
    const r1 = await annonce(base1);
    const p = retire();
    dit(r1.envoye && p.length === 1, 'un retrait prouvé par le transporteur sonne', `${JSON.stringify(r1)} · ${p.length}`);
    const x = p[0] || {};
    dit(/^Colis retiré · /.test(x.title || '') && /Vu sur le site de Mondial Relay/.test(x.body || '') && /Tabac Test/.test(x.body || '') && /compte_banc/.test(x.body || ''),
      'il dit « Colis retiré · <article> » et « Vu sur le site de Mondial Relay · <point> · <compte> »', `${x.title} — ${x.body}`);
    const r2 = await annonce(base1);
    dit(!r2.envoye && r2.raison === 'deja-annonce' && retire().length === 1, 'le même retrait relu ne sonne pas deux fois', JSON.stringify(r2));
    const r3 = await annonce({ ...base1, source: 'vinted', suivis: [] });
    const r4 = await annonce({ ...base1, source: 'email', txs: [], transporteur: '' });
    dit(!r3.envoye && !r4.envoye && retire().length === 1, 'la même identité vue ensuite sur Vinted (sa transaction) puis dans l’e-mail (son n°) : rien de plus', `${r3.raison} · ${r4.raison}`);
    // Dans l'autre ordre, une identité partagée suffit (le n° seul, puis la transaction seule, puis les deux).
    reset(); await oublis();
    const a = await annonce({ ...base1, source: 'vinted', suivis: [N], txs: [TX] });
    const b = await annonce({ ...base1, source: 'email', suivis: [N], txs: [] });
    const c = await annonce({ ...base1, source: 'transporteur', suivis: [], txs: [TX] });
    const q = retire();
    dit(a.envoye && !b.envoye && !c.envoye && q.length === 1 && /Vu sur Vinted/.test(q[0].body || ''), 'Vinted d’abord : UNE notification « Vu sur Vinted », puis ni l’e-mail ni le transporteur', `${q.map((z) => z.body).join(' | ')}`);
    // Deux colis DIFFÉRENTS au même titre : deux notifications (jamais par le titre).
    reset(); await oublis();
    await annonce({ ...base1, suivis: ['MR0000000902FR'], txs: ['30000000902'] });
    await annonce({ ...base1, suivis: ['MR0000000903FR'], txs: ['30000000903'] });
    dit(retire().length === 2, 'deux colis au même titre, deux identités : deux notifications (jamais par le titre)', `${retire().length}`);
    // L'e-mail sans transporteur reconnu : « Vu dans l’e-mail du transporteur ».
    reset(); await oublis();
    await annonce({ ...base1, source: 'email', transporteur: '', txs: [] });
    dit(/Vu dans l’e-mail du transporteur/.test((retire()[0] || {}).body || ''), 'e-mail d’un transporteur pas nommé : « Vu dans l’e-mail du transporteur »', (retire()[0] || {}).body);
  });

  // ══ R2 — DANS LA LANGUE DU COMPTE (5 langues) ══════════════════════════════
  if (veut('R2')) await essaie('R2 · cinq langues', async () => {
    const attendu = { fr: ['Colis retiré', 'Vu sur Vinted'], en: ['Parcel picked up', 'Seen on Vinted'], es: ['Paquete recogido', 'Visto en Vinted'], it: ['Pacco ritirato', 'Visto su Vinted'], de: ['Paket abgeholt', 'Gesehen auf Vinted'] };
    for (const [l, [t, s]] of Object.entries(attendu)) {
      reset(); await oublis(); await langueFixe(l);
      await annonce({ ...base1, source: 'vinted' });
      const x = pushes[0] || {};
      dit(pushes.length === 1 && (x.title || '').startsWith(t) && (x.body || '').startsWith(s), `${l} : « ${t} · … » — « ${s} · … »`, `${x.title} — ${x.body}`);
    }
    await langueFixe('fr');
  });

  // ══ R3 — RIEN SANS PREUVE ══════════════════════════════════════════════════
  if (veut('R3')) await essaie('R3 · rien sans preuve', async () => {
    const cas = [
      ['aucune identité (ni n°, ni transaction)', { ...base1, suivis: [], txs: [] }, 'sans-identite'],
      ['une identité illisible (un titre n’en est pas une)', { ...base1, suivis: ['Veste en jean'], txs: ['abc'] }, 'sans-identite'],
      ['aucune date lue', { ...base1, at: null }, 'sans-date'],
      ['une date dans le futur', { ...base1, at: iso(now + 3 * 3600000) }, 'futur'],
      ['un évènement de plus de 72 h', { ...base1, at: iso(h(80)) }, 'ancien'],
      ['une conversation (pas une source de preuve)', { ...base1, source: 'conversation' }, 'source'],
      ['une absence (aucune source)', { ...base1, source: '' }, 'source'],
    ];
    for (const [nom, o, raison] of cas) {
      reset(); await oublis();
      const r = await annonce(o);
      const keys = (base.get(`${A}|push_dedup`) || {}).keys || [];
      dit(!r.envoye && r.raison === raison && pushes.length === 0 && keys.length === 0, `${nom} : rien ne sonne, rien n’est réservé`, `${JSON.stringify(r)} · ${pushes.length} · clés ${keys.length}`);
    }
    const T = await importer('api/_lib/retrait-notif-textes.js');
    const lus = [['Ton colis a été récupéré', 'retire'], ['Le colis a été remis au destinataire', 'retire'], ['Ton colis a été livré', null], ['Ton colis n’a pas été retiré', null], ['Ton colis n\'a pas encore été récupéré', null], ['Ton colis a été livré à ton adresse', 'livre'], ['Ton colis est disponible au point relais', null], ['', null]];
    const faux = lus.filter(([t, v]) => T.finVintedDuTexte(t) !== v);
    dit(!faux.length, 'le suivi Vinted : « récupéré » = retiré ; « livré » seul, « pas retiré », « disponible » = rien', faux.map(([t]) => t).join(' | '));
  });

  // ══ R4 — « PAS SU » N'ENVOIE RIEN ══════════════════════════════════════════
  if (veut('R4')) await essaie('R4 · pas su', async () => {
    reset(); await oublis();
    H.pannes.add('lire:id=eq.push_dedup');
    const r = await annonce(base1);
    dit(!r.envoye && r.raison === 'pas-su' && pushes.length === 0, '`push_dedup` illisible : rien ne sonne (« pas su »)', `${JSON.stringify(r)} · ${pushes.length}`);
    H.pannes.clear(); await oublis();
    const r2 = await annonce(base1);
    dit(r2.envoye && retire().length === 1, 'base revenue : le même retrait sonne, une fois', JSON.stringify(r2));
    reset(); await oublis();
    H.pannes.add('ecrire:push_dedup');
    const r3 = await annonce(base1);
    dit(!r3.envoye && pushes.length === 0, 'la réservation ne s’écrit pas : rien ne sonne', `${JSON.stringify(r3)} · ${pushes.length}`);
  });

  // ══ R5 — HEURES CALMES, FAMILLE COUPÉE ═════════════════════════════════════
  if (veut('R5')) await essaie('R5 · heures calmes et réglage', async () => {
    const midi = process.env.VRM_NOTIF_HORLOGE;
    reset(); await oublis();
    process.env.VRM_NOTIF_HORLOGE = midi.slice(0, 10) + 'T22:30:00Z';   // 23 h 30 à Paris (hiver) : dans 22 h → 8 h
    const r = await annonce(base1);
    process.env.VRM_NOTIF_HORLOGE = midi;
    const j = JSON.stringify(base.get(`${A}|push_journal`) || {});
    dit(!r.envoye && r.raison === 'heures-calmes' && pushes.length === 0 && /Colis retiré/.test(j), 'heures calmes : rien ne sonne, la notification est rangée dans la cloche', `${JSON.stringify(r)} · ${pushes.length} · journal ${/Colis retiré/.test(j)}`);
    reset(); await oublis();
    base.set(`${A}|push_prefs`, { colis: true, familles: { retires: false } });
    const r2 = await annonce(base1);
    dit(!r2.envoye && pushes.length === 0, 'Paramètres → Notifications, « Colis retirés » coupé : rien', `${JSON.stringify(r2)} · ${pushes.length}`);
    reset(); await oublis();
    base.set(`${A}|push_prefs`, { colis: true, familles: { arrives: false } });
    const r3 = await annonce(base1);
    dit(r3.envoye && pushes.length === 1, 'une AUTRE famille coupée : le retrait sonne (allumé par défaut)', JSON.stringify(r3));
  });

  // ══ R6 — LES TROIS VOIES RÉELLES (routes) ═════════════════════════════════
  if (veut('R6')) await essaie('R6 · les routes', async () => {
    const inbound = await importer('api/email-inbound.js');
    const routePush = (await importer('api/push.js')).default;
    const relais = (await importer('api/relais.js')).default;
    const C5 = async () => { const res = faireRes(); await relais({ method: 'POST', query: { mode: 'transp' }, headers: AUTH_A, body: { v: 1 } }, res); return res; };
    const email = async (subject, text, mid) => { const r = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-suivi' }, body: { from: 'shipping@relay.vinted.com', to: 'boite@banc.test', subject, text, html: '', attachments: [], messageId: mid } }, r); return r; };
    const V = 'VGS1234567890911', VT = '30000000911';
    const prep = (etape, at) => {
      H.comptes = [{ owner: A, vinted_user_id: '111', login: 'compte_banc' }];
      base.set(`${A}|vrm_email_owners`, { adresses: { 'boite@banc.test': { owner: A } } });
      base.set(`${A}|harvest_111_orders_purchased`, { payload: { my_orders: [{ transaction_id: Number(VT), title: 'Baskets banc', status: 'Colis expédié' }] } });
      base.set(`${A}|harvest_111_suivi_${VT}`, { v: 1, tx: VT, source: 'journey', capturedAt: iso(h(0.1)), etapes: [{ t: etape, ...(at ? { at } : {}) }], dernier: { t: etape, ...(at ? { at } : {}), code: 'x' }, transporteur: 'Vinted Go', suivi: V, forme: {} });
      base.set(`${A}|email_track_vinted_${V}`, { suivi: V, carrier: 'vinted', status: 'available', sens: 'entrant', subject: `Ton colis est arrivé à la consigne #${V}`, receivedAt: iso(h(30)), emailAt: iso(h(30)), arriveLe: iso(h(30)), code: 'C91111' });
      base.set(`${A}|transp_vinted_${V}`, { v: 1, suivi: V, carrier: 'vinted', etat: 'disponible', etatAt: iso(h(29)), lu: iso(h(3)), essai: iso(h(3)), essaiRes: 'ok', essais: 0, lieuNom: 'Consigne Test', arrivees: [] });
    };
    const vinted = async () => { const r = faireRes(); await routePush({ method: 'POST', query: {}, headers: AUTH_A, body: { action: 'suivi', tx: VT, uid: '111' } }, r); return r; };
    const vgRetire = () => rep(vgJson([{ group: 'delivered', state: 'delivery', ms: h(0.2), message: 'Delivered' }, { group: 'ready_for_pickup', ms: h(29), message: 'Ready (Consigne Test)', address: '1 rue Test, 56000 Vannes' }]), 200);
    // Vinted, puis le transporteur, puis l'e-mail : UNE, « Vu sur Vinted », avec l'article et le compte.
    reset(); await oublis(); prep('Ton colis a été récupéré', iso(h(0.5)));
    H.carrier = () => vgRetire();
    await vinted(); vieillir(A, `transp_vinted_${V}`); await oublis(); await C5(); await oublis();
    await email(`Ton colis a été récupéré #${V}`, 'Bonjour,\nTon colis a été récupéré par le destinataire.', '<r6a@banc>');
    const p = retire();
    dit(p.length === 1 && /Vu sur Vinted/.test(p[0].body || '') && /Baskets banc/.test(p[0].title || '') && /compte_banc/.test(p[0].body || ''),
      'route Vinted, puis transporteur, puis e-mail, même colis : UNE « Colis retiré · Baskets banc » — « Vu sur Vinted · … · compte_banc »', p.map((z) => `${z.title} — ${z.body}`).join(' | ') || 'aucune');
    // L'e-mail seul : « Vu dans l’e-mail ».
    reset(); await oublis(); prep('Ton colis est disponible au point relais', iso(h(20)));
    await email(`Ton colis a été récupéré #${V}`, 'Bonjour,\nTon colis a été récupéré par le destinataire.', '<r6b@banc>');
    { const q = retire(); dit(q.length === 1 && /Vu dans l’e-mail/.test(q[0].body || ''), 'route e-mail seule : UNE, « Vu dans l’e-mail … »', q.map((z) => `${z.title} — ${z.body}`).join(' | ') || 'aucune'); }
    // Le transporteur seul : « Vu sur le site de Vinted Go ».
    reset(); await oublis(); prep('Ton colis est disponible au point relais', iso(h(20)));
    H.carrier = () => vgRetire(); vieillir(A, `transp_vinted_${V}`); await C5();
    { const q = retire(); dit(q.length === 1 && /Vu sur le site de Vinted Go/.test(q[0].body || ''), 'route transporteur seule : UNE, « Vu sur le site de Vinted Go »', q.map((z) => `${z.title} — ${z.body}`).join(' | ') || 'aucune'); }
    // Vinted « livré » seul, Vinted sans date, Vinted « disponible » : rien de « retiré ».
    for (const [nom, t, at] of [['« livré » seul', 'Ton colis a été livré', iso(h(0.5))], ['« récupéré » sans date', 'Ton colis a été récupéré', null], ['« pas encore récupéré »', 'Ton colis n’a pas encore été récupéré', iso(h(0.5))]]) {
      reset(); await oublis(); prep(t, at);
      await vinted();
      dit(retire().length === 0, `route Vinted, ${nom} : aucun « retiré »`, retire().map((z) => z.title).join(' | ') || 'aucune');
    }
  });

  // ══ R7 — LES RETRAITS PAR JOUR (src/achats/retraitsParJour.js) ═════════════
  if (veut('R7')) await essaie('R7 · retraits par jour', async () => {
    const S = await importer('src/achats/retraitsParJour.js');
    const M = Date.parse('2026-12-30T10:00:00Z');   // un mercredi
    const it = (cle, at, source) => ({ cle, ligne: { retrait: { ms: at == null ? null : Date.parse(at), source } } });
    const L = [
      it('a', '2026-12-30T08:00:00Z', 'transporteur'), it('b', '2026-12-30T09:00:00Z', 'vinted'),
      it('c', '2026-12-29T23:30:00Z', 'email'),          // 00 h 30 le 30 à Paris : aujourd'hui
      it('d', '2026-12-28T12:00:00Z', 'email'),          // lundi
      it('e', '2026-12-27T12:00:00Z', 'transporteur'),   // dimanche : semaine d'avant
      it('f', '2026-12-10T12:00:00Z', 'clic'),
      it('g', '2026-11-10T12:00:00Z', 'transporteur'),   // plus de 30 jours
      it('h', null, 'regle'),                            // prouvé, sans date lue
      it('a', '2026-12-30T08:00:00Z', 'transporteur'),   // le même achat deux fois
      { cle: 'z', ligne: {} },                           // pas retiré
    ];
    const r = S.statsRetraits(L, { maintenant: M });
    const at = { aujourdhui: 3, semaine: 4, trente: 6, sansDate: 1, horsPeriode: 1, total: 8 };
    const faux = Object.entries(at).filter(([k, v]) => r[k] !== v);
    dit(!faux.length, 'aujourd’hui 3 (minuit de Paris), semaine 4 (depuis lundi), 30 jours 6, 1 sans date, 1 hors période, chaque achat une fois', faux.map(([k, v]) => `${k} ${r[k]}≠${v}`).join(', '));
    dit(r.jours.length === 30 && r.jours[29].jour === '2026-12-30' && r.jours[29].n === 3 && r.parSource.transporteur === 2 && r.parSource.email === 2 && r.parSource.vinted === 1 && r.parSource.clic === 1,
      'trente jours, aujourd’hui à droite ; par source : transporteur 2, e-mail 2, Vinted 1, toucher 1', JSON.stringify(r.parSource));
    const v = S.preuveVinted({ t: 'Ton colis a été récupéré', at: '2026-12-30T07:00:00Z' }, '');
    const vMs = S.preuveVinted({ t: 'Ton colis a été récupéré', at: Date.parse('2026-12-30T07:00:00Z'), cap: 1 }, 'point');   // la forme de `nouvelleVinted` : des ms
    dit(v && v.source === 'vinted' && v.ms === Date.parse('2026-12-30T07:00:00Z') && vMs && vMs.ms === v.ms && !S.preuveVinted({ t: 'Ton colis a été récupéré' }, '') && !S.preuveVinted({ t: 'Ton colis a été livré', at: '2026-12-30T07:00:00Z' }, '')
      && !S.preuveVinted({ t: 'Ton colis a été récupéré', at: '2026-12-30T07:00:00Z' }, 'domicile'), 'la preuve Vinted : « récupéré » daté (ISO ou ms, la forme de `nouvelleVinted`) ; ni sans date, ni « livré », ni domicile');
    const regle = { ms: null, source: 'regle' }, clic = { ms: 5, source: 'clic' };
    dit(S.avecPreuveVinted(regle, v) === v && S.avecPreuveVinted(clic, v) === clic && S.avecPreuveVinted(null, null) === null && S.avecPreuveVinted(regle, null) === regle,
      'une preuve datée garde la main ; la date de Vinted remplace seulement une preuve sans date');
  });

  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a planté — ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
