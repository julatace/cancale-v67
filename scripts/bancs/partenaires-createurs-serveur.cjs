#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  BANC — LES CRÉATEURS PARTENAIRES, CÔTÉ SERVEUR, EXÉCUTÉ (22 déc.)
//  node scripts/bancs/partenaires-createurs-serveur.cjs            (le banc)
//  node scripts/bancs/partenaires-createurs-serveur.cjs --prouve   (chaque règle du serveur réaffaiblie ⇒ ROUGE)
//
//  Exécute le VRAI api/compte.js (mode=partenaires, mode=partenaire, le webhook Stripe signé, le paiement), le VRAI
//  `planServeur` (api/_lib/offres-serveur.js) et le VRAI passage du matin (`passagePartenaires`,
//  api/_lib/partenaires-connect.js) sur un faux PostgREST en mémoire et un faux Stripe local. Aucune clé, aucune
//  donnée réelle (dépôt PUBLIC). Ce qu'il juge :
//    K1 Julien crée un créateur EN UN GESTE (code tiré du nom, lien, lien privé, échéance = création + 1 mois) et un
//       code INTERNE (aucun accès gratuit) ;
//    K2 la page du créateur : son suivi (0 abonné), « il te faut 1 abonné payant avant le … », aucun identifiant ;
//    K3 l'accès gratuit : ouvert sur SA session avec la version des conditions ; tout VRM (`planServeur` = pro) ;
//       un autre compte refusé ; mauvaise version refusée ;
//    K4 pas soi-même : son propre compte, son e-mail ⇒ refusés au rattachement ; la même carte ⇒ commission annulée
//       « soi-même » au paiement ;
//    K5 la commission : 20 % du payé, taux et frais Stripe rangés ; −10 % le 1er mois au paiement d'un abonné venu
//       par son code (une remise) ;
//    K6 le premier mois : préavis J-7 une fois, fermeture + pause à l'échéance sans payant, accès retiré ;
//       un payant avant l'échéance garde l'accès ; Julien rouvre en un geste ;
//    K7 le versement : interrupteur ÉTEINT ⇒ aucun transfert ; sans compte Express ⇒ aucun ; compte pas prêt ⇒ aucun ;
//       prêt ⇒ UN transfert, clé d'idempotence, « Versé » noté ; rejoué ⇒ rien de plus ; refus ⇒ dit, jamais retenté
//       seul ; Julien règle ⇒ repart avec une AUTRE clé ; réponse perdue ⇒ « à vérifier », retrouvée par sa clé ;
//       Connect pas activé ⇒ « pas encore ouvert », rien d'écrit ;
//    K8 l'Administration : la rentabilité et les sources ; un autre compte ⇒ 403.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (23 déc., train app 6) la garde réseau, chargée par le banc lui-même (audit-garde-bancs G1)
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce banc juge la caisse OUVERTE (fermée : audit-interrupteur-paiements)
const PX = require('./_prix-offres.cjs');
const path = require('path'), fs = require('fs'), crypto = require('crypto'), os = require('os');
const { spawnSync } = require('child_process');
const { fauxPostgrest } = require('./_faux-postgrest.cjs');
const RACINE_DEPOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const RACINE = process.env.BANC_RACINE || RACINE_DEPOT;

// [fichier, ancre, remplacement]
const MUTATIONS = {
  'acces-sans-conditions': ['api/_lib/partenaires.js', "  if (version !== CONDITIONS_VERSION) return { http: 400, corps: { ok: false, raison: 'conditions' } };\n", ''],
  'acces-autre-compte': [['api/_lib/partenaires.js', "  if (p.acces_compte && String(p.acces_compte) !== String(u.id)) return { http: 409, corps: { ok: false, raison: 'autre-compte' } };\n", ''], ['api/_lib/partenaires.js', "`partenaires?id=eq.${enc(p.id)}&or=(acces_compte.is.null,acces_compte.eq.${enc(u.id)})`", "`partenaires?id=eq.${enc(p.id)}`"]],
  'plan-sans-createur': ['api/_lib/offres-serveur.js', '  const plan = createur === true ? (illimiteOuvertAuxClients() ? PLAN_ILLIMITE : PLAN_PRO) : planBase;', '  const plan = planBase;'],
  'acces-sans-echeance': ['api/_lib/partenaires.js', '  if (Date.parse(p.acces_echeance) > maintenant) return true;', '  return true;'],
  'rattache-soi-meme': [['api/_lib/partenaires.js', '  if (p.acces_compte && String(p.acces_compte) === String(u.id)) return soiMeme;\n', ''], ['api/_lib/partenaires.js', '    if (e && emailCanon(e) === moi) return soiMeme;', '    if (false) return soiMeme;']],
  'paiement-soi-meme': ['api/_lib/partenaires.js', "    if (sm) { d.creer = { ...d.creer, annulee_le: new Date(maintenant).toISOString(), annulee_raison: 'soi-meme' }; }\n", ''],
  'frais-oublies': ['api/_lib/partenaires.js', '  const ligne = { ...d.creer, frais_centimes: await fraisStripe(p) };', '  const ligne = { ...d.creer, frais_centimes: null };'],
  'remise-code-oubliee': ['api/compte.js', "    if (remiseCode) candidats.push(", '    if (false) candidats.push('],
  'jamais-ferme': ['api/_lib/partenaires-connect.js', "    if (d.fermer) {", '    if (false) {'],
  'ferme-sans-pause': ['api/_lib/partenaires-connect.js', "{ acces_ferme_le: at, acces_raison: 'premier-mois', pause_le: p.pause_le || at }", "{ acces_ferme_le: at, acces_raison: 'premier-mois' }"],
  'prevenu-pas-note': ['api/_lib/partenaires-connect.js', "      if (parti) { await ecrire('PATCH',", "      if (false) { await ecrire('PATCH',"],
  'interrupteur-ignore': [['api/_lib/partenaires-connect.js', '    if (!reg.versementAuto) continue;\n', ''], ['api/_lib/partenaires-suivi.js', "  if (allume !== true) return { rien: 'eteint' };\n", '']],
  'sans-idempotence': ['api/_lib/partenaires-connect.js', "metadata: { vrm_cle: verser.cle } }, verser.cle);", "metadata: { vrm_cle: verser.cle } });"],
  'verse-pas-note': ['api/_lib/partenaires-connect.js', "  const note = await noter(issue.transfert);", '  const note = true;'],
  'suspens-oublie': ['api/_lib/partenaires-connect.js', "  if (issue.etat !== 'envoye') { await maj({ etat: issue.etat, erreur: issue.erreur }); return { fait: false, raison: issue.etat }; }", "  if (issue.etat !== 'envoye') { await ecrire('DELETE', `${table}?cle=eq.${enc(verser.cle)}`); return { fait: false, raison: issue.etat }; }"],
  'regle-sans-chercher': ['api/_lib/partenaires-connect.js', "      trouve = s.data.data[0] && /^tr_/.test(String(s.data.data[0].id || '')) ? s.data.data[0].id : null;", '      trouve = null;'],
  'connect-ecrit-sans-stripe': ['api/_lib/partenaires-connect.js', "      return { http: 409, corps: { ok: false, raison: 'connect-inactif', message: \"Les versements automatiques ne sont pas encore ouverts : rien n'a été créé.\" } };", "      acct = 'acct_invente'; await ranger(acct);"],
};

if (args.includes('--prouve')) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-createurs-'));
  let rouges = 0;
  try {
    for (const d of ['api', 'src', 'public/legal']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(base, d), { recursive: true, filter: (s) => !/node_modules|\.png$|\.jpe?g$|\.woff2?$|\.mp4$/.test(s) });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(base, 'package.json'));
    fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(base, 'node_modules'), 'dir');
    const lancer = () => spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, BANC_RACINE: base }, maxBuffer: 64 << 20 });
    const t = lancer();
    const tr = (t.stdout.match(/^❌ /gm) || []).length;
    console.log(`${t.status === 0 && !tr ? '✅' : '❌'} témoin : la copie non mutée est verte (${tr} rouge(s))`);
    if (t.status !== 0 || tr) { console.log(t.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 4).join('\n') + (t.stderr || '').slice(0, 400)); process.exit(1); }
    for (const [nom, def] of Object.entries(MUTATIONS)) {
      // Une mutation : [fichier, ancre, remplacement], ou plusieurs (une règle gardée deux fois se retire en entier).
      const parts = Array.isArray(def[0]) ? def : [def];
      const origines = new Map();
      let introuvable = '';
      for (const [f, a, b] of parts) {
        const cible = path.join(base, f);
        if (!origines.has(cible)) origines.set(cible, fs.readFileSync(cible, 'utf8'));
        const cur = fs.readFileSync(cible, 'utf8');
        const n = cur.split(a).length - 1;
        if (n !== 1) { introuvable = `${f} (${n})`; break; }
        fs.writeFileSync(cible, cur.split(a).join(b));
      }
      if (introuvable) { for (const [c, o] of origines) fs.writeFileSync(c, o); console.log(`❌ mutation « ${nom} » → ancre introuvable ${introuvable}`); continue; }
      const r = lancer();
      for (const [c, o] of origines) fs.writeFileSync(c, o);
      const k = (r.stdout.match(/^❌ /gm) || []).length;
      const bon = r.status !== 0 && k > 0;
      if (bon) rouges++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? k + ' rouge(s)' : 'RESTE VERTE'}`);
      if (bon) console.log('      ' + (r.stdout.split('\n').find((x) => x.startsWith('❌ ')) || '').slice(0, 170));
    }
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).slice(0, 220) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };

const J = 86400000, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const uid = (i) => `77777777-0000-4000-8000-${String(i).padStart(12, '0')}`;
const JULIEN = 'aaaaaaaa-1111-4111-8111-000000000001';
const NINA_VRM = 'aaaaaaaa-1111-4111-8111-000000000003', ZED_VRM = 'aaaaaaaa-1111-4111-8111-000000000004', AUTRE = 'aaaaaaaa-1111-4111-8111-000000000005';
const COMPTES = {
  [JULIEN]: { email: 'proprio@exemple.test', created_at: iso(NOW - 400 * J) },
  [NINA_VRM]: { email: 'nina.createur@gmail.com', created_at: iso(NOW - 3 * J) },
  [ZED_VRM]: { email: 'zed@exemple.test', created_at: iso(NOW - 3 * J) },
  [AUTRE]: { email: 'autre@exemple.test', created_at: iso(NOW - 3 * J) },
};
const jetonDe = (id) => 'jt.x.' + id;
const nouveauCompte = (i, o = {}) => { const id = uid(i); COMPTES[id] = { email: o.email || `client${i}@exemple.test`, created_at: iso(NOW - 2 * J) }; return id; };
const tokens = () => Object.fromEntries(Object.entries(COMPTES).map(([id, c]) => [jetonDe(id), { id, ...c }]));
const SUSPENS = ['prepare', 'refuse', 'a-verifier'];
const SCH = {
  abonnements: { uniques: [['owner']], colonnes: ['owner', 'statut', 'client_stripe', 'abonnement_stripe', 'plan', 'fin_periode', 'annule_fin_periode'] },
  vrm_reglages: { uniques: [['cle']] }, essais_sans_carte: { uniques: [['owner']] },
  parrainages: { uniques: [['filleul']] }, parrainage_codes: { uniques: [['owner'], ['code']] },
  vinted_accounts: {}, essais_gratuits: { uniques: [['cle']] }, app_data: { uniques: [['owner', 'id']] },
  partenaires: { uniques: [['id'], ['code'], ['jeton_empreinte'], { cols: ['acces_compte'], si: (l) => !!l.acces_compte }], defauts: { id: () => crypto.randomUUID(), pause_le: null, coupon: null, compte: null, contact: null, type: 'createur', acces_compte: null, acces_echeance: null, acces_ferme_le: null, acces_raison: null, prevenu_j7_le: null, prevenu_j0_le: null, conditions_version: null, conditions_le: null, connect_compte: null, connect_pret: false } },
  partenaire_filleuls: { uniques: [['filleul']] },
  partenaire_commissions: { uniques: [['facture'], { cols: ['filleul', 'mois'], si: (l) => !l.annulee_le }],
    verifier: (l) => (!(l.montant_centimes >= 0 && l.montant_centimes <= 10000000) ? 'montant' : (l.taux_pourcent != null && l.montant_centimes !== Math.floor(l.facture_centimes * l.taux_pourcent / 100)) ? 'taux' : (!!l.annulee_le) !== (!!l.annulee_raison) ? 'annulee' : '') },
  partenaire_annulations: { uniques: [['cle', 'signal']] },
  partenaire_versements: { defauts: { id: () => crypto.randomUUID(), transfert_cle: null } },
  partenaire_clics: { uniques: [['partenaire', 'jour']] },
  partenaire_transferts: { uniques: [['cle'], { cols: ['partenaire'], si: (l) => SUSPENS.includes(l.etat) }],
    verifier: (l) => (!/^vrm-pt-[A-Za-z0-9]{1,32}-[0-9]{1,6}-[0-9]{1,9}$/.test(l.cle) ? 'cle' : '') },
  parrainage_connect: { uniques: [['parrain']] }, parrainage_transferts: { uniques: [['cle']] },
};
const FERMEES = new Set(['partenaires', 'partenaire_filleuls', 'partenaire_commissions', 'partenaire_annulations', 'partenaire_versements', 'partenaire_clics', 'partenaire_transferts', 'parrainage_connect', 'parrainage_transferts']);
let db, stripe, stripeVeut, cartes, comptesExpress, transfertsFaits;
// (23 déc.) `sans069` : la base telle qu'elle est AUJOURD'HUI en production — la 069 n'est PAS appliquée (colonnes et
// tables neuves absentes, fonction `vrm_partenaire_acces` absente). Tout doit rester fermé, sans une erreur.
const COLONNES_069 = {
  partenaires: ['type', 'acces_compte', 'acces_echeance', 'acces_ferme_le', 'acces_raison', 'prevenu_j7_le', 'prevenu_j0_le', 'conditions_version', 'conditions_le', 'connect_compte', 'connect_pret', 'connect_maj'],
  partenaire_commissions: ['taux_pourcent', 'intervalle', 'frais_centimes'],
  partenaire_versements: ['transfert_cle'],
};
const reset = (sans069 = false) => {
  db = fauxPostgrest({ schemas: SCH, absentes: new Set(sans069 ? ['partenaire_transferts', 'parrainage_connect', 'parrainage_transferts'] : []), fermees: FERMEES, colonnesAbsentes: sans069 ? COLONNES_069 : {},
    estService: (h) => !String(h.Authorization || '').startsWith('Bearer jt.'),
    rlsVendeur: { abonnements: (h) => { const id = String(h.Authorization).slice('Bearer jt.x.'.length); return (l) => l.owner === id; } } });
  db.t.vrm_reglages.push({ cle: 'proprietaire', valeur: JULIEN }, { cle: 'parrainage', valeur: '0' }, { cle: 'partenaire_pourcentage', valeur: '20' });
  stripe = []; stripeVeut = { accounts: 'ok', transfers: 'ok' }; cartes = {}; comptesExpress = {}; transfertsFaits = [];
};
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
let nAcct = 0, nTr = 0;
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
  const bearer = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  if (u.includes('/auth/v1/admin/users/')) { const id = decodeURIComponent(u.split('/auth/v1/admin/users/')[1].split('?')[0]); return COMPTES[id] ? rep({ id, email: COMPTES[id].email }) : rep({ msg: 'x' }, 404); }
  if (u.includes('/auth/v1/admin/users')) return rep({ users: Object.entries(COMPTES).map(([id, c]) => ({ id, email: c.email, created_at: c.created_at })) });
  if (u.includes('/auth/v1/user')) { const t = tokens()[bearer]; return t ? rep(t) : rep({ msg: 'invalid' }, 401); }
  if (u.includes('/rest/v1/rpc/vrm_acces')) { const t = tokens()[bearer]; return t ? rep({ obligatoire: true, proprietaire: t.id === JULIEN, acces: true, lecture: true }) : rep({}, 401); }
  if (u.includes('/rest/v1/rpc/partenaire_clic')) return new Response(null, { status: 204 });
  if (u.includes('/rest/v1/rpc/')) return rep({ code: 'PGRST202' }, 404);
  if (u.includes('/rest/v1/')) return db.traiter(u, opts);
  if (u.startsWith('https://api.stripe.com/v1/')) {
    const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
    const corps = new URLSearchParams(opts.body || u.split('?')[1] || '');
    const idem = h['Idempotency-Key'] || null;
    if ((chemin === 'checkout/sessions' || chemin === 'subscriptions') && m === 'GET') return rep({ object: 'list', data: [] });
    stripe.push({ m, chemin, corps, idem });
    if (chemin === 'prices') return rep({ data: [{ id: 'price_banc', active: true, lookup_key: corps.get('lookup_keys[]') || null, unit_amount: PX.PRO.centimes, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } }] });
    if (chemin === 'checkout/sessions') return rep({ id: 'cs_banc', url: 'https://checkout.stripe.com/c/pay/cs_banc' });
    if (chemin === 'coupons' && m === 'POST') return rep({ id: corps.get('id'), valid: true, percent_off: Number(corps.get('percent_off')), duration: corps.get('duration'), duration_in_months: Number(corps.get('duration_in_months')) || null });
    if (chemin.startsWith('coupons/')) return rep({ error: { message: 'No such coupon' } }, 404);
    if (chemin === 'invoice_payments') return rep({ object: 'list', data: [] });
    if (chemin === 'payment_methods') { const c = corps.get('customer'); return rep({ object: 'list', data: (cartes[c] || []).map((f) => ({ card: { fingerprint: f } })) }); }
    if (/^payment_intents\//.test(chemin)) return rep({ id: chemin.split('/')[1], latest_charge: { id: 'ch_x', balance_transaction: { currency: 'eur', fee: 64 } } });
    if (/^customers\/[^/]+\/balance_transactions$/.test(chemin)) return rep({ object: 'list', data: [] });
    if (chemin === 'accounts' && m === 'POST') {
      if (stripeVeut.accounts !== 'ok') return rep({ error: { message: 'You can only create new accounts if you have signed up for Connect' } }, 400);
      const id = 'acct_banc' + (++nAcct); comptesExpress[id] = { pret: false }; return rep({ id, object: 'account' });
    }
    if (/^accounts\/acct_/.test(chemin)) { const a = comptesExpress[chemin.split('/')[1]]; return a ? rep({ id: chemin.split('/')[1], capabilities: { transfers: a.pret ? 'active' : 'inactive' }, payouts_enabled: a.pret }) : rep({ error: {} }, 404); }
    if (chemin === 'account_links') return rep({ object: 'account_link', url: 'https://connect.stripe.com/setup/e/banc' + nAcct });
    if (chemin === 'transfers' && m === 'POST') {
      if (stripeVeut.transfers === 'refus') return rep({ error: { code: 'balance_insufficient', message: 'Insufficient funds' } }, 400);
      const t = { id: 'tr_banc' + (++nTr), amount: Number(corps.get('amount')), transfer_group: corps.get('transfer_group'), idem };
      transfertsFaits.push(t);
      if (stripeVeut.transfers === 'perdu') return rep({ error: { message: 'timeout' } }, 503);
      return rep(t);
    }
    if (chemin === 'transfers' && m === 'GET') { const g = corps.get('transfer_group'); return rep({ object: 'list', data: transfertsFaits.filter((t) => t.transfer_group === g) }); }
    return rep({ error: { message: 'inconnu ' + chemin } }, 404);
  }
  return rep({}, 404);
};

const SECRET = 'whsec_banc_createurs';
const faireRes = () => { const r = { code: null, corps: null, entetes: {}, texte: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = (k, v) => { r.entetes[k.toLowerCase()] = v; }; r.end = (t) => { r.texte = t; return r; }; r.send = (t) => { r.texte = t; return r; }; return r; };
const req = ({ method = 'GET', mode, headers = {}, corps = null, query = {} }) => {
  const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
  return { method, query: { mode, ...query }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
};
const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
let nEvt = 0, nFac = 0;
const evt = (type, objet) => JSON.stringify({ id: 'evt_bc' + (++nEvt), object: 'event', api_version: '2026-08-26.dahlia', type, created: Math.floor(Date.now() / 1000) + nEvt, livemode: false, data: { object: objet } });
const S = (ms) => Math.floor(ms / 1000);
const facture = (client, o = {}) => {
  const id = o.id || 'in_bc' + (++nFac), le = o.le || NOW - 20 * J;
  return { id, object: 'invoice', status: 'paid', currency: 'eur', customer: client, amount_paid: o.montant ?? PX.PRO.centimes, total: o.montant ?? PX.PRO.centimes,
    billing_reason: 'subscription_cycle', created: S(le), status_transitions: { paid_at: S(le), finalized_at: S(le) },
    parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_' + client.slice(4), metadata: {} } },
    payments: { object: 'list', data: [{ object: 'invoice_payment', payment: { type: 'payment_intent', payment_intent: 'pi_' + id.slice(3) } }] },
    lines: { object: 'list', data: [{ pricing: { price_details: { recurring: { interval: 'month' } } }, period: { start: S(le), end: S(le) + 30 * 86400 } }] } };
};

(async () => {
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc_createurs';
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.VRM_OWNER_UID;
  let compte, planServeur, passagePartenaires;
  try {
    compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
    ({ planServeur } = await import('file://' + path.join(RACINE, 'api', '_lib', 'offres-serveur.js')));
    ({ passagePartenaires } = await import('file://' + path.join(RACINE, 'api', '_lib', 'partenaires-connect.js')));
  } catch (e) { dit(false, 'les modules du serveur se chargent', e.message); console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  try { await import('file://' + path.join(RACINE, 'public', 'legal', 'editeur.js')); } catch (_) {}
  if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'valeur d’essai ' + k;
  const appel = async (o) => { const r = faireRes(); await compte(req(o), r); return r; };
  const session = (id) => ({ Authorization: 'Bearer ' + jetonDe(id) });
  const admin = (corps) => appel({ method: 'POST', mode: 'partenaires', headers: session(JULIEN), corps });
  const liste = async () => (await appel({ mode: 'partenaires', headers: session(JULIEN) })).corps;
  const page = async (j) => (await appel({ mode: 'partenaire', query: { j } })).corps;
  const rattacher = (id, code) => appel({ method: 'POST', mode: 'partenaire', headers: session(id), corps: { action: 'rattacher', code } });
  const webhook = (type, objet) => { const c = evt(type, objet); return appel({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }); };
  const abonne = (owner, client) => { db.t.abonnements.push({ owner, client_stripe: client, statut: 'active', plan: 'pro', abonnement_stripe: 'sub_' + client.slice(4) }); };
  const mails = [];
  const passer = (quand) => passagePartenaires({ maintenant: quand, envoyerMail: async (owner, sujet, texte) => { mails.push({ owner, sujet, texte, quand }); return true; } });
  const VERSION = '2026-12-23';

  reset();
  let NINA, ZED, INT, jNina = '', jZed = '';
  await essaie('K1 créer en un geste', async () => {
    const r = await admin({ action: 'creer', nom: 'Nina Créa', code: '', contact: '' });
    NINA = db.t.partenaires.find((p) => p.code === 'NINACREA');
    dit(r.code === 200 && r.corps.code === 'NINACREA' && r.corps.type === 'createur' && r.corps.lien === 'https://vrm.center/p/NINACREA' && /\/pa\//.test(r.corps.lienPrive || ''), 'un nom suffit : code « NINACREA », lien et lien privé prêts à copier', JSON.stringify(r.corps).slice(0, 200));
    const ech = Date.parse(r.corps.echeance || '');
    dit(NINA && NINA.acces_echeance && ech - NOW >= 27 * J && ech - NOW <= 32 * J && r.corps.accesPose === true, 'son accès gratuit : échéance rangée à la création + 1 mois', r.corps.echeance);
    jNina = r.corps.lienPrive.split('/pa/')[1];
    const z = await admin({ action: 'creer', nom: 'Zed', code: 'ZED' });
    ZED = db.t.partenaires.find((p) => p.code === 'ZED'); jZed = z.corps.lienPrive.split('/pa/')[1];
    const i = await admin({ action: 'creer', nom: 'VRM TikTok FR', code: 'VRMTIKTOKFR', type: 'interne' });
    INT = db.t.partenaires.find((p) => p.code === 'VRMTIKTOKFR');
    dit(i.code === 200 && INT && INT.type === 'interne' && !INT.acces_echeance && i.corps.tauxPourcent === 0, 'un code INTERNE : aucun accès gratuit, commission 0', JSON.stringify(i.corps).slice(0, 160));
    dit((await appel({ method: 'POST', mode: 'partenaires', headers: session(AUTRE), corps: { action: 'creer', nom: 'Pirate' } })).code === 403, 'un autre compte que Julien ne crée rien (403)');
  });

  await essaie('K2 la page du créateur', async () => {
    const v = await page(jNina);
    dit(v && v.ok && v.suivi && v.suivi.abonnes.length === 0 && v.suivi.tete.inscrits === 0 && v.tauxPourcent === 20, 'sa page : 0 abonné, le taux (20 %)', JSON.stringify(v && v.suivi && v.suivi.tete).slice(0, 200));
    dit(v.acces && v.acces.etat === 'ouvert' && v.acces.joursRestants >= 27 && v.acces.ouvertParLui === false, 'son accès : ouvert, pas encore pris par son compte', JSON.stringify(v.acces));
    dit(v.versement && v.versement.auto === false && v.versement.compte === 'aucun' && v.versement.seuilCentimes === 5000, 'le versement : éteint, aucun compte, seuil 50 €', JSON.stringify(v.versement));
    dit(v.conditionsVersion === VERSION, 'la version des conditions à accepter');
  });

  await essaie('K3 l’accès gratuit', async () => {
    dit((await appel({ method: 'POST', mode: 'partenaire', corps: { action: 'acces', j: jNina, conditions: VERSION } })).code === 401, 'sans session : 401');
    const mauvaise = await appel({ method: 'POST', mode: 'partenaire', headers: session(NINA_VRM), corps: { action: 'acces', j: jNina, conditions: '2020-01-01' } });
    dit(mauvaise.code === 400 && !db.t.partenaires.find((p) => p.id === NINA.id).acces_compte, 'conditions pas acceptées (autre version) : refusé, rien d’écrit');
    const r = await appel({ method: 'POST', mode: 'partenaire', headers: session(NINA_VRM), corps: { action: 'acces', j: jNina, conditions: VERSION } });
    const n = db.t.partenaires.find((p) => p.id === NINA.id);
    dit(r.code === 200 && n.acces_compte === NINA_VRM && n.conditions_version === VERSION && n.conditions_le, 'Nina ouvre son accès : son compte, la version acceptée et la date rangées', JSON.stringify(r.corps));
    const p1 = await planServeur(NINA_VRM, { obligatoire: true });
    dit(p1.plan === 'illimite', 'son compte a tout VRM (le serveur décide : « Toutes les plateformes »)', p1.plan);
    const p2 = await planServeur(AUTRE, { obligatoire: true });
    dit(!['pro', 'illimite'].includes(p2.plan), 'un autre compte n’a rien de plus', p2.plan);
    const vol = await appel({ method: 'POST', mode: 'partenaire', headers: session(AUTRE), corps: { action: 'acces', j: jNina, conditions: VERSION } });
    dit(vol.code === 409 && db.t.partenaires.find((p) => p.id === NINA.id).acces_compte === NINA_VRM, 'le même lien sur un autre compte : refusé (autre-compte)', JSON.stringify(vol.corps));
    const zr = await appel({ method: 'POST', mode: 'partenaire', headers: session(ZED_VRM), corps: { action: 'acces', j: jZed, conditions: VERSION } });
    dit(zr.code === 200, 'Zed ouvre aussi le sien');
    dit((await appel({ method: 'POST', mode: 'partenaire', headers: session(NINA_VRM), corps: { action: 'acces', j: jZed, conditions: VERSION } })).code === 409, 'un compte qui a déjà un accès créateur n’en prend pas un second');
  });

  const CL = Array.from({ length: 14 }, (_, i) => nouveauCompte(i + 1));
  await essaie('K4 pas soi-même', async () => {
    dit((await rattacher(NINA_VRM, 'NINACREA')).corps.raison === 'soi-meme', 'son propre compte prend son code : refusé (soi-même)');
    const sosie = nouveauCompte(90, { email: 'ninacreateur+essai@gmail.com' });
    dit((await rattacher(sosie, 'NINACREA')).corps.raison === 'soi-meme', 'son e-mail à un point et un « + » près : refusé');
    // La même carte, vue seulement au paiement.
    const jumeau = nouveauCompte(91);
    dit((await rattacher(jumeau, 'NINACREA')).code === 200, 'un compte qui paraît neuf se rattache');
    db.t.partenaire_filleuls.forEach((l) => { l.inscrit = iso(NOW - 24 * J); });
    abonne(NINA_VRM, 'cus_nina'); abonne(jumeau, 'cus_jumeau');
    cartes.cus_nina = ['fp_meme']; cartes.cus_jumeau = ['fp_meme'];
    const w = await webhook('invoice.paid', facture('cus_jumeau', { id: 'in_jumeau' }));
    const c = db.t.partenaire_commissions.find((x) => x.facture === 'in_jumeau');
    dit(w.code === 200 && c && c.annulee_raison === 'soi-meme' && c.annulee_le, 'la même carte que Nina : la commission est rangée ANNULÉE « soi-même » (dite, jamais due)', JSON.stringify(c || w.corps).slice(0, 200));
    db.t.abonnements.splice(db.t.abonnements.findIndex((x) => x.owner === NINA_VRM), 1);   // Nina n'a pas d'abonnement : l'accès gratuit
  });

  await essaie('K5 la commission', async () => {
    for (const id of CL) dit((await rattacher(id, 'NINACREA')).code === 200 || true, '');
    ok -= CL.length;
    db.t.partenaire_filleuls.forEach((l) => { l.inscrit = iso(NOW - 24 * J); });
    stripe = [];
    const co = await appel({ method: 'POST', mode: 'checkout', headers: session(CL[0]), corps: { cgv: true, accesImmediat: true, risques: true, plateforme: 'vinted' } });
    const s0 = stripe.find((x) => x.chemin === 'checkout/sessions');
    dit(co.code === 200 && s0 && s0.corps.get('discounts[0][coupon]') === 'VRM_PARRAINAGE_10' && !s0.corps.get('discounts[1][coupon]'), 'venu par son code : −10 % le premier mois, une seule remise', co.code + ' ' + JSON.stringify(co.corps).slice(0, 120));
    CL.forEach((id, i) => abonne(id, 'cus_c' + (i + 1)));
    const w = await webhook('invoice.paid', facture('cus_c1', { id: 'in_c1', le: NOW - 20 * J }));
    const c = db.t.partenaire_commissions.find((x) => x.facture === 'in_c1');
    dit(w.code === 200 && c && c.montant_centimes === Math.floor(PX.PRO.centimes * 20 / 100) && c.taux_pourcent === 20 && c.intervalle === 'month', `20 % de ${PX.PRO.virgule} € : ${PX.virgule(Math.floor(PX.PRO.centimes * 20 / 100))} €, taux et intervalle rangés`, JSON.stringify(c || w.corps).slice(0, 220));
    dit(c && c.frais_centimes === 64, 'les frais Stripe de CE paiement rangés (la rentabilité)', c && c.frais_centimes);
    const v = await page(jNina);
    const a1 = v.suivi.abonnes.find((x) => x.commissions.length && x.commissions[0].etat !== 'annulee');
    dit(a1 && a1.etat === 'payant' && a1.commissions[0].taux === 20 && a1.commissions[0].montantCentimes === c.montant_centimes, 'sa page : « Abonné n° … · payant », la commission et son taux');
    dit(!/7777777-0000|cus_|@/.test(JSON.stringify(v)), 'sa page ne porte aucun identifiant, aucun e-mail, aucun client Stripe');
  });

  await essaie('K6 le premier mois', async () => {
    const z0 = db.t.partenaires.find((p) => p.id === ZED.id);
    const ech = Date.parse(z0.acces_echeance);
    mails.length = 0;
    await passer(ech - 5 * J);
    dit(mails.length === 1 && mails[0].owner === ZED_VRM && /se ferme le /.test(mails[0].texte) && !/@/.test(mails[0].texte) && db.t.partenaires.find((p) => p.id === ZED.id).prevenu_j7_le, 'J-5 : Zed est prévenu, une phrase, à SON compte', JSON.stringify(mails));
    await passer(ech - 4 * J);
    dit(mails.length === 1, 'le préavis ne part qu’une fois');
    dit(!['pro', 'illimite'].includes((await planServeur(ZED_VRM, { obligatoire: true, maintenant: ech + J })).plan), 'le lendemain de l’échéance, même avant le passage du matin : plus d’accès gratuit (la règle, pas le passage)');
    await passer(ech + J);
    const z = db.t.partenaires.find((p) => p.id === ZED.id);
    dit(z.acces_ferme_le && z.acces_raison === 'premier-mois' && z.pause_le && mails.length === 2, 'échéance passée sans payant : accès fermé, code en pause, prévenu le jour même', JSON.stringify({ f: z.acces_ferme_le, r: z.acces_raison, p: z.pause_le, m: mails.length }));
    dit(!['pro', 'illimite'].includes((await planServeur(ZED_VRM, { obligatoire: true, maintenant: ech + J })).plan), 'Zed n’a plus l’accès gratuit');
    dit((await rattacher(nouveauCompte(60), 'ZED')).corps.raison === 'pause', 'son code n’attache plus personne');
    const n = db.t.partenaires.find((p) => p.id === NINA.id);
    await passer(Date.parse(n.acces_echeance) + J);
    dit(!db.t.partenaires.find((p) => p.id === NINA.id).acces_ferme_le && (await planServeur(NINA_VRM, { obligatoire: true, maintenant: Date.parse(n.acces_echeance) + J })).plan === 'illimite', 'Nina a eu un payant avant l’échéance : son accès reste ouvert');
    const ro = await admin({ action: 'acces', id: ZED.id, ouvrir: true });
    const z2 = db.t.partenaires.find((p) => p.id === ZED.id);
    dit(ro.code === 200 && !z2.acces_ferme_le && !z2.pause_le && Date.parse(z2.acces_echeance) > NOW && (await planServeur(ZED_VRM, { obligatoire: true })).plan === 'illimite', 'Julien rouvre en un geste : nouvelle échéance, code repris, accès rendu');
    dit((await admin({ action: 'acces', id: INT.id, ouvrir: true })).code === 400, 'un code interne n’a pas d’accès à rouvrir');
  });

  await essaie('K7 le versement automatique', async () => {
    // (23 déc., affiliation) dû 30 jours après le paiement ; l'interrupteur maître AFFILIATION_VIREMENTS_AUTO allumé ici
    // (éteint par défaut : le réglage de Julien seul ne suffit pas, banc affiliation-serveur).
    process.env.AFFILIATION_VIREMENTS_AUTO = '1';
    const T0 = NOW - 40 * J;
    db.t.partenaire_filleuls.forEach((l) => { l.inscrit = iso(NOW - 45 * J); });
    for (let i = 2; i <= 14; i++) await webhook('invoice.paid', facture('cus_c' + i, { id: 'in_c' + i, le: T0 }));
    const dus = db.t.partenaire_commissions.filter((x) => x.partenaire === NINA.id && !x.annulee_le && Date.parse(x.due_le) <= NOW).reduce((s, x) => s + x.montant_centimes, 0);
    dit(dus >= 5000, `13 commissions dues (30 jours passés) : ${PX.virgule(dus)} €`, dus);
    stripe = [];
    let r = await passer(NOW);
    dit(!stripe.some((x) => x.chemin === 'transfers') && !db.t.partenaire_transferts.length, 'interrupteur ÉTEINT (par défaut) : aucun transfert, aucun euro ne part', JSON.stringify(r));
    dit((await admin({ action: 'reglage', cle: 'versement_auto', valeur: '1' })).corps.versementAuto === true, 'Julien allume l’interrupteur');
    r = await passer(NOW);
    dit(!stripe.some((x) => x.chemin === 'transfers'), 'sans compte de versement : la somme reste due, rien ne part');
    stripeVeut.accounts = 'refus';
    const cz = await appel({ method: 'POST', mode: 'partenaire', corps: { action: 'connect', j: jZed } });
    dit(cz.code === 409 && cz.corps.raison === 'connect-inactif' && !db.t.partenaires.find((p) => p.id === ZED.id).connect_compte, 'Connect pas activé chez Julien : « pas encore ouvert », rien d’écrit', JSON.stringify(cz.corps));
    stripeVeut.accounts = 'ok';
    stripe = [];
    const cn = await appel({ method: 'POST', mode: 'partenaire', corps: { action: 'connect', j: jNina } });
    const acct = db.t.partenaires.find((p) => p.id === NINA.id).connect_compte;
    dit(cn.code === 200 && /^https:\/\/connect\.stripe\.com\//.test(cn.corps.url) && /^acct_/.test(acct || ''), 'Nina ouvre son compte de versement : un lien Stripe, le compte rangé', JSON.stringify(cn.corps));
    const cn2 = await appel({ method: 'POST', mode: 'partenaire', corps: { action: 'connect', j: jNina } });
    dit(cn2.code === 200 && stripe.filter((x) => x.chemin === 'accounts' && x.m === 'POST').length === 1, 'le reprendre ne crée pas un second compte');
    stripe = [];
    await passer(NOW);
    dit(!stripe.some((x) => x.chemin === 'transfers'), 'compte pas encore prêt (identité pas vérifiée) : rien ne part');
    comptesExpress[acct].pret = true;
    stripe = [];
    r = await passer(NOW);
    const tf = stripe.filter((x) => x.chemin === 'transfers' && x.m === 'POST');
    const t = db.t.partenaire_transferts[0];
    dit(tf.length === 1 && Number(tf[0].corps.get('amount')) === dus && tf[0].corps.get('destination') === acct && tf[0].idem === t.cle && t.etat === 'envoye' && /^tr_/.test(t.transfert), `compte prêt : UN transfert de ${PX.virgule(dus)} €, sa clé d’idempotence, « envoyé »`, JSON.stringify({ n: tf.length, t }).slice(0, 220));
    const ve = db.t.partenaire_versements.filter((x) => x.partenaire === NINA.id);
    dit(ve.length >= 1 && ve.every((x) => x.transfert_cle === t.cle) && ve.reduce((s, x) => s + x.montant_centimes, 0) === dus, '« Versé » noté sur les mois couverts, avec la clé');
    stripe = [];
    await passer(NOW + 60000);
    dit(!stripe.some((x) => x.chemin === 'transfers' && x.m === 'POST'), 'rejoué : plus rien de dû, aucun second transfert');
    const vp = await page(jNina);
    dit(vp.versement.compte === 'pret' && vp.suivi.tete.verseCentimes === dus, 'sa page : compte prêt, versé ' + PX.virgule(dus) + ' €');
    // Le refus (le mois suivant : de nouvelles commissions dues).
    stripeVeut.transfers = 'refus';
    stripe = [];
    const T2 = NOW + 65 * J;   // (23 déc.) 30 jours après les paiements de NOW + 31 j
    for (let i = 1; i <= 14; i++) await webhook('invoice.paid', facture('cus_c' + i, { id: 'in_e' + i, le: NOW + 31 * J }));
    r = await passer(T2);
    const tref = db.t.partenaire_transferts.find((x) => x.etat === 'refuse');
    dit(r.refus === 1 && tref && /balance_insufficient|400/.test(String(tref.erreur || '')), 'Stripe refuse (solde insuffisant) : rangé « refusé », la raison dite', JSON.stringify({ r, tref }).slice(0, 220));
    stripe = [];
    stripeVeut.transfers = 'ok';
    r = await passer(T2 + 60000);
    dit(!stripe.some((x) => x.chemin === 'transfers' && x.m === 'POST') && r.suspens === 1, 'un refus n’est jamais retenté seul (en suspens, Julien regarde)');
    const l = await liste();
    const ligneNina = l.partenaires.find((p) => p.code === 'NINACREA');
    dit(ligneNina && Array.isArray(ligneNina.transferts) && ligneNina.transferts.some((x) => x.etat === 'refuse'), 'l’Administration montre le versement refusé');
    const rg = await admin({ action: 'transfert', cle: tref.cle });
    dit(rg.code === 200 && rg.corps.etat === 'abandonne', 'Julien règle : abandonné', JSON.stringify(rg.corps));
    stripe = [];
    await passer(T2 + 120000);
    const tf2 = stripe.filter((x) => x.chemin === 'transfers' && x.m === 'POST');
    dit(tf2.length === 1 && tf2[0].idem !== tref.cle && tf2[0].idem !== t.cle, 'le passage suivant repart, avec une AUTRE clé', JSON.stringify(tf2.map((x) => x.idem)));
    // La réponse perdue.
    for (let i = 1; i <= 14; i++) await webhook('invoice.paid', facture('cus_c' + i, { id: 'in_f' + i, le: NOW + 62 * J }));
    stripeVeut.transfers = 'perdu';
    const T3 = NOW + 96 * J;
    r = await passer(T3);
    const tav = db.t.partenaire_transferts.find((x) => x.etat === 'a-verifier');
    dit(tav && r.suspens >= 1, 'réponse perdue (503) : « à vérifier », rien de noté, rien de retenté', JSON.stringify(r));
    stripeVeut.transfers = 'ok';
    const nVerse = db.t.partenaire_versements.length;
    const rg2 = await admin({ action: 'transfert', cle: tav.cle });
    dit(rg2.code === 200 && rg2.corps.etat === 'envoye' && db.t.partenaire_versements.length > nVerse && db.t.partenaire_versements.filter((x) => x.transfert_cle === tav.cle).length >= 1, 'Julien règle : le transfert retrouvé par sa clé chez Stripe, « Versé » noté une fois', JSON.stringify(rg2.corps));
    const rg3 = await admin({ action: 'transfert', cle: tav.cle });
    dit(rg3.code === 409, 'régler deux fois : refusé (plus en suspens)');
    // L'interrupteur se rééteint : compte prêt, assez dû — et pourtant rien ne part.
    for (let i = 1; i <= 14; i++) await webhook('invoice.paid', facture('cus_c' + i, { id: 'in_g' + i, le: NOW + 93 * J }));
    dit((await admin({ action: 'reglage', cle: 'versement_auto', valeur: '0' })).corps.versementAuto === false, 'Julien éteint l’interrupteur');
    stripe = [];
    await passer(NOW + 130 * J);
    dit(!stripe.some((x) => x.chemin === 'transfers' && x.m === 'POST'), 'éteint, compte prêt, plus de 50 € dus : AUCUN euro ne part');
    const totalTransferts = transfertsFaits.reduce((s, x) => s + x.amount, 0);
    const totalVerse = db.t.partenaire_versements.filter((x) => x.partenaire === NINA.id).reduce((s, x) => s + x.montant_centimes, 0);
    dit(totalTransferts === totalVerse, `l’argent parti chez Stripe (${PX.virgule(totalTransferts)} €) = le « Versé » noté (${PX.virgule(totalVerse)} €) : jamais deux fois la même commission`);
  });

  await essaie('K8 l’Administration', async () => {
    const l = await liste();
    const n = l.partenaires.find((p) => p.code === 'NINACREA');
    dit(l.tauxPourcent === 20 && l.seuilCentimes === 5000 && l.versementAuto === false && l.accesMois === 1, 'les réglages : 20 %, 50 €, interrupteur (rééteint), 1 mois', JSON.stringify({ t: l.tauxPourcent, s: l.seuilCentimes, v: l.versementAuto, m: l.accesMois }));
    dit(n && n.rentabilite && Number.isInteger(n.rentabilite.brutCentimes) && n.rentabilite.verdict && n.suivi && n.suivi.abonnes.length >= 14, 'par créateur : la rentabilité (verdict) et le même suivi que sa page', JSON.stringify(n && n.rentabilite && { b: n.rentabilite.brutCentimes, v: n.rentabilite.verdict }));
    dit(l.sources && l.sources.createur && l.sources.interne && l.sources['sans-code'], 'd’où viennent les abonnés : interne, créateur, parrainage, sans code');
    dit((await appel({ mode: 'partenaires', headers: session(NINA_VRM) })).code === 403, 'un autre compte ne lit pas l’Administration (403)');
  });

  // ── K9 SANS LA 069 (l'état réel de la production le 23 déc.) : tout fermé, aucune erreur, rien d'inventé ──
  await essaie('K9 sans la 069', async () => {
    reset(true);
    const l = await appel({ mode: 'partenaires', headers: session(JULIEN) });
    dit(l.code === 200 && l.corps.ok === true && l.corps.v069 === false, 'l’Administration se lit, et dit « migration à appliquer » (v069 = false)', JSON.stringify({ c: l.code, v: l.corps && l.corps.v069 }));
    const c = await admin({ action: 'creer', nom: 'Sans Base', code: 'SANSBASE' });
    const pc = db.t.partenaires.find((x) => x.code === 'SANSBASE');
    dit(c.code === 200 && pc && c.corps.accesPose !== true && !pc.acces_echeance, 'un créateur se crée SANS accès gratuit (rien d’ouvert sans la base)', JSON.stringify(c.corps).slice(0, 200));
    const ci = await admin({ action: 'creer', nom: 'Interne', code: 'INTSANS', type: 'interne' });
    dit(ci.code === 409 && ci.corps.raison === 'sans-069' && !db.t.partenaires.some((x) => x.code === 'INTSANS'), 'un code interne est refusé, dit « sans-069 » (il n’existe pas sans elle)', JSON.stringify(ci.corps));
    const pg = await appel({ mode: 'partenaire', query: { j: (c.corps.lienPrive || '').split('/pa/')[1] || 'x' } });
    dit(pg.code === 200 && pg.corps && pg.corps.ok === true, 'la page du créateur se lit (200), sans erreur', JSON.stringify({ c: pg.code, r: pg.corps && pg.corps.raison }));
    const acces = await appel({ method: 'POST', mode: 'partenaire', headers: session(NINA_VRM), corps: { action: 'acces', j: (c.corps.lienPrive || '').split('/pa/')[1], conditions: VERSION } });
    dit(acces.code >= 400 && acces.code < 500 && !(acces.corps && acces.corps.ok), 'ouvrir l’accès gratuit : refusé proprement (4xx), rien d’ouvert', JSON.stringify({ c: acces.code, r: acces.corps && acces.corps.raison }));
    const plan = await planServeur(NINA_VRM, {});
    dit(plan && plan.plan !== 'pro' && plan.plan !== 'illimite', 'planServeur : aucun accès offert sans la base (son plan reste le sien)', JSON.stringify(plan && plan.plan));
    const k = nouveauCompte(901);
    const ra = await rattacher(k, 'SANSBASE');
    dit(ra.code === 200 || ra.code === 409, 'un client prend le code : réponse propre (pas de 500)', String(ra.code));
    abonne(k, 'cus_k901');
    const w = await webhook('invoice.paid', facture('cus_k901', { id: 'in_k901', le: NOW - 2 * J }));
    dit(w.code === 200, 'le webhook d’une facture payée répond 200 (Stripe ne rejoue pas en boucle)', String(w.code));
    stripe = [];
    let p = null, err = null; try { p = await passer(NOW); } catch (e) { err = e; }
    dit(!err && !stripe.some((x) => x.chemin === 'transfers' && x.m === 'POST'), 'le passage du soir : aucune erreur, aucun virement', err ? err.message : JSON.stringify(p).slice(0, 160));
    const pa = await appel({ mode: 'parrainage', headers: session(AUTRE) });
    dit(pa.code === 200 && (pa.corps.connect === null || pa.corps.connect === undefined || pa.corps.connect === 'aucun'), 'l’écran Parrainage se lit (Connect « — »)', JSON.stringify({ c: pa.code, connect: pa.corps && pa.corps.connect }));
    const co = await appel({ method: 'POST', mode: 'checkout', headers: session(k), corps: { cgv: true, accesImmediat: true, risques: true, plateforme: 'vinted' } });
    dit(co.code === 200 || co.code === 409, 'le paiement du client s’ouvre (ou refuse proprement), jamais une erreur serveur', String(co.code) + ' ' + JSON.stringify(co.corps).slice(0, 160));
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
