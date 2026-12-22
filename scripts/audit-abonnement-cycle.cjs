// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE CYCLE D'UN ABONNEMENT, DE BOUT EN BOUT » (22 déc. 2026, chantier abonnement-bout-en-bout)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien : « je pense que toutes les données seront parfaitement liées entre les abonnements, que tout sera parfait ? »
//  Ce banc le PROUVE avant qu'un vrai client paie. Il EXÉCUTE le vrai code :
//    · api/compte.js : le webhook Stripe (signature vérifiée par `signatureValide`), `checkout`, `portail`,
//      `changer-plan`, `resilier`, `abonnement` (ce que l'app lit), `permis` (ce que l'extension demande avant chaque
//      geste), `essai-sans-carte`, `factures` ;
//    · src/abonnement/* : les portes d'écran (aperçu, sites fermés, Kops, numéros VRM) sur la réponse `abonnement` ;
//    · api/_lib/cycle-mails.js : les e-mails du cycle, reçus par un FAUX serveur SMTP local.
//  Les événements Stripe sont SIGNÉS avec un secret `whsec_` TIRÉ AU HASARD ICI (le schéma de Stripe : HMAC-SHA256 de
//  `${t}.${corps}`), la clé Stripe est une fausse `sk_test_` tirée au hasard : aucun appel ne sort (tout `fetch` hors du
//  faux Stripe et de la fausse base LÈVE). La fausse base garde son état d'une étape à l'autre, à la forme PostgREST
//  (projection `select=` honorée, colonne inconnue ⇒ 400, comparer-et-échanger sur `evenement_ts`/`maj`), et la règle
//  d'accès `vrm_acces` est la recopie de 006 + 027 + 063 (impayé 14 jours, Extension sans VRM, essai borné à 3 jours).
//  Une HORLOGE simulée (Date remplacée) joue les fins de mois, de jour (heure de Paris) et de période.
//
//  Après CHAQUE étape : le plan rangé, ce que `permis` rend pour chaque famille de gestes (republier, favoris, offres,
//  bordereaux, Leboncoin / Vestiaire / eBay, Kops / V-Tools / Souk), la compta et les numéros VRM (droits), les places
//  de comptes Vinted, ce que l'APP lit (même réponse que l'extension : §5 « une seule règle par notion »), les e-mails
//  et les factures.
//
//  Scénarios : 1 nouveau Gratuit et ses compteurs · 2 essai 3 jours sans carte · 3 Gratuit → Extension (paiement) ·
//  4 Extension ⇄ Tout VRM (prorata) et les 7 comptes Vinted · 5 mois → année · 6 impayé · 7 résiliation en fin de période ·
//  8 remboursement / litige · 9 désordre, doublons, rejeux · 10 mauvaise signature · 11 un client Stripe n'ouvre jamais
//  un autre compte VRM · 12 abonnement pas obligatoire (la production aujourd'hui) : personne n'est bloqué.
//
//  Variables : `BANC_RACINE` (l'arbre jugé — `git archive` d'une autre branche), `SCENARIOS=1,4,9` (défaut : tous),
//  `--prouve` (chaque garde réaffaiblie dans une COPIE de l'arbre ⇒ ROUGE ; la copie non mutée reste verte).
//  Aucune donnée réelle (le dépôt est public) ; rien n'est écrit hors d'un dossier temporaire, effacé à la fin.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), crypto = require('crypto');
const { execFileSync } = require('child_process');

const DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : DEPOT;
const SCENARIOS = process.env.SCENARIOS ? String(process.env.SCENARIOS).split(',').map((s) => s.trim()) : null;
const veut = (n) => !SCENARIOS || SCENARIOS.includes(String(n));

let ok = 0, ko = 0;
const rouges = [];
const dit = (c, m, d) => { if (c) ok++; else { ko++; rouges.push(m); } console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (exception)', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };

// ── --prouve : chaque garde réaffaiblie dans une COPIE de l'arbre doit rougir ─────────────────────────────────────────
// [nom, fichier, texte exact, remplacement, scénarios à rejouer]
const MUTATIONS = [
  ['signature non vérifiée', 'api/compte.js', "if (!brut || !signatureValide(brut, entete, secret)) return", "if (!brut) return", '10'],
  ['événement plus ancien appliqué', 'api/compte.js', "if (avant && !provisoire && Number(avant.evenement_ts) > evenementTs) return { ok: true, ignore: 'plus-ancien' };", '', '9'],
  ['impayé gardé sans limite', 'api/_lib/plan-regle.js', 'if (statut === \'past_due\' && !impayeRecent(impayeDepuis, maintenant)) return obligatoire === true ? PLAN_GRATUIT : null;', '', '6'],
  ['abonnement résilié gardé ouvert', 'api/_lib/plan-regle.js', "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due']);", "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due', 'canceled']);", '7'],
  ['essai sans fin', 'api/_lib/plan-regle.js', '  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant && maintenant < f;', '  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant;', '2'],
  ['quota du Gratuit sans plafond', 'api/_lib/offres-serveur.js', '  if (n < 0) return { ok: false, status: 429,', '  if (n < -1) return { ok: false, status: 429,', '1'],
  ['places : premier venu après la baisse', 'api/_lib/offres-serveur.js', 'if (rangNote !== undefined) await noterPlace(owner, rangNote, rangCompteDe);', '', '4'],
  ['client Stripe d’un autre compte accepté', 'api/compte.js', "if (proprio && proprio !== m) return '';", '', '11'],
  ['app : plan lu chez Stripe, pas la ligne', 'api/compte.js', 'const ps = await planServeur(u.id, { proprietaire: acc.proprietaire, obligatoire: acc.obligatoire, ligne });', 'const ps = await planServeur(u.id, { proprietaire: acc.proprietaire, obligatoire: acc.obligatoire, planStripe: lu ? lu.plan : undefined, ligne });', '4'],
  ['pas obligatoire : Extension bridée', 'api/_lib/plan-regle.js', '    if (obligatoire !== true) return planAbonnement === PLAN_PRO ? PLAN_PRO : null;', '', '12'],
  ['événements du même instant : la photo de l’événement, pas Stripe', 'api/compte.js', "  if (type.startsWith('customer.subscription.')) { const lu = await abonnementVivant(obj); if (lu.reessayer) return repondre(res, 503, { erreur: 'abonnement illisible chez Stripe', reessayer: true }); sub = lu.sub; }", "  if (type.startsWith('customer.subscription.')) sub = obj;", '9'],
];
if (process.argv.includes('--prouve')) {
  // Copie par LIENS DURS (le disque du banc est petit) : le fichier muté est d'abord DÉLIÉ puis réécrit — l'original n'est
  // jamais touché.
  const copier = (dest) => {
    fs.mkdirSync(path.join(dest, 'public'), { recursive: true });
    for (const d of ['api', 'src', path.join('public', 'legal'), 'package.json']) execFileSync('cp', ['-al', path.join(RACINE, d), path.join(dest, d)]);
    try { fs.symlinkSync(fs.realpathSync(path.join(DEPOT, 'node_modules')), path.join(dest, 'node_modules')); } catch (_) {}
  };
  const lancer = (dest, sc) => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, BANC_RACINE: dest, ...(sc ? { SCENARIOS: sc } : {}) }, stdio: 'pipe', timeout: 300000 }); return []; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.includes('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'abo-cycle-'));
  copier(temoin);
  const t = lancer(temoin);
  console.log((t.length === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte' + (t.length ? ' — ' + t.slice(0, 3).join(' | ') : ''));
  fs.rmSync(temoin, { recursive: true, force: true });
  let attrapees = 0;
  for (const [nom, fichier, avant, apres, sc] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'abo-cycle-mut-'));
    copier(dest);
    const f = path.join(dest, fichier), src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.unlinkSync(f); fs.writeFileSync(f, src.replace(avant, apres));
    const r = lancer(dest, sc);
    if (r.length) { attrapees++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0].trim().slice(0, 220)}`); }
    else console.log(`❌ mutation « ${nom} » : le banc reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t.length === 0 && attrapees === MUTATIONS.length ? 0 : 1);
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  L'HORLOGE SIMULÉE — `Date.now()` et `new Date()` la suivent (le webhook, l'essai, les quotas, la signature).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const DateVraie = Date;
const T0 = DateVraie.UTC(2026, 11, 22, 10, 0, 0);   // le 22 déc. 2026, 11 h à Paris
let HORLOGE = T0;
class DateSimulee extends DateVraie {
  constructor(...a) { if (a.length) super(...a); else super(HORLOGE); }
  static now() { return HORLOGE; }
}
global.Date = DateSimulee;
const J = 864e5;
const avancer = (ms) => { HORLOGE += ms; };
const aller = (iso) => { HORLOGE = DateVraie.parse(iso); };
const secondes = () => Math.floor(HORLOGE / 1000);

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES SECRETS DE TEST — tirés au hasard ICI, jamais une vraie clé.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const SERVICE = 'sb_secret_audit_cycle_' + crypto.randomBytes(6).toString('hex');
const CLE_STRIPE = 'sk_test_audit_' + crypto.randomBytes(12).toString('hex');
const WHSEC = 'whsec_' + crypto.randomBytes(24).toString('hex');
const PROP = '99999999-9999-4999-8999-999999999999';
const SB = 'https://base-audit.supabase.test';
const uuid = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-00000000c1c1`;

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA FAUSSE BASE (état gardé entre les étapes) ET LE FAUX STRIPE
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const COLS_ABO = new Set(['owner', 'statut', 'plan', 'compte_vendeur', 'comptes_vendeurs', 'client_stripe', 'abonnement_stripe', 'fin_periode', 'annule_fin_periode', 'mode_test', 'impaye_depuis', 'evenement_ts', 'maj']);
let B, S;
function remise() {
  B = { users: new Map(), abo: new Map(), essais: new Map(), essaisCles: new Map(), quotas: {}, quotasCles: new Set(), places: {}, relies: [],
    appData: new Map(), ecritures: [], reglages: { abonnement_obligatoire: '1', proprietaire: PROP }, n: 0 };
  S = { clients: new Map(), subs: new Map(), sessions: new Map(), factures: [], portail: [], appelsSub: [], n: 0 };
  courrier.length = 0;
  HORLOGE = T0;
}
const nid = (p) => (p === 'in' ? `in_audit${String(++S.n).padStart(6, '0')}` : `${p}_${++S.n}`);   // une facture Stripe : `in_` + 6 caractères au moins
const rep = (o, s = 200, h = {}) => new Response(o === null || s === 204 ? null : (typeof o === 'string' ? o : JSON.stringify(o)), { status: s, headers: { 'content-type': 'application/json', ...h } });
const corpsJson = (o) => { try { return JSON.parse(String(o.body || '')); } catch (_) { return null; } };
const formulaire = (s) => { const o = {}; for (const [k, v] of new URLSearchParams(s || '')) o[k] = v; return o; };

// La règle d'accès de la base : recopie de `vrm_regle_acces` (006), `vrm_acces_pour` (063) et `lecture` (027).
function accesBase(u) {
  const obl = B.reglages.abonnement_obligatoire === '1', prop = u === B.reglages.proprietaire;
  const a = B.abo.get(u), statut = a ? String(a.statut || '') : '';
  let acces = !obl || prop || ['active', 'trialing'].includes(statut)
    || (statut === 'past_due' && (a.impaye_depuis ? DateVraie.parse(a.impaye_depuis) > HORLOGE - 14 * J : true));
  acces = acces && !(obl && a && a.plan === 'extension' && !prop);
  const e = B.essais.get(u);
  if (e && DateVraie.parse(e.debut) <= HORLOGE && HORLOGE < Math.min(DateVraie.parse(e.fin), DateVraie.parse(e.debut) + 3 * J)) acces = true;
  return { obligatoire: obl, proprietaire: prop, acces, lecture: true };
}
const projeter = (ligne, select) => {
  if (!select || select === '*') return { ...ligne };
  const o = {}; for (const c of select.split(',')) o[c] = ligne[c] === undefined ? null : ligne[c]; return o;
};
const noterEcriture = (table, m) => { B.ecritures.push(`${m} ${table}`); };

function base(u, o) {
  const m = o.method || 'GET', h = o.headers || {};
  const url = new URL(u), q = url.searchParams, chemin = url.pathname;
  const bearer = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  const service = h.apikey === SERVICE && !bearer;
  const moi = [...B.users.values()].find((x) => x.jwt === bearer) || null;
  const eq = (k) => { const v = q.get(k); return v && v.startsWith('eq.') ? v.slice(3) : null; };
  if (chemin === '/auth/v1/user') return moi ? rep({ id: moi.id, email: moi.email, email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', user_metadata: { langue: 'fr' } }) : rep({ msg: 'invalid' }, 401);
  const adm = /^\/auth\/v1\/admin\/users\/([0-9a-f-]{36})$/.exec(chemin);
  if (adm) { if (!service) return rep({}, 401); const x = B.users.get(adm[1]); return x ? rep({ id: x.id, email: x.email, email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', user_metadata: { langue: 'fr' } }) : rep({}, 404); }
  if (chemin === '/rest/v1/rpc/vrm_acces') return moi ? rep(accesBase(moi.id)) : rep({ message: 'JWT' }, 401);
  if (chemin === '/rest/v1/rpc/vrm_acces_pour') return service ? rep(accesBase((corpsJson(o) || {}).u).acces) : rep({}, 401);
  if (chemin.startsWith('/rest/v1/rpc/')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    const fn = chemin.slice('/rest/v1/rpc/'.length), c = corpsJson(o) || {};
    if (fn === 'vrm_quota_prendre') {
      const k = `${c.p_owner}|${c.p_action}|${c.p_periode}`, n = B.quotas[k] || 0;
      if (c.p_cle && B.quotasCles.has(`${k}|${c.p_cle}`)) return rep(n);
      if (n >= c.p_plafond) return rep(-1);
      B.quotas[k] = n + 1; if (c.p_cle) B.quotasCles.add(`${k}|${c.p_cle}`); noterEcriture('quotas_gratuits', 'RPC');
      return rep(n + 1);
    }
    if (fn === 'vrm_compte_offre_prendre') {   // la 064, mot pour mot : rang = n + 1 sous le plafond, sinon -1 (rien de pris)
      const k = `${c.p_owner}|${c.p_plateforme}`, l = B.places[k] || (B.places[k] = []);
      const i = l.findIndex((x) => x.compte === String(c.p_compte));
      if (i >= 0) return rep(l[i].rang <= c.p_plafond ? l[i].rang : -1);
      if (l.length >= c.p_plafond) return rep(-1);
      l.push({ compte: String(c.p_compte), rang: l.length + 1 }); noterEcriture('comptes_offre', 'RPC');
      return rep(l.length);
    }
    if (fn === 'vrm_lancement_place') return rep(null);
    if (fn === 'vrm_sessions_de') return rep([]);
    return rep([]);
  }
  const table = (/^\/rest\/v1\/([a-z_]+)/.exec(chemin) || [])[1];
  if (!table) return rep({ message: 'hors base ' + chemin }, 404);
  if (m !== 'GET') noterEcriture(table, m);
  if (table === 'abonnements') {
    const select = q.get('select');
    if (select) for (const c of select.split(',')) if (!COLS_ABO.has(c)) return rep({ code: '42703', message: `column abonnements.${c} does not exist` }, 400);
    if (m === 'GET') {
      if (!service) { const l = moi && B.abo.get(moi.id); return rep(l ? [projeter(l, select)] : []); }
      const ow = eq('owner'), cl = eq('client_stripe');
      if (ow) { const l = B.abo.get(ow); return rep(l ? [projeter(l, select)] : []); }
      if (cl) return rep([...B.abo.values()].filter((x) => x.client_stripe === cl).map((x) => projeter(x, select)));
      return rep([...B.abo.values()].map((x) => projeter(x, select)));
    }
    if (!service) return rep({ message: 'RLS' }, 403);
    if (m === 'POST') {
      const lignes = corpsJson(o) || [];
      for (const l of lignes) if (B.abo.has(l.owner)) return rep({ code: '23505', message: 'duplicate key value violates unique constraint' }, 409);
      for (const l of lignes) B.abo.set(l.owner, { ...l });
      return rep('', 201);
    }
    if (m === 'PATCH') {
      const ow = eq('owner'), l = ow && B.abo.get(ow);
      if (!l) return rep([]);
      const ets = q.get('evenement_ts'), maj = q.get('maj');
      const garde = (ets == null || (ets.startsWith('eq.') && String(l.evenement_ts) === ets.slice(3))) && (maj == null || (maj === 'is.null' ? l.maj == null : maj.startsWith('eq.') && String(l.maj) === maj.slice(3)));
      if (!garde) return rep([]);
      B.abo.set(ow, { ...l, ...(corpsJson(o) || {}) });
      return rep([{ owner: ow }]);
    }
  }
  if (table === 'essais_sans_carte') {
    if (!service) return rep({}, 403);
    if (m === 'POST') { const l = (corpsJson(o) || [])[0]; if (B.essais.has(l.owner)) return rep({ code: '23505' }, 409); B.essais.set(l.owner, { ...l }); return rep('', 201); }
    const l = B.essais.get(eq('owner')); return rep(l ? [{ plan: l.plan, plateforme: l.plateforme, debut: l.debut, fin: l.fin }] : []);
  }
  if (table === 'essais_gratuits') {
    if (m === 'POST') { for (const l of corpsJson(o) || []) if (!B.essaisCles.has(l.cle)) B.essaisCles.set(l.cle, l); return rep('', 201); }
    const cles = (decodeURIComponent(u).match(/"([^"]+)"/g) || []).map((c) => c.slice(1, -1));
    return rep(cles.filter((c) => B.essaisCles.has(c)).slice(0, 1).map((cle) => ({ cle })));
  }
  if (table === 'quotas_gratuits') {
    if (!service) return rep({}, 403);
    const ow = eq('owner');
    return rep(Object.entries(B.quotas).filter(([k]) => k.startsWith(ow + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
  }
  if (table === 'comptes_offre') {
    if (!service) return rep({}, 403);
    const l = B.places[`${eq('owner')}|${eq('plateforme') || 'vinted'}`] || [];
    return rep(l.slice().sort((a, b) => a.rang - b.rang).map((x) => ({ compte: x.compte, rang: x.rang })));
  }
  if (table === 'comptes_offre_liberations') return rep({ code: 'PGRST205', message: 'relation does not exist' }, 404);   // la 065 n'est pas appliquée
  if (table === 'vinted_accounts') {
    const ow = service ? eq('owner') : (moi && moi.id);
    return rep(B.relies.filter((x) => x.owner === ow).sort((a, b) => a.id - b.id).map((x) => ({ id: x.id, owner: x.owner, vinted_user_id: x.vinted_user_id, login: 'compte' + x.vinted_user_id })));
  }
  if (table === 'vrm_reglages') { const c = eq('cle'); return rep(c && B.reglages[c] != null ? [{ valeur: B.reglages[c] }] : []); }
  if (table === 'app_data') {
    const ow = service ? eq('owner') : (moi && moi.id), id = eq('id');
    if (m === 'GET') { const d = B.appData.get(`${ow}|${id}`); return rep(d !== undefined ? [{ id, data: d }] : []); }
    if (m === 'POST') { for (const l of corpsJson(o) || []) { const k = `${l.owner}|${l.id}`; if (B.appData.has(k) && !/merge-duplicates/.test(String(h.Prefer || ''))) return rep({ code: '23505' }, 409); B.appData.set(k, l.data); } return rep('', 201); }
    if (m === 'PATCH') {
      const k = `${ow}|${id}`, d = B.appData.get(k); if (d === undefined) return rep([]);
      const cond = q.get('data->>rev'), lu = d && d.rev != null ? String(d.rev) : null;
      if (cond === 'is.null' ? lu !== null : cond != null && cond !== 'eq.' + lu) return rep([]);
      B.appData.set(k, (corpsJson(o) || {}).data); return rep([{ id }]);
    }
    if (m === 'DELETE') return rep(null, 204);
  }
  if (m === 'GET') return rep([]);
  if (m === 'POST') return rep([], 201);
  if (m === 'PATCH') return rep([]);
  return rep(null, 204);
}

// Le faux Stripe : prix, clients, abonnements, sessions, factures. Il refuse toute autre clé que la clé de test du banc.
const PRIX = {
  ext_m: { id: 'price_ext_m', object: 'price', active: true, lookup_key: 'vrm_extension_mensuel', unit_amount: 1000, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } },
  ext_y: { id: 'price_ext_y', object: 'price', active: true, lookup_key: 'vrm_extension_annuel', unit_amount: 10000, currency: 'eur', recurring: { interval: 'year', interval_count: 1 } },
  pro_m: { id: 'price_pro_m', object: 'price', active: true, lookup_key: 'vrm_toutes_mensuel', unit_amount: 2000, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } },
  pro_y: { id: 'price_pro_y', object: 'price', active: true, lookup_key: 'vrm_toutes_annuel', unit_amount: 20000, currency: 'eur', recurring: { interval: 'year', interval_count: 1 } },
};
const prixDe = (k) => Object.values(PRIX).find((p) => p.id === k || p.lookup_key === k) || null;
const cloner = (x) => JSON.parse(JSON.stringify(x));
function stripe(u, o) {
  const m = o.method || 'GET', h = o.headers || {};
  if (String(h.Authorization || '') !== `Bearer ${CLE_STRIPE}`) return rep({ error: { message: 'Invalid API Key' } }, 401);
  const url = new URL(u), chemin = url.pathname.replace(/^\/v1\//, ''), q = formulaire(url.search.slice(1)), f = formulaire(o.body || '');
  if (chemin === 'prices' && m === 'GET') { const k = q['lookup_keys[]'] || q['lookup_keys[0]']; return rep({ object: 'list', data: Object.values(PRIX).filter((p) => p.active && (!k || p.lookup_key === k)) }); }
  let x = /^prices\/(.+)$/.exec(chemin); if (x) { const p = prixDe(x[1]); return p ? rep(p) : rep({ error: { message: 'No such price' } }, 404); }
  if (chemin === 'webhook_endpoints') return rep({ object: 'list', data: [] });
  if (chemin === 'coupons' && m === 'POST') return rep({ id: f.id || nid('co'), percent_off: Number(f.percent_off), duration: f.duration });
  if (/^coupons\//.test(chemin)) return rep({ error: { code: 'resource_missing', message: 'No such coupon' } }, 404);
  if (chemin === 'checkout/sessions' && m === 'POST') { const id = nid('cs'); S.sessions.set(id, { id, f, status: 'open' }); return rep({ id, url: `https://checkout.stripe.com/c/pay/${id}` }); }
  if (chemin === 'checkout/sessions' && m === 'GET') return rep({ object: 'list', data: [...S.sessions.values()].filter((s) => (q.customer ? s.f.customer === q.customer : true) && s.f.client_reference_id).map((s) => ({ id: s.id, object: 'checkout.session', mode: 'subscription', status: s.status, client_reference_id: s.f.client_reference_id, customer: s.f.customer || null, subscription: s.subscription || null })) });
  x = /^checkout\/sessions\/([^/]+)\/expire$/.exec(chemin); if (x) { const s = S.sessions.get(x[1]); if (s) s.status = 'expired'; return rep(s || {}); }
  if (chemin === 'billing_portal/sessions') { S.portail.push(f); return rep({ url: 'https://billing.stripe.com/p/session/audit' }); }
  if (chemin === 'subscriptions' && m === 'GET') return rep({ object: 'list', data: [...S.subs.values()].filter((s) => s.customer === q.customer).map(cloner) });
  x = /^subscriptions\/([^/]+)$/.exec(chemin);
  if (x) {
    const s = S.subs.get(x[1]); if (!s) return rep({ error: { message: 'No such subscription' } }, 404);
    if (m === 'POST') {
      S.appelsSub.push({ id: s.id, f });
      if ('cancel_at_period_end' in f) { s.cancel_at_period_end = f.cancel_at_period_end === 'true'; s.cancel_at = s.cancel_at_period_end ? s.items.data[0].current_period_end : null; }
      for (const [k, v] of Object.entries(f)) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) s.metadata[mm[1]] = v; }
      if (f['items[0][price]']) { const p = prixDe(f['items[0][price]']); s.items.data[0].price = p; s.plan = null; if (p.recurring.interval === 'year') s.items.data[0].current_period_end = secondes() + 365 * 86400; }
    }
    return rep(cloner(s));
  }
  if (chemin === 'invoices') return rep({ object: 'list', data: S.factures.filter((fa) => fa.customer === q.customer).map(cloner) });
  x = /^customers\/([^/]+)$/.exec(chemin); if (x) return rep({ id: x[1], invoice_settings: { default_payment_method: null } });
  if (chemin === 'payment_methods') return rep({ object: 'list', data: [] });
  if (/^customers\/[^/]+\/balance_transactions$/.test(chemin)) return rep({ object: 'list', data: [] });
  return rep({ error: { message: 'faux Stripe : chemin inconnu ' + chemin } }, 404);
}
const horsReseau = [];
global.fetch = async (url, o = {}) => {
  const u = String(url);
  if (u.startsWith('https://api.stripe.com/')) return stripe(u, o);
  if (u.startsWith(SB + '/')) return base(u, o);
  horsReseau.push(u.slice(0, 120));
  throw new Error('audit : réseau interdit (' + u.slice(0, 80) + ')');
};

// ── Le faux serveur SMTP : chaque e-mail du cycle arrive ici (jamais dehors) ──────────────────────────────────────────
const courrier = [];
const serveurSmtp = net.createServer((s) => {
  let data = false, buf = '', rcpt = '', msg = [];
  s.write('220 audit ESMTP\r\n');
  s.on('data', (d) => {
    buf += d.toString('utf8'); let i;
    while ((i = buf.indexOf('\r\n')) >= 0) {
      const l = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) { if (l === '.') { data = false; const brut = msg.join('\r\n'); const t = /^Subject: (.*)$/m.exec(brut.split('\r\n\r\n')[0].replace(/\r\n[ \t]+/g, ' ')); courrier.push({ a: rcpt, sujet: t ? t[1].replace(/=\?UTF-8\?B\?([^?]+)\?=\s*/g, (_, b) => Buffer.from(b, 'base64').toString('utf8')) : '' }); s.write('250 OK\r\n'); } else msg.push(l); continue; }
      if (/^EHLO/i.test(l)) s.write('250-audit\r\n250 AUTH PLAIN LOGIN\r\n');
      else if (/^AUTH/i.test(l)) s.write('235 ok\r\n');
      else if (/^RCPT TO:<(.*)>/i.test(l)) { rcpt = /^RCPT TO:<(.*)>/i.exec(l)[1]; s.write('250 ok\r\n'); }
      else if (/^DATA/i.test(l)) { data = true; msg = []; s.write('354 go\r\n'); }
      else if (/^QUIT/i.test(l)) { s.write('221 bye\r\n'); s.end(); }
      else s.write('250 ok\r\n');
    }
  });
  s.on('error', () => {});
});
const courrierDe = (u) => courrier.filter((c) => c.a === u.email);

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  APPELER LES VRAIES ROUTES
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
let compte, PR, OA, PO, KO, NO;
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => r; r.end = () => r; r.send = (x) => { r.corps = x; return r; }; return r; };
const requete = ({ mode, jwt, corps, methode = 'POST', entetes = {}, brut = null, query = {} }) => {
  const buf = brut != null ? Buffer.from(brut, 'utf8') : Buffer.from(JSON.stringify(corps || {}), 'utf8');
  return { method: methode, query: { mode, ...query }, headers: { ...(jwt ? { authorization: 'Bearer ' + jwt } : {}), 'content-type': 'application/json', ...entetes }, async *[Symbol.asyncIterator]() { yield buf; } };
};
const appel = async (mode, u, corps, methode = 'POST', query = {}) => { const r = faireRes(); await compte(requete({ mode, jwt: u && u.jwt, corps, methode, query }), r); return r; };

// Un événement Stripe, signé avec le secret de TEST du banc (schéma de Stripe : `t=…,v1=HMAC(t.corps)`).
const signer = (corps, secret = WHSEC, t = secondes()) => `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${corps}`).digest('hex')}`;
const evenement = (type, objet, { prev = null, id = nid('evt'), created = null } = {}) => {
  if (created == null) avancer(1000);
  return JSON.stringify({ id, object: 'event', type, created: created == null ? secondes() : created, livemode: false, data: { object: cloner(objet), ...(prev ? { previous_attributes: prev } : {}) } });
};
const livrerBrut = async (corps, signature) => { const r = faireRes(); await compte(requete({ mode: 'webhook', methode: 'POST', brut: corps, entetes: { 'stripe-signature': signature } }), r); return r; };
const livrer = async (type, objet, opts = {}) => { const c = evenement(type, objet, opts); return livrerBrut(c, signer(c)); };

// ── Le monde d'un vendeur ─────────────────────────────────────────────────────────────────────────────────────────────
function vendeur(n, comptesVinted = ['70001']) {
  const id = uuid(n), u = { id, n, jwt: `aa.bb.${n}`, email: `vendeur${n}@exemple.test` };
  B.users.set(id, u);
  for (const c of comptesVinted) B.relies.push({ id: ++B.n, owner: id, vinted_user_id: String(c) });
  return u;
}
// Ce que fait le CLIENT sur la page de paiement de Stripe (carte de test) : la session devient un client + un abonnement,
// et Stripe envoie ses événements (l'ordre de Stripe n'est pas garanti : `ordre` le choisit).
function payerSession(sessionId, { statut = 'active' } = {}) {
  const s = S.sessions.get(sessionId); if (!s) throw new Error('session inconnue');
  const f = s.f, client = f.customer || nid('cus');
  S.clients.set(client, { id: client, email: f.customer_email || null });
  const meta = {}; for (const [k, v] of Object.entries(f)) { const mm = /^subscription_data\[metadata\]\[(.+)\]$/.exec(k); if (mm) meta[mm[1]] = v; }
  const prix = prixDe(f['line_items[0][price]']);
  const id = nid('sub'), fin = secondes() + (prix.recurring.interval === 'year' ? 365 : 30) * 86400;
  const sub = { id, object: 'subscription', status: statut, customer: client, metadata: meta, cancel_at_period_end: false, cancel_at: null, livemode: false, cancellation_details: null,
    items: { object: 'list', data: [{ id: nid('si'), object: 'subscription_item', quantity: 1, price: prix, current_period_end: fin }] } };
  S.subs.set(id, sub); s.status = 'complete'; s.subscription = id;
  const facture = { id: nid('in'), object: 'invoice', customer: client, status: 'paid', currency: 'eur', amount_paid: prix.unit_amount, amount_due: prix.unit_amount, attempt_count: 1, billing_reason: 'subscription_create',
    subscription: id, status_transitions: { paid_at: secondes() }, lines: { data: [{ price: prix, metadata: {} }] }, parent: { subscription_details: { subscription: id, metadata: meta } } };
  S.factures.push(facture);
  return { client, sub, facture, session: { id: sessionId, object: 'checkout.session', mode: 'subscription', subscription: id, client_reference_id: f.client_reference_id, customer: client, customer_details: { email: f.customer_email || null } } };
}
// S'abonner par le VRAI parcours (checkout ⇒ paiement ⇒ événements signés). Rend { client, sub, facture, reponses }.
async function abonner(u, plan, intervalle = 'mensuel') {
  const r = await appel('checkout', u, { plan, intervalle, cgv: true, accesImmediat: true, langue: 'fr' });
  if (r.code !== 200 || !r.corps || !r.corps.url) throw new Error('checkout ' + r.code + ' ' + JSON.stringify(r.corps));
  const sid = /\/pay\/(cs_\d+)/.exec(r.corps.url)[1];
  const p = payerSession(sid);
  const reponses = [await livrer('customer.subscription.created', p.sub), await livrer('checkout.session.completed', p.session), await livrer('invoice.paid', p.facture)];
  return { ...p, reponses, sid };
}

// ── LES GESTES, PAR FAMILLE (ce que l'extension demande à `permis`) ────────────────────────────────────────────────────
const FAMILLES = [
  { k: 'republier', sorte: 'republier', site: 'vinted' },
  { k: 'favoris', sorte: 'favori', site: 'vinted' },
  { k: 'offres', sorte: 'offre', site: 'vinted', cle: 'accepte:990001' },
  { k: 'bordereau', sorte: 'bordereau', site: 'vinted' },
  { k: 'leboncoin', sorte: 'republier', site: 'leboncoin' },
  { k: 'vestiaire', sorte: 'favori', site: 'vestiaire' },
  { k: 'ebay', sorte: 'clic', site: 'ebay' },
  { k: 'kops', sorte: 'kops', site: 'vinted' },            // Kops, V-Tools, Souk : la même question (`tiersDansOffre`, ext. 5.753)
];
const ATTENDU = {
  gratuit: { republier: 'quota', favoris: 'quota', offres: 'quota', bordereau: 'ok', leboncoin: 'non', vestiaire: 'non', ebay: 'non', kops: 'non', compta: false, numeros: false, comptes: 1 },
  extension: { republier: 'ok', favoris: 'ok', offres: 'ok', bordereau: 'ok', leboncoin: 'non', vestiaire: 'non', ebay: 'non', kops: 'non', compta: false, numeros: false, comptes: 5 },
  pro: { republier: 'ok', favoris: 'ok', offres: 'ok', bordereau: 'ok', leboncoin: 'ok', vestiaire: 'ok', ebay: 'ok', kops: 'ok', compta: true, numeros: true, comptes: null },
  libre: { republier: 'ok', favoris: 'ok', offres: 'ok', bordereau: 'ok', leboncoin: 'ok', vestiaire: 'ok', ebay: 'ok', kops: 'ok', compta: true, numeros: true, comptes: null },
};
const categorie = (r) => (r.code === 200 && r.corps && r.corps.ok === true ? (r.corps.quota ? 'quota' : 'ok') : (r.code === 403 || r.code === 429) ? 'non' : 'autre:' + r.code + ':' + (r.corps && r.corps.raison));
const permis = (u, g, extra = {}) => appel('permis', u, { sorte: g.sorte, site: g.site, compte: '70001', verifier: true, ...(g.cle ? { cle: g.cle } : {}), ...extra });
const geste = (u, sorte, compte, cle, site = 'vinted') => appel('permis', u, { sorte, site, compte, ...(cle ? { cle } : {}) });

// L'ÉTAT COMPLET d'un vendeur après une étape : la ligne rangée, l'extension (`permis`), l'app (`abonnement` + portes).
async function etat(u) {
  const ligne = B.abo.get(u.id) || null;
  const ext = {}, plansExt = new Set();
  for (const g of FAMILLES) { const r = await permis(u, g); ext[g.k] = categorie(r); if (r.corps && 'plan' in r.corps) plansExt.add(r.corps.plan === undefined ? 'absent' : r.corps.plan); }
  const a = await appel('abonnement', u, null, 'GET');
  const x = a.corps || {};
  const app = {
    plan: x.plan, compta: x.droits ? x.droits.compta : undefined, numeros: NO.numerosVrmPermis(x.plan),
    leboncoin: !PO.siteFermeIci('leboncoin', x), vestiaire: !PO.siteFermeIci('vestiaire', x), ebay: !PO.siteFermeIci('ebay', x),
    kops: KO.kopsDansOffreApp(x).etat, ventesFloues: OA.apercuDeLEcran(x, 'ventes').actif, comptes: x.comptesVinted ? x.comptesVinted.plafond : null,
  };
  return { ligne, ext, plansExt: [...plansExt], app, x, code: a.code };
}
// Le contrôle d'une étape : la ligne, l'extension famille par famille, et l'app qui lit la MÊME réponse.
function verifier(nom, e, attendu, { plan, statut } = {}) {
  const A = ATTENDU[attendu];
  if (statut !== undefined) dit((e.ligne && e.ligne.statut) === statut, `${nom} : la ligne rangée dit « ${statut} »`, e.ligne);
  if (plan !== undefined) dit((e.ligne && e.ligne.plan) === plan, `${nom} : le plan rangé est « ${plan} »`, e.ligne);
  const faux = Object.keys(A).filter((k) => ['republier', 'favoris', 'offres', 'bordereau', 'leboncoin', 'vestiaire', 'ebay', 'kops'].includes(k) && A[k] !== e.ext[k]).map((k) => `${k}: attendu ${A[k]}, lu ${e.ext[k]}`);
  dit(faux.length === 0, `${nom} : l’extension (permis) rend l’offre « ${attendu} » pour chaque famille de gestes`, faux.join(' ; '));
  const planAttendu = attendu === 'libre' ? null : attendu;
  dit(e.code === 200 && e.app.plan === planAttendu, `${nom} : l’app lit le plan « ${planAttendu} »`, { code: e.code, plan: e.app.plan });
  dit(e.plansExt.length === 1 && e.plansExt[0] === e.app.plan, `${nom} : l’extension et l’app lisent la MÊME réponse (plan « ${e.app.plan} »)`, { extension: e.plansExt, app: e.app.plan });
  const ecran = { compta: A.compta, numeros: A.numeros, leboncoin: A.leboncoin === 'ok', vestiaire: A.vestiaire === 'ok', ebay: A.ebay === 'ok', kops: A.kops === 'ok' ? 'oui' : 'non', comptes: A.comptes };
  const fauxApp = Object.keys(ecran).filter((k) => ecran[k] !== e.app[k]).map((k) => `${k}: attendu ${ecran[k]}, lu ${e.app[k]}`);
  dit(fauxApp.length === 0, `${nom} : les portes de l’app (compta, N°, sites, Kops, places) suivent la même offre`, fauxApp.join(' ; '));
  // Les portes de l'app et les réponses de l'extension disent la même chose, site par site.
  const ecarts = ['leboncoin', 'vestiaire', 'ebay'].filter((s) => (e.ext[s] === 'ok') !== e.app[s]).concat((e.ext.kops === 'ok') !== (e.app.kops === 'oui') ? ['kops'] : []);
  dit(ecarts.length === 0, `${nom} : sites et Kops — l’écran et l’extension ne se contredisent jamais`, ecarts.join(', '));
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
(async () => {
  await new Promise((r) => serveurSmtp.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {
    SUPABASE_URL: SB, SUPABASE_SERVICE_KEY: SERVICE, VRM_OWNER_UID: PROP, STRIPE_SECRET_KEY: CLE_STRIPE, STRIPE_WEBHOOK_SECRET: WHSEC, STRIPE_PRIX_PRO: '',
    RELANCES_SMTP_HOTE: 'smtp.exemple.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'audit', RELANCES_SMTP_MOT_DE_PASSE: 'audit-mdp', RELANCES_EXPEDITEUR: 'bonjour@exemple.test', RELANCES_ESSAI_MODE_TEST: '1',
  });
  console.log(`Arbre jugé : ${RACINE}`);
  try {
    const smtp = await import('file://' + path.join(RACINE, 'api', '_lib', 'smtp.js'));
    const port = serveurSmtp.address().port;
    smtp._banc.connecter = () => new Promise((r, k) => { const s = net.connect({ host: '127.0.0.1', port }, () => r(s)); s.once('error', k); });
    compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
    PR = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    OA = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'offresApp.js'));
    PO = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'plateformeOffre.js'));
    KO = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'kopsOffre.js'));
    NO = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'numerosOffre.js'));
    // Les mentions de l'éditeur, remplies EN MÉMOIRE de valeurs inventées (le fichier n'est pas touché) : sans elles le
    // paiement reste fermé (c'est voulu, audit-mentions-paiement), et le parcours de paiement ne pourrait pas être joué.
    try { await import('file://' + path.join(RACINE, 'public', 'legal', 'editeur.js')); } catch (_) {}
    const E = globalThis.VRM_EDITEUR; if (E) for (const k of Object.keys(E)) E[k] = k === 'email' ? 'editeur@exemple.test' : 'valeur d’essai ' + k;
  } catch (e) { dit(false, 'le vrai code se charge', e.stack); console.log(`\n${ko} rouge(s)`); process.exit(1); }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(1)) {
    console.log('\n── 1 · Nouveau compte : Gratuit, ses compteurs et leurs bornes (heure de Paris)');
    await essaie('1', async () => {
      remise(); const u = vendeur(1, ['70001', '70002']);
      verifier('1a nouveau compte', await etat(u), 'gratuit');
      const x = (await appel('abonnement', u, null, 'GET')).corps;
      dit(x.quotas && x.quotas.republication.plafond === 5 && x.quotas.favori.plafond === 10 && x.quotas.offre.plafond === 2 && x.quotas.republication.periode === 'mois' && x.quotas.favori.periode === 'mois' && x.quotas.offre.periode === 'jour',
        '1b l’app lit les plafonds : 5 republications / mois, 10 favoris / mois, 2 offres / jour', x.quotas);
      // 5 republications, puis la 6e refusée ; la même annonce redemandée ne compte pas deux fois.
      const rs = []; for (let i = 1; i <= 6; i++) rs.push(await geste(u, 'republier', '70001', 'repub:88000' + i));
      dit(rs.slice(0, 5).every((r) => r.code === 200 && r.corps.quota && r.corps.quota.utilise >= 1) && rs[5].code === 429 && rs[5].corps.raison === 'quota', '1c 5 republications passent, la 6e est refusée (429, « quota »)', rs.map((r) => r.code));
      const deux = await geste(u, 'republier', '70001', 'repub:880001');
      dit(deux.code === 200 && deux.corps.quota.utilise === 5, '1d la même annonce (même clé) redemandée ne se compte pas une 2e fois', deux.corps);
      // La borne du MOIS : le 31 déc. à 23 h 59 59 à Paris, encore décembre ; à minuit, janvier.
      aller('2026-12-31T22:59:59Z');
      dit((await geste(u, 'republier', '70001', 'repub:8800099')).code === 429, '1e le 31 déc. à 23 h 59 (Paris) : encore la limite de décembre');
      aller('2026-12-31T23:00:00Z');
      const jan = await geste(u, 'republier', '70001', 'repub:8800100');
      dit(jan.code === 200 && jan.corps.quota.utilise === 1, '1f le 1er janv. à 0 h (Paris) : le compteur repart à 1/5', jan.corps);
      // 10 favoris par mois.
      const fs10 = []; for (let i = 1; i <= 11; i++) fs10.push(await geste(u, 'favori', '70001', 'fav:c' + i + ':880001'));
      dit(fs10.slice(0, 10).every((r) => r.code === 200) && fs10[10].code === 429, '1g 10 messages aux favoris passent, le 11e est refusé', fs10.map((r) => r.code));
      // 2 offres acceptées seules par JOUR ; le refus sous le seuil ne compte pas ; la contre-offre automatique est payante.
      aller('2027-01-05T22:30:00Z');
      const o = [await geste(u, 'offre', '70001', 'accepte:1'), await geste(u, 'offre', '70001', 'accepte:2'), await geste(u, 'offre', '70001', 'accepte:3'), await geste(u, 'offre', '70001', 'refuse:4'), await geste(u, 'offre', '70001', null)];
      dit(o[0].code === 200 && o[1].code === 200 && o[2].code === 429 && o[3].code === 200 && !o[3].corps.quota && o[4].code === 403, '1h 2 offres acceptées / jour, la 3e refusée ; un refus sous le seuil passe sans compter ; une contre-offre auto est refusée (« plan »)', o.map((r) => r.code + ':' + (r.corps.raison || '')));
      aller('2027-01-05T23:00:00Z');   // minuit à Paris
      dit((await geste(u, 'offre', '70001', 'accepte:5')).code === 200, '1i à minuit (Paris), les offres repartent à 0/2');
      // 1 compte Vinted : le 2e compte est refusé (et le dit) ; un bordereau passe toujours (obligation d'envoi).
      const c2 = await geste(u, 'republier', '70002', 'repub:990001');
      dit(c2.code === 403 && c2.corps.raison === 'comptes' && /rien n’est parti/i.test(c2.corps.message), '1j un 2e compte Vinted est refusé, avec la raison et l’offre qui l’ouvre', c2.corps);
      dit((await geste(u, 'bordereau', '70002')).code === 200, '1k un bordereau du 2e compte passe quand même (l’acheteur a payé)');
      dit(courrierDe(u).length === 0 && !B.abo.has(u.id), '1l aucun e-mail, aucune ligne d’abonnement pour un Gratuit', { courrier: courrierDe(u), ligne: B.abo.get(u.id) });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(2)) {
    console.log('\n── 2 · Essai de 3 jours de Tout VRM, sans carte ; à la fin, retour au Gratuit, rien supprimé');
    await essaie('2', async () => {
      remise(); const u = vendeur(2, ['70001', '70002', '70003']);
      B.appData.set(`${u.id}|harvest_70001_orders_sold`, { payload: { orders: [{ id: 1 }] } });   // une donnée à lui, d'avant
      const r = await appel('essai-sans-carte', u, { plan: 'pro' });
      dit(r.code === 200 && r.corps.essaiServeur && r.corps.essaiServeur.plan === 'pro', '2a l’essai commence sans carte (aucun appel à Stripe pour payer)', r.corps);
      dit(!S.sessions.size && !S.subs.size, '2b rien n’est créé chez Stripe (ni session, ni abonnement)');
      const e = await etat(u); verifier('2c pendant l’essai', e, 'pro');
      dit(e.x.essaiServeur && Date.parse(e.x.essaiServeur.fin) - Date.parse(e.x.essaiServeur.debut) === 3 * J, '2d l’app lit la fin de l’essai : 3 jours pile', e.x.essaiServeur);
      for (const c of ['70001', '70003', '70002']) await geste(u, 'republier', c, 'repub:' + c);   // 70001 agit le premier
      avancer(3 * J - 5000);
      verifier('2e 3 jours moins 5 s : encore Tout VRM', await etat(u), 'pro');
      avancer(10000);
      const fin = await etat(u); verifier('2f 3 jours passés : Gratuit', fin, 'gratuit');
      const c3 = await geste(fin.ligne ? u : u, 'republier', '70003', 'repub:x70003');
      dit(c3.code === 403 && c3.corps.raison === 'comptes', '2f2 après l’essai, le Gratuit garde le 1er compte que VRM a vu agir (70001) ; 70003 est refusé, rien supprimé', c3.corps);
      dit(!!fin.x.finAncien, '2g l’app sait que c’est un ANCIEN essai (finAncien : ses données d’avant restent nettes)', fin.x.finAncien);
      dit(B.appData.has(`${u.id}|harvest_70001_orders_sold`) && !B.ecritures.some((w) => /^DELETE/.test(w)), '2h aucune donnée supprimée (aucun DELETE)', B.ecritures.filter((w) => /^DELETE/.test(w)));
      const re = await appel('essai-sans-carte', u, { plan: 'pro' });
      dit(re.code === 409 && re.corps.raison === 'essai-utilise', '2i un 2e essai est refusé (« essai-utilise »)', re.corps);
      const u2 = vendeur(22, ['70001']);   // un autre compte VRM avec le même compte Vinted
      const re2 = await appel('essai-sans-carte', u2, { plan: 'pro' });
      dit(re2.code === 409, '2j un autre compte VRM avec le même compte Vinted n’a pas d’essai non plus', re2.corps);
      const ext = await appel('essai-sans-carte', vendeur(23, ['70099']), { plan: 'extension' });
      dit(ext.code === 400, '2k pas d’essai sur l’Extension (Tout VRM seul)', ext.corps);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(3)) {
    console.log('\n── 3 · Gratuit → Extension au mois (checkout, invoice.paid, subscription.created/updated)');
    await essaie('3', async () => {
      remise(); const u = vendeur(3, ['70001']);
      const ab = await abonner(u, 'extension');
      const cs = S.sessions.get(ab.sid).f;
      dit(cs.client_reference_id === u.id && cs['metadata[owner]'] === u.id && cs['subscription_data[metadata][owner]'] === u.id, '3a la session de paiement porte l’identifiant VRM du vendeur (client_reference_id et metadata.owner)', cs);
      dit(cs['line_items[0][price]'] === PRIX.ext_m.id && !cs['subscription_data[trial_period_days]'], '3b le prix payé est celui de l’Extension au mois (10 €), sans essai Stripe', cs['line_items[0][price]']);
      dit(ab.reponses.every((r) => r.code === 200), '3c les trois événements signés sont acceptés (200)', ab.reponses.map((r) => r.code + JSON.stringify(r.corps)));
      const e = await etat(u); verifier('3d abonné Extension', e, 'extension', { plan: 'extension', statut: 'active' });
      dit(e.ligne.client_stripe === ab.client && e.ligne.abonnement_stripe === ab.sub.id && e.ligne.mode_test === true, '3e la ligne relie CE client et CET abonnement (mode test noté)', e.ligne);
      dit(e.app.ventesFloues === true && OA.apercuDeLEcran(e.x, 'ventes').zoneNette, '3f l’app : VRM en aperçu, les colis à envoyer restent nets (zone de l’Extension)');
      const rec = courrierDe(u);
      dit(rec.length === 1, '3g un seul e-mail : le reçu de la 1re facture', rec);
      const fa = await appel('factures', u, null, 'GET');
      dit(fa.code === 200 && fa.corps.factures.length === 1 && fa.corps.factures[0].id === ab.facture.id, '3h l’app liste SA facture (et elle seule)', fa.corps);
      const upd = await livrer('customer.subscription.updated', S.subs.get(ab.sub.id), { prev: { default_payment_method: null } });
      dit(upd.code === 200 && B.abo.get(u.id).plan === 'extension' && courrierDe(u).length === 1, '3i un subscription.updated sans changement d’offre : rien ne bouge, aucun e-mail de plus');
      const encore = await appel('checkout', u, { plan: 'pro', cgv: true, accesImmediat: true });
      dit(encore.code === 409 && encore.corps.erreur === 'deja', '3j un 2e paiement est refusé (« déjà abonné » : on change d’offre, on ne paie pas deux fois)', encore.corps);
      const rejeu = await livrer('invoice.paid', ab.facture);
      dit(rejeu.code === 200 && courrierDe(u).length === 1, '3k la même facture rejouée : aucun 2e reçu', courrierDe(u));
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(4)) {
    console.log('\n── 4 · Extension → Tout VRM (prorata), puis Tout VRM → Extension : avec 7 comptes Vinted, lesquels restent ?');
    await essaie('4', async () => {
      remise(); const comptes = ['70001', '70002', '70003', '70004', '70005', '70006', '70007'];
      const u = vendeur(4, comptes);
      const ab = await abonner(u, 'extension');
      for (const c of ['70002', '70001']) await geste(u, 'republier', c, 'repub:a' + c);   // sous l'Extension : 70002 puis 70001
      const ch = await appel('changer-plan', u, { plan: 'pro', cgv: true });
      const appelSub = S.appelsSub[S.appelsSub.length - 1];
      dit(ch.code === 200 && ch.corps.plan === 'pro' && appelSub.f['items[0][price]'] === PRIX.pro_m.id && appelSub.f.proration_behavior === 'create_prorations', '4a vers Tout VRM : même abonnement, nouveau prix, prorata demandé à Stripe', { code: ch.code, corps: ch.corps, f: appelSub && appelSub.f });
      // Avant le webhook, l'app et l'extension disent la MÊME chose (la ligne rangée fait foi pour les deux).
      const avantWebhook = await etat(u);
      dit(avantWebhook.plansExt[0] === avantWebhook.app.plan, '4b juste après le changement, avant le webhook : l’app et l’extension ne se contredisent pas', { ext: avantWebhook.plansExt, app: avantWebhook.app.plan });
      const s = S.subs.get(ab.sub.id);
      await livrer('customer.subscription.updated', s, { prev: { items: { data: [{ price: PRIX.ext_m }] } } });
      const prorata = { id: nid('in'), object: 'invoice', customer: ab.client, status: 'paid', currency: 'eur', amount_paid: 645, attempt_count: 1, billing_reason: 'subscription_update', subscription: s.id, status_transitions: { paid_at: secondes() }, lines: { data: [{ price: PRIX.pro_m, metadata: {} }] } };
      S.factures.push(prorata); await livrer('invoice.paid', prorata);
      verifier('4c Tout VRM', await etat(u), 'pro', { plan: 'pro', statut: 'active' });
      // Sous Tout VRM, les 5 autres comptes agissent, dans CET ordre.
      for (const c of ['70003', '70007', '70005', '70004', '70006']) { const g = await geste(u, 'republier', c, 'repub:p' + c); if (g.code !== 200) dit(false, '4d Tout VRM : chaque compte agit', g.corps); }
      const fa = await appel('factures', u, null, 'GET');
      dit(fa.corps.factures.length === 2, '4e deux factures : la 1re et celle du prorata', fa.corps.factures.map((f) => f.id));
      // La baisse : Tout VRM → Extension.
      const bas = await appel('changer-plan', u, { plan: 'extension', cgv: true });
      await livrer('customer.subscription.updated', S.subs.get(ab.sub.id), { prev: { items: { data: [{ price: PRIX.pro_m }] } } });
      const e = await etat(u); verifier('4f revenu à l’Extension', e, 'extension', { plan: 'extension' });
      dit(bas.code === 200, '4g la baisse passe (200)', bas.corps);
      // LA RÈGLE : les 5 premiers comptes que VRM a vus agir gardent leur place — 70002, 70001 (sous l'Extension), puis
      // 70003, 70007, 70005 (sous Tout VRM). 70004 et 70006 n'en ont plus. Ce n'est PAS le premier qui agit après la baisse :
      // on fait agir d'abord ceux qui n'ont plus de place.
      const attendus = ['70002', '70001', '70003', '70007', '70005'];
      const ordre = ['70006', '70004', '70005', '70007', '70003', '70001', '70002'];
      const verdict = {};
      for (const c of ordre) { const g = await geste(u, 'republier', c, 'repub:b' + c); verdict[c] = g.code === 200 ? 'ok' : (g.corps && g.corps.raison); if (g.code !== 200) verdict[c + '_msg'] = g.corps && g.corps.message; }
      const actifs = comptes.filter((c) => verdict[c] === 'ok');
      dit(JSON.stringify(actifs.slice().sort()) === JSON.stringify(attendus.slice().sort()), '4h 7 comptes, Extension : les 5 premiers que VRM a vus agir restent actifs, quel que soit l’ordre après la baisse', { attendus, actifs, verdict });
      dit(/premiers/.test(String(verdict['70006_msg'] || '')) && /rien n’est supprimé|rien n'est supprimé/.test(String(verdict['70006_msg'] || '')), '4i le refus le DIT : quels comptes gardent leur place, et que rien n’est supprimé', verdict['70006_msg']);
      // Rejouée dans l'autre ordre (un autre appareil), la même réponse.
      const verdict2 = {}; for (const c of ordre.slice().reverse()) { const g = await geste(u, 'favori', c, 'fav:z:' + c); verdict2[c] = g.code === 200 ? 'ok' : 'non'; }
      dit(comptes.every((c) => (verdict[c] === 'ok') === (verdict2[c] === 'ok')), '4j dans l’autre ordre, exactement les mêmes 5 comptes (déterministe)', { verdict, verdict2 });
      const x = e.x;
      dit(x.comptesVinted && x.comptesVinted.plafond === 5 && Array.isArray(x.comptesVinted.actifs) && JSON.stringify(x.comptesVinted.actifs.slice().sort()) === JSON.stringify(attendus.slice().sort()), '4k l’app reçoit la liste des 5 comptes actifs (pour les nommer)', x.comptesVinted);
      dit(!B.ecritures.some((w) => /^DELETE/.test(w)), '4l rien n’est supprimé (aucun DELETE)');
      const haut = await appel('changer-plan', u, { plan: 'pro', cgv: true });
      await livrer('customer.subscription.updated', S.subs.get(ab.sub.id), { prev: { items: { data: [{ price: PRIX.ext_m }] } } });
      dit(haut.code === 200 && (await geste(u, 'republier', '70006', 'repub:c70006')).code === 200, '4m remonté à Tout VRM : les 7 comptes agissent de nouveau');
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(5)) {
    console.log('\n── 5 · Du mois à l’année');
    await essaie('5', async () => {
      remise(); const u = vendeur(5, ['70001']);
      const ab = await abonner(u, 'pro');
      const p = await appel('portail', u, { flux: 'formule' }, 'POST', { flux: 'formule' });
      const fl = S.portail[S.portail.length - 1] || {};
      dit(p.code === 200 && fl['flow_data[type]'] === 'subscription_update' && fl.customer === ab.client, '5a le portail s’ouvre sur le changement de formule de SON abonnement', fl);
      // Sur le portail, il choisit l'année : Stripe change le prix et envoie l'événement.
      const s = S.subs.get(ab.sub.id); const avantFin = s.items.data[0].current_period_end;
      s.items.data[0].price = PRIX.pro_y; s.items.data[0].current_period_end = secondes() + 365 * 86400;
      await livrer('customer.subscription.updated', s, { prev: { items: { data: [{ price: PRIX.pro_m }] } } });
      const e = await etat(u); verifier('5b Tout VRM à l’année', e, 'pro', { plan: 'pro' });
      dit(e.x.prixAbonnement && e.x.prixAbonnement.intervalle === 'year' && e.x.prixAbonnement.montant === 200, '5c l’app dit « 200,00 € / an »', e.x.prixAbonnement);
      dit(Date.parse(e.ligne.fin_periode) > avantFin * 1000 + 300 * J, '5d la fin de période rangée est dans un an', e.ligne.fin_periode);
      // Une Extension à l'année qui passe à Tout VRM reste à l'année.
      const u2 = vendeur(55, ['70002']);
      const ab2 = await abonner(u2, 'extension', 'annuel');
      verifier('5e Extension à l’année', await etat(u2), 'extension', { plan: 'extension' });
      const ch = await appel('changer-plan', u2, { plan: 'pro', cgv: true });
      const f = S.appelsSub[S.appelsSub.length - 1].f;
      dit(ch.code === 200 && f['items[0][price]'] === PRIX.pro_y.id, '5f Extension à l’année → Tout VRM : le prix ANNUEL de Tout VRM (jamais basculé au mois)', f);
      await livrer('customer.subscription.updated', S.subs.get(ab2.sub.id), { prev: { items: { data: [{ price: PRIX.ext_y }] } } });
      verifier('5g Tout VRM à l’année', await etat(u2), 'pro', { plan: 'pro' });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(6)) {
    console.log('\n── 6 · Le paiement échoue : past_due garde l’offre pendant que Stripe réessaie (14 jours, la règle de la base), puis unpaid / canceled → Gratuit');
    await essaie('6', async () => {
      remise(); const u = vendeur(6, ['70001']);
      const ab = await abonner(u, 'pro');
      const s = S.subs.get(ab.sub.id);
      const echec = { id: nid('in'), object: 'invoice', customer: ab.client, status: 'open', currency: 'eur', amount_due: 2000, amount_paid: 0, attempt_count: 1, billing_reason: 'subscription_cycle', subscription: s.id, parent: { subscription_details: { subscription: s.id, metadata: s.metadata } } };
      const r1 = await livrer('invoice.payment_failed', echec);
      s.status = 'past_due'; await livrer('customer.subscription.updated', s, { prev: { status: 'active' } });
      dit(r1.code === 200 && courrierDe(u).length === 2, '6a l’e-mail « le paiement a échoué » part une fois (après le reçu)', courrierDe(u).map((c) => c.sujet));
      verifier('6b impayé, jour 0 : Tout VRM gardé', await etat(u), 'pro', { statut: 'past_due' });
      dit(!!B.abo.get(u.id).impaye_depuis, '6c la date du 1er échec est rangée (impaye_depuis)');
      const r2 = await livrer('invoice.payment_failed', { ...echec, attempt_count: 2 });
      dit(r2.code === 200 && courrierDe(u).length === 2, '6d le 2e essai raté de Stripe ne renvoie pas d’e-mail du jour J');
      avancer(13 * J);
      verifier('6e impayé, jour 13 : Tout VRM gardé (Stripe réessaie)', await etat(u), 'pro');
      avancer(2 * J);
      const j15 = await etat(u);
      verifier('6f impayé depuis plus de 14 jours : la base coupe, l’extension aussi (Gratuit des deux côtés)', j15, 'gratuit');
      s.status = 'unpaid'; await livrer('customer.subscription.updated', s, { prev: { status: 'past_due' } });
      verifier('6g unpaid : Gratuit', await etat(u), 'gratuit', { statut: 'unpaid' });
      s.status = 'canceled'; s.cancellation_details = { reason: 'payment_failed' };
      await livrer('customer.subscription.deleted', s);
      const fin = await etat(u); verifier('6h canceled (impayé) : Gratuit', fin, 'gratuit', { statut: 'canceled' });
      dit(!!fin.x.finAncien && courrierDe(u).length === 3, '6i l’app sait que c’est un ancien abonné ; l’e-mail « accès en aperçu » part', { finAncien: fin.x.finAncien, courrier: courrierDe(u).map((c) => c.sujet) });
      // Un autre : la carte est réglée pendant l'impayé ⇒ « c'est réglé », l'offre revient.
      const u2 = vendeur(66, ['70002']); const ab2 = await abonner(u2, 'extension'); const s2 = S.subs.get(ab2.sub.id);
      await livrer('invoice.payment_failed', { ...echec, id: nid('in'), customer: ab2.client, subscription: s2.id, parent: { subscription_details: { subscription: s2.id, metadata: s2.metadata } } });
      s2.status = 'past_due'; await livrer('customer.subscription.updated', s2, { prev: { status: 'active' } });
      const regle = { id: nid('in'), object: 'invoice', customer: ab2.client, status: 'paid', currency: 'eur', amount_paid: 1000, attempt_count: 3, billing_reason: 'subscription_cycle', subscription: s2.id, status_transitions: { paid_at: secondes() }, lines: { data: [{ price: PRIX.ext_m, metadata: {} }] } };
      S.factures.push(regle); await livrer('invoice.paid', regle);
      s2.status = 'active'; await livrer('customer.subscription.updated', s2, { prev: { status: 'past_due' } });
      const e2 = await etat(u2); verifier('6j réglé après un échec : Extension de retour', e2, 'extension', { statut: 'active' });
      dit(e2.ligne.impaye_depuis == null && courrierDe(u2).length === 3, '6k la date d’impayé est effacée ; e-mails : reçu, échec, « c’est réglé »', { imp: e2.ligne.impaye_depuis, c: courrierDe(u2).map((c) => c.sujet) });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(7)) {
    console.log('\n── 7 · Résilier en fin de période : l’offre reste jusqu’à la date, puis Gratuit');
    await essaie('7', async () => {
      remise(); const u = vendeur(7, ['70001']);
      const ab = await abonner(u, 'pro');
      const r = await appel('resilier', u, {});
      const s = S.subs.get(ab.sub.id);
      dit(r.code === 200 && r.corps.annuleFinPeriode === true && s.cancel_at_period_end === true, '7a « Résilier » : Stripe arrête à la fin de la période (rien n’est coupé tout de suite)', r.corps);
      await livrer('customer.subscription.updated', s, { prev: { cancel_at_period_end: false } });
      const e = await etat(u); verifier('7b résilié, période en cours : Tout VRM gardé', e, 'pro', { statut: 'active' });
      dit(e.x.annuleFinPeriode === true && e.x.finPeriode === new Date(s.items.data[0].current_period_end * 1000).toISOString(), '7c l’app dit la date de fin', { a: e.x.annuleFinPeriode, f: e.x.finPeriode });
      dit(courrierDe(u).length === 2, '7d l’e-mail de confirmation de résiliation part une fois', courrierDe(u).map((c) => c.sujet));
      await livrer('customer.subscription.updated', s, { prev: { cancel_at_period_end: false } });
      dit(courrierDe(u).length === 2, '7e rejouée, la confirmation ne repart pas');
      HORLOGE = s.items.data[0].current_period_end * 1000 - 60000;
      verifier('7f une minute avant la fin : encore Tout VRM', await etat(u), 'pro');
      HORLOGE = s.items.data[0].current_period_end * 1000 + 1000;
      s.status = 'canceled'; await livrer('customer.subscription.deleted', s);
      const fin = await etat(u); verifier('7g la période finie : Gratuit', fin, 'gratuit', { statut: 'canceled' });
      dit(fin.x.finAncien === new Date(s.items.data[0].current_period_end * 1000).toISOString(), '7h ce qui date d’avant la fin reste net (finAncien = la fin payée)', fin.x.finAncien);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(8)) {
    console.log('\n── 8 · Remboursement et litige');
    await essaie('8', async () => {
      remise(); const u = vendeur(8, ['70001']);
      const ab = await abonner(u, 'pro');
      const avant = JSON.stringify(B.abo.get(u.id)); B.ecritures.length = 0;
      const ch = { id: 'ch_audit', object: 'charge', customer: ab.client, invoice: ab.facture.id, amount: 2000, amount_refunded: 2000, refunded: true, currency: 'eur' };
      const r1 = await livrer('charge.refunded', ch);
      const r2 = await livrer('charge.dispute.created', { id: 'dp_audit', object: 'dispute', charge: 'ch_audit', amount: 2000, currency: 'eur', reason: 'fraudulent' });
      dit(r1.code === 200 && r2.code === 200, '8a remboursement et litige acquittés (200)', [r1.corps, r2.corps]);
      dit(JSON.stringify(B.abo.get(u.id)) === avant && !B.ecritures.some((w) => /abonnements/.test(w)), '8b la ligne d’abonnement n’est pas touchée (le statut ne vient que de Stripe)', B.ecritures);
      verifier('8c après remboursement et litige : l’offre suit l’abonnement Stripe (encore actif)', await etat(u), 'pro');
      dit(!B.ecritures.some((w) => /^DELETE/.test(w)), '8d rien n’est supprimé');
      // Si Julien annule l'abonnement chez Stripe (remboursement complet), l'événement arrive et le Gratuit suit.
      const s = S.subs.get(ab.sub.id); s.status = 'canceled'; await livrer('customer.subscription.deleted', s);
      verifier('8e abonnement annulé chez Stripe après le remboursement : Gratuit', await etat(u), 'gratuit');
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(9)) {
    console.log('\n── 9 · Désordre, doublons, rejeux : idempotent, l’état le plus récent gagne');
    await essaie('9', async () => {
      remise(); const u = vendeur(9, ['70001']);
      const ab = await abonner(u, 'extension');
      const s = S.subs.get(ab.sub.id);
      // Deux changements ; Stripe livre le PLUS RÉCENT d'abord.
      s.items.data[0].price = PRIX.pro_m; const evPro = evenement('customer.subscription.updated', s, { prev: { items: { data: [{ price: PRIX.ext_m }] } } });
      const vieux = JSON.parse(evPro); vieux.created -= 1; vieux.data.object.items.data[0].price = PRIX.ext_m; vieux.id = 'evt_vieux';
      const evVieux = JSON.stringify(vieux);
      await livrerBrut(evPro, signer(evPro)); await livrerBrut(evVieux, signer(evVieux));
      dit(B.abo.get(u.id).plan === 'pro', '9a l’événement plus ancien, livré après, n’écrase pas le plus récent', B.abo.get(u.id));
      const avant = courrier.length;
      const d1 = await livrerBrut(evPro, signer(evPro));
      dit(d1.code === 200 && B.abo.get(u.id).plan === 'pro' && courrier.length === avant, '9b le même événement livré deux fois : 200, rien ne change, aucun e-mail de plus');
      // Le même instant (Stripe date à la seconde) : `created` puis `updated` dans la même seconde, livrés à l'envers.
      const u2 = vendeur(99, ['70002']);
      const r = await appel('checkout', u2, { plan: 'extension', cgv: true, accesImmediat: true });
      const p = payerSession(/\/pay\/(cs_\d+)/.exec(r.corps.url)[1], { statut: 'incomplete' });
      const t = secondes() + 5;
      const cree = evenement('customer.subscription.created', p.sub, { created: t });   // la photo « incomplete »
      p.sub.status = 'active';                                                          // Stripe a encaissé, même seconde
      const maj = evenement('customer.subscription.updated', p.sub, { created: t, prev: { status: 'incomplete' } });
      HORLOGE = t * 1000 + 500;
      await livrerBrut(maj, signer(maj)); await livrerBrut(cree, signer(cree));
      const e2 = await etat(u2);
      dit(e2.ligne && e2.ligne.statut === 'active' && e2.app.plan === 'extension', '9c même seconde, livrés à l’envers : la ligne dit l’état VRAI de Stripe (« active »), pas la photo « incomplete »', e2.ligne);
      // Un rejeu d'un vieux message capturé (signature de plus de 5 minutes) : refusé.
      avancer(10 * 60000);
      const r9 = await livrerBrut(evPro, signer(evPro, WHSEC, secondes() - 600));
      dit(r9.code === 400, '9d un message signé il y a 10 minutes est refusé (rejeu)', r9.corps);
      // invoice.paid avant que la ligne existe (Stripe ne garantit aucun ordre) : rien n'est perdu.
      const u3 = vendeur(98, ['70003']);
      const r3 = await appel('checkout', u3, { plan: 'pro', cgv: true, accesImmediat: true });
      const p3 = payerSession(/\/pay\/(cs_\d+)/.exec(r3.corps.url)[1]);
      const f1 = await livrer('invoice.paid', p3.facture);
      await livrer('checkout.session.completed', p3.session); await livrer('customer.subscription.created', p3.sub);
      dit(f1.code === 200 && courrierDe(u3).length === 1 && B.abo.get(u3.id).plan === 'pro', '9e la facture arrivée avant l’abonnement : reçu envoyé, plan rangé ensuite', { f1: f1.corps, c: courrierDe(u3).length, l: B.abo.get(u3.id) });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(10)) {
    console.log('\n── 10 · Webhook à la mauvaise signature : refusé, rien d’écrit');
    await essaie('10', async () => {
      remise(); const u = vendeur(10, ['70001']);
      const faux = { id: 'sub_faux', object: 'subscription', status: 'active', customer: 'cus_faux', metadata: { owner: u.id, cgv_version: '2026-12-21' }, items: { data: [{ id: 'si_f', quantity: 1, price: PRIX.pro_m, current_period_end: secondes() + 30 * 86400 }] } };
      const c = evenement('customer.subscription.created', faux);
      const essais = [
        ['autre secret', signer(c, 'whsec_' + crypto.randomBytes(24).toString('hex'))],
        ['corps modifié après signature', null],
        ['sans en-tête', ''],
        ['signature v0 seulement', `t=${secondes()},v0=${crypto.createHmac('sha256', WHSEC).update(`${secondes()}.${c}`).digest('hex')}`],
        ['horodatage dans 10 min', signer(c, WHSEC, secondes() + 600)],
      ];
      for (const [nom, sig] of essais) {
        const corps = sig === null ? c.replace('"active"', '"trialing"') : c;
        const r = await livrerBrut(corps, sig === null ? signer(c) : sig);
        dit(r.code === 400, `10 ${nom} : 400`, r.corps);
      }
      dit(B.ecritures.length === 0 && !B.abo.has(u.id) && courrier.length === 0, '10 aucune écriture, aucun e-mail', B.ecritures);
      verifier('10 le vendeur reste Gratuit', await etat(u), 'gratuit');
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(11)) {
    console.log('\n── 11 · Un client Stripe n’ouvre JAMAIS un autre compte VRM (le lien : l’identifiant VRM posé par nous, jamais l’e-mail)');
    await essaie('11', async () => {
      remise(); const A = vendeur(111, ['70001']), Bv = vendeur(112, ['70002']);
      const ab = await abonner(A, 'pro');
      // (a) Un abonnement sans owner, d'un client inconnu, dont l'e-mail est celui de B.
      S.clients.set('cus_inconnu', { id: 'cus_inconnu', email: Bv.email });
      const sansOwner = { id: 'sub_sans', object: 'subscription', status: 'active', customer: 'cus_inconnu', metadata: {}, items: { data: [{ id: 'si_s', quantity: 1, price: PRIX.pro_m, current_period_end: secondes() + 30 * 86400 }] } };
      S.subs.set('sub_sans', sansOwner);
      const ra = await livrer('customer.subscription.created', sansOwner);
      const rb = await livrer('checkout.session.completed', { id: 'cs_x', object: 'checkout.session', mode: 'subscription', subscription: 'sub_sans', customer: 'cus_inconnu', customer_details: { email: Bv.email }, customer_email: Bv.email });
      dit(ra.code === 200 && rb.code === 200 && !B.abo.has(Bv.id), '11a même e-mail que B, sans identifiant VRM : B n’est PAS débloqué', { ra: ra.corps, rb: rb.corps, B: B.abo.get(Bv.id) });
      // (b) Un abonnement du client de A qui porterait l'identifiant de B (métadonnée mal posée) : ni B ouvert, ni A écrasé.
      const ligneA = JSON.stringify(B.abo.get(A.id));
      const croise = { id: 'sub_croise', object: 'subscription', status: 'active', customer: ab.client, metadata: { owner: Bv.id, cgv_version: '2026-12-21' }, items: { data: [{ id: 'si_c', quantity: 1, price: PRIX.pro_m, current_period_end: secondes() + 30 * 86400 }] } };
      S.subs.set('sub_croise', croise);
      const rc = await livrer('customer.subscription.created', croise);
      dit(rc.code === 200 && !B.abo.has(Bv.id), '11b le client Stripe de A avec l’identifiant de B : B n’est PAS débloqué', { rc: rc.corps, B: B.abo.get(Bv.id) });
      dit(JSON.stringify(B.abo.get(A.id)) === ligneA, '11c la ligne de A n’est pas touchée');
      verifier('11d B reste Gratuit', await etat(Bv), 'gratuit');
      verifier('11e A reste Tout VRM', await etat(A), 'pro');
      // (c) Les factures et le portail : chacun les siens.
      const fB = await appel('factures', Bv, null, 'GET'), pB = await appel('portail', Bv, {});
      dit(fB.code === 200 && fB.corps.factures.length === 0 && pB.code === 404, '11f B ne voit aucune facture de A et n’ouvre aucun portail', { f: fB.corps, p: pB.code });
      // (d) Un champ inventé par le navigateur (« plan: pro ») ne change rien.
      const r = await appel('permis', Bv, { sorte: 'republier', site: 'leboncoin', compte: '70002', plan: 'pro', owner: A.id, verifier: true });
      dit(r.code === 403 && r.corps.plan === 'gratuit', '11g « plan: pro » ou l’owner de A dans la demande : ignorés (le serveur lit SA ligne)', r.corps);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (veut(12)) {
    console.log('\n── 12 · Abonnement PAS obligatoire (la production aujourd’hui) : personne n’est bloqué');
    await essaie('12', async () => {
      remise(); B.reglages.abonnement_obligatoire = '0';
      const g = vendeur(121, ['70001', '70002']);
      verifier('12a sans abonnement', await etat(g), 'libre');
      const rs = []; for (let i = 0; i < 8; i++) rs.push((await geste(g, 'republier', '70002', 'repub:' + i)).code);
      dit(rs.every((c) => c === 200), '12b aucun quota : 8 republications, 2e compte compris', rs);
      const ext = vendeur(122, ['70003']); await abonner(ext, 'extension');
      verifier('12c un abonné Extension avant l’ouverture : rien de moins qu’un compte sans abonnement', await etat(ext), 'libre', { plan: 'extension' });
      const ancien = vendeur(123, ['70004']);
      B.abo.set(ancien.id, { owner: ancien.id, statut: 'canceled', plan: 'pro', client_stripe: 'cus_anc', abonnement_stripe: 'sub_anc', fin_periode: new Date(HORLOGE - 5 * J).toISOString(), evenement_ts: 1, maj: null });
      verifier('12d un ancien abonné', await etat(ancien), 'libre');
      const imp = vendeur(124, ['70005']);
      B.abo.set(imp.id, { owner: imp.id, statut: 'past_due', plan: 'extension', client_stripe: 'cus_imp', abonnement_stripe: 'sub_imp', impaye_depuis: new Date(HORLOGE - 40 * J).toISOString(), evenement_ts: 1, maj: null });
      verifier('12e un impayé ancien', await etat(imp), 'libre');
      const es = vendeur(125, ['70006']); const re = await appel('essai-sans-carte', es, { plan: 'pro' });
      verifier('12f un essai en cours', await etat(es), 'pro');
      dit(re.code === 200, '12g l’essai sans carte reste possible');
    });
  }

  dit(horsReseau.length === 0, 'aucun appel réseau hors du faux Stripe et de la fausse base', horsReseau.slice(0, 5));
  serveurSmtp.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (ko) console.log('Rouges :\n  - ' + rouges.join('\n  - '));
  process.exit(ko ? 1 : 0);
})();
