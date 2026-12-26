// Audit D9 (24 déc., vérification des abonnements) — AUCUNE REMISE « À VIE » SANS SA PLACE PROUVÉE.
// CGV art. 3 « Offre de lancement » : 30 % à vie du 1er au 20e abonné payant, 10 % à vie du 21e au 100e ; « les abonnés
// suivants bénéficient d'une réduction de 10 % sur leur premier mois ». Avant : à la 101e place la base rend `null`, et
// `Number.isInteger(rang) &&` empêchait de retirer le coupon `vrm_lancement_vie` posé au paiement (quand l'écran disait
// encore « 1 place ») : le 101e gardait −10 % À VIE.
// EXÉCUTE le VRAI webhook `invoice.paid` (api/compte.js, signé) sur un faux Stripe et une fausse base (RPC
// `vrm_lancement_place`) et regarde ce qui est ÉCRIT chez Stripe sur l'abonnement :
//   L1 101e (la base rend null) avec −10 % à vie sur la facture ⇒ le coupon est RETIRÉ (discounts vidé), réponse 200 ;
//   L2 101e avec −30 % à vie sur la facture (la 20e place perdue puis tout plein) ⇒ retiré aussi ;
//   L3 rang pas su : 063 absente (404) ⇒ retiré, 200 ; base en panne (500) ⇒ retiré ET 503 (Stripe rejoue) ;
//   L4 rang illisible (texte) ⇒ retiré ;
//   L5 le droit est gardé : rang 50 ⇒ −10 % à vie posé ; rang 7 avec −10 % sur la facture ⇒ remplacé par −30 % ;
//   L6 rien à retirer : 101e sans coupon à vie (premier mois seulement) ⇒ aucune écriture ; facture à 0 € ⇒ rien.
// `--prouve` (par défaut) : des MUTATIONS de api/_lib/offres-serveur.js doivent chacune rendre du rouge.
// Aucune donnée réelle : tout est inventé ici.
'use strict';
const path = require('path');
const B = require('./_banc-abonnements.cjs');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const SILENCE = process.env.AUDIT_SILENCE === '1';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!SILENCE || !c) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

const C30 = { id: 'vrm_premiers_vie', object: 'coupon', valid: true, percent_off: 30, duration: 'forever' };
const C10 = { id: 'vrm_lancement_vie', object: 'coupon', valid: true, percent_off: 10, duration: 'forever' };
const CMOIS = { id: 'vrm_bienvenue_mois', object: 'coupon', valid: true, percent_off: 10, duration: 'once' };
const facture = (n, coupon, montant = 899) => ({ id: 'in_L' + n, object: 'invoice', customer: 'cus_L' + n, amount_paid: montant, status: 'paid', attempt_count: 1,
  billing_reason: 'subscription_create', status_transitions: { paid_at: Math.floor(Date.now() / 1000) },
  parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_L' + n, metadata: {} } },
  discounts: coupon ? ['di_L' + n] : [], total_discount_amounts: coupon ? [{ amount: 100, discount: { id: 'di_L' + n, coupon: { id: coupon } } }] : [],
  lines: { data: [{ metadata: { plan: 'pro' } }] } });

(async () => {
  const m = B.monde();
  m.coupons = { vrm_premiers_vie: C30, vrm_lancement_vie: C10, vrm_bienvenue_mois: CMOIS };
  const rangs = {};   // owner → réponse de la RPC
  m.rpcLancement = (owner) => rangs[owner] || { status: 200, corps: null };
  for (let n = 1; n <= 12; n++) {
    m.abos[B.uid(100 + n)] = { statut: 'active', client_stripe: 'cus_L' + n, abonnement_stripe: 'sub_L' + n, evenement_ts: 0, maj: null };
    m.subs['sub_L' + n] = { id: 'sub_L' + n, object: 'subscription', customer: 'cus_L' + n, status: 'active', metadata: { owner: B.uid(100 + n) }, discounts: [] };
    m.users[B.uid(100 + n)] = { email: `l${n}@exemple.test` };
  }
  const { webhook } = await B.charger(RACINE, m);
  const payer = async (n, coupon, montant) => { const r = await webhook({ type: 'invoice.paid', objet: facture(n, coupon, montant) }); if (process.env.AUDIT_DEBUG) console.log(n, r.code, JSON.stringify(r.corps)); return r.code; };
  const ecrits = (n) => m.stripe.filter((x) => x.meth === 'POST' && x.chemin === 'subscriptions/sub_L' + n);
  const retire = (n) => ecrits(n).some((x) => x.corps.has('discounts') && x.corps.get('discounts') === '');
  const pose = (n) => (ecrits(n).map((x) => x.corps.get('discounts[0][coupon]')).filter(Boolean).pop() || null);

  // L1 — le 101e avec −10 % à vie.
  const c1 = await payer(1, 'vrm_lancement_vie');
  dit(c1 === 200 && retire(1) && !pose(1), 'L1 le 101e (base pleine : null) payé avec −10 % à vie ⇒ coupon retiré de SON abonnement, 200', `code ${c1}, écrits ${JSON.stringify(ecrits(1).map((x) => String(x.corps)))}`);
  // L2 — le 101e avec −30 % à vie.
  const c2 = await payer(2, 'vrm_premiers_vie');
  dit(c2 === 200 && retire(2) && !pose(2), 'L2 le 101e payé avec −30 % à vie ⇒ retiré aussi', `code ${c2}`);
  // L3 — rang pas su.
  m.rpcLancement = null;
  const c3 = await payer(3, 'vrm_lancement_vie');
  dit(c3 === 200 && retire(3), 'L3 063 absente (RPC 404) : rang pas su ⇒ rien n’est accordé, coupon retiré', `code ${c3}`);
  m.rpcLancement = (owner) => rangs[owner] || { status: 200, corps: null };
  rangs[B.uid(104)] = { status: 500, corps: { message: 'panne' } };
  const c4 = await payer(4, 'vrm_lancement_vie');
  dit(c4 === 503 && retire(4), 'L3 base en panne (RPC 500) ⇒ coupon retiré ET 503 (Stripe rejoue, la place prouvée au rejeu repose SA remise)', `code ${c4}`);
  rangs[B.uid(104)] = { status: 200, corps: 42 };
  const c4b = await payer(4, 'vrm_lancement_vie');
  dit(c4b === 200 && pose(4) === 'vrm_lancement_vie', 'L3 … rejoué avec la base revenue (rang 42) ⇒ −10 % à vie reposé', `code ${c4b}, posé ${pose(4)}`);
  // L4 — rang illisible.
  rangs[B.uid(105)] = { status: 200, corps: '"cent-un"' };   // un JSON valide qui n'est pas un rang
  const c5 = await payer(5, 'vrm_lancement_vie');
  dit(c5 === 200 && retire(5) && !pose(5), 'L4 rang illisible ⇒ coupon retiré', `code ${c5}`);
  // L5 — le droit est gardé.
  rangs[B.uid(106)] = { status: 200, corps: 50 };
  const c6 = await payer(6, 'vrm_lancement_vie');
  dit(c6 === 200 && pose(6) === 'vrm_lancement_vie' && !retire(6), 'L5 rang 50 ⇒ −10 % à vie posé (jamais retiré)', `code ${c6}, posé ${pose(6)}`);
  rangs[B.uid(107)] = { status: 200, corps: 7 };
  const c7 = await payer(7, 'vrm_lancement_vie');
  dit(c7 === 200 && pose(7) === 'vrm_premiers_vie', 'L5 rang 7 payé avec −10 % ⇒ remplacé par −30 % à vie', `code ${c7}, posé ${pose(7)}`);
  rangs[B.uid(108)] = { status: 200, corps: 100 };
  const c8 = await payer(8, 'vrm_lancement_vie');
  dit(c8 === 200 && pose(8) === 'vrm_lancement_vie' && !retire(8), 'L5 la 100e place garde −10 % à vie', `code ${c8}, posé ${pose(8)}`);
  // L6 — rien à retirer.
  const c9 = await payer(9, 'vrm_bienvenue_mois');
  dit(c9 === 200 && ecrits(9).length === 0, 'L6 101e payé avec le −10 % du premier mois seulement ⇒ aucune écriture chez Stripe', `code ${c9}, écrits ${ecrits(9).length}`);
  const c10 = await payer(10, 'vrm_lancement_vie', 0);
  dit(c10 === 200 && ecrits(10).length === 0, 'L6 facture à 0 € (crédit qui couvre tout) ⇒ rien ne bouge', `code ${c10}, écrits ${ecrits(10).length}`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (ko || SILENCE || process.argv.includes('--sans-preuve')) process.exit(ko ? 1 : 0);
  console.log('\n── Mutations (chacune doit rendre du rouge)');
  const F = 'api/_lib/offres-serveur.js';
  const restees = B.prouverMutations(__filename, RACINE, [
    ['l’ancienne garde (le retrait exige un rang entier)', F, (s) => s.replace('  if (!coupon) return retirer();', '  if (!coupon) return Number.isInteger(rang) ? retirer() : { ok: true, rang: null };')],
    ['063 absente ⇒ on garde tout', F, (s) => s.replace("if (r.status === 404) return retirer();", "if (r.status === 404) return { ok: true, rang: null };")],
    ['panne ⇒ on garde le coupon', F, (s) => s.replace('if (!r.ok) return aVie ? retirer(true) : { ok: false };', 'if (!r.ok) return { ok: false };')],
    ['le −30 % n’est pas reconnu', F, (s) => s.replace('const aVie = vu.includes(COUPON_PREMIERS_VIE) || vu.includes(COUPON_LANCEMENT_VIE);', 'const aVie = vu.includes(COUPON_LANCEMENT_VIE);')],
    ['la place au-delà de 100 vaut −10 % à vie', 'api/_lib/offres-serveur.js', (s) => s.replace('  const coupon = couponDuRang(rang);', '  const coupon = couponDuRang(rang) || (rang === null ? { id: COUPON_LANCEMENT_VIE, pourcent: REMISE_LANCEMENT_POURCENT } : null);')],
  ]);
  process.exit(restees.length ? 1 : 0);
})().catch((e) => { console.log('❌ ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
