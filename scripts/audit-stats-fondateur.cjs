#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// audit-stats-fondateur — LE PILOTAGE D'UN COUP D'ŒIL (22 déc. 2026, Julien : « améliore les statistiques de l'admin »)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// EXÉCUTE src/admin/fondateurRegles.js sur des abonnements Stripe INVENTÉS POUR LE BANC (aucune donnée réelle) et
// vérifie chaque calcul : MRR net / brut, ARR, par offre, par période, remises (pourcentage, montant, illisible ⇒
// « au plus »), prix illisible ⇒ « au moins », essai pas payant, historique sur 12 mois (payants, nouveaux, départs,
// churn), comparaison au mois d'avant, durée de vie, cohortes, entonnoir ; puis la route (api/_lib/admin-stats.js)
// EXÉCUTÉE : Stripe absent ⇒ `null` + raison, liste coupée ⇒ « pas su ». `--prouve` (ou défaut) : chaque MUTATION
// d'un calcul doit faire passer au ROUGE au moins un contrôle.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'src/admin/fondateurRegles.js');

const J = 864e5;
const MAINTENANT = Date.parse('2026-12-20T12:00:00+01:00');
const s = (iso) => Math.floor(Date.parse(iso) / 1000);
const prix = (cle, montant, intervalle = 'month', devise = 'eur') => ({ lookup_key: cle, unit_amount: montant, currency: devise, recurring: { interval: intervalle, interval_count: 1 } });
const abo = (id, o) => ({ id, customer: 'cus_' + id, livemode: true, status: o.statut || 'active', start_date: s(o.debut), trial_end: o.essai ? s(o.essai) : null,
  ended_at: o.fin ? s(o.fin) : null, canceled_at: o.fin ? s(o.fin) : null, discounts: o.remises || [], items: { data: [{ quantity: 1, price: o.prix }] } });
const coupon = (c, end = null) => ({ id: 'di_' + Math.random().toString(36).slice(2), end, coupon: c });

// LE JEU (inventé) :
const SUBS = [
  abo('a', { debut: '2026-09-03T10:00:00+02:00', prix: prix('vrm_toutes_mensuel', 2000) }),                                              // pro 20 €
  abo('b', { debut: '2026-10-05T10:00:00+02:00', prix: prix('vrm_toutes_mensuel', 2000), remises: [coupon({ percent_off: 30, name: 'Premiers' })] }), // 14 €
  abo('c', { debut: '2026-11-10T10:00:00+01:00', prix: prix('vrm_extension_mensuel', 1000) }),                                           // ext 10 €
  abo('d', { debut: '2026-12-02T10:00:00+01:00', prix: prix('vrm_toutes_annuel', 20000, 'year') }),                                       // 200/an = 1667
  abo('e', { debut: '2026-12-08T10:00:00+01:00', prix: prix('vrm_extension_mensuel', 1000), remises: [coupon({ amount_off: 300, currency: 'eur', name: 'Moins 3' })] }), // 7 €
  abo('f', { debut: '2026-10-01T10:00:00+02:00', fin: '2026-11-20T10:00:00+01:00', statut: 'canceled', prix: prix('vrm_toutes_mensuel', 2000) }),  // parti en nov.
  abo('g', { debut: '2026-12-15T10:00:00+01:00', essai: '2026-12-18T10:00:00+01:00', statut: 'canceled', fin: '2026-12-17T10:00:00+01:00', prix: prix('vrm_toutes_mensuel', 2000) }), // essai résilié : jamais payé
  abo('h', { debut: '2026-12-18T10:00:00+01:00', essai: '2026-12-21T10:00:00+01:00', statut: 'trialing', prix: prix('vrm_toutes_mensuel', 2000) }), // essai en cours
];

let rouges = 0, verts = 0;
const dit = (ok, quoi) => { if (ok) verts++; else { rouges++; if (!process.env.MUET) console.log('❌ ' + quoi); } };

async function controles(fichier) {
  rouges = 0; verts = 0;
  const R = await import(pathToFileURL(fichier).href + '?v=' + Math.random());
  const lus = SUBS.map((x) => R.abonnementLu(x, MAINTENANT));
  // F1 lecture d'un abonnement
  dit(lus[1].brutMois === 2000 && lus[1].netMois === 1400, 'F1 remise −30 % : net 14 €');
  dit(lus[4].netMois === 700, 'F1b remise −3 € : net 7 €');
  dit(lus[3].brutMois === 1667 && lus[3].periode === 'an' && lus[3].offre === 'pro', 'F1c annuel 200 € = 16,67 €/mois, offre pro');
  dit(lus[2].offre === 'extension', 'F1d offre extension');
  // F2 revenus
  const rv = R.revenusDetailles(lus);
  dit(rv.payants === 5, 'F2 cinq payants (essai, résilié, essai en cours écartés) — vu ' + rv.payants);
  dit(rv.mrrCentimes === 2000 + 1400 + 1000 + 1667 + 700, 'F2b MRR net = 67,67 € — vu ' + rv.mrrCentimes);
  dit(rv.mrrBrutCentimes === 2000 + 2000 + 1000 + 1667 + 1000, 'F2c MRR brut — vu ' + rv.mrrBrutCentimes);
  dit(rv.arrCentimes === rv.mrrCentimes * 12, 'F2d ARR = 12 × MRR');
  dit(rv.arpuCentimes === Math.round(rv.mrrCentimes / 5), 'F2e revenu par client');
  dit(rv.remiseMoisCentimes === 600 + 300, 'F2f remises 9 €/mois — vu ' + rv.remiseMoisCentimes);
  const pro = rv.parOffre.find((o) => o.offre === 'pro'), ext = rv.parOffre.find((o) => o.offre === 'extension');
  dit(pro && pro.n === 3 && pro.mrr === 2000 + 1400 + 1667 && ext && ext.n === 2 && ext.mrr === 1700, 'F2g par offre');
  const an = rv.parPeriode.find((p) => p.periode === 'an');
  dit(an && an.n === 1 && an.mrr === 1667, 'F2h par période (annuel)');
  const r30 = rv.remises.find((r) => r.pct === 30);
  dit(r30 && r30.n === 1 && r30.perteMois === 600, 'F2i remise −30 % : un abonné, 6 € perdus');
  dit(rv.borne === null, 'F2j tout lisible ⇒ pas de borne');
  // F3 bornes
  const illisible = R.revenusDetailles([...lus, R.abonnementLu(abo('x', { debut: '2026-12-01T10:00:00+01:00', prix: prix('vrm_toutes_mensuel', 2000, 'month', 'usd') }), MAINTENANT)]);
  dit(illisible.borne === 'auMoins' && illisible.ecartes === 1 && illisible.mrrCentimes === rv.mrrCentimes, 'F3 autre devise ⇒ écartée, « au moins »');
  const inconnue = R.revenusDetailles([...lus, R.abonnementLu(abo('y', { debut: '2026-12-01T10:00:00+01:00', prix: prix('vrm_toutes_mensuel', 2000), remises: ['di_pas_developpe'] }), MAINTENANT)]);
  dit(inconnue.borne === 'auPlus' && inconnue.remiseInconnue === 1, 'F3b remise illisible ⇒ « au plus »');
  const finie = R.abonnementLu(abo('z', { debut: '2026-10-01T10:00:00+02:00', prix: prix('vrm_toutes_mensuel', 2000), remises: [coupon({ percent_off: 50 }, s('2026-12-01T00:00:00+01:00'))] }), MAINTENANT);
  dit(finie.netMois === 2000, 'F3c remise finie ⇒ plus comptée');
  dit(R.revenusDetailles([]).arpuCentimes === null, 'F3d aucun payant ⇒ revenu par client « pas su »');
  // F4 historique
  const h = R.historiqueMensuel(lus, { maintenant: MAINTENANT, mois: 12 });
  const m = (ym) => h.find((x) => x.ym === ym);
  dit(h.length === 12 && h[11].ym === '2026-12' && h[0].ym === '2026-01', 'F4 douze mois de Paris, le dernier = décembre');
  dit(m('2026-12').nouveaux === 2 && m('2026-12').payants === 5, 'F4b décembre : 2 nouveaux (d, e), 5 payants — vu ' + m('2026-12').nouveaux + '/' + m('2026-12').payants);
  dit(m('2026-11').departs === 1 && m('2026-11').payantsDebut === 3 && m('2026-11').churn === 33.3, 'F4c novembre : 1 départ sur 3 ⇒ 33,3 % — vu ' + m('2026-11').churn);
  dit(m('2026-11').payants === 3 && m('2026-11').mrrCentimes === 2000 + 1400 + 1000, 'F4d fin novembre : 3 payants, 44 € — vu ' + m('2026-11').mrrCentimes);
  dit(m('2026-08').churn === null && m('2026-08').payants === 0, 'F4e août : aucun payant ⇒ churn « pas su »');
  dit(m('2026-12').departs === 0, 'F4f un essai résilié avant sa fin n’est pas un départ');
  // F5 comparaison
  dit(JSON.stringify(R.comparer(150, 100)) === JSON.stringify({ delta: 50, pct: 50 }), 'F5 +50 %');
  dit(R.comparer(5, 0).pct === null && R.comparer(5, 0).delta === 5, 'F5b avant 0 ⇒ % « pas su »');
  dit(R.comparer(null, 3) === null && R.comparer(3, null) === null, 'F5c un côté pas su ⇒ rien');
  dit(R.comparer(80, 100).pct === -20, 'F5d baisse −20 %');
  // F6 durée de vie
  const d = R.dureeDeVie(lus, h, 1000, MAINTENANT);
  dit(d.departsMesures === 1 && d.mesureeMois === 1.6, 'F6 durée mesurée : f, 1 oct. → 20 nov. ≈ 1,6 mois — vu ' + d.mesureeMois);
  dit(d.churnMoyen === 16.7 && d.estimeeMois === 6, 'F6b durée estimée = 1 ÷ churn moyen (octobre 0 %, novembre 33,3 % ⇒ 16,7 %) ≈ 6 mois — vu ' + d.estimeeMois);
  dit(d.valeurClientCentimes === 6000, 'F6c valeur d’un client = 10 € × 6 mois');
  dit(R.dureeDeVie([], [], 1000, MAINTENANT).estimeeMois === null, 'F6d sans churn ⇒ durée « pas su »');
  // F7 cohortes
  const comptes = [{ id: 'u1', cree: Date.parse('2026-10-04T10:00:00+02:00') }, { id: 'u2', cree: Date.parse('2026-10-20T10:00:00+02:00') }, { id: 'u3', cree: Date.parse('2026-10-25T10:00:00+02:00') }, { id: 'u4', cree: Date.parse('2026-12-10T10:00:00+01:00') }];
  const liens = new Map([['u1', ['cus_b']], ['u2', ['cus_f']], ['u4', ['cus_g']]]);
  const co = R.cohortes(comptes, liens, lus, { maintenant: MAINTENANT, mois: 6 });
  const oct = co.find((x) => x.ym === '2026-10'), dec = co.find((x) => x.ym === '2026-12');
  dit(oct.inscrits === 3 && oct.devenusPayants === 2 && oct.encorePayants === 1, 'F7 octobre : 3 inscrits, 2 payants un jour, 1 encore — vu ' + JSON.stringify(oct));
  dit(oct.tauxPayant === 66.7 && oct.tauxGarde === 50, 'F7b taux 66,7 % et 50 %');
  dit(dec.inscrits === 1 && dec.devenusPayants === 0 && dec.tauxGarde === null, 'F7c décembre : essai résilié ⇒ pas payant, gardés « pas su »');
  dit(R.cohortes(comptes, null, lus, { maintenant: MAINTENANT }) === null, 'F7d pas de lien compte → Stripe ⇒ rien');
  // F8 entonnoir
  const e = R.entonnoirFondateur({ inscrits: 200, extension: 100, essais: 20, essaisPayants: 5, payants: 10 });
  dit(e.etapes[1].taux === 50 && e.etapes[2].taux === 20 && e.etapes[3].taux === 50 && e.essaiPayant === 25, 'F8 entonnoir : taux par étape et essai → payant');
  const e2 = R.entonnoirFondateur({ inscrits: 200, extension: null, essais: 20, essaisPayants: null, payants: 10 });
  dit(e2.etapes[1].n === null && e2.etapes[2].taux === 10 && e2.essaiPayant === null, 'F8b étape pas lue ⇒ « — », le taux suivant sur la dernière lue');
  // F9 le bloc entier
  const b = R.blocFondateur({ subs: [...SUBS, { ...abo('t', { debut: '2026-12-01T10:00:00+01:00', prix: prix('vrm_toutes_mensuel', 2000) }), livemode: false }, abo('moi', { debut: '2026-12-01T10:00:00+01:00', prix: prix('vrm_toutes_mensuel', 2000) })],
    exclusClients: new Set(['cus_moi']), maintenant: MAINTENANT });
  dit(b.revenus.payants === 5, 'F9 le propriétaire et le mode test écartés — vu ' + b.revenus.payants);
  dit(b.comparaison.payants && b.comparaison.payants.delta === 2, 'F9b payants vs novembre : +2');
  dit(b.essais.total === 2 && b.essais.enCours === 1 && b.essais.payants === 0, 'F9c essais : 2, 1 en cours, 0 payant — vu ' + JSON.stringify(b.essais));
  dit(R.blocFondateur({ subs: null, maintenant: MAINTENANT }) === null, 'F9d Stripe pas lu ⇒ null');
  return rouges;
}

async function route() {
  const { calculerStats } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/admin-stats.js')).href);
  const env = { SUPABASE_URL: 'https://banc.invalid', SUPABASE_SERVICE_KEY: 'cle-banc' };
  const fetcher = async (u) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => (/auth\/v1\/admin\/users/.test(String(u)) ? { users: [] } : []) });
  const r1 = await calculerStats({ proprio: '11111111-1111-1111-1111-111111111111', env, fetcher, stripeBranche: false, maintenant: MAINTENANT });
  dit(r1.fondateur === null && r1.raisons.fondateur === 'stripe-absent', 'R1 Stripe absent ⇒ fondateur null + raison');
  const coupe = async (meth, chemin, p) => ({ ok: true, data: { data: chemin === 'subscriptions' && p.status === 'all' ? [SUBS[0]] : [], has_more: chemin === 'subscriptions' && p.status === 'all' } });
  const r2 = await calculerStats({ proprio: '11111111-1111-1111-1111-111111111111', env, fetcher, stripeBranche: true, stripeApi: coupe, maintenant: MAINTENANT });
  dit(r2.fondateur === null && r2.raisons.fondateur === 'stripe-muet', 'R2 liste Stripe coupée ⇒ « pas su », jamais un MRR trop bas');
  let vuExpand = false;
  const plein = async (meth, chemin, p) => { if (chemin === 'subscriptions' && p.status === 'all') vuExpand = JSON.stringify(p.expand) === '["data.discounts"]'; return { ok: true, data: { data: chemin === 'subscriptions' && p.status === 'all' ? SUBS : [], has_more: false } }; };
  const r3 = await calculerStats({ proprio: '11111111-1111-1111-1111-111111111111', env, fetcher, stripeBranche: true, stripeApi: plein, maintenant: MAINTENANT });
  dit(r3.fondateur && r3.fondateur.revenus.mrrCentimes === 6767 && vuExpand, 'R3 route : MRR 67,67 €, remises demandées (`expand`)');
}

const MUTATIONS = [
  ['net ignore la remise %', 'net = net * (1 - r.pct / 100)', 'net = net'],
  ['montant de remise non mensualisé', 'net = net - r.offCentimes / (periodeMois || 1)', 'net = net - r.offCentimes * 12'],
  ['annuel compté comme mensuel', "const MOIS_PAR = { month: 1, year: 12,", "const MOIS_PAR = { month: 1, year: 1,"],
  ['essai compté payant', "export const STATUTS_PAYANTS = Object.freeze(['active', 'past_due']);", "export const STATUTS_PAYANTS = Object.freeze(['active', 'past_due', 'trialing']);"],
  ['prix illisible compté', 'if (a.brutMois == null) { ecartes += 1; continue; }', 'if (a.brutMois == null) { continue; }'],
  ['ARR faux', 'arrCentimes: n || !ecartes ? net * 12 : null', 'arrCentimes: n || !ecartes ? net * 10 : null'],
  ['remise finie comptée', 'if (fin != null && fin <= maintenant) continue;', ''],
  ['essai résilié = départ', 'if (a.fin != null && a.fin <= a.passage) return false;', ''],
  ['churn sur la fin du mois', 'churn: payantsDebut ? Math.round((departs / payantsDebut)', 'churn: payantsFin ? Math.round((departs / payantsFin)'],
  ['churn 0 au lieu de pas su', 'churn: payantsDebut ? Math.round((departs / payantsDebut) * 1000) / 10 : null', 'churn: payantsDebut ? Math.round((departs / payantsDebut) * 1000) / 10 : 0'],
  ['comparaison % sur 0', "pct: Number(avant) ? Math.round", "pct: true ? Math.round"],
  ['durée estimée inversée', 'Math.round((100 / churnMoyen) * 10) / 10', 'Math.round((churnMoyen / 100) * 10) / 10'],
  ['cohorte : essai = payant', "if (abos.some((a) => aPaye(a, maintenant))) m.devenusPayants += 1;", "if (abos.length) m.devenusPayants += 1;"],
  ['entonnoir : taux sur le début', 'e.taux = e.n != null && avant ? Math.round((e.n / avant)', 'e.taux = e.n != null && etapes[0].n ? Math.round((e.n / etapes[0].n)'],
  ['mode test gardé', '!(testExclus && s.livemode === false)', 'true'],
  ['mois de Paris décalé', "return out;\n}\n\n// ── L'OFFRE", "out.pop(); out.unshift(moisPrecedent(out[0])); return out;\n}\n\n// ── L'OFFRE"],
];

(async () => {
  const r = await controles(SOURCE);
  await route();
  console.log(`audit-stats-fondateur : ${verts} verts, ${rouges} rouge(s)`);
  if (rouges) process.exit(1);
  const src = fs.readFileSync(SOURCE, 'utf8');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-fond-'));
  let ratees = 0;
  process.env.MUET = '1';
  for (const [nom, de, vers] of MUTATIONS) {
    if (!src.includes(de)) { console.log('❌ mutation introuvable : ' + nom); ratees++; continue; }
    const f = path.join(tmp, 'm' + Math.random().toString(36).slice(2) + '.mjs');
    fs.writeFileSync(f, src.replace(de, vers));
    let n = 0; try { n = await controles(f); } catch (_) { n = 1; }
    if (!n) { console.log('❌ mutation restée verte : ' + nom); ratees++; } else console.log('✅ mutation rouge : ' + nom);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (ratees) { console.log(`${ratees} mutation(s) ratée(s)`); process.exit(1); }
  console.log(`Tout est vert (${MUTATIONS.length} mutations rouges).`);
})().catch((e) => { console.error(e); process.exit(1); });
