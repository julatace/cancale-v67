#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  BANC — L'AFFILIATION, CÔTÉ SERVEUR, EXÉCUTÉ (23 déc. 2026)
//  node scripts/bancs/affiliation-serveur.cjs            (le banc)
//  node scripts/bancs/affiliation-serveur.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  Exécute le VRAI api/compte.js (mode=affiliation, le webhook Stripe SIGNÉ, mode=partenaires), le VRAI passage du matin
//  et les vraies règles, sur un faux PostgREST en mémoire et un faux Stripe local (garde réseau : aucun appel sortant,
//  aucune clé réelle, aucune ligne en production). Ce qu'il juge :
//    A codes choisis : forme, mots réservés et interdits, unicité sans la casse, caractères confondables, alias (l'ancien
//      code reste valable), sous-code par canal, un autre compte ne prend pas un sous-code (refus côté serveur) ;
//    B délégué « Gestion du parrainage » : invité, voit le tableau ; refusé sur taux, relevé, virements, IBAN ;
//      révoqué ⇒ refusé tout de suite ; chaque geste au journal ;
//    C candidatures : piège à robot, trop vite, une par adresse et par jour ; accepter crée le lien créateur ;
//    D commission : paiement ⇒ 20 % ; webhook rejoué ⇒ pas de doublon ; remboursement ⇒ annulée ; dû 30 jours après ;
//      taux propre au lien ; paliers 25 % (50 actifs) appliqués le mois suivant ;
//    E versements : 49 € ⇒ rien (reporté) ; 50 € ⇒ un virement ; mois rejoué ⇒ aucun second ; remboursement après
//      versement ⇒ déduit du solde suivant (négatif dit) ; interrupteur maître éteint ⇒ rien ; utilisateur qui choisit
//      l'argent ⇒ seuil de 50 € ;
//    F accès gratuit du créateur : 1 client payé dans le mois ⇒ gardé ; 0 ⇒ prévenu J-7, coupé à l'échéance ;
//      client remboursé ⇒ ne compte pas ; offre complète (24,99 €) dès qu'elle est ouverte, 19,99 € d'ici là ;
//    G remise du filleul : UNE, la meilleure (bienvenue −10 % ; 20 premiers −30 % à vie dès le 1er mois ; 21e-100e) ;
//    H premier lien gagnant, sources UTM rangées une fois ; virements du mois : IBAN chiffré, masqué, lu par Julien
//      seul (journal), « Payé » noté.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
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
  'code-sans-interdits': ['api/_lib/affiliation.js', "  if (MOTS_INTERDITS.some((m) => contient(base, m)) || (can && INJURES.some((m) => contient(can, m)))) return { ok: false, raison: 'interdit' };\n", ''],
  'code-sans-reserves': ['api/_lib/affiliation.js', "  if (par !== 'admin' && MOTS_RESERVES.some((m) => contient(base, m))) return { ok: false, raison: 'reserve' };\n", ''],
  'code-sans-sosie': ['api/_lib/affiliation.js', "    if (String(x.empreinte || empreinteCode(x.code)) === emp && !moi(x)) return { ok: false, raison: 'ressemble' };\n", ''],
  'sous-code-a-tous': ['api/_lib/affiliation.js', "    if (!(parent && moi(parent)) && !sienParAutre) return { ok: false, raison: 'pris' };\n", ''],
  'alias-oublie': ['api/_lib/affiliation.js', "  if (!v.canal) await ecrire('PATCH', `affiliation_codes?sorte=eq.${enc(cible.sorte)}&cible=eq.${enc(cible.id)}&canal=is.null&code=neq.${enc(v.code)}`, { principal: false });", "  if (!v.canal) await ecrire('DELETE', `affiliation_codes?sorte=eq.${enc(cible.sorte)}&cible=eq.${enc(cible.id)}&canal=is.null&code=neq.${enc(v.code)}`, {});"],
  'delegue-tout-permis': ['api/_lib/affiliation.js', ": role === 'delegue' ? ACTIONS_DELEGUE.includes(action) : false);", ": role === 'delegue' ? true : false);"],
  'revocation-ignoree': ['api/_lib/affiliation.js', "affiliation_delegues?owner=eq.${enc(u.id)}&revoque_le=is.null&select=owner", "affiliation_delegues?owner=eq.${enc(u.id)}&select=owner"],
  'journal-muet': ['api/_lib/affiliation.js', "  return (await ecrire('POST', 'affiliation_journal', [{ acteur, role, action, cible: cible == null ? null : String(cible).slice(0, 80) }])).ok;", '  return true;'],
  'candidature-sans-piege': ['api/_lib/affiliation.js', "  if (String(c.site_web || '') !== '') return { ok: false, raison: 'robot' };\n", ''],
  'commission-14-jours': ['api/_lib/affiliation-reglages.js', 'delaiDueJours: 30,', 'delaiDueJours: 14,'],
  'sans-paliers': ['api/_lib/affiliation-reglages.js', "paliersCreateur: Object.freeze([Object.freeze({ actifs: 50, pourcent: 25 }), Object.freeze({ actifs: 200, pourcent: 30 })]),", 'paliersCreateur: Object.freeze([]),'],
  'taux-lien-ignore': ['api/_lib/partenaires.js', '    taux = tauxCreateur({ lien, commun:', '    taux = tauxCreateur({ lien: null, commun:'],
  'versement-deux-fois-par-mois': ['api/_lib/partenaires-suivi.js', "if (transferts.some((t) => t && t.etat === 'envoye' && cleMoisVersement(t.cle) === ceMois)) return { rien: 'deja-ce-mois' };", ''],
  'remboursement-pas-deduit': ['api/_lib/partenaires-suivi.js', "if (net < 0) return { rien: 'a-reprendre', centimes: net };", "if (false) return 0;"],
  'interrupteur-maitre-ignore': ['api/_lib/affiliation-reglages.js', "=== '1';", "!== 'jamais';"],
  'acces-client-rembourse-compte': ['api/_lib/partenaires-suivi.js', '    && commissionPayante(c) && commissionNette(c) > 0 && Date.parse(c.paye_le) < ech).map(', '    && Date.parse(c.paye_le) < ech).map('],
  'premiers-pas-attendus': ['api/_lib/offres-serveur.js', "  if (pl && Number(pl.restantesPremiers) > 0) candidats.push(", "  if (false) candidats.push("],
  'iban-en-clair': ['api/_lib/affiliation-iban.js', "chiffre: chiffrer(JSON.stringify({ iban: i, titulaire: t }), cle),", "chiffre: 'v1.' + JSON.stringify({ iban: i, titulaire: t }),"],
  'iban-sans-journal': ['api/_lib/affiliation-route.js', "    await noter(b);\n    res.setHeader('Cache-Control', 'no-store, private');", "    res.setHeader('Cache-Control', 'no-store, private');"],
  'premier-lien-ecrase': ['src/partenaires/lien.js', 'const ranger = (stock, code, maintenant) => { if (arriveeCodePartenaire(stock, maintenant)) return; try {', 'const ranger = (stock, code, maintenant) => { try {'],
  'utm-ecrasees': ['api/_lib/affiliation.js', "  const w = await ecrire('POST', 'affiliation_attributions?on_conflict=owner', [d.ligne], 'resolution=ignore-duplicates,return=minimal');", "  const w = await ecrire('POST', 'affiliation_attributions?on_conflict=owner', [d.ligne], 'resolution=merge-duplicates,return=minimal');"],
};

if (args.includes('--prouve')) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-affiliation-'));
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
  parrainage_gains: { uniques: [['facture']] }, parrainage_choix: {}, parrainage_versements: { defauts: { id: () => crypto.randomUUID(), cree: () => new Date().toISOString() } }, parrainage_verifies: {},
  // (23 déc.) 072
  affiliation_attributions: { uniques: [['owner']] }, affiliation_codes: { uniques: [['code'], ['empreinte']], defauts: { cree: () => new Date().toISOString(), canal: null } },
  affiliation_clics: { uniques: [['code', 'jour']] }, affiliation_delegues: { uniques: [['owner']] },
  affiliation_journal: { defauts: { id: () => crypto.randomUUID(), le: () => new Date().toISOString() } },
  affiliation_candidatures: { uniques: [['email', 'jour']], defauts: { id: () => crypto.randomUUID(), etat: 'nouvelle', cree: () => new Date().toISOString(), traite_le: null, partenaire: null } },
  affiliation_iban: { uniques: [['beneficiaire']], verifier: (l) => (l.chiffre != null && !/^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{24}\.[A-Za-z0-9+/=]{8,}$/.test(l.chiffre) ? 'chiffre' : '') },
};
const FERMEES = new Set(['affiliation_attributions', 'affiliation_codes', 'affiliation_clics', 'affiliation_delegues', 'affiliation_journal', 'affiliation_candidatures', 'affiliation_iban', 'partenaires', 'partenaire_filleuls', 'partenaire_commissions', 'partenaire_annulations', 'partenaire_versements', 'partenaire_clics', 'partenaire_transferts', 'parrainage_connect', 'parrainage_transferts']);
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
  if (u.includes('/rest/v1/rpc/affiliation_clic')) { const b = JSON.parse(opts.body || '{}'); const l = db.t.affiliation_clics.find((x) => x.code === b.p_code && x.jour === b.p_jour); if (l) l.n++; else db.t.affiliation_clics.push({ code: b.p_code, jour: b.p_jour, n: 1 }); return new Response(null, { status: 204 }); }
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
  const VERSION = '2026-12-22';
  const aff = (o) => appel({ ...o, mode: 'affiliation' });
  const affPost = (id, corps) => aff({ method: 'POST', headers: id ? session(id) : {}, corps });
  const affGet = (id, query) => aff({ headers: id ? session(id) : {}, query });
  const A = await import('file://' + path.join(RACINE, 'api', '_lib', 'affiliation.js'));
  const REG = await import('file://' + path.join(RACINE, 'api', '_lib', 'affiliation-reglages.js'));
  const SUIVI = await import('file://' + path.join(RACINE, 'api', '_lib', 'partenaires-suivi.js'));
  const OFF = await import('file://' + path.join(RACINE, 'api', '_lib', 'offres-serveur.js'));
  const PR = await import('file://' + path.join(RACINE, 'api', '_lib', 'parrainage-regle.js'));
  const LIEN = await import('file://' + path.join(RACINE, 'src', 'partenaires', 'lien.js'));
  const IB = await import('file://' + path.join(RACINE, 'api', '_lib', 'affiliation-iban.js'));
  const DELEG = 'aaaaaaaa-1111-4111-8111-000000000006', JULES = 'aaaaaaaa-1111-4111-8111-000000000007', MAX = 'aaaaaaaa-1111-4111-8111-000000000008';
  COMPTES[DELEG] = { email: 'ami.gestion@exemple.test', created_at: iso(NOW - 100 * J) };
  COMPTES[JULES] = { email: 'jules@exemple.test', created_at: iso(NOW - 2 * J) };
  COMPTES[MAX] = { email: 'max@exemple.test', created_at: iso(NOW - 2 * J) };
  process.env.AFFILIATION_IBAN_CLE = crypto.createHash('sha256').update('cle-de-banc-affiliation').digest('hex');   // inventée, banc seul

  reset();
  db.t.parrainage_codes.push({ owner: JULES, code: 'JULESABC' }, { owner: MAX, code: 'MAXXXABC' });

  await essaie('A les codes choisis', async () => {
    let r = await affPost(JULES, { action: 'code', code: 'SneakerJules' });
    dit(r.code === 403 && r.corps.raison === 'ferme', 'fermé aux utilisateurs par défaut : refusé (403)', JSON.stringify(r.corps));
    dit((await affPost(JULIEN, { action: 'code-perso-utilisateurs', valeur: '1' })).code === 200, 'Julien l’ouvre aux utilisateurs');
    r = await affPost(JULES, { action: 'code', code: 'SneakerJules' });
    dit(r.code === 200 && r.corps.code === 'SNEAKERJULES', 'Jules choisit « SNEAKERJULES » (majuscules)', JSON.stringify(r.corps));
    dit((await affPost(MAX, { action: 'code', code: 'sneakerjules' })).corps.raison === 'pris', 'le même sans la casse : pris');
    dit((await affPost(MAX, { action: 'code', code: 'SNEAKERJU1E5' })).corps.raison === 'ressemble', 'un sosie (L→1, S→5) : refusé « ressemble »');
    dit((await affPost(MAX, { action: 'code', code: 'VRMPROMAX' })).corps.raison === 'reserve', 'un mot réservé (VRM) : refusé');
    dit((await affPost(MAX, { action: 'code', code: 'NIKEMAX' })).corps.raison === 'interdit', 'une marque (NIKE) : interdite');
    dit((await affPost(MAX, { action: 'code', code: 'MAX' })).corps.raison === 'forme' && (await affPost(MAX, { action: 'code', code: 'MAX_KICKS' })).corps.raison === 'forme', '3 signes ou un « _ » : refusé (forme)');
    const q = await affGet(null, { quoi: 'code', c: 'sneakerjules' });
    dit(q.code === 200 && q.corps.sorte === 'parrain' && q.corps.code === 'JULESABC', '« ?p=sneakerjules » ⇒ le parrain Jules (code canonique)', JSON.stringify(q.corps));
    r = await affPost(JULES, { action: 'code', code: 'JulesKicks' });
    const alias = await affGet(null, { quoi: 'code', c: 'SNEAKERJULES' });
    dit(r.code === 200 && alias.corps.code === 'JULESABC' && db.t.affiliation_codes.filter((x) => x.cible === JULES && x.principal).length === 1, 'un nouveau code : l’ancien reste valable (alias), un seul « principal »', JSON.stringify(alias.corps));
    r = await affPost(JULES, { action: 'code', code: 'JULESKICKS', canal: 'tiktok' });
    dit(r.code === 200 && r.corps.code === 'JULESKICKS-TIKTOK', 'un sous-code par canal : « JULESKICKS-TIKTOK »', JSON.stringify(r.corps));
    dit((await affPost(MAX, { action: 'code', code: 'JULESKICKS', canal: 'YT' })).code === 409, 'un autre compte ne prend pas un sous-code de Jules (refus serveur)');
    const cl = await affPost(null, { action: 'clic', code: 'JULESKICKS-TIKTOK' });
    dit(cl.code === 200 && db.t.affiliation_clics.some((x) => x.code === 'JULESKICKS-TIKTOK' && x.n === 1), 'un clic sur le sous-code : compté à part (un nombre, rien d’autre)');
    dit((await affPost(null, { action: 'clic', code: 'INCONNU99' })).corps.compte === false, 'un code inconnu : rien compté');
  });

  await essaie('B le délégué « Gestion du parrainage »', async () => {
    dit((await affGet(DELEG, { quoi: 'tableau' })).code === 403, 'avant l’invitation : 403');
    const inv = await affPost(JULIEN, { action: 'delegue-inviter', email: 'AMI.gestion@exemple.test' });
    dit(inv.code === 200 && inv.corps.owner === DELEG, 'Julien invite un compte VRM par son e-mail');
    const t = await affGet(DELEG, { quoi: 'tableau' });
    dit(t.code === 200 && t.corps.role === 'delegue' && t.corps.totaux, 'le délégué voit le tableau de bord', JSON.stringify(t.corps.totaux));
    dit((await affGet(DELEG, { quoi: 'tableau', q: 'jules' })).corps.lignes.some((l) => l.code === 'JULESABC'), 'la recherche trouve Jules par son nom ou son code');
    for (const [nom, o] of [['taux-lien', { action: 'taux-lien', id: crypto.randomUUID(), pourcentage: 40 }], ['virement-paye', { action: 'virement-paye', sorte: 'createur', id: crypto.randomUUID(), centimes: 5000 }], ['iban-voir', { action: 'iban-voir', beneficiaire: 'pt-' + crypto.randomUUID() }], ['delegue-inviter', { action: 'delegue-inviter', email: 'x@exemple.test' }]]) dit((await affPost(DELEG, o)).code === 403, `délégué refusé : ${nom}`);
    dit((await affGet(DELEG, { quoi: 'releve', mois: '2026-11' })).code === 403 && (await affGet(DELEG, { quoi: 'virements' })).code === 403, 'délégué refusé : relevé, virements du mois');
    const cc = await affPost(DELEG, { action: 'creer-createur', nom: 'Coco Créa' });
    dit(cc.code === 200 && db.t.affiliation_journal.some((j) => j.acteur === DELEG && j.role === 'delegue' && j.action === 'creer-createur'), 'il crée un lien créateur : écrit au journal (acteur, rôle, geste)');
    dit((await affPost(JULIEN, { action: 'delegue-revoquer', owner: DELEG })).code === 200 && (await affGet(DELEG, { quoi: 'tableau' })).code === 403, 'révoqué ⇒ refusé tout de suite');
    const jr = await affGet(JULIEN, { quoi: 'journal' });
    dit(jr.code === 200 && jr.corps.journal.length >= 2, 'Julien lit le journal');
  });

  await essaie('C les candidatures', async () => {
    const base = { action: 'candidature', nom: 'Léa Kicks', email: 'lea@exemple.test', reseaux: 'tiktok.com/@leakicks', audience: '10k-50k', langue: 'it', reglement: A.REGLEMENT_VERSION, ouvert_ms: 9000 };
    const robot = await affPost(null, { ...base, site_web: 'http://spam' });
    dit(robot.code === 200 && !db.t.affiliation_candidatures.length, 'le champ piège rempli : « ok » au robot, rien rangé');
    dit((await affPost(null, { ...base, ouvert_ms: 800 })).code === 400, 'envoyée en moins de 4 s : refusée');
    dit((await affPost(null, { ...base, reglement: '2020-01-01' })).code === 400, 'règlement pas accepté (autre version) : refusée');
    dit((await affPost(null, base)).code === 200 && db.t.affiliation_candidatures.length === 1, 'une candidature valable : rangée');
    dit((await affPost(null, base)).code === 429 && db.t.affiliation_candidatures.length === 1, 'la même adresse le même jour : refusée (429)');
    const id = db.t.affiliation_candidatures[0].id;
    const ac = await affPost(JULIEN, { action: 'candidature-accepter', id });
    const p = db.t.partenaires.find((x) => x.contact === 'lea@exemple.test');
    dit(ac.code === 200 && p && p.acces_echeance && db.t.affiliation_candidatures[0].etat === 'acceptee' && /\/pa\//.test(ac.corps.lienPrive || ''), 'acceptée : le lien créateur, l’accès gratuit (échéance), le lien privé rendu', JSON.stringify(ac.corps).slice(0, 180));
    dit((await affPost(JULIEN, { action: 'candidature-accepter', id })).code === 409, 'accepter deux fois : refusé');
  });

  // D. Commission + E. Versements, sur un créateur.
  let COCO;
  await essaie('D la commission', async () => {
    const r = await admin({ action: 'creer', nom: 'Coco', code: 'COCO' });
    COCO = db.t.partenaires.find((x) => x.code === 'COCO');
    const f = nouveauCompte(501);
    db.t.partenaire_filleuls.push({ filleul: f, partenaire: COCO.id, inscrit: iso(NOW - 70 * J) });
    abonne(f, 'cus_d1');
    const fac = facture('cus_d1', { id: 'in_d1', le: NOW - 40 * J });
    const w1 = await webhook('invoice.paid', fac);
    const c = db.t.partenaire_commissions.filter((x) => x.facture === 'in_d1');
    dit(r.code === 200 && w1.code === 200 && c.length === 1 && c[0].montant_centimes === Math.floor(PX.PRO.centimes * 20 / 100), 'paiement ⇒ commission de 20 %', JSON.stringify(c[0] || w1.corps).slice(0, 160));
    dit(c[0] && Date.parse(c[0].due_le) - Date.parse(c[0].paye_le) === 30 * J, 'due 30 jours après le paiement');
    await webhook('invoice.paid', fac);
    dit(db.t.partenaire_commissions.filter((x) => x.facture === 'in_d1').length === 1, 'webhook rejoué : aucun doublon');
    const f2 = nouveauCompte(502);
    db.t.partenaire_filleuls.push({ filleul: f2, partenaire: COCO.id, inscrit: iso(NOW - 70 * J) });
    abonne(f2, 'cus_d2');
    await webhook('invoice.paid', facture('cus_d2', { id: 'in_d2', pi: 'pi_d2', le: NOW - 40 * J }));
    await webhook('charge.refunded', { id: 'ch_d2', object: 'charge', amount_refunded: PX.PRO.centimes, payment_intent: 'pi_d2', customer: 'cus_d2' });
    const c2 = db.t.partenaire_commissions.find((x) => x.facture === 'in_d2');
    dit(c2 && c2.annulee_le && c2.annulee_raison === 'remboursement', 'remboursement ⇒ commission annulée', JSON.stringify(c2 || null).slice(0, 160));
    // Le taux propre au lien.
    const tl = await affPost(JULIEN, { action: 'taux-lien', id: COCO.id, pourcentage: 35 });
    dit(tl.code === 200 && COCO.pourcentage === 35, 'Julien pose 35 % sur le lien de Coco');
    const f3 = nouveauCompte(503);
    db.t.partenaire_filleuls.push({ filleul: f3, partenaire: COCO.id, inscrit: iso(NOW - 70 * J) });
    abonne(f3, 'cus_d3');
    await webhook('invoice.paid', facture('cus_d3', { id: 'in_d3', le: NOW - 39 * J }));
    const c3 = db.t.partenaire_commissions.find((x) => x.facture === 'in_d3');
    dit(c3 && c3.montant_centimes === Math.floor(PX.PRO.centimes * 35 / 100), 'le paiement suivant : 35 % (taux du lien)', JSON.stringify(c3 || null).slice(0, 120));
    dit(REG.tauxCreateur({ commun: 20, actifs: 49 }) === 20 && REG.tauxCreateur({ commun: 20, actifs: 50 }) === 25 && REG.tauxCreateur({ commun: 20, actifs: 200 }) === 30 && REG.tauxCreateur({ lien: 35, commun: 20, actifs: 210 }) === 35 && REG.tauxCreateur({ lien: 35, commun: null, actifs: 0 }) === null, 'paliers : 20 % ; 25 % dès 50 actifs ; 30 % dès 200 ; un taux de lien plus haut reste');
    dit(REG.tauxCreateur({ commun: 20, actifs: null }) === null, 'actifs du mois précédent pas lus ⇒ pas su (aucune commission devinée)');
    dit(REG.AFFILIATION_DUREE_MOIS === null && REG.dansLaDuree(NOW + 3000 * J, NOW) === true && REG.dansLaDuree(NOW + 400 * J, NOW, 12) === false, 'durée à vie par défaut ; réglable (12 mois ⇒ plus rien après)');
  });

  await essaie('E les versements', async () => {
    const ben = { type: 'createur', id: COCO.id, connect_compte: 'acct_1E', connect_pret: true };
    const base = { allume: true, stripe: true, beneficiaire: ben, transferts: [], seuilCentimes: 5000, maintenant: Date.parse('2027-01-10T12:00:00Z') };
    const s49 = SUIVI.decisionVersementAuto({ ...base, mois: [{ mois: '2026-12', resteCentimes: 4900 }] });
    dit(s49.rien === 'sous-seuil' && s49.centimes === 4900, '49 € ⇒ rien, reporté au mois suivant', JSON.stringify(s49));
    const s50 = SUIVI.decisionVersementAuto({ ...base, mois: [{ mois: '2026-12', resteCentimes: 5000 }] });
    dit(s50.verser && s50.verser.centimes === 5000, '50 € ⇒ UN virement', JSON.stringify(s50));
    const rejoue = SUIVI.decisionVersementAuto({ ...base, mois: [{ mois: '2026-12', resteCentimes: 2000 }, { mois: '2027-01', resteCentimes: 6000 }], transferts: [{ cle: s50.verser.cle, etat: 'envoye' }] });
    dit(rejoue.rien === 'deja-ce-mois', 'mois rejoué ⇒ aucun second virement');
    const apres = SUIVI.decisionVersementAuto({ ...base, maintenant: Date.parse('2027-02-10T12:00:00Z'), mois: [{ mois: '2026-12', resteCentimes: -1000 }, { mois: '2027-01', resteCentimes: 7000 }], transferts: [{ cle: s50.verser.cle, etat: 'envoye' }] });
    dit(apres.verser && apres.verser.centimes === 6000, 'remboursé après versement ⇒ déduit du solde suivant (70 − 10 = 60 €)', JSON.stringify(apres));
    const neg = SUIVI.decisionVersementAuto({ ...base, mois: [{ mois: '2026-12', resteCentimes: -3000 }, { mois: '2027-01', resteCentimes: 1000 }] });
    dit(neg.rien === 'a-reprendre' && neg.centimes === -2000, 'solde négatif ⇒ rien ne part, dit (« à reprendre »), jamais caché');
    delete process.env.AFFILIATION_VIREMENTS_AUTO;
    dit(REG.virementsAutoPermis() === false, 'interrupteur maître absent ⇒ virements automatiques éteints (le virement de Julien reste le chemin)');
    process.env.AFFILIATION_VIREMENTS_AUTO = '1';
    dit(REG.virementsAutoPermis() === true, '« 1 » seulement l’allume');
    delete process.env.AFFILIATION_VIREMENTS_AUTO;
    // L'utilisateur qui choisit « Recevoir en argent » : même seuil de 50 €.
    const G = (n, c) => ({ facture: 'in_u' + n, filleul: 'f' + n, montant_centimes: c, facture_centimes: c * 5, paye_le: iso(NOW - 60 * J), due_le: iso(NOW - 30 * J), annulee_le: null });
    const choix = [{ mode: 'virement', le: iso(NOW - 90 * J) }];
    const c49 = PR.chiffresParrain({ gains: [G(1, 2450), G(2, 2450)], choix, verifies: new Set(['f1', 'f2']), versements: [], maintenant: NOW, abonne: true });
    const c50 = PR.chiffresParrain({ gains: [G(1, 2500), G(2, 2500)], choix, verifies: new Set(['f1', 'f2']), versements: [], maintenant: NOW, abonne: true });
    dit(c49.virementPret === false && c50.virementPret === true, 'un utilisateur qui choisit l’argent : 49 € ⇒ pas encore ; 50 € ⇒ à verser', JSON.stringify([c49.aVerserCentimes, c50.aVerserCentimes]));
    dit(PR.MODE_DEFAUT === 'credit', 'par défaut : déduit de l’abonnement');
  });

  await essaie('F l’accès gratuit du créateur', async () => {
    const ech = NOW + 30 * J;
    const p = { id: 'p1', type: 'createur', acces_echeance: iso(ech), acces_ferme_le: null };
    const paye = { partenaire: 'p1', filleul: 'f1', montant_centimes: 400, facture_centimes: 1999, rembourse_centimes: 0, paye_le: iso(NOW + 5 * J), annulee_le: null };
    dit(SUIVI.etatAcces(p, [paye], NOW + 10 * J).etat === 'confirme', '1 client payé dans le mois ⇒ accès gardé');
    dit(SUIVI.decisionPassageAcces(p, [], ech - 6 * J).prevenir === 'j7', 'aucun client : prévenu 7 jours avant');
    const fin = SUIVI.decisionPassageAcces(p, [], ech + 1000);
    dit(fin.fermer === true && fin.prevenir === 'j0', 'aucun client à l’échéance ⇒ accès coupé, prévenu le jour même');
    dit(SUIVI.decisionPassageAcces(p, [{ ...paye, annulee_le: iso(NOW + 6 * J), annulee_raison: 'remboursement' }], ech + 1000).fermer === true, 'un client remboursé ne compte pas');
    dit(REG.REGLAGES_AFFILIATION.createurMinClients === 1 && REG.REGLAGES_AFFILIATION.accesGratuitMois === 1, 'réglages en un endroit : 1 client, 1 mois');
    const { illimiteOuvertAuxClients } = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    const r = await admin({ action: 'creer', nom: 'Plan Test', code: 'PLANTEST' });
    const pt = db.t.partenaires.find((x) => x.code === 'PLANTEST');
    const CPT = nouveauCompte(777);
    pt.acces_compte = CPT;
    const pl = await planServeur(CPT, { obligatoire: true });
    dit(r.code === 200 && pl.plan === (illimiteOuvertAuxClients() ? 'illimite' : 'pro'), `créateur accepté : ${illimiteOuvertAuxClients() ? 'l’offre complète (24,99 €)' : 'tout ce qui est ouvert (19,99 €) tant que 24,99 € est « Bientôt »'}`, pl.plan);
  });

  await essaie('G la remise du filleul : UNE, la meilleure', async () => {
    const coupons = { vrm_bienvenue_mois: { percent_off: 10, duration: 'once' } };
    const stripeApi = async (m, chemin) => { const id = decodeURIComponent(chemin.split('/')[1] || ''); const c = coupons[id]; return c ? { ok: true, data: { id, valid: true, ...c } } : { ok: false, data: {} }; };
    const sans = await OFF.remisePremierPaiement({ stripeApi, places: async () => null });
    dit(sans && sans.coupon === 'vrm_bienvenue_mois' && sans.premierMoisSeul, 'plus de place de lancement : −10 % le premier mois (le coupon existant)', JSON.stringify(sans));
    const prem = await OFF.remisePremierPaiement({ stripeApi, filleul: async () => 'VRM_PARRAINAGE_10', places: async () => ({ restantes: 85, restantesPremiers: 5 }) });
    dit(prem && prem.coupon === 'vrm_premiers_vie' && prem.pourcent === 30 && !prem.premierMoisSeul, 'parmi les 20 premiers : −30 % à vie DÈS le 1er mois, sans le −10 %', JSON.stringify(prem));
    const lanc = await OFF.remisePremierPaiement({ stripeApi, filleul: async () => 'VRM_PARRAINAGE_10', places: async () => ({ restantes: 40, restantesPremiers: 0 }) });
    dit(lanc && lanc.coupon === 'vrm_lancement_vie', 'du 21e au 100e : −10 % à vie (meilleur que −10 % un mois)', JSON.stringify(lanc));
    const appels = [];
    const sApi = async (m, chemin, corps) => { appels.push({ m, chemin, corps }); return { ok: true, data: {} }; };
    void sApi;
  });

  await essaie('H premier lien, sources, virements du mois', async () => {
    const st = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
    LIEN.accepterCodePartenaire(st, 'COCO', NOW);
    LIEN.garderCodePartenaire(st, '?partenaire=LEO', '/', NOW + 10 * J);
    dit(LIEN.codePartenaireGarde(st, NOW + 11 * J) === 'COCO', 'un second lien ne remplace pas le premier');
    const u = { id: JULES, created_at: iso(NOW - 2 * J) };
    const r1 = await affPost(JULES, { action: 'attribution', utm: { utm_source: 'TikTok', utm_campaign: 'noel 2026' }, lien: { code: 'JULESKICKS-TIKTOK', sorte: 'parrain', arrive_le: iso(NOW - 3 * J) } });
    const r2 = await affPost(JULES, { action: 'attribution', utm: { utm_source: 'instagram' } });
    const at = db.t.affiliation_attributions.filter((x) => x.owner === JULES);
    dit(r1.code === 200 && r2.code === 200 && at.length === 1 && at[0].utm_source === 'tiktok' && at[0].utm_campaign === 'noel-2026' && at[0].lien_code === 'JULESKICKS-TIKTOK', 'sources rangées UNE fois (la première gagne), propres', JSON.stringify(at));
    void u;
    // IBAN : saisi par le bénéficiaire, chiffré, masqué ; lu par Julien seul, journalisé.
    const IBAN = 'FR7630006000011234567890189';
    const pi = await affPost(JULES, { action: 'iban', iban: 'fr76 3000 6000 0112 3456 7890 189', titulaire: 'Jules Martin' });
    const ligne = db.t.affiliation_iban.find((x) => x.beneficiaire === 'pr-' + JULES);
    dit(pi.code === 200 && ligne && !JSON.stringify(ligne).includes('0112345') && !JSON.stringify(ligne).includes('Jules Martin') && ligne.fin4 === '0189', 'IBAN rangé CHIFFRÉ (ni l’IBAN ni le titulaire en clair dans la base)', JSON.stringify(ligne).slice(0, 120));
    dit((await affPost(JULES, { action: 'iban', iban: 'FR7630006000011234567890188', titulaire: 'Jules' })).corps.raison === 'iban', 'un IBAN à la clé fausse : refusé');
    const mi = await affGet(JULES, { quoi: 'mon-iban' });
    dit(mi.code === 200 && mi.corps.iban.masque === 'FR•• •••• 0189' && !JSON.stringify(mi.corps).includes('3000'), 'le bénéficiaire le relit masqué seulement');
    dit((await affPost(MAX, { action: 'iban-voir', beneficiaire: 'pr-' + JULES })).code === 403, 'un autre compte ne le lit pas');
    const n0 = db.t.affiliation_journal.length;
    const v = await affPost(JULIEN, { action: 'iban-voir', beneficiaire: 'pr-' + JULES });
    dit(v.code === 200 && v.corps.iban === IBAN && v.corps.titulaire === 'Jules Martin' && db.t.affiliation_journal.length === n0 + 1, 'Julien « Copier » : l’IBAN en entier, la lecture écrite au journal');
    const sansCle = process.env.AFFILIATION_IBAN_CLE; delete process.env.AFFILIATION_IBAN_CLE;
    dit((await affPost(JULES, { action: 'iban', iban: IBAN, titulaire: 'Jules Martin' })).corps.raison === 'ferme', 'sans clé de chiffrement : rien accepté (fermé, dit)');
    process.env.AFFILIATION_IBAN_CLE = sansCle;
    const vm = await affGet(JULIEN, { quoi: 'virements' });
    dit(vm.code === 200 && Array.isArray(vm.corps.aPayer) && typeof vm.corps.totalCentimes === 'number' && vm.corps.seuilCentimes === 5000, 'les virements du mois : la liste, le total, le seuil', JSON.stringify(vm.corps).slice(0, 200));
    const coco = vm.corps.aPayer.find((x) => x.code === 'COCO') || vm.corps.sousSeuil.find((x) => x.code === 'COCO');
    dit(!!coco && /^VRM C-COCO-\d{6}$/.test(coco.reference), 'Coco y est avec sa référence de virement', JSON.stringify(coco));
    dit(IB.ibanPropre('DE82370400440123456789') === 'DE82370400440123456789' && IB.ibanPropre('DE82370400440123456780') === '', 'la clé modulo 97 est vérifiée');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
