#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LES STATISTIQUES DU PARRAIN (22 déc. 2026, demande de Julien)
//         node scripts/audit-parrainage-stats.cjs        (BANC_RACINE=<arbre> pour juger un autre code)
//
// « le parrain doit aussi avoir des statistiques… des prochains paiements qu'il aura si les personnes payent, une
// notification quand son filleul paye… une cagnotte qui grossit… il touche 2 € par client [Extension 10 €]… suivre
// l'évolution, si les personnes prennent un abonnement au-dessus ou pas ». Tout est EXÉCUTÉ :
//   T1 le gain = 20 % du montant PAYÉ de la facture (10 € ⇒ 2 €, 20 € ⇒ 4 €, 9 € ⇒ 1,80 €, 100 € ⇒ 20 €, 200 € ⇒ 40 €),
//      hors remboursement (prorata, tout rendu ⇒ 0) — `decisionGain` + `gainNet` ;
//   T2 les prochains gains (ESTIMATIONS) suivent l'offre en cours : mensuel, annuel, essai (−10 %), remise à vie,
//      résilié ⇒ rien, date inconnue ⇒ « — » compté à part ; le total est « au moins » ;
//   T3 la courbe : cumul par mois, sans trou, annulé exclu, dernier point = le total gagné ;
//   T4 la cagnotte : disponible = à créditer + à verser — la MÊME règle que la liste « à verser » de Julien ;
//   T5 « Ton filleul a payé » : UNE notification par facture (rejouée, simultanée : une seule) ;
//   T6 l'évolution d'offre : hausse ⇒ une notification (une par changement, rejeu compris) ; baisse, résiliation ⇒
//      une ligne d'historique, aucune notification ;
//   T7 « Gain disponible » : une fois par facture, jamais pour un gain en attente ou en vérification ;
//   T8 les textes des notifications : 5 langues, jamais d'identifiant, « Filleul 2 » ou le prénom montré.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');

const R = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

process.env.SUPABASE_URL = 'https://faux.supabase.test';
process.env.SUPABASE_SERVICE_KEY = 'service-faux';
const J = 86400e3;
const NOW = Date.UTC(2027, 0, 20, 12);
const P = '11111111-1111-4111-8111-111111111111', F = '22222222-2222-4222-8222-222222222222';
const iso = (t) => new Date(t).toISOString();

// ── Une fausse table app_data (le journal), avec le comparer-et-échanger sur data->>rev ──
let lignes = {}, latence = 0;
const rep = (c, s = 200) => new Response(c == null ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const attendre = () => new Promise((r) => setTimeout(r, latence));
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url)); const m = (o.method || 'GET').toUpperCase();
  if (!u.includes('/rest/v1/app_data')) return rep([], 200);
  const owner = (/owner=eq\.([^&]+)/.exec(u) || [])[1], id = (/id=eq\.([^&]+)/.exec(u) || [])[1];
  await attendre();
  if (m === 'GET') { const l = lignes[`${owner}|${id}`]; return rep(l ? [{ data: JSON.parse(JSON.stringify(l.data)) }] : []); }
  if (m === 'POST') { const r = JSON.parse(o.body)[0]; const k = `${r.owner}|${r.id}`; if (lignes[k]) return rep({ code: '23505' }, 409); lignes[k] = { data: r.data }; return rep(null, 201); }
  if (m === 'PATCH') {
    const k = `${owner}|${id}`; const rev = Number((/data->>rev=eq\.(\d+)/.exec(u) || [])[1]);
    const l = lignes[k]; if (!l || Number(l.data.rev) !== rev) return rep([]);
    l.data = JSON.parse(o.body).data; return rep([{ data: l.data }]);
  }
  return rep([], 200);
};

(async () => {
  let regle, S, suivi;
  try {
    regle = await imp('api/_lib/parrainage-regle.js');
    S = await imp('api/_lib/parrainage-stats.js');
    suivi = await imp('api/_lib/parrainage-suivi.js');
  } catch (e) { dit(false, 'les modules des statistiques du parrain existent (parrainage-stats.js, parrainage-suivi.js)', e.message); console.log(`\n❌ audit-parrainage-stats : ${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  console.log('\n── T1 le gain : 20 % du montant PAYÉ, hors remboursement');
  const fac = (cts, id = 'in_t' + cts) => ({ id, object: 'invoice', status: 'paid', paid: true, subscription: 'sub_F', amount_paid: cts, currency: 'eur', billing_reason: 'subscription_cycle', customer: 'cus_F', status_transitions: { paid_at: Math.floor((NOW - 2 * J) / 1000) }, created: Math.floor((NOW - 2 * J) / 1000) });
  const parr = { filleul: F, parrain: P, inscrit: iso(NOW - 90 * J) };
  const montants = [[1000, 200], [2000, 400], [900, 180], [10000, 2000], [20000, 4000], [1500, 300]];
  const crees = montants.map(([c]) => (regle.decisionGain({ facture: fac(c), parrainage: parr }).creer || {}).montant_centimes);
  dit(montants.every(([, g], i) => crees[i] === g), 'Extension 10 € ⇒ 2 € ; Tout VRM 20 € ⇒ 4 € ; 1er mois remisé 9 € ⇒ 1,80 € ; annuel 100 € ⇒ 20 €, 200 € ⇒ 40 €', crees);
  const g20 = regle.decisionGain({ facture: fac(2000, 'in_r1'), parrainage: parr }).creer;
  dit(regle.gainNet({ ...g20, rembourse_centimes: 500 }) === 300 && regle.gainNet({ ...g20, rembourse_centimes: 2000 }) === 0 && regle.gainNet({ ...g20, annulee_le: iso(NOW) }) === 0, 'hors remboursement : 5 € rendus sur 20 € ⇒ 3 € ; tout rendu ou annulé ⇒ 0');

  console.log('\n── T2 les prochains gains suivent l’offre en cours (des estimations)');
  const dans10 = iso(NOW + 10 * J);
  const off = (plan, intervalle, statut = 'active', gains = []) => S.offreDuFilleul({ statut, plan, fin_periode: dans10 }, intervalle ? { plan, intervalle } : null, gains);
  const pg = (abo, offre, gains = []) => S.prochainGain({ abo, offre, gains, maintenant: NOW });
  const ext = pg({ statut: 'active', plan: 'extension', fin_periode: dans10 }, off('extension', 'mensuel'));
  const pro = pg({ statut: 'active', plan: 'pro', fin_periode: dans10 }, off('pro', 'mensuel'));
  const an = pg({ statut: 'active', plan: 'pro', fin_periode: dans10 }, off('pro', 'annuel'));
  const anExt = pg({ statut: 'active', plan: 'extension', fin_periode: dans10 }, off('extension', 'annuel'));
  const essai = pg({ statut: 'trialing', plan: 'extension', fin_periode: dans10 }, off('extension', 'mensuel', 'trialing'));
  // (23 déc., train app 6) Grille ,99 : 20 % du payé, arrondi au centime INFÉRIEUR (décision confirmée) ; l'année = SON prix.
  dit(ext.centimes === 199 && pro.centimes === 399 && an.centimes === 3999 && anExt.centimes === 1999 && essai.centimes === 179, 'Extension 1,99 €, Tout VRM 3,99 €, annuels 19,99 € et 39,99 €, essai (1re facture à −10 % : 8,99 €) 1,79 €', [ext.centimes, pro.centimes, anExt.centimes, an.centimes, essai.centimes]);
  dit([ext, pro, an, essai].every((x) => x.estimation === true && x.date === dans10.slice(0, 10)), 'chacun est une ESTIMATION, à la date de la prochaine facture');
  const viaPaiements = S.offreDuFilleul({ statut: 'active', plan: 'pro', fin_periode: dans10 }, null, [{ facture_centimes: 19999, paye_le: iso(NOW - 20 * J) }]);
  dit(viaPaiements.intervalle === 'annuel' && viaPaiements.partCentimes === 3999, 'sans offre notée, l’année se lit sur son dernier paiement (199,99 € ⇒ annuel, 39,99 €)', viaPaiements);
  const lancement = pg({ statut: 'active', plan: 'pro', fin_periode: dans10 }, off('pro', 'mensuel'), [{ facture_centimes: 1800, paye_le: iso(NOW - 20 * J) }, { facture_centimes: 1800, paye_le: iso(NOW - 50 * J) }]);
  dit(lancement.centimes === 360, 'une remise à vie (deux paiements à 18 €) : le prochain suit ce qu’il paie VRAIMENT (3,60 €)', lancement);
  const resilie = pg({ statut: 'active', plan: 'pro', fin_periode: dans10, annule_fin_periode: true }, off('pro', 'mensuel'));
  const arrete = pg({ statut: 'canceled', plan: 'pro', fin_periode: dans10 }, off('pro', 'mensuel', 'canceled'));
  const sansDate = pg({ statut: 'active', plan: 'pro', fin_periode: null }, off('pro', 'mensuel'));
  dit(resilie.centimes === null && resilie.raison === 'resilie' && arrete.centimes === null && sansDate.centimes === null && sansDate.raison === 'pas-su', 'résilié ⇒ rien (« s’arrête »), arrêté ⇒ rien, date inconnue ⇒ « — »', [resilie, arrete, sansDate]);
  const tot = S.prochainsGains([{ rang: 1, prochain: ext }, { rang: 2, prochain: pro }, { rang: 3, prochain: sansDate }, { rang: 4, prochain: resilie }]);
  dit(tot.estimation === true && tot.auMoinsCentimes === 598 && tot.nInconnus === 1 && tot.lignes.length === 2, 'le total s’écrit « au moins » 5,98 € (estimation), l’inconnu compté à part, le résilié absent', tot);

  console.log('\n── T3 la courbe de la cagnotte : cumul par mois');
  const etats = [
    { etat: 'credite', mois: '2026-09', net: 200 }, { etat: 'verse', mois: '2026-09', net: 200 },
    { etat: 'annule', mois: '2026-10', net: 0 }, { etat: 'attente', mois: '2026-12', net: 400 }, { etat: 'a-verser', mois: '2027-01', net: 180 },
  ];
  const courbe = S.courbeCagnotte(etats, '2027-01');
  const cumuls = courbe.map((x) => x.cumul);
  dit(courbe.map((x) => x.mois).join(',') === '2026-09,2026-10,2026-11,2026-12,2027-01' && cumuls.join(',') === '400,400,400,800,980', 'du 1er gain au mois courant, sans trou : 4 € · 4 € · 4 € · 8 € · 9,80 € (annulé exclu)', courbe);
  dit(cumuls.every((c, i) => i === 0 || c >= cumuls[i - 1]) && cumuls[cumuls.length - 1] === etats.filter((g) => g.etat !== 'annule').reduce((s, g) => s + g.net, 0), 'la courbe ne descend jamais et finit au total gagné');
  dit(S.courbeCagnotte([], '2027-01').length === 0, 'aucun gain : aucune courbe (rien d’inventé)');

  console.log('\n── T4 la cagnotte : la même règle que « à verser »');
  const gains = [
    { facture: 'in_a', parrain: P, filleul: F, montant_centimes: 400, facture_centimes: 2000, paye_le: iso(NOW - 40 * J), mois: '2026-12', due_le: iso(NOW - 26 * J), rembourse_centimes: 0 },
    { facture: 'in_b', parrain: P, filleul: F, montant_centimes: 400, facture_centimes: 2000, paye_le: iso(NOW - 20 * J), mois: '2026-12', due_le: iso(NOW - 6 * J), rembourse_centimes: 0 },
    { facture: 'in_c', parrain: P, filleul: F, montant_centimes: 400, facture_centimes: 2000, paye_le: iso(NOW - 2 * J), mois: '2027-01', due_le: iso(NOW + 12 * J), rembourse_centimes: 0 },
  ];
  const ent = { gains, choix: [{ mode: 'virement', le: iso(NOW - 100 * J) }], verifies: new Set([F]), versements: [{ montant_centimes: 400 }], maintenant: NOW, abonne: true };
  const c = regle.chiffresParrain(ent);
  const cg = S.cagnotte(c);
  const adm = regle.aVerserAdmin([{ parrain: P, ...ent }], NOW);
  dit(cg.totalCentimes === 1200 && cg.verseCentimes === 400 && cg.disponibleCentimes === 400 && cg.attenteCentimes === 400 && cg.deduitCentimes === 0, 'gagné 12 € · versé 4 € · disponible 4 € · en attente 4 € (14 jours) · déduit 0', cg);
  dit(adm.parrains[0] && adm.parrains[0].centimes === cg.disponibleCentimes, 'le « disponible » du parrain = le « dû » de la liste de Julien (une seule source)', [adm.parrains[0], cg.disponibleCentimes]);

  console.log('\n── T5 « Ton filleul a payé » : une notification par facture');
  lignes = {}; const envois = []; const envoyer = async (p, n) => { envois.push({ p, n }); return { sent: 1 }; };
  const gain = { ...gains[2] };
  await suivi.annoncerGain(gain, { envoyer });
  await suivi.annoncerGain(gain, { envoyer });
  dit(envois.length === 1 && envois[0].n.cat === 'parrainage' && envois[0].n.cle === 'parrainage-paye:in_c', 'la même facture deux fois (rejeu Stripe) : UNE notification, clé = la facture', envois.map((x) => x.n.cle));
  latence = 15; envois.length = 0;
  await Promise.all([suivi.annoncerGain({ ...gain, facture: 'in_d' }, { envoyer }), suivi.annoncerGain({ ...gain, facture: 'in_d' }, { envoyer }), suivi.annoncerGain({ ...gain, facture: 'in_d' }, { envoyer })]);
  dit(envois.length === 1, 'trois rejeux SIMULTANÉS : une seule notification (comparer-et-échanger)', envois.length);
  await suivi.annoncerGain({ ...gain, facture: 'in_e', annulee_le: iso(NOW) }, { envoyer });
  dit(envois.length === 1, 'un gain né annulé (remboursé avant) : aucune notification');
  latence = 0;
  const muette = global.fetch; global.fetch = async () => rep({}, 500); envois.length = 0;
  const r5 = await suivi.annoncerGain({ ...gain, facture: 'in_f' }, { envoyer });
  global.fetch = muette;
  dit(envois.length === 0 && r5.annonce === false, 'journal illisible : rien n’est envoyé (pas su ⇒ pas de doublon possible)', r5);

  console.log('\n── T6 l’évolution d’offre : une notification seulement pour une hausse');
  lignes = {}; envois.length = 0;
  const so = (offre, cle) => suivi.suivreOffre({ parrain: P, filleul: F, offre, cle, rang: 2 }, { envoyer });
  const e1 = await so({ plan: 'extension', intervalle: 'mensuel', resilie: false }, 'evt_1');
  const e2 = await so({ plan: 'pro', intervalle: 'mensuel', resilie: false }, 'evt_2');
  const e2b = await so({ plan: 'pro', intervalle: 'mensuel', resilie: false }, 'evt_2');
  const e2c = await so({ plan: 'pro', intervalle: 'mensuel', resilie: false }, 'evt_2bis');
  dit(e1.evenement && e1.evenement.sens === 'debut' && !e1.notifie, '1re offre (Extension) : une ligne « a choisi », sans notification', e1);
  dit(e2.notifie && e2.evenement.sens === 'hausse' && e2.evenement.deltaFactureCentimes === 200 && !e2b.note && !e2c.note && envois.length === 1, 'Extension → Toutes : « +2 €/mois pour toi », UNE notification (rejeu et doublon ignorés)', [e2, e2b, e2c, envois.length]);
  const t = envois[0] && S.texteNotifParrain(envois[0].n.sorte, envois[0].n.d, 'fr');
  dit(t && /Filleul 2/.test(t.title) && /Toutes les plateformes/.test(t.title) && /\+2,00\s€ par mois/.test(t.body), 'le texte : « Filleul 2 : Toutes les plateformes » · « +2,00 € par mois pour toi »', t);
  const e3 = await so({ plan: 'pro', intervalle: 'annuel', resilie: false }, 'evt_3');
  dit(e3.evenement && e3.evenement.sens === 'change' && !e3.notifie && e3.evenement.deltaFactureCentimes === 3600, 'Toutes au mois → à l’année : même offre, une ligne « passé à l’année » (40 € par facture), pas une « offre au-dessus »', e3);
  const n0 = envois.length;
  const e4 = await so({ plan: 'extension', intervalle: 'mensuel', resilie: false }, 'evt_4');
  const e5 = await so({ plan: 'extension', intervalle: 'mensuel', resilie: true }, 'evt_5');
  const e6 = await so({ plan: 'gratuit', intervalle: null, resilie: false }, 'evt_6');
  dit(e4.evenement.sens === 'baisse' && e5.evenement.sens === 'resiliation' && e6.evenement && !e4.notifie && !e5.notifie && !e6.notifie && envois.length === n0, 'baisse, résiliation, retour au gratuit : une ligne d’historique chacun, AUCUNE notification', [e4.evenement.sens, e5.evenement.sens, e6.evenement && e6.evenement.sens]);
  const jr = await suivi.lireJournal(P);
  dit(jr && jr.journal.evenements.length === 6 && !JSON.stringify(jr.journal).includes(F), 'le journal du parrain : 6 changements datés, jamais l’identifiant du filleul (une empreinte)', jr && jr.journal.evenements.map((e) => e.sens));

  console.log('\n── T7 « Gain disponible » : une fois par facture');
  lignes = {}; envois.length = 0;
  const dueHier = { ...gains[1], facture: 'in_h', paye_le: iso(NOW - 15 * J), due_le: iso(NOW - 1 * J) };
  const et = regle.etatsGains({ ...ent, gains: [...gains, dueHier, { ...dueHier, facture: 'in_v', filleul: 'pas-verifie' }] });
  await suivi.annoncerDisponibles(P, et, { maintenant: NOW, envoyer });
  await suivi.annoncerDisponibles(P, et, { maintenant: NOW, envoyer });
  dit(envois.length === 1 && envois[0].n.cat === 'parrainagedispo' && envois[0].n.d.centimes === 400, 'le gain devenu disponible hier : UNE notification de 4 € (rejouée : pas deux) ; ceux d’il y a 6 et 26 jours et le filleul pas vérifié : rien', envois.map((x) => x.n));
  const etAtt = regle.etatsGains({ ...ent, gains: [gains[2]] });
  envois.length = 0; await suivi.annoncerDisponibles(P, etAtt, { maintenant: NOW, envoyer });
  dit(envois.length === 0, 'un gain encore en attente (14 jours) ou en vérification : aucune notification « disponible »');

  console.log('\n── T8 les textes : 5 langues, jamais qui');
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const tx = langues.map((l) => [S.texteNotifParrain('paye', { centimes: 400, dueLe: '2027-01-05' }, l), S.texteNotifParrain('dispo', { centimes: 400 }, l), S.texteNotifParrain('hausse', { rang: 2, plan: 'pro', deltaCentimes: 200 }, l)]);
  dit(tx.every((ts) => ts.every((x) => x && x.title && x.body && x.title.length <= 40 && x.body.length <= 90)), 'chaque notification existe en 5 langues, titre ≤ 40, corps ≤ 90', tx.map((ts) => ts.map((x) => x && x.title).join(' | ')));
  dit(tx.every((ts) => !/[0-9a-f]{8}-[0-9a-f]{4}/.test(JSON.stringify(ts)) && !/@/.test(JSON.stringify(ts))), 'aucun identifiant, aucune adresse dans les textes');
  dit(/Julie/.test(S.texteNotifParrain('hausse', { rang: 2, nom: 'Julie', plan: 'extension', deltaCentimes: 200 }, 'fr').title), 'le prénom MONTRÉ par le filleul remplace « Filleul 2 »');

  console.log(`\n${ko ? '❌' : '✅'} audit-parrainage-stats : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
