// ════════════════════════════════════════════════════════════════════════════
//  « STATISTIQUES » DE L'ADMINISTRATION (22 déc. 2026, lot admin-stats) — les règles EXÉCUTÉES
//  src/admin/statsRegles.js (simulateur, seuil, facture, prévision de place, entonnoir, offres, ventes),
//  src/admin/retourSemaine.js (la question d'après une semaine), api/_lib/admin-stats.js (la route `quoi=stats`,
//  EXÉCUTÉE contre un faux Supabase et un faux Stripe). Données INVENTÉES (dépôt public).
//  `--prouve` : chaque mutation (porte retirée, dollars ajoutés aux euros, refus de partage ignoré, « pas su »
//  devenu 0, question montrée au propriétaire, identifiant qui ressort…) doit rougir.
//  Lancer : node scripts/audit-admin-stats.cjs [--prouve]    (AUDIT_RACINE=<arbre> pour juger un autre arbre)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const F = { regles: path.join(R, 'src/admin/statsRegles.js'), retour: path.join(R, 'src/admin/retourSemaine.js'), bilan: path.join(R, 'src/admin/bilanRegles.js'), route: path.join(R, 'api/_lib/admin-stats.js') };
const PROPRIO = 'aaaaaaaa-0000-4000-8000-000000000001';
const V1 = 'bbbbbbbb-0000-4000-8000-000000000002', V2 = 'cccccccc-0000-4000-8000-000000000003', V3 = 'dddddddd-0000-4000-8000-000000000004';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JOUR = 864e5;
const MAINTENANT = Date.parse('2026-12-22T10:00:00Z');

let echecs = 0;
const dit = (ok, nom, detail = '') => { if (!ok) echecs++; console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && detail ? ' — ' + String(detail).slice(0, 300) : ''}`); return ok; };

// ── A. LES CALCULS (statsRegles) ──
function partieRegles(S) {
  // Le simulateur : 100 abonnés, moitié à 20 €, frais 45 €/mois.
  const couts = S.normaliserCouts([{ id: 'a', nom: 'Hébergement', centimes: 4500, periode: 'mois' }, { id: 'b', nom: 'Domaine', centimes: 1200, periode: 'an' }]);
  dit(S.fixesMensuels(couts).centimes === 4600, 'A1 frais fixes : 45 €/mois + 12 €/an = 46 €/mois', JSON.stringify(S.fixesMensuels(couts)));
  dit(S.fraisStripe(1000) === 47 && S.fraisStripe(2000) === 69 && S.fraisStripe(0) === 0 && S.fraisStripe(null) === null, 'A2 Stripe : 10 € ⇒ 0,47 € ; 20 € ⇒ 0,69 € ; « pas su » reste null', [S.fraisStripe(1000), S.fraisStripe(2000), S.fraisStripe(null)].join());
  const s = S.simuler({ n: 100, partTout: 0.5, couts });
  dit(s && s.revenuCentimes === 150000 && s.stripeCentimes === 50 * 69 + 50 * 47 && s.coutCentimes === 4600 + 5800 && s.margeCentimes === 150000 - 10400 && s.parAbonneCentimes === 104, 'A3 simulateur à 100 : revenu 1 500 €, coût 104 €, reste 1 396 €', JSON.stringify(s));
  const s2 = S.simuler({ n: 1000, partTout: 0, couts, octetsParAbonne: 20 * 1024 ** 2 });
  dit(s2 && s2.placeComptee && s2.placeUsdCentimes > 0 && s2.coutCentimes === 4600 + 1000 * 47, 'A4 la place en dollars est montrée à part, JAMAIS ajoutée au coût en euros', JSON.stringify(s2 && { place: s2.placeUsdCentimes, cout: s2.coutCentimes }));
  dit(S.simuler({ n: 10, couts }).placeComptee === false && S.simuler({ n: -1, couts }) === null, 'A5 place pas mesurée ⇒ pas comptée (et dite) ; N négatif refusé');
  const seuil = S.seuilRentabilite({ partTout: 0.5, couts });
  const avant = S.simuler({ n: seuil - 1, partTout: 0.5, couts }), a = S.simuler({ n: seuil, partTout: 0.5, couts });
  dit(seuil > 0 && avant.margeCentimes < 0 && a.margeCentimes >= 0, 'A6 seuil de rentabilité = le plus petit N qui couvre les frais ', `${seuil} ${avant && avant.margeCentimes} ${a && a.margeCentimes}`);
  const cent = S.normaliserCouts([{ id: 'c', nom: 'Tout', centimes: 10000, periode: 'mois' }]);
  const sc = S.seuilRentabilite({ partTout: 0.5, couts: cent });
  dit(sc === 7 && S.simuler({ n: 6, partTout: 0.5, couts: cent }).margeCentimes < 0 && S.simuler({ n: 7, partTout: 0.5, couts: cent }).margeCentimes >= 0, 'A6b 100 €/mois de frais ⇒ rentable dès 7 (6 ne suffit pas)', sc);
  dit(S.seuilRentabilite({ couts: [] }) === 0, 'A7 aucun frais fixe ⇒ rentable dès 0');
  const f = S.factureDuMois({ couts, abonnes: null });
  const f2 = S.factureDuMois({ couts, abonnes: { extension: 3, tout: 2 } });
  dit(f.auMoins === true && f.stripeCentimes === null && f.totalCentimes === 4600 && f2.auMoins === false && f2.totalCentimes === 4600 + 3 * 47 + 2 * 69, 'A8 facture du mois : abonnés pas sus ⇒ « au moins », sinon Stripe compris', JSON.stringify([f, f2]));
  const rep = S.factureDuMois({ couts: S.normaliserCouts(S.COUTS_REPERES), abonnes: null });
  dit(rep.reperes > 0, 'A9 un prix repère (à vérifier) est compté et dit', JSON.stringify(rep));

  // La place : +10 Mo/jour depuis 300 Mo ⇒ 500 Mo dans 20 jours après le dernier relevé.
  const Mo = 1024 ** 2;
  let pts = [];
  for (let i = 0; i < 5; i++) pts = S.ajouterTaille(pts, `2026-12-${String(18 + i).padStart(2, '0')}`, 300 * Mo + i * 10 * Mo);
  pts = S.ajouterTaille(pts, '2026-12-22', 340 * Mo);   // le même jour ⇒ remplacé, pas doublé
  dit(pts.length === 5, 'B1 un relevé par jour (le même jour remplace)', pts.length);
  const p = S.prevoirPlace(pts, 500 * Mo, MAINTENANT);
  dit(p.raison === null && Math.abs(p.pente - 10 * Mo) < 1 && p.date === '2027-01-07', 'B2 prévision : +10 Mo/jour, 160 Mo restants ⇒ le 7 janvier 2027', JSON.stringify(p));
  dit(S.prevoirPlace(pts.slice(0, 1), 500 * Mo, MAINTENANT).raison === 'pas-assez' && S.prevoirPlace(pts.slice(0, 1), 500 * Mo, MAINTENANT).date === null, 'B3 un seul relevé ⇒ « pas assez », aucune date inventée');
  dit(S.prevoirPlace([{ jour: '2026-12-20', octets: 400 * Mo }, { jour: '2026-12-21', octets: 390 * Mo }], 500 * Mo, MAINTENANT).raison === 'ne-grandit-pas', 'B4 la place qui baisse ⇒ « ne grandit pas », aucune date');
  dit(S.prevoirPlace([{ jour: '2026-12-20', octets: 400 * Mo }, { jour: '2026-12-21', octets: 600 * Mo }], 500 * Mo, MAINTENANT).raison === 'atteinte', 'B5 déjà au-dessus ⇒ « atteinte »');

  // L'entonnoir.
  const e = S.entonnoir([{ cle: 'visiteur', n: 1000 }, { cle: 'inscription', n: 100 }, { cle: 'extension', n: 60 }, { cle: 'vente', n: null }, { cle: 'paiement', n: 10 }]);
  dit(e.etapes[1].tauxPassage === 10 && e.etapes[1].perte === 900 && e.etapes[2].tauxPassage === 60 && e.etapes[4].partDuDebut === 1, 'C1 entonnoir : 10 % passent à l’inscription, 60 % installent', JSON.stringify(e.etapes));
  dit(e.etapes[3].perte === null && e.etapes[4].perte === null && e.etapes[4].tauxPassage === null, 'C2 une étape pas sue COUPE le calcul (ni avant ni après on n’invente)', JSON.stringify(e.etapes.slice(3)));
  dit(e.frictions.length === 2 && e.frictions[0].de === 'visiteur' && e.frictions[0].perte === 900, 'C3 frictions triées par perte (visiteur → inscription d’abord)', JSON.stringify(e.frictions));

  // Les offres, la rétention, les ventes.
  const o = S.repartitionOffres({ inscrits: 50, parPlan: [{ plan: 'extension', n: 4 }, { plan: 'pro', n: 3 }, { plan: 'bizarre', n: 1 }] });
  dit(o && o.gratuit === 42 && o.extension === 4 && o.tout === 3 && o.inconnu === 1 && o.auMoins === true, 'D1 par offre : gratuit = inscrits − payants, un plan inconnu jamais deviné', JSON.stringify(o));
  dit(S.repartitionOffres({ inscrits: 50, parPlan: null }) === null && S.tauxRetention({ eligibles: 0, retenus: 0 }) === null && S.tauxRetention({ eligibles: 8, retenus: 2 }) === 25, 'D2 « pas su » reste null (offres sans plans, rétention sans éligible), 2/8 = 25 %');
  const v = S.agregerVentes([{ v: 'V-1', ca: 300, n: 3, ym: '2026-12', tout: 900 }, { v: 'V-2', ca: 100, n: 1, ym: '2026-12', tout: 100 }, { v: 'V-3', ca: 999, n: 9, ym: '2026-11', tout: 500 }], '2026-12');
  dit(v && v.caMois === 400 && v.ventesMois === 4 && v.venteMoyenne === 100 && v.perimes === 1 && v.caTout === 1500 && v.auMoins === true && v.parVendeur[0].v === 'V-1', 'D3 ventes : la photo d’un autre mois ne compte pas dans « ce mois », total « au moins »', JSON.stringify(v));
  dit(S.agregerVentes(null, '2026-12') === null, 'D4 ventes pas lues ⇒ null (jamais 0)');

  // Les alertes.
  const al = S.alertesStats({ p: { abonnes: { impayes: 2 } }, u: { raisons: { usage: 'migration-062' } }, t: { plantages: [{ ecranTombe: 1 }] }, s: { raisons: { departs: 'stripe-absent' } }, place: p, maintenant: MAINTENANT });
  const cles = al.map((x) => x.cle).join();
  dit(cles === 'impayes,place,ecranTombe,migration062,stripeAbsent', 'E1 alertes dans l’écran, une fois chacune', cles);
}

// ── A2. « COÛTS ET RECETTES » (bilanRegles) ──
function partieBilan(B, S) {
  const abos = [{ plan: 'extension', statut: 'active' }, { plan: 'pro', periode: 'an', statut: 'active' }, { plan: 'pro', statut: 'trialing' }, { plan: 'solo', statut: 'active', test: true }, { plan: 'bizarre', statut: 'active' }, { plan: 'illimite', statut: 'canceled' }];
  const r = B.recettesParOffre(abos);
  dit(r && r.totalCentimes === 1000 + Math.round(20000 / 12) && r.inconnus === 1 && r.estime === true && r.par.pro.an === 1, 'H1 recettes : essai, test et fin écartés ; annuel = 1/12 ; offre inconnue dite, jamais devinée', JSON.stringify(r));
  const rs = B.recettesParOffre([{ plan: 'pro', statut: 'active', montantMois: 1800 }]);
  dit(rs.totalCentimes === 1800 && rs.estime === false, 'H2 un montant LU (Stripe, remise comprise) gagne sur le prix catalogue');
  const rec = B.recettesDuMois({ r, remboursements: 500, parrainage: null, raisons: { parrainage: 'migration-049' } });
  const somme = rec.lignes.filter((l) => l.centimes != null).reduce((x, l) => x + l.centimes, 0);
  dit(rec.centimes === somme && rec.complet === false && rec.manque.join() === 'parrainage' && rec.lignes.find((l) => l.cle === 'parrainage').raison === 'migration-049', 'H3 total des recettes = somme des lignes ; parrainage pas lu ⇒ « — » + raison, total incomplet', JSON.stringify(rec));
  const frais = S.normaliserCouts([{ id: 'a', nom: 'Supabase', centimes: 2500, periode: 'mois' }, { id: 'b', nom: 'Domaine', centimes: 1200, periode: 'an' }]);
  const cou = B.coutsDuMois({ ia: null, emails: null, frais, raisons: { ia: 'migration-067' } });
  dit(cou.centimes === 2600 && !cou.complet && cou.lignes.find((l) => l.cle === 'ia').centimes === null && cou.lignes.find((l) => l.cle === 'ia').raison === 'migration-067', 'H4 coûts : IA pas mesurée ⇒ « — » (jamais 0), total = somme des lignes connues', JSON.stringify(cou));
  const res = B.resultatDuMois({ ...rec, complet: true }, cou);
  dit(res.borne === 'au-plus' && res.centimes === rec.centimes - 2600, 'H5 coûts incomplets ⇒ résultat « au plus »', JSON.stringify(res));
  dit(B.resultatDuMois(rec, cou).borne === 'pas-su' && B.resultatDuMois(rec, cou).centimes === null, 'H6 recettes ET coûts incomplets ⇒ « — »');
  const pu = B.parUtilisateur({ vendeurs: [
    { v: 'V-a', octets: 800, iaCentimes: 300, plan: 'extension', statut: 'active' }, { v: 'V-b', octets: 100, iaCentimes: 0, plan: 'pro', statut: 'active' },
    { v: 'V-c', octets: 50, iaCentimes: 0 }, { v: 'V-d', octets: 25, iaCentimes: 0 }, { v: 'V-e', octets: 25, iaCentimes: null }], baseCentimes: 1000, octetsTotal: 1000 });
  const a = pu.lignes[0];
  dit(a.v === 'V-a' && a.baseCentimes === 800 && a.coutCentimes === 1100 && a.paieCentimes === 1000 && a.margeCentimes === 1000 - 47 - 1100 && a.gros, 'H7 par utilisateur : part de base au poids + IA, marge négative ⇒ gros consommateur, trié par coût', JSON.stringify(a));
  const e = pu.lignes.find((x) => x.v === 'V-e');
  dit(e && e.coutComplet === false && e.paieCentimes === 0, 'H8 IA pas lue ⇒ coût marqué incomplet ; sans abonnement il paie 0 (lu)', JSON.stringify(e));
  const c12 = B.courbe12(B.ajouterMois(B.ajouterMois([], { ym: '2026-11', recettes: 1, couts: 1, resultat: -500, borne: 'exact' }), { ym: '2026-12', resultat: 900, borne: 'au-plus' }), '2026-12');
  dit(c12.length === 12 && c12[11].resultat === 900 && c12[10].resultat === -500 && c12[0].resultat === null && c12[0].ym === '2026-01', 'H9 courbe 12 mois : un mois sans relevé reste « — » (null)', JSON.stringify(c12.slice(9)));
  dit(B.planDeCle('vrm_toutes_annuel').plan === 'pro' && B.planDeCle('vrm_toutes_annuel').periode === 'an' && B.planDeCle('vrm_mensuel').plan === 'solo' && B.planDeCle('xyz') === null, 'H10 clés de prix : Tout VRM annuel, ancienne clé = Une plateforme, inconnue = null');
}

// ── B. LA QUESTION D'APRÈS UNE SEMAINE ──
function partieRetour(Q) {
  const cree = new Date(MAINTENANT - 8 * JOUR).toISOString();
  dit(Q.questionSemaineDue({ maintenant: MAINTENANT, compteCreeLe: cree, proprietaire: false, etat: null }).montrer === true, 'F1 après 7 jours, à un vendeur : montrée');
  dit(!Q.questionSemaineDue({ maintenant: MAINTENANT, compteCreeLe: cree, proprietaire: true, etat: null }).montrer, 'F2 jamais au propriétaire');
  dit(!Q.questionSemaineDue({ maintenant: MAINTENANT, compteCreeLe: cree, proprietaire: undefined, etat: null }).montrer && !Q.questionSemaineDue({ maintenant: MAINTENANT, compteCreeLe: cree, proprietaire: false, etat: undefined }).montrer, 'F3 « pas su » (abonnement ou ligne) ⇒ rien montré');
  dit(!Q.questionSemaineDue({ maintenant: MAINTENANT, compteCreeLe: new Date(MAINTENANT - 3 * JOUR).toISOString(), proprietaire: false, etat: null }).montrer, 'F4 trop tôt (3 jours) ⇒ rien');
  const tard = Q.etatSemaineApres(null, 'plus-tard', { maintenant: MAINTENANT });
  dit(!Q.questionSemaineDue({ maintenant: MAINTENANT + JOUR, compteCreeLe: cree, proprietaire: false, etat: tard }).montrer && Q.questionSemaineDue({ maintenant: MAINTENANT + 4 * JOUR, compteCreeLe: cree, proprietaire: false, etat: tard }).montrer, 'F5 « Plus tard » : revient 3 jours après');
  const jamais = Q.etatSemaineApres(null, 'jamais', { maintenant: MAINTENANT });
  dit(!Q.questionSemaineDue({ maintenant: MAINTENANT + 400 * JOUR, compteCreeLe: cree, proprietaire: false, etat: jamais }).montrer, 'F6 « Non merci » : plus jamais');
  const rep = Q.etatSemaineApres(null, 'repondre', { maintenant: MAINTENANT, aide: 'les colis', gene: '' });
  dit(rep && rep.reponse.aide === 'les colis' && !Q.questionSemaineDue({ maintenant: MAINTENANT + 400 * JOUR, compteCreeLe: cree, proprietaire: false, etat: rep }).montrer && Q.etatSemaineApres(null, 'repondre', { aide: ' ', gene: '' }) === null, 'F7 répondu ⇒ plus jamais ; une réponse vide n’écrit rien');
  const ag = Q.agregerRetours([{ aide: 'écris-moi à jean.dupont@exemple.fr', gene: 'rien', at: '2026-12-20T10:00:00Z' }, { jamais: '2026-12-19T10:00:00Z' }, { aide: '06 12 34 56 78 appelle', at: '2026-12-21T10:00:00Z' }]);
  const txt = JSON.stringify(ag);
  dit(ag && ag.reponses === 2 && ag.refus === 1 && !/@exemple|jean\.dupont|06 12 34 56 78/.test(txt), 'F8 l’agrégat masque une adresse et un numéro, compte les refus', txt);
}

// ── C. LA ROUTE, EXÉCUTÉE ──
function fauxSupabase({ appels, choixRate = false, ventesRate = false, sans049 = true }) {
  const rep = (corps, ok = true, status = 200) => ({ ok, status, headers: { get: () => null }, json: async () => corps, text: async () => JSON.stringify(corps) });
  return async (url) => {
    const u = decodeURIComponent(String(url)); appels.push(u);
    if (/select=data(&|$)/.test(u) && !/visites_jour_/.test(u)) return rep({ erreur: 'select=data interdit ici' }, false, 400);
    if (/id=eq\.widget_stats/.test(u)) return ventesRate ? rep({}, false, 500) : rep([
      { owner: V1, ca: '300', n: '3', ym: '2026-12', tout: '900' }, { owner: V2, ca: '100', n: '1', ym: '2026-12', tout: '100' }, { owner: V3, ca: '5000', n: '50', ym: '2026-12', tout: '5000' }]);
    if (/id=eq\.main/.test(u)) return choixRate ? rep({}, false, 500) : rep([{ owner: V1, on: null }, { owner: V2, on: 'true' }, { owner: V3, on: 'false' }]);
    if (/vrm_retour_semaine/.test(u)) return rep([{ aide: 'les bordereaux', gene: null, at: '2026-12-20T10:00:00Z', jamais: null }, { aide: null, gene: null, at: null, jamais: '2026-12-19T10:00:00Z' }]);
    if (/visites_jour_/.test(u)) return rep([{ id: 'visites_jour_2026-12-20', data: { n: { 'vue|accueil|direct': 40, 'essayer|accueil|direct': 5 } } }, { id: 'visites_jour_2026-12-21', data: { n: { 'vue|tarifs|google': 60, 'essayer|tarifs|google': 7 } } }]);
    if (/rpc\/vrm_usage_vendeurs/.test(u)) return rep([{ owner: V1, lignes: 120, octets: 5 * 1024 ** 2 }, { owner: V2, lignes: 40, octets: 1024 ** 2 }, { owner: PROPRIO, lignes: 9, octets: 9 }]);
    if (/abonnements\?owner=in\./.test(u)) return rep([{ client_stripe: 'cus_proprio' }]);
    if (/abonnements\?/.test(u)) return rep([{ owner: V1, plan: 'extension', statut: 'active', mode_test: false, client_stripe: 'cus_1' }, { owner: V2, plan: 'pro', statut: 'active', mode_test: false, client_stripe: 'cus_2' }]);
    if (/parrainage_gains/.test(u)) return sans049 ? rep({ message: 'relation does not exist' }, false, 404) : rep([{ montant_centimes: 400, rembourse_centimes: 0 }]);
    if (/ia_global/.test(u)) return rep([{ periode: 'M2026-12', micro: 1234567 }, { periode: 'M2026-11', micro: 50000 }]);
    if (/ia_depenses/.test(u)) return rep([{ owner: V1, micro: 1000000 }, { owner: PROPRIO, micro: 999 }]);
    if (/vinted_accounts/.test(u)) return rep([{ owner: V1, login: 'pseudo_v1' }, { owner: PROPRIO, login: 'pseudo_proprio' }]);
    return rep([]);
  };
}
const fauxStripe = (appels) => async (meth, chemin, params) => {
  appels.push('stripe:' + chemin);
  if (chemin === 'subscriptions' && params && params.status === 'active') return { ok: true, data: { has_more: false, data: [
    { id: 'a1', customer: 'cus_2', status: 'active', livemode: true, items: { data: [{ quantity: 1, price: { lookup_key: 'vrm_toutes_annuel', unit_amount: 20000, currency: 'eur', recurring: { interval: 'year' } } }] } },
    { id: 'a2', customer: 'cus_proprio', status: 'active', livemode: true, items: { data: [{ quantity: 1, price: { lookup_key: 'vrm_toutes_mensuel', unit_amount: 2000, currency: 'eur', recurring: { interval: 'month' } } }] } }] } };
  if (chemin === 'refunds') return { ok: true, data: { has_more: false, data: [{ amount: 1000, currency: 'eur', status: 'succeeded' }, { amount: 999, currency: 'usd', status: 'succeeded' }] } };
  if (chemin === 'subscriptions') return { ok: true, data: { has_more: false, data: [
    { id: 's1', customer: 'cus_1', canceled_at: Math.floor((MAINTENANT - 2 * JOUR) / 1000), cancellation_details: { feedback: 'too_expensive', comment: 'PIEGE commentaire libre' } },
    { id: 's2', customer: 'cus_proprio', canceled_at: Math.floor((MAINTENANT - 2 * JOUR) / 1000), cancellation_details: { feedback: 'unused' } }] } };
  if (chemin === 'events') return { ok: true, data: { has_more: false, data: [
    { data: { object: { customer: 'cus_2', items: { data: [{ price: { lookup_key: 'vrm_pro_mensuel' } }] } }, previous_attributes: { items: { data: [{ price: { lookup_key: 'vrm_extension_mensuel' } }] } } } }] } };
  return { ok: false };
};

async function partieRoute(M) {
  const env = { SUPABASE_URL: 'https://faux.supabase.co', SUPABASE_SERVICE_KEY: 'cle-fictive', VRM_OWNER_UID: PROPRIO };
  // 1. Un autre compte : 403, RIEN lu.
  let appels = [];
  M.viderMemoireStats();
  let r = await M.routeStatsAdmin({ utilisateur: { id: V1 }, env, fetcher: fauxSupabase({ appels }), stripeApi: fauxStripe(appels), stripeBranche: true, maintenant: MAINTENANT });
  dit(r.code === 403 && appels.length === 0, 'G1 un vendeur ⇒ 403, et RIEN n’est lu avec la clé de service', `${r.code} ${appels.length} lectures`);
  r = await M.routeStatsAdmin({ utilisateur: null, env, fetcher: fauxSupabase({ appels }), maintenant: MAINTENANT });
  dit(r.code === 401, 'G2 sans session ⇒ 401');
  // 2. Le propriétaire.
  appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: fauxSupabase({ appels }), stripeApi: fauxStripe(appels), stripeBranche: true, maintenant: MAINTENANT });
  const b = r.corps || {}, txt = JSON.stringify(b);
  dit(r.code === 200 && b.ventes && b.ventes.caMois === 400 && b.ventes.ventesMois === 4 && b.ventes.refus === 1, 'G3 ventes : le vendeur qui a refusé le partage n’est PAS compté (400 €, pas 5 400 €)', JSON.stringify(b.ventes));
  dit(![V1, V2, V3, PROPRIO].some((id) => txt.includes(id) || txt.includes(id.slice(0, 8))) && !txt.includes('cus_'), 'G4 aucun identifiant (vendeur, client Stripe) ne ressort', txt.slice(0, 200));
  dit(!txt.includes('PIEGE'), 'G5 le commentaire libre de résiliation ne ressort jamais');
  dit(b.departs && b.departs.raisons.length === 1 && b.departs.raisons[0].cle === 'too_expensive' && b.departs.changements[0] && b.departs.changements[0].de === 'extension' && b.departs.changements[0].vers === 'tout', 'G6 départs : SA résiliation écartée ; changement Extension → Tout VRM compté', JSON.stringify(b.departs));
  dit(b.visites && b.visites.vues === 100 && b.retours && b.retours.reponses === 1 && b.retours.refus === 1, 'G7 visites (100 vues) et retours (1 réponse, 1 refus)', JSON.stringify([b.visites, b.retours]));
  dit(appels.every((u) => !/select=data(&|$)/.test(u) || /visites_jour_/.test(u)), 'G8 aucune ligne lourde lue entière (projections seulement)');
  const bl = b.bilan || {};
  dit(bl.source === 'stripe' && bl.offres && bl.offres.totalCentimes === Math.round(20000 / 12) && bl.offres.estime === false, 'G12 coûts et recettes : Stripe lu (annuel ÷ 12), SON abonnement écarté', JSON.stringify(bl.offres));
  dit(bl.remboursements === 1000 && bl.autresDevises === 1, 'G13 remboursements du mois en euros ; une autre devise écartée et dite, jamais convertie', JSON.stringify([bl.remboursements, bl.autresDevises]));
  dit(bl.parrainage === null && bl.raisons && bl.raisons.parrainage === 'migration-049', 'G14 parrainage sans la 049 ⇒ « — » + raison (jamais 0)', JSON.stringify(bl.raisons));
  dit(bl.ia && bl.ia.mois.find((m) => m.ym === '2026-12').centimes === 123 && (bl.vendeurs || []).some((v) => v.iaCentimes === 100) && !(bl.vendeurs || []).some((v) => v.iaCentimes === 0 && v.octets === 9), 'G15 IA : dépense du mois et par vendeur (micro-euros → centimes), la sienne écartée', JSON.stringify(bl.ia));
  dit(bl.noms === null && !txt.includes('pseudo_v1'), 'G16 aucun pseudo sans la demande du propriétaire');
  M.viderMemoireStats(); appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: fauxSupabase({ appels }), stripeApi: fauxStripe(appels), stripeBranche: true, maintenant: MAINTENANT, noms: true });
  const nm = (r.corps.bilan || {}).noms || {};
  dit(Object.values(nm).includes('pseudo_v1') && !Object.values(nm).includes('pseudo_proprio') && !JSON.stringify(r.corps).includes(V1), 'G17 « Voir les pseudos » : le pseudo sous sa clé anonyme, jamais l’identifiant, jamais le sien', JSON.stringify(nm));
  appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: V1 }, env, fetcher: fauxSupabase({ appels }), maintenant: MAINTENANT, noms: true });
  dit(r.code === 403 && appels.length === 0, 'G18 un vendeur qui demande les pseudos ⇒ 403, rien lu');
  M.viderMemoireStats(); appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: fauxSupabase({ appels }), stripeApi: fauxStripe(appels), stripeBranche: false, maintenant: MAINTENANT });
  dit(r.corps.bilan.source === 'base' && r.corps.bilan.offres.totalCentimes === 3000 && r.corps.bilan.offres.estime === true && r.corps.bilan.remboursements === null, 'G19 sans Stripe : la base, au prix de l’offre (estimé), remboursements « — »', JSON.stringify(r.corps.bilan.offres));
  // 3. Le choix de partage pas lu ⇒ ventes « pas su », jamais toutes comptées.
  M.viderMemoireStats(); appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: fauxSupabase({ appels, choixRate: true }), stripeApi: fauxStripe(appels), stripeBranche: true, maintenant: MAINTENANT });
  dit(r.corps.ventes === null && r.corps.raisons.ventes === 'consentement', 'G9 choix de partage pas lu ⇒ ventes null + raison (jamais compter ceux qui ont refusé)', JSON.stringify(r.corps.ventes));
  // 4. Stripe pas branché ⇒ null + raison.
  M.viderMemoireStats(); appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: PROPRIO }, env, fetcher: fauxSupabase({ appels }), stripeApi: fauxStripe(appels), stripeBranche: false, maintenant: MAINTENANT });
  dit(r.corps.departs === null && r.corps.raisons.departs === 'stripe-absent' && !appels.some((a) => a.startsWith('stripe:')), 'G10 Stripe pas branché ⇒ départs null, « stripe-absent », Stripe pas appelé');
  // 5. La mémoire ne passe pas avant la porte.
  appels = [];
  r = await M.routeStatsAdmin({ utilisateur: { id: V2 }, env, fetcher: fauxSupabase({ appels }), maintenant: MAINTENANT + 1000 });
  dit(r.code === 403, 'G11 la mémoire (3 min) ne sert jamais un autre compte');
}

async function toutJuger(mods) {
  try { partieRegles(mods.regles); } catch (e) { dit(false, 'règles exécutées', e.stack); }
  try { partieBilan(mods.bilan, mods.regles); } catch (e) { dit(false, 'coûts et recettes exécutés', e.stack); }
  try { partieRetour(mods.retour); } catch (e) { dit(false, 'question exécutée', e.stack); }
  try { await partieRoute(mods.route); } catch (e) { dit(false, 'route exécutée', e.stack); }
}

const MUTATIONS = {
  'porte retirée': ['route', "if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403", 'if (false) return { code: 403'],
  'refus de partage ignoré': ['route', "!refuse.has(String(l.owner).toLowerCase())", 'true'],
  'choix pas lu ⇒ tout compté': ['route', "if (!Array.isArray(ventes) || !Array.isArray(choix)) return null;", "if (!Array.isArray(ventes)) return null; if (!Array.isArray(choix)) choix = [];"],
  'identifiant qui ressort': ['route', '.map((l) => ({ v: etiquetteVendeur(l.owner),', '.map((l) => ({ v: l.owner,'],
  'commentaire libre gardé': ['route', "(s.cancellation_details && s.cancellation_details.feedback) || 'aucune'", "(s.cancellation_details && (s.cancellation_details.comment || s.cancellation_details.feedback)) || 'aucune'"],
  'clients du propriétaire comptés': ['route', 'filter((s) => s && !exclus.has(clientDe(s)) &&', 'filter((s) => s &&'],
  'dollars ajoutés aux euros': ['regles', 'const cout = fixes.centimes + stripe;', 'const cout = fixes.centimes + stripe + place;'],
  'Stripe oublié dans le coût': ['regles', 'const cout = fixes.centimes + stripe;', 'const cout = fixes.centimes;'],
  'seuil approché sans vérifier': ['regles', 'while (N < 1e6) {', 'return Math.floor(fixes / margeUnitaire); while (N < 1e6) {'],
  'date depuis la droite et pas le dernier': ['regles', 'const jours = (lim - dernier) / pente;', 'const jours = (lim - my) / pente;'],
  'un relevé suffit': ['regles', 'if (L.length < 2 || L[L.length - 1].x - L[0].x < 1)', 'if (L.length < 1)'],
  'étape pas sue devient 0': ['regles', "Number.isFinite(Number(e && e.n)) && e.n != null ?", 'true ?'],
  'facture « au moins » oubliée': ['regles', 'auMoins: stripe == null,', 'auMoins: false,'],
  'Stripe « pas su » devient 0': ['regles', "if (centimes == null || centimes === '') return null;", ''],
  'mois périmé compté': ['regles', "if (String(l.ym || '') !== ym) { perimes++; continue; }", ''],
  'plan inconnu deviné à 10 €': ['regles', "else if (o === 'tout') r.tout += n; else r.inconnu += n;", "else if (o === 'tout') r.tout += n; else r.extension += n;"],
  'IA pas mesurée devient 0': ['bilan', "ligne('ia', ia, 'mesure', 'ia_global', raisons.ia || 'migration-067'),", "ligne('ia', ia == null ? 0 : ia, 'mesure', 'ia_global'),"],
  'essai compté payant': ['bilan', "|| a.statut === 'trialing') continue;", ') continue;'],
  'total des coûts sans les repères': ['bilan', "const connues = L.filter((l) => l.centimes != null);", "const connues = L.filter((l) => l.centimes != null && l.etat !== 'estime');"],
  'résultat exact malgré un coût manquant': ['bilan', "!cou.complet ? 'au-plus'", "false ? 'au-plus'"],
  'mois sans relevé devient 0': ['bilan', "resultat: x && Number.isFinite(x.resultat) ? x.resultat : null,", "resultat: x && Number.isFinite(x.resultat) ? x.resultat : 0,"],
  'son propre abonnement compté': ['route', "if (!cl || clientsMoi.has(cl)) continue;", 'if (!cl) continue;'],
  'autre devise ajoutée': ['route', "if (String(r.currency || '').toLowerCase() !== 'eur') { autresDevises++; continue; }", ''],
  'parrainage absent devient 0': ['route', "if (Array.isArray(parr)) parrainage =", "if (true) parrainage = !Array.isArray(parr) ? 0 :"],
  'pseudos sans la demande': ['route', "noms ? lireTout(env, fetcher, q.noms) : Promise.resolve(null),", 'lireTout(env, fetcher, q.noms),'],
  'question au propriétaire': ['retour', "if (proprietaire === true) return { montrer: false, raison: 'proprietaire' };\n  if (proprietaire !== false)", 'if (proprietaire == null)'],
  '« Non merci » oublié': ['retour', "if (ms(e.jamais) != null) return { montrer: false, raison: 'jamais' };", ''],
  'adresse non masquée': ['retour', 'const a = motSansIdentite(l.aide), g = motSansIdentite(l.gene);', "const a = String(l.aide || '').trim(), g = String(l.gene || '').trim();"],
};

async function charger(surcharges = {}) {
  // Une copie mutée est posée À CÔTÉ de l'original ; la route importe les règles par chemin relatif : on recopie
  // aussi la route quand les règles sont mutées, pour qu'elle importe la copie.
  const tmp = [], mods = {};
  const sources = { route: fs.readFileSync(F.route, 'utf8') };
  const id = crypto.randomBytes(4).toString('hex');
  const chemin = {};
  for (const k of ['regles', 'retour', 'bilan']) {
    if (surcharges[k]) { chemin[k] = path.join(path.dirname(F[k]), `.mut-${id}-${path.basename(F[k])}`); fs.writeFileSync(chemin[k], surcharges[k]); tmp.push(chemin[k]); }
    else chemin[k] = F[k];
  }
  let route = surcharges.route || sources.route;
  if (surcharges.route || surcharges.regles || surcharges.retour || surcharges.bilan) {
    if (surcharges.regles) route = route.replace("'../../src/admin/statsRegles.js'", `'../../src/admin/${path.basename(chemin.regles)}'`);
    if (surcharges.bilan) route = route.replace("'../../src/admin/bilanRegles.js'", `'../../src/admin/${path.basename(chemin.bilan)}'`);
    if (surcharges.retour) route = route.replace("'../../src/admin/retourSemaine.js'", `'../../src/admin/${path.basename(chemin.retour)}'`);
    chemin.route = path.join(path.dirname(F.route), `.mut-${id}-admin-stats.js`); fs.writeFileSync(chemin.route, route); tmp.push(chemin.route);
  } else chemin.route = F.route;
  try {
    for (const k of ['regles', 'retour', 'bilan', 'route']) mods[k] = await import(chemin[k]);
  } finally { for (const t of tmp) fs.rmSync(t, { force: true }); }
  return mods;
}

// H11 (22 déc., reprise) : l'écran Administration (menu ⋯) MONTE les statistiques — un onglet `stats`, chargé à la demande.
const F_ADMIN = path.join(R, 'src/admin/EcranAdministration.jsx');
function partieMontage(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const liste = (code.match(/ONGLETS_ADMIN\s*=\s*Object\.freeze\(\[([^\]]*)\]/) || [])[1] || '';
  dit(/'stats'/.test(liste), 'H11 Administration : un onglet « stats » dans ONGLETS_ADMIN', liste);
  // (23 déc., train app 6) `lazySur` (src/chargementSur.js) est le React.lazy de l'app (audit-ouverture : jamais un lazy nu).
  dit(/(?:React\.lazy|lazySur)\(\s*\(\)\s*=>\s*import\(\s*'\.\/Statistiques\.jsx'\s*\)\s*\)/.test(code), 'H11 Administration : Statistiques chargé à la demande (lazySur)');
  dit(/onglet\s*===\s*'stats'\s*\?\s*<Statistiques\s+entetes=\{enTeteSession\}\s*\/>/.test(code), 'H11 Administration : l’onglet « stats » rend <Statistiques entetes={enTeteSession}/>');
}
const MUTATIONS_MONTAGE = {
  'onglet stats retiré de la liste': ["'pilotage', 'stats', 'usage'", "'pilotage', 'usage'"],
  'onglet stats qui ne rend rien': ["onglet === 'stats' ? <Statistiques entetes={enTeteSession}/> : null", "null"],
};

async function principal() {
  for (const f of Object.values(F)) if (!fs.existsSync(f)) { dit(false, 'fichier présent : ' + path.relative(R, f)); return; }
  await toutJuger(await charger());
  if (!fs.existsSync(F_ADMIN)) dit(false, 'fichier présent : ' + path.relative(R, F_ADMIN)); else partieMontage(fs.readFileSync(F_ADMIN, 'utf8'));
  if (!process.argv.includes('--prouve')) return;
  console.log('\n— mutations —');
  if (fs.existsSync(F_ADMIN)) for (const [nom, [de, vers]] of Object.entries(MUTATIONS_MONTAGE)) {
    const src = fs.readFileSync(F_ADMIN, 'utf8');
    if (!src.includes(de)) { dit(false, `mutation « ${nom} » : motif introuvable`); continue; }
    const avant = echecs, log = console.log; console.log = () => {};
    try { partieMontage(src.replace(de, vers)); } finally { console.log = log; }
    const rougi = echecs > avant; echecs = avant;
    dit(rougi, `mutation « ${nom} » rougit`);
  }
  for (const [nom, [ou, de, vers]] of Object.entries(MUTATIONS)) {
    const src = fs.readFileSync(F[ou], 'utf8');
    if (!src.includes(de)) { dit(false, `mutation « ${nom} » : motif introuvable`); continue; }
    const avant = echecs, log = console.log; console.log = () => {};
    try { await toutJuger(await charger({ [ou]: src.replace(de, vers) })); } catch (_) { echecs++; } finally { console.log = log; }
    const rougi = echecs > avant; echecs = avant;
    dit(rougi, `mutation « ${nom} » rougit`);
  }
}

principal().then(() => { console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert.'); process.exit(echecs ? 1 : 0); })
  .catch((e) => { console.error(e); process.exit(1); });
