#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT (8 déc.) — « VENDU, PAYÉ, PAS À ENVOYER » : « à envoyer » ne se dit plus sur une lecture périmée.
//
// Julien (8 déc.) : « j'en peux plus d'avoir une paire marquée à envoyer alors que j'ai reçu l'argent ». Vinted a retiré
// `my_orders` le 23 nov. : les listes de ventes sont figées, et une vente lue « Bordereau envoyé » (ou connue par son seul
// e-mail) restait « à envoyer », « en retard » de plusieurs jours, sans aucune lecture depuis.
// LA RÈGLE (api/_lib/depart-vente.js `douteEnvoi`) : limite d'envoi passée et Vinted pas relu depuis ⇒ « à vérifier »,
// jamais « à envoyer » ; relue APRÈS la limite et toujours « à expédier » ⇒ « à envoyer » (Vinted fait foi).
//
// Ce qui est EXÉCUTÉ (jamais lu comme du texte) :
//  §1 la règle pure, sur les limites lues par la règle de Colis (`limiteExpedition`, la forme « JJ/MM/AAAA HH h MM ») ;
//  §2 la route api/widget sur une fausse base à la forme de PostgREST (projections `meta->>`, `data->`) :
//     · liste figée « à expédier » + e-mail « Transaction finalisée » du MÊME n° ⇒ ni à envoyer, ni à vérifier ;
//     · liste figée sans aucune preuve, limite passée ⇒ « à vérifier » (compté à part, hors « à envoyer ») ;
//     · vente connue par son e-mail (n°) et son bordereau, limite passée, jamais relue ⇒ « à vérifier » ;
//     · vente fraîche, vraiment à envoyer ⇒ à envoyer (aucun faux négatif) ;
//     · vente EN RETARD mais relue après sa limite (liste, ou détail de SA transaction) ⇒ toujours à envoyer ;
//     · détails illisibles ⇒ rien ne sort (pas su ne cache rien).
// Le rendu (Aujourd'hui, Ventes à 390 px) : banc scripts/bancs/envoi-perime.cjs.
//
// Preuve (§6) : `--prouve` rejoue l'audit sur des copies mutées (chaque morceau de la règle réaffaibli ⇒ rouge) ; sur
// origin/main (git archive) : la règle n'existe pas ⇒ rouge.
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'relue-apres-limite-ignoree': ['api/_lib/depart-vente.js', '  if (lu != null && lu >= at) return null;\n', ''],
  'jamais-de-doute': ['api/_lib/depart-vente.js', '  if (maintenant < at + marge) return null;\n', '  return null;\n'],
  'marge-ignoree': ['api/_lib/depart-vente.js', '  if (maintenant < at + marge) return null;\n', '  if (maintenant < at - 30 * 86400000) return null;\n'],
  'widget-garde-les-douteuses': ['api/widget.js', '    for (const t of aVerifierTx) shipTxns.delete(t);\n', ''],
  'widget-sans-detail': ['api/widget.js', 'vintedLuAt: luVintedDe(parEmail[t] ? null : capListe[t], caps.get(t))', 'vintedLuAt: luVintedDe(parEmail[t] ? null : capListe[t])'],
  'widget-detail-ko-cache': ['api/widget.js', '      if (!Array.isArray(j)) return out;\n', '      if (!Array.isArray(j)) continue;\n'],
};
const ARG_PROUVE = process.argv.find((x) => x.startsWith('--prouve'));
if (ARG_PROUVE) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-perime-'));
    for (const x of ['api', 'src', 'scripts', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !s.includes('/scripts/bancs/fx') });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    const src = fs.readFileSync(path.join(t, f), 'utf8');
    if (src.split(de).length !== 2) { console.log(`❌ mutation ${nom} : ancre ${src.includes(de) ? 'pas unique' : 'introuvable'} dans ${f}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    const r = spawnSync(process.execPath, [path.join(t, 'scripts', path.basename(__filename))], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 240000 });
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

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 2).join(' ').slice(0, 260)); } };
const importer = (p) => import('file://' + path.join(R, p));
const COMPTES = ['101', '102'];

// ── L'environnement des routes ──────────────────────────────────────────────
const A = '11111111-2222-3333-4444-555555555555';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = A;
process.env.CRON_SECRET = 'cle-banc-cron';
delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;

// ── Une fausse base à état, à la forme de PostgREST (scalaires `meta->>`, projections) ──
const base = new Map();
let pannes = new Set();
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
  if (o === 'like' || o === 'ilike') { const re = require('./_like.cjs').likeRegex(v, o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') return !teste(x, v);
  return true;
};
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) {
    if (['select', 'on_conflict', 'limit', 'order', 'offset', 'or'].includes(k)) continue;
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
const lectures = [];
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname === '/rest/v1/vinted_accounts') return rep(COMPTES.map((c) => ({ vinted_user_id: c })));
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  const brut = decodeURIComponent(u.pathname + u.search);
  if (m !== 'GET') return new Response('', { status: 201 });
  lectures.push(brut);
  for (const p of pannes) if (brut.includes(p)) return new Response('<html>522</html>', { status: 522, headers: { 'content-type': 'text/html' } });
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);
  return rep(filtrer(u).map((l) => projeter(l, sel)));
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };

// ── Les ventes du banc (INVENTÉES, à la forme mesurée le 8 déc. — jamais en production) ──
const H = 3600000, J = 24 * H, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
// La date limite telle que l'e-mail du bordereau la porte (mesuré : « 03/12/2026 17 h 23 », heure de Paris).
const limiteFr = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return `${p.day}/${p.month}/${p.year} ${p.hour} h ${p.minute}`; };
const FIGE = 'Bordereau envoyé au vendeur';
const T = { finalisee: '24000000001', figee: '24000000002', email: '24000000003', fraiche: '24000000004', retardFraiche: '24000000005', relueDetail: '24000000006', emailRelue: '24000000007' };
const vente = (tx, date) => ({ transaction_id: Number(tx), title: 'Nike Air Max 90 42', status: FIGE, transaction_user_status: 'needs_action', date: iso(date), price: { amount: '60.0', currency_code: 'EUR' } });
const bord = (tx, uid, recu, limite) => ({ type: 'bordereau', transaction: tx, uid, suivi: '', numero: '', article: 'Nike Air Max 90 42', receivedAt: iso(recu), filename: `Bordereau-${tx}.pdf`, dateLimite: limiteFr(limite) });
let detailsKO = false;
function poser() {
  base.clear(); pannes = new Set();
  base.set(`${A}|main`, { vrm_widget_token: 'JetonBancWidget0123456789abcd', vinted_pickup_done: {}, vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_bords_hidden: {}, vrm_colis_collected: [], vinted_accounts_hidden: [], vrm_lbc_colis_done: {}, vrm_vc_colis_done: {}, vrm_vc_numeros: {}, vrm_vc_liens: {} });
  // Compte 101 : sa liste est FIGÉE (lue il y a 17 j — avant la panne du 23 nov., comme 9 de ses 11 comptes).
  const lu101 = NOW - 17 * J;
  const figees = [T.finalisee, T.figee, T.relueDetail];
  base.set(`${A}|harvest_101_orders_sold`, { capturedAt: iso(lu101), resume: { at: iso(lu101), txns: figees.map(Number), dates: Object.fromEntries(figees.map((t) => [t, iso(lu101 - 2 * J)])) }, payload: { my_orders: figees.map((t) => vente(t, lu101 - 2 * J)) } });
  // Compte 102 : sa liste est FRAÎCHE (lue il y a 1 h).
  const lu102 = NOW - H;
  const fraiches = [T.fraiche, T.retardFraiche];
  base.set(`${A}|harvest_102_orders_sold`, { capturedAt: iso(lu102), resume: { at: iso(lu102), txns: fraiches.map(Number), dates: { [T.fraiche]: iso(NOW - 20 * H), [T.retardFraiche]: iso(NOW - 6 * J) } }, payload: { my_orders: [vente(T.fraiche, NOW - 20 * H), vente(T.retardFraiche, NOW - 6 * J)] } });
  for (const u of COMPTES) base.set(`${A}|harvest_${u}_orders_purchased`, { capturedAt: iso(NOW - H), resume: { at: iso(NOW - H), txns: [] }, payload: { my_orders: [] } });
  // Les bordereaux (n° de transaction, date limite lue).
  base.set(`${A}|email_bord_${T.finalisee}`, bord(T.finalisee, '101', lu101 - 2 * J, lu101 + 3 * J));
  base.set(`${A}|email_bord_${T.figee}`, bord(T.figee, '101', lu101 - 2 * J, lu101 + 3 * J));
  base.set(`${A}|email_bord_${T.relueDetail}`, bord(T.relueDetail, '101', lu101 - 2 * J, lu101 + 3 * J));
  base.set(`${A}|email_bord_${T.fraiche}`, bord(T.fraiche, '102', NOW - 20 * H, NOW + 4 * J));
  base.set(`${A}|email_bord_${T.retardFraiche}`, bord(T.retardFraiche, '102', NOW - 6 * J, NOW - 30 * H));
  // Vente connue par son e-mail (n° lu) et son bordereau, sur le compte figé, après sa dernière lecture : jamais relue.
  base.set(`${A}|email_sale_${T.email}`, { type: 'vente', transaction: T.email, uid: '101', receivedAt: iso(NOW - 12 * J), designation: 'Nike Air Max 90 42', prix: '60' });
  base.set(`${A}|email_bord_${T.email}`, bord(T.email, '101', NOW - 12 * J, NOW - 7 * J));
  // …et sa jumelle, dont le DÉTAIL a été relu après la limite (toujours « Bordereau envoyé ») : Vinted fait foi.
  base.set(`${A}|email_sale_${T.emailRelue}`, { type: 'vente', transaction: T.emailRelue, uid: '101', receivedAt: iso(NOW - 12 * J), designation: 'Nike Air Max 90 42', prix: '60' });
  base.set(`${A}|email_bord_${T.emailRelue}`, bord(T.emailRelue, '101', NOW - 12 * J, NOW - 7 * J));
  base.set(`${A}|harvest_101_txn_${T.emailRelue}`, { id: T.emailRelue, status: '230', status_title: 'Le paiement a été validé', capturedAt: iso(NOW - 2 * H), payload: { transaction: { id: Number(T.emailRelue), status: 230, user_side: 'seller' } } });
  // L'argent reçu : l'e-mail « La transaction est finalisée » qui porte le n° de CETTE transaction (mesuré : 30/30 depuis le 9 nov.).
  base.set(`${A}|email_final_${T.finalisee}`, { type: 'finalisation', subject: 'La transaction est finalisée', transaction: T.finalisee, uid: '101', montant: '56,70', receivedAt: iso(NOW - 3 * J) });
  // Le détail de SA transaction relu APRÈS la limite, toujours payé, pas parti : elle reste à envoyer (en retard).
  base.set(`${A}|harvest_101_txn_${T.relueDetail}`, { id: T.relueDetail, status: '230', status_title: 'Le paiement a été validé', capturedAt: iso(NOW - 2 * H), payload: { transaction: { id: Number(T.relueDetail), status: 230, user_side: 'seller' } } });
  if (detailsKO) pannes.add('_txn_');
}

(async () => {
  // ══ §1 LA RÈGLE PURE ═══════════════════════════════════════════════════════
  await essaie('§1 la règle', async () => {
    const D = await importer('api/_lib/depart-vente.js');
    const L = await importer('api/_lib/limite-envoi.js');
    dit(typeof D.douteEnvoi === 'function', 'api/_lib/depart-vente.js porte la règle `douteEnvoi`');
    if (typeof D.douteEnvoi !== 'function') return;
    const now = Date.parse('2026-12-08T14:00:00Z');
    const b = (lim) => ({ dateLimite: lim });
    const lim1 = L.limiteExpedition(null, b('03/12/2026 17 h 23'), now);
    dit(D.douteEnvoi({ limite: lim1, vintedLuAt: Date.parse('2026-11-21T12:53:45Z'), maintenant: now }) && D.douteEnvoi({ limite: lim1, vintedLuAt: Date.parse('2026-11-21T12:53:45Z'), maintenant: now }).cause === 'lecture-figee', 'limite lue passée (3 déc.), liste lue le 21 nov. ⇒ à vérifier, cause « lue avant la panne »');
    dit(D.douteEnvoi({ limite: lim1, vintedLuAt: null, maintenant: now }) && D.douteEnvoi({ limite: lim1, maintenant: now }).cause === 'jamais-relue', 'connue par son e-mail seul ⇒ à vérifier, « jamais relue »');
    dit(D.douteEnvoi({ limite: lim1, vintedLuAt: Date.parse('2026-12-05T09:00:00Z'), maintenant: now }) === null, 'relue APRÈS sa limite (et toujours à expédier) ⇒ rien à douter : Vinted fait foi');
    const lim2 = L.limiteExpedition(null, b('08/12/2026 17 h 14'), now);
    dit(D.douteEnvoi({ limite: lim2, vintedLuAt: null, maintenant: now }) === null, 'limite pas encore passée ⇒ à envoyer (aucun faux négatif)');
    const lim3 = L.limiteExpedition(null, b('08/12/2026 10 h 00'), now);
    dit(D.douteEnvoi({ limite: lim3, vintedLuAt: null, maintenant: now }) === null, 'limite passée il y a 4 h ⇒ toujours « en retard », pas encore « à vérifier » (marge de 24 h)');
    const est = L.limiteExpedition({ date: '2026-11-28T10:00:00Z' }, null, now);
    dit(est.limite === 'estimee' && D.douteEnvoi({ limite: est, vintedLuAt: Date.parse('2026-11-28T11:00:00Z'), maintenant: now }) === null, 'limite ESTIMÉE (vente + 7 j) dépassée de moins de 4 j ⇒ rien (la vraie tombe jusqu’à 3 j plus tard)');
    const est2 = L.limiteExpedition({ date: '2026-11-20T10:00:00Z' }, null, now);
    dit(D.douteEnvoi({ limite: est2, vintedLuAt: Date.parse('2026-11-20T11:00:00Z'), maintenant: now }) !== null, 'limite estimée dépassée de plus de 4 j, lecture d’avant ⇒ à vérifier');
    dit(D.douteEnvoi({ limite: { daysLeft: null }, vintedLuAt: Date.parse('2026-11-10T10:00:00Z'), maintenant: now }) !== null, 'sans limite connue, seule lecture d’avant la panne et de plus de 10 j ⇒ à vérifier');
    dit(D.douteEnvoi({ limite: { daysLeft: null }, vintedLuAt: null, maintenant: now }) === null, 'sans limite ni lecture ⇒ rien n’est déduit');
    dit(D.luVintedDe(null, '2026-11-21T00:00:00Z', 1796300000000) === 1796300000000, 'la lecture la plus fraîche gagne');
  });

  // ══ §2 LA ROUTE api/widget ════════════════════════════════════════════════
  const widget = async () => { const w = (await importer('api/widget.js')).default; const res = faireRes(); await w({ method: 'GET', headers: {}, query: { k: 'JetonBancWidget0123456789abcd' } }, res); return res; };
  await essaie('§2 widget', async () => {
    detailsKO = false; poser();
    const r = await widget();
    const s = r.corps && r.corps.ship;
    dit(r.code == null || r.code === 200, 'le widget répond', `code=${r.code} ${JSON.stringify(r.corps).slice(0, 200)}`);
    // À envoyer : la fraîche, la fraîche en retard, la figée relue après sa limite, la vente e-mail relue — 4.
    dit(s && s.vinted === 4, 'widget : 4 à envoyer — la fraîche, celle en retard relue ce jour, la figée dont le DÉTAIL est relu, la vente e-mail relue ; ni la finalisée, ni les 2 périmées', `vinted=${s && s.vinted}`);
    dit(s && s.aVerifier === 2, 'widget : 2 « à vérifier » (liste figée sans preuve ; vente e-mail jamais relue), comptées à part', `aVerifier=${s && s.aVerifier}`);
    dit(s && s.overdue === 3, 'widget : « en retard » = les 3 relues après leur limite seulement (jamais une vente sans lecture)', `overdue=${s && s.overdue}`);
    detailsKO = true; poser();
    const r2 = await widget();
    const s2 = r2.corps && r2.corps.ship;
    dit(s2 && s2.vinted === 6 && !s2.aVerifier, 'détails des transactions illisibles ⇒ rien ne sort de « à envoyer » (pas su ne cache rien), la finalisée reste sortie', `vinted=${s2 && s2.vinted} aVerifier=${s2 && s2.aVerifier}`);
  });

  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s).` : '\n✅ « À envoyer » ne se dit plus sur une lecture périmée : à vérifier, avec la raison.');
  process.exit(ko ? 1 : 0);
})();
