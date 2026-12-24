// Audit D5 (24 déc., vérification des abonnements) — UN PAIEMENT ÉCHOUÉ GARDE L'ACCÈS 14 JOURS AU PLUS, VÉRIFIÉ PAR LE SERVEUR.
// Avant : `planEffectif` traitait `past_due` comme vivant sans regarder la date : si Stripe réessayait plus de 14 jours, la
// base fermait (006 : `impaye_depuis` + 14 j) mais les routes serveur donnaient encore l'offre payée.
// EXÉCUTE la VRAIE route `?mode=permis` (api/compte.js → decisionServeur → planServeur, ligne `abonnements` lue par la clé
// de service) et `?mode=abonnement` (ligne lue avec la session), abonnement obligatoire :
//   I1 impayé depuis 13 jours ⇒ toujours l'offre payée (« pro ») ;
//   I2 impayé depuis 15 jours ⇒ « gratuit », sur les DEUX routes (alors que Stripe dit encore past_due) ;
//   I3 la borne : 14 jours moins une heure ⇒ payé ; 14 jours plus une heure ⇒ gratuit ;
//   I4 date du premier échec absente ⇒ comme la base (coalesce(…, now())) : l'accès reste ;
//   I5 un abonné à jour (`active`) n'est jamais touché, même avec une vieille date d'impayé.
// `--prouve` (par défaut) : des MUTATIONS doivent chacune rendre du rouge.
// Aucune donnée réelle : tout est inventé ici.
'use strict';
const path = require('path');
const B = require('./_banc-abonnements.cjs');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const SILENCE = process.env.AUDIT_SILENCE === '1';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!SILENCE || !c) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const J = 864e5, H = 36e5;

(async () => {
  const m = B.monde();
  m.obligatoire = true;
  const comptes = {
    a13: { st: 'past_due', depuis: Date.now() - 13 * J }, a15: { st: 'past_due', depuis: Date.now() - 15 * J },
    bornePlus: { st: 'past_due', depuis: Date.now() - 14 * J - H }, borneMoins: { st: 'past_due', depuis: Date.now() - 14 * J + H },
    sansDate: { st: 'past_due', depuis: null }, ajour: { st: 'active', depuis: Date.now() - 40 * J },
  };
  let n = 300;
  for (const [k, c] of Object.entries(comptes)) {
    const id = B.uid(++n); c.id = id; c.jwt = 'aa.bb.' + k;
    m.jetons[c.jwt] = { id, email: `${k}@exemple.test` };
    m.abos[id] = { statut: c.st, plan: 'pro', client_stripe: 'cus_' + k, abonnement_stripe: 'sub_' + k, fin_periode: new Date(Date.now() + 10 * J).toISOString(),
      annule_fin_periode: false, mode_test: false, impaye_depuis: c.depuis ? new Date(c.depuis).toISOString() : null, comptes_vendeurs: { plateforme: 'vinted' }, evenement_ts: 0, maj: null };
  }
  const { appel } = await B.charger(RACINE, m);
  const permis = async (k) => { const r = await appel({ method: 'POST', mode: 'permis', headers: { authorization: 'Bearer ' + comptes[k].jwt }, corps: { sorte: 'republier', site: 'vinted', verifier: true } }); return r.corps && r.corps.plan; };
  const abo = async (k) => { const r = await appel({ method: 'GET', mode: 'abonnement', headers: { authorization: 'Bearer ' + comptes[k].jwt } }); return r.corps ? (r.corps.plan !== undefined ? r.corps.plan : (r.corps.offre && r.corps.offre.plan)) : `code ${r.code}`; };

  const p13 = await permis('a13');
  dit(p13 === 'pro', 'I1 impayé depuis 13 jours ⇒ toujours l’offre payée (permis)', String(p13));
  const p15 = await permis('a15');
  dit(p15 === 'gratuit', 'I2 impayé depuis 15 jours ⇒ Gratuit (permis), même si Stripe dit encore past_due', String(p15));
  const a15 = await abo('a15'), a13 = await abo('a13');
  dit(a15 === 'gratuit' && a13 === 'pro', 'I2 … et la page Abonnement (ligne lue avec la session) dit la même chose', `15 j : ${a15} · 13 j : ${a13}`);
  const pm = await permis('borneMoins'), pp = await permis('bornePlus');
  dit(pm === 'pro' && pp === 'gratuit', 'I3 la borne : 14 j − 1 h ⇒ payé ; 14 j + 1 h ⇒ Gratuit', `${pm} · ${pp}`);
  const ps = await permis('sansDate');
  dit(ps === 'pro', 'I4 date du premier échec absente ⇒ l’accès reste (comme la base, 006)', String(ps));
  const pa = await permis('ajour');
  dit(pa === 'pro', 'I5 abonné à jour (active), vieille date d’impayé ⇒ jamais touché', String(pa));

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (ko || SILENCE || process.argv.includes('--sans-preuve')) process.exit(ko ? 1 : 0);
  console.log('\n── Mutations (chacune doit rendre du rouge)');
  const R = 'api/_lib/plan-regle.js', O = 'api/_lib/offres-serveur.js', W = 'api/compte.js';
  const restees = B.prouverMutations(__filename, RACINE, [
    ['past_due toujours vivant (l’avant)', R, (s) => s.replace("  if (st !== 'past_due') return true;", '  return true;')],
    ['30 jours au lieu de 14', R, (s) => s.replace('export const IMPAYE_ACCES_MS = 14 * 864e5;', 'export const IMPAYE_ACCES_MS = 30 * 864e5;')],
    ['la date n’est pas lue par le serveur', O, (s) => s.replace("    let x = await lire('statut,fin_periode,plan,comptes_vendeurs,impaye_depuis');", "    let x = await lire('statut,fin_periode,plan,comptes_vendeurs');")],
    ['la page Abonnement ne lit pas la date', W, (s) => s.replace('annule_fin_periode,mode_test,impaye_depuis&limit=1', 'annule_fin_periode,mode_test&limit=1')],
    ['date absente ⇒ coupé (plus strict que la base)', R, (s) => s.replace('return !Number.isFinite(d) || maintenant - d < IMPAYE_ACCES_MS;', 'return Number.isFinite(d) && maintenant - d < IMPAYE_ACCES_MS;')],
  ]);
  process.exit(restees.length ? 1 : 0);
})().catch((e) => { console.log('❌ ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
