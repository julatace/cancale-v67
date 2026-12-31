#!/usr/bin/env node
// ── audit-bilan-ventes-email — « TA SEMAINE » NE DIT PLUS « — » À CÔTÉ DE 4 COLIS (7 déc.) ──────────────────────────
// Julien, photo de l'e-mail du lundi 7 déc. (semaine du 30 nov. au 6 déc.) : Ventes « — », Vendu « — », Bénéfice « — »,
// Colis à envoyer 4, Colis à retirer 1 — sans un mot sous les tirets ; et le logo blanc presque invisible.
// La cause (code) : depuis le 23 nov. (`my_orders` en 404) aucune liste `harvest_{uid}_orders_sold` n'est réécrite ; les
// ventes de la semaine n'existent que par leur E-MAIL (`email_sale_*`). L'écran Ventes les compte
// (`avecVentesEmail(ventes, ventesEmailFraiches(…))`, src/venteEmailFraiche.js) ; le bilan du serveur (`calculerBilan`)
// ne lisait que la liste ⇒ « partiel, 0 vente » ⇒ « — », et la rangée ne disait rien.
// Ce contrôle EXÉCUTE les vraies routes (§4.10) sur une fausse base PostgREST qui sert la FORME écrite par l'extension
// (`storeHarvestRow` : { type, uid, domain, capturedAt, payload: { my_orders }, nItems, resume: { txns } }) et par le
// serveur des e-mails (`email_sale_*`, `email_bord_*`, scalaires `meta->>`) :
//   A  ventes vues par e-mail ⇒ le bilan les compte (au moins 4), la rangée nomme le compte pas relu et le geste ;
//   B  liste figée, 4 colis, aucun e-mail ⇒ LE GARDE-FOU : l'e-mail, la notification et le bilan du mois sont RETENUS,
//      notés pour le contrôle de nuit, repris le mercredi et envoyés une fois cohérents ;
//   L  la tête de marque : le signe de l'app (seule image) et le mot « VRM » à l'encre.
//   node scripts/audit-bilan-ventes-email.cjs            → le contrôle
//   node scripts/audit-bilan-ventes-email.cjs --prouve   → les mutations (chacune doit rendre le contrôle rouge)
// Données INVENTÉES (dépôt public) — jamais en production.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'sans-ventes-email': ['api/_lib/bilan-semaine.js', '    vintedVendu = ventesVintedEtEmail(e, vinted, ecarte);\n', ''],
  'garde-toujours-coherent': ['api/_lib/bilan-coherence.js', '  if (!c && !m) return null;\n', '  return null;\n'],
  'notif-sans-garde': ['api/ship-reminders.js', '  if (inc) { await noterRetenu(', '  if (false) { await noterRetenu('],
  'mois-sans-garde': ['api/_lib/bilan-mois.js', '  if (inc) {\n    const base0 = { ...((envois && envois.mois) || {}) };', '  if (false) {\n    const base0 = { ...((envois && envois.mois) || {}) };'],
  'note-muette': ['api/_lib/bilan-semaine-mail.js', "String(v && v.n) }), noteVentes(v, L)],", "String(v && v.n) }), ''],"],
  'retenu-pas-repris': ['api/_lib/bilan-semaine-mail.js', "    if (!(x && x.issue === 'retenu')) return null;\n", '    return null;\n'],
  'controle-sourd': ['api/_lib/controle-nuit.js', "  valeurs['bilan-retenu'] = bilansRetenus(retenus, maintenant);\n", "  valeurs['bilan-retenu'] = [];\n"],
  'logo-noir-sur-noir': ['api/_lib/mail-verre.js', 'margin:0 0 28px;font-family:${P()};color:${VERRE.encre};font-weight:750', 'margin:0 0 28px;font-family:${P()};color:#0d0d0f;font-weight:750'],
};
if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-bve-'));
    for (const x of ['api', 'src', 'package.json', path.join('public', 'mails')]) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    const s = fs.readFileSync(path.join(t, f), 'utf8');
    if (s.split(de).length !== 2) { console.log(`❌ mutation ${nom} : ancre ${s.includes(de) ? 'pas unique' : 'introuvable'} dans ${f}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), s.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 240000 });
    const rouges = (String(r.stdout || '').match(/^❌.*$/gm) || []);
    const tombe = r.status !== 0 && rouges.length > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges.length + ' rouge(s) — ' + rouges[0].slice(2, 140) : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}

let ko = 0, okN = 0;
const dit = (c, m, d) => { if (c) okN++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const importer = (p) => import('file://' + path.join(R, p) + '?v=' + Math.random());

// ── L'environnement des routes ──
const A = '11111111-2222-3333-4444-555555555555';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = A;
process.env.CRON_SECRET = 'cle-banc-cron';
delete process.env.RELANCES_SMTP_HOTE;

// ── Une fausse base PostgREST à état (projections `data->`, `meta->>`, filtres, écritures en upsert) ──
const base = new Map();
const comptesBanc = [{ vinted_user_id: '3175', login: 'shop_banc' }];
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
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
  if (o === 'gte') return x != null && String(x) >= v;
  if (o === 'like' || o === 'ilike') { const re = require(path.join(__dirname, '_like.cjs')).likeRegex(v, o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') return !teste(x, v);
  return true;
};
const lignes = () => [...base.entries()].map(([cle, d]) => { const i = cle.indexOf('|'); return { owner: cle.slice(0, i), id: cle.slice(i + 1), data: d }; });
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) {
    if (['select', 'on_conflict', 'limit', 'order', 'offset', 'or'].includes(k)) continue;
    conds.push((l) => teste(valeur(l, k), v));
  }
  return lignes().filter((l) => conds.every((c) => c(l)));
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
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(null);
  if (u.pathname === '/rest/v1/vinted_accounts') return rep(comptesBanc);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST' || m === 'PATCH') {
    let corps = []; try { corps = JSON.parse(String(opts.body || '[]')); } catch (_) {}
    for (const row of (Array.isArray(corps) ? corps : [corps])) if (row && row.id) base.set(`${row.owner || A}|${row.id}`, row.data);
    return new Response('[]', { status: 201, headers: { 'content-type': 'application/json' } });
  }
  if (m !== 'GET') return new Response('', { status: 204 });
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
  return rep(filtrer(u).map((l) => projeter(l, sel)));
};

// ── LA FORME ÉCRITE PAR L'EXTENSION ET PAR LE SERVEUR DES E-MAILS (inventée, jamais en production) ──
const H = 3600000, J = 24 * H;
const iso = (ms) => new Date(ms).toISOString();
const jourFr = (ms) => new Date(ms).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' });
const UID = '3175';
const TITRE = 'Nike Dunk Low Panda 42';
const commande = (tx, ts, o = {}) => ({ transaction_id: Number(tx), conversation_id: String(tx).slice(-6), title: TITRE, status: 'Commande finalisée', transaction_user_status: 'completed', date: iso(ts), price: { amount: '60.0', currency_code: 'EUR' }, ...o });
const aPoster = (tx, ts) => commande(tx, ts, { status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action' });
// `storeHarvestRow` (vinted-sync-extension/background.js) : { type, uid, domain, capturedAt, payload, nItems, resume }.
const ligneVentes = (cap, orders) => ({ type: 'orders_sold', uid: UID, domain: 'www.vinted.fr', capturedAt: iso(cap), payload: { my_orders: orders }, nItems: orders.length,
  resume: { at: iso(cap), txns: orders.filter((o) => o.transaction_user_status === 'needs_action').map((o) => String(o.transaction_id)) } });
// Le serveur des e-mails (api/email-inbound.js) : `email_sale_*` (type vente, uid d'après l'adresse de RÉCEPTION) et
// `email_bord_*` (le bordereau, son n° de transaction, son PDF).
const mailVente = (tx, at) => ({ type: 'vente', designation: TITRE, prix: '45.00', uid: UID, transaction: tx, receivedAt: iso(at) });
const bord = (tx, at, i) => ({ type: 'bordereau', transaction: tx, suivi: `XW${String(700000000 + i)}TS`, numero: '', modele: TITRE, article: TITRE, receivedAt: iso(at), filename: `b-${tx}.pdf`, pdfB64: 'JVBERi0x', dateLimite: jourFr(at + 5 * J) + ' 10 h 00' });
function poserMain() {
  base.set(`${A}|main`, { vinted_pickup_done: {}, vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_bords_hidden: {}, vrm_colis_collected: [], vinted_accounts_hidden: [],
    vrm_lbc_colis_done: {}, vrm_vc_colis_done: {}, vrm_vc_numeros: {}, vrm_vc_liens: {}, vrm_comptes_exclus: {}, vrm_roles_comptes: {}, vrm_ventes_importees: [], vrm_cycle_decisions: {} });
  base.set(`${A}|panel_accounts_off`, {});
  base.set(`${A}|lbc_ventes`, { ventes: {} });
  base.set(`${A}|vc_ventes`, { ventes: [] });
  base.set(`${A}|vc_listings`, { liens: {} });
}

// Le lundi de CETTE semaine, 6 h (UTC) : la semaine écoulée est celle de l'e-mail.
const T0 = Date.now();
let SEM = null, LUNDI = 0;

// L — lire un PNG (RGBA 8 bits, non entrelacé) sans dépendance.
function pixelsPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  let o = 8, w = 0, h = 0, type = 0; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), t = buf.toString('ascii', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12] !== 0) return null; }
    if (t === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0; if (!bpp) return null;
  const raw = zlib.inflateSync(Buffer.concat(idat)); const st = w * bpp; const out = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], ligne = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[y * st + x - bpp] : 0, b = y ? out[(y - 1) * st + x] : 0, c = x >= bpp && y ? out[(y - 1) * st + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pr = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      out[y * st + x] = (ligne[x] + pr) & 255;
    }
  }
  const px = []; for (let i = 0; i < out.length; i += bpp) px.push([out[i], out[i + 1], out[i + 2], bpp === 4 ? out[i + 3] : 255]);
  return { w, h, px };
}

(async () => {
  const BS = await importer('api/_lib/bilan-semaine.js');
  const M = await importer('api/_lib/bilan-semaine-mail.js');
  const MO = await importer('api/_lib/bilan-mois.js');
  const CN = await importer('api/_lib/controle-nuit.js');
  const V = await importer('api/_lib/mail-verre.js');
  const { contexteVendeur } = await importer('api/_lib/owner.js');
  const SR = await importer('api/ship-reminders.js');
  const COH = await importer('api/_lib/bilan-coherence.js').catch(() => null);
  const enContexte = (f) => contexteVendeur.run({ owner: A, compteurBilan: { reste: 9 } }, f);
  const lireDonnees = () => enContexte(() => SR._banc.lireDonneesBilan());
  // (31 déc.) à l'heure du bilan ; les colis « à vérifier » (limite passée, Vinted pas relu) sont le TÉMOIN du garde-fou, à côté de « à envoyer ».
  const verifierDe = (d, m) => { const t = SR._banc.txsAExpedier(d, m); return t && t.aVerifier ? t.aVerifier.size : 0; };
  const colisDe = (d, m = LUNDI) => { const t = SR._banc.txsAExpedier(d, m); return t ? t.vinted.size + (t.ebay ? t.ebay.total : 0) + (t.leboncoin ? t.leboncoin.total : 0) + (t.vestiaire ? t.vestiaire.total : 0) : null; };
  const s0 = BS.semainePassee(T0);
  LUNDI = s0.fin + 5 * H;                       // lundi de cette semaine, 6 h ou 7 h à Paris
  SEM = BS.semainePassee(LUNDI);
  const CAP = SEM.debut - 7 * J;                // la liste lue pour la dernière fois une semaine AVANT la semaine (« 23 nov. »)
  const envoyes = [];
  const appel = (maintenant, d = null) => M.semaineVendeur({
    owner: A, maintenant, compteur: { reste: 5 }, config: { pret: true }, service: 'banc-cle-service',
    lireChoix: async () => ({ actif: true }), lireEnvois: () => enContexte(() => (async () => base.get(`${A}|${M.ID_ENVOIS}`) || null)()),
    ecrireEnvois: async (data) => { base.set(`${A}|${M.ID_ENVOIS}`, data); return true; },
    lireDonnees: d ? async () => d : lireDonnees, lirePub: async () => null, lireMain: async () => ({ vrm_colis_retirer: { n: 1, at: maintenant - H, liste: [] } }),
    colis: async () => { const dd = d || await lireDonnees(); const n = colisDe(dd, maintenant); return Number.isInteger(n) ? { n, aVerifier: verifierDe(dd, maintenant), auMoins: false } : null; },
    retenir: async (quoi, periode, inc) => (COH ? COH.noterRetenu({ lire: async (id) => base.get(`${A}|${id}`) || null, ecrire: async (id, data) => { base.set(`${A}|${id}`, data); return true; }, quoi, periode, inc, maintenant }) : false),
    lever: async (quoi) => (COH ? COH.leverRetenu({ lire: async (id) => base.get(`${A}|${id}`) || null, ecrire: async (id, data) => { base.set(`${A}|${id}`, data); return true; }, quoi }) : false),
    adresse: async () => ({ etat: 'ok', email: 'banc@example.invalid', langue: 'fr' }),
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
  });

  // ══ A — LES VENTES DE LA SEMAINE CONNUES PAR LEUR E-MAIL ══════════════════════════════════════════════════════════
  await essaie('A ventes vues par e-mail', async () => {
    base.clear(); poserMain();
    base.set(`${A}|harvest_${UID}_orders_sold`, ligneVentes(CAP, [commande('6900001', CAP - 3 * J), commande('6900002', CAP - 2 * J)]));
    for (let i = 1; i <= 4; i++) {
      const tx = String(7100000 + i), at = SEM.debut + (i + 1) * J;
      base.set(`${A}|email_sale_banc${i}`, mailVente(tx, at));
      base.set(`${A}|email_bord_${tx}`, bord(tx, at + H, i));
    }
    const d = await lireDonnees();
    dit(Array.isArray(d.mailsVentes) && d.mailsVentes.length === 4, 'la route lit les 4 e-mails de vente de la semaine (projetés, `meta->>`)', `lus=${d.mailsVentes && d.mailsVentes.length}`);
    const n = colisDe(d);
    dit(n === 4, 'colis à envoyer = 4 (la règle de Colis et du widget : la vente e-mail dont le bordereau est là)', `colis=${n}`);
    const s = M.calculerSemaine({ d, pub: null, main: null, colis: { n, auMoins: false }, sem: SEM, maintenant: LUNDI });
    dit(s.vendu.n === 4 && Math.abs(s.vendu.eur - 180) < 0.001, 'A1 VENDU compte les 4 ventes vues par e-mail (comme l’écran Ventes) : 4 ventes · 180 €', `n=${s.vendu.n} eur=${s.vendu.eur} etat=${s.vendu.etat}`);
    dit(s.vendu.etat === 'partiel', 'A2 la liste pas relue depuis la semaine d’avant ⇒ « au moins » (jamais présenté complet)', s.vendu.etat);
    const lg = M.lignesSemaine(s, 'fr');
    dit(lg[0][1] === 'au moins 4' && /au moins/.test(lg[1][1]) && lg[1][1] !== '—', 'A3 l’e-mail écrit « Ventes : au moins 4 » et « Vendu : au moins 180 € », pas « — »', JSON.stringify(lg.slice(0, 2)));
    dit(/shop_banc/.test(lg[0][2]), 'A4 sous la rangée, le compte pas relu est NOMMÉ (pas un « — » muet)', JSON.stringify(lg[0][2]));
    dit(lg[2][1] === '—' && lg[2][2] !== '', 'A5 bénéfice « — » : sa raison est écrite dessous', JSON.stringify(lg[2]));
    const t = M.texteSemaine(s, { lien: 'https://vrm.center/x', langue: 'fr' });
    dit(/Mes commandes/.test(t.texte) && /vinted\.fr/.test(t.texte), 'A6 le geste est dit : ouvrir « Mes commandes » sur vinted.fr', t.texte.split('\n').filter((x) => /commandes/.test(x)).join(' ').slice(0, 160));
    envoyes.length = 0;
    const r = await appel(LUNDI);
    dit(envoyes.length === 1 && r && r.issue === 'envoye', 'A7 l’e-mail du lundi part (cohérent : 4 ventes, 4 colis)', JSON.stringify(r));
    dit(envoyes[0] && /data-vv="marque"[^>]*>VRM\.center<\/p>/.test(envoyes[0].html), 'A8 l’e-mail porte le mot VRM.center en tête', '');
  });

  // ══ B — LISTE FIGÉE, 4 COLIS, AUCUN E-MAIL DE VENTE : LE GARDE-FOU ═══════════════════════════════════════════════
  await essaie('B garde-fou', async () => {
    base.clear(); poserMain();
    base.set(`${A}|harvest_${UID}_orders_sold`, ligneVentes(CAP, [1, 2, 3, 4].map((i) => aPoster(String(6800000 + i), CAP - i * H))));
    const d = await lireDonnees();
    const n = colisDe(d);
    const s = M.calculerSemaine({ d, pub: null, main: null, colis: { n, auMoins: false }, sem: SEM, maintenant: LUNDI });
    dit(n + verifierDe(d, LUNDI) === 4 && s.vendu.etat === 'partiel' && s.vendu.n === 0, 'B0 la forme du défaut : 4 colis à envoyer ou à vérifier (résumé de l’extension), ventes « — » (partiel, 0 lue)', `colis=${n} vendu=${s.vendu.etat}/${s.vendu.n}`);
    envoyes.length = 0;
    const r = await appel(LUNDI);
    dit(envoyes.length === 0, 'B1 l’e-mail « Ta semaine » NE PART PAS (« — » à côté de 4 colis)', `envoyés=${envoyes.length} retour=${JSON.stringify(r)}`);
    const memo = base.get(`${A}|${M.ID_ENVOIS}`);
    const x = memo && memo.semaines && memo.semaines[SEM.lundi];
    dit(!!x && x.issue === 'retenu', 'B2 la semaine n’est PAS réservée « envoyée » : notée « retenu » (repart au passage suivant)', JSON.stringify(x));
    const ret = base.get(`${A}|vrm_bilans_retenus`);
    dit(!!(ret && ret.bilans && ret.bilans['semaine-mail'] && ret.bilans['semaine-mail'].colis === 4), 'B3 l’écart est noté pour le contrôle de nuit (`vrm_bilans_retenus`)', JSON.stringify(ret));
    // La notification du dimanche / lundi : même garde-fou, aucun mémo « envoyé ».
    let rn = null;
    try { rn = await enContexte(() => SR._banc.bilanDeLaSemaine(LUNDI, false)); } catch (e) { rn = 'erreur ' + e.message; }
    dit(typeof rn === 'string' && /retenu/.test(rn) && !base.get(`${A}|bilan_semaine_dedup`), 'B4 la notification du bilan est retenue aussi (aucun mémo « déjà envoyé »)', JSON.stringify(rn));
    const rb = base.get(`${A}|vrm_bilans_retenus`);
    dit(!!(rb && rb.bilans && rb.bilans['semaine-notif']), 'B5 … et notée pour le contrôle de nuit', JSON.stringify(rb && rb.bilans && Object.keys(rb.bilans)));
    // Le contrôle de nuit la lit : contrôle `bilan-retenu`.
    const ctl = await enContexte(() => CN.controleVendeur({ lireTout: async () => null, ecrire: async () => true, maintenant: LUNDI + H, lireRetenus: async () => base.get(`${A}|vrm_bilans_retenus`) || null }));
    const c = ctl && ctl.data && ctl.data.controles && ctl.data.controles['bilan-retenu'];
    dit(!!c && c.n === 2, 'B6 le contrôle de nuit dit « 2 bilans retenus » (« Tout va bien ? »)', JSON.stringify(c));
    // Mercredi : hors du rattrapage normal, mais un e-mail RETENU est repris ; toujours incohérent ⇒ toujours retenu.
    envoyes.length = 0;
    const r2 = await appel(LUNDI + 2 * J);
    dit(r2 !== null && envoyes.length === 0 && /retenu/.test(String(r2)), 'B7 mercredi : l’e-mail retenu est REPRIS (toujours incohérent ⇒ toujours retenu)', JSON.stringify(r2));
    // Jeudi : la liste est relue (l’extension a rangé les ventes de la semaine) ⇒ cohérent ⇒ il part, l’écart est levé.
    const relue = [...[1, 2, 3, 4].map((i) => aPoster(String(6800000 + i), CAP - i * H)), commande('7200001', SEM.debut + 2 * J), commande('7200002', SEM.debut + 4 * J)];
    base.set(`${A}|harvest_${UID}_orders_sold`, ligneVentes(LUNDI + 3 * J - H, relue));
    envoyes.length = 0;
    const r3 = await appel(LUNDI + 3 * J);
    dit(envoyes.length === 1 && r3 && r3.issue === 'envoye', 'B8 jeudi, la liste relue : cohérent ⇒ l’e-mail part UNE fois', JSON.stringify(r3));
    const rl = base.get(`${A}|vrm_bilans_retenus`);
    dit(!(rl && rl.bilans && rl.bilans['semaine-mail']), 'B9 … et son écart est levé', JSON.stringify(rl));
    envoyes.length = 0;
    await appel(LUNDI + 3 * J + H);
    dit(envoyes.length === 0, 'B10 jamais deux fois', `envoyés=${envoyes.length}`);
  });

  // ══ B-MOIS — le bilan du MOIS par e-mail : même garde-fou ═══════════════════════════════════════════════════════
  await essaie('B bilan du mois', async () => {
    base.clear(); poserMain();
    const auj = new Date(T0);
    const premier = Date.UTC(auj.getUTCFullYear(), auj.getUTCMonth(), 1);
    const maintenant = premier + 3 * J + 5 * H;                     // le 4 du mois, 6 h à Paris
    const mois = MO.moisPasse(maintenant);
    const capM = mois.debut - 5 * J;                               // liste lue AVANT le mois écoulé
    base.set(`${A}|harvest_${UID}_orders_sold`, ligneVentes(capM, [1, 2].map((i) => aPoster(String(6700000 + i), capM - i * H))));
    const ecrits = [];
    const r = await enContexte(() => MO.bilanMoisVendeur({
      owner: A, maintenant, compteur: { reste: 5 }, config: { pret: true }, service: 'banc-cle-service',
      lireChoix: async () => ({ actif: true }), lireEnvois: async () => base.get(`${A}|${MO.ID_ENVOIS}`) || null,
      ecrireEnvois: async (data) => { base.set(`${A}|${MO.ID_ENVOIS}`, data); return true; },
      lireDonnees, lirePub: async () => null, lireMain: async () => null,
      colis: async () => { const dd = await lireDonnees(); const n = colisDe(dd, maintenant); return Number.isInteger(n) ? { n, aVerifier: verifierDe(dd, maintenant) } : null; },
      retenir: async () => true, lever: async () => true,
      adresse: async () => ({ etat: 'ok', email: 'banc@example.invalid', langue: 'fr' }),
      envoyer: async (m) => { ecrits.push(m); return { issue: 'envoye' }; },
    }));
    dit(ecrits.length === 0 && /retenu/.test(String(r)), 'B11 le bilan du MOIS (ventes « — », 2 colis à envoyer) ne part pas', JSON.stringify(r));
  });

  // ══ L — LE LOGO LISIBLE SUR N'IMPORTE QUEL FOND ═════════════════════════════════════════════════════════════════
  await essaie('L logo', async () => {
    // (18 déc., kit VRM.center) Le logo est le MOT « VRM.center », en blanc sur la carte noire déclarée sombre (le
    // client ne l'inverse pas) ; aucune image : une boîte qui bloque les images le garde — il ne disparaît jamais.
    const html = (await importer('api/_lib/mail-gabarit.js')).gabaritMail({ titre: 'x', paras: ['y'], chiffres: [['a', '1']] }).html;
    const logo = (/<p[^>]*data-vv="marque"[^>]*>VRM\.center<\/p>/.exec(html) || [''])[0];
    dit(!!logo && !/<img\b/i.test(html), 'L1 en tête le mot « VRM.center » en texte, aucune image', logo.slice(0, 80));
    dit(logo.includes(`color:${V.VERRE.encre}`) && V.VERRE.encre.toLowerCase() === '#ffffff' && V.VERRE.carte.toLowerCase() === '#0d0d0f' && /<meta name="color-scheme" content="dark">/.test(html), 'L2 il est blanc sur la carte noire, déclarée sombre (kit du 18 déc.)', logo.slice(0, 120));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-bilan-ventes-email : ${okN} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
