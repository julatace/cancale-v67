// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « COÛTS ET RECETTES » — LES RÈGLES PURES (22 déc. 2026, lot admin-stats, demande de Julien du 22 déc.)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « dans le compte admin… combien ça me coûte et combien ça me rapporte tous les mois, avec les différents
// utilisateurs que j'ai ». Chaque LIGNE porte sa source et son état : 'mesure' (lu), 'estime' (calculé d'un prix repère
// ou d'une part), 'pas-su' (valeur `null`, jamais 0, avec sa raison). Un TOTAL = la somme des lignes connues ; il le dit
// quand une ligne manque (§5 : un total partiel qui se présente comme complet est pire qu'un total absent).
// Le serveur (api/_lib/admin-stats.js) importe CE fichier (une seule règle, §11) ; scripts/audit-admin-stats.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { fraisStripe, mensuelDuCout } from './statsRegles.js';

// Les prix des offres (api/_lib/plan-regle.js, 22 déc. : Extension 10 €, Une plateforme 15 €, Tout VRM 20 €, Illimité 25 €).
export const PRIX_PLANS = Object.freeze({
  extension: { mois: 1000, an: 10000 },
  solo: { mois: 1500, an: 15000 },
  pro: { mois: 2000, an: 20000 },
  illimite: { mois: 2500, an: 25000 },
});
export const OFFRES_BILAN = Object.freeze(['extension', 'solo', 'pro', 'illimite']);
const PLANS_ACTIFS = new Set(['active', 'trialing', 'past_due']);
// Une clé de prix Stripe (`vrm_toutes_annuel`, `vrm_extension_mensuel`…) ou un plan de la base → { plan, periode }.
export function planDeCle(cle) {
  const c = String(cle == null ? '' : cle).toLowerCase().trim();
  if (!c) return null;
  const periode = /annuel|_an$|year/.test(c) ? 'an' : 'mois';
  if (/illimite/.test(c)) return { plan: 'illimite', periode };
  if (/extension/.test(c)) return { plan: 'extension', periode };
  if (/solo/.test(c) || c === 'vrm_mensuel') return { plan: 'solo', periode };   // l'ancienne `vrm_mensuel` = Une plateforme
  if (/toutes|^vrm_pro|^pro$/.test(c)) return { plan: 'pro', periode };
  if (c === 'extension' || c === 'solo' || c === 'pro' || c === 'illimite') return { plan: c, periode: null };
  return null;
}
// Le montant mensuel d'un abonnement (un annuel compte pour 1/12 par mois). Période inconnue ⇒ mois (estimé).
export const mensuelDe = (plan, periode) => { const p = PRIX_PLANS[plan]; if (!p) return null; return periode === 'an' ? Math.round(p.an / 12) : p.mois; };

// LES ABONNÉS PAYANTS du mois : lignes [{ owner?, plan, periode, statut, test, montantMois? }] (Stripe si branché :
// `montantMois` lu ; sinon la base : le prix de l'offre, ESTIMÉ). Un essai, un mode test ou un statut fini ne paie pas.
export function recettesParOffre(abos) {
  if (!Array.isArray(abos)) return null;
  const par = Object.fromEntries(OFFRES_BILAN.map((k) => [k, { mois: 0, an: 0, centimes: 0 }]));
  let inconnus = 0, estime = false, paiements = 0;
  for (const a of abos) {
    if (!a || a.test || !PLANS_ACTIFS.has(String(a.statut || '')) || a.statut === 'trialing') continue;
    const pl = PRIX_PLANS[a.plan] ? a.plan : null;
    if (!pl) { inconnus++; continue; }
    const c = Number.isFinite(a.montantMois) ? Math.round(a.montantMois) : mensuelDe(pl, a.periode);
    if (!Number.isFinite(a.montantMois)) estime = true;
    par[pl][a.periode === 'an' ? 'an' : 'mois']++;
    par[pl].centimes += c;
    paiements++;
  }
  const total = OFFRES_BILAN.reduce((s, k) => s + par[k].centimes, 0);
  return { par, totalCentimes: total, inconnus, estime, paiements };
}

// UNE LIGNE : { cle, centimes (null = pas su), etat, source, raison? }.
export const ligne = (cle, centimes, etat, source, raison = null) => ({ cle, centimes: centimes == null || !Number.isFinite(Number(centimes)) ? null : Math.round(Number(centimes)), etat: centimes == null ? 'pas-su' : etat, source, raison: centimes == null ? (raison || 'pas-mesure') : null });
// La somme des lignes connues ; `complet` faux dès qu'une ligne est « pas su ».
export function sommeLignes(lignes) {
  const L = (Array.isArray(lignes) ? lignes : []).filter(Boolean);
  const connues = L.filter((l) => l.centimes != null);
  return { centimes: connues.reduce((s, l) => s + l.centimes, 0), complet: connues.length === L.length, estime: connues.some((l) => l.etat === 'estime'), manque: L.filter((l) => l.centimes == null).map((l) => l.cle) };
}

// LES RECETTES DU MOIS : abonnements − frais Stripe − remboursements − gains de parrainage dus.
//   r : recettesParOffre(...) | null · remboursements : centimes | null · parrainage : centimes | null · stripeMesure : centimes | null
export function recettesDuMois({ r, remboursements = null, parrainage = null, stripeMesure = null, raisons = {} }) {
  const abo = r ? ligne('abonnements', r.totalCentimes, r.estime ? 'estime' : 'mesure', r.estime ? 'base' : 'stripe') : ligne('abonnements', null, 'pas-su', 'base', raisons.abonnements || 'base');
  // Les frais Stripe : lus si Stripe les donne, sinon estimés par paiement (tarif « à vérifier »).
  let frais;
  if (stripeMesure != null) frais = ligne('fraisStripe', -stripeMesure, 'mesure', 'stripe');
  else if (r) { let f = 0; for (const k of OFFRES_BILAN) { const p = r.par[k]; f += p.mois * fraisStripe(PRIX_PLANS[k].mois) + p.an * Math.round(fraisStripe(PRIX_PLANS[k].an) / 12); } frais = ligne('fraisStripe', -f, 'estime', 'tarif'); }
  else frais = ligne('fraisStripe', null, 'pas-su', 'tarif', raisons.abonnements || 'base');
  const remb = ligne('remboursements', remboursements == null ? null : -remboursements, 'mesure', 'stripe', raisons.remboursements || 'stripe-absent');
  const parr = ligne('parrainage', parrainage == null ? null : -parrainage, 'mesure', 'base', raisons.parrainage || 'migration-049');
  const lignes = [abo, frais, remb, parr];
  return { lignes, ...sommeLignes(lignes) };
}

// LES COÛTS DU MOIS : chaque service (mesuré ou repère) + les frais fixes saisis (ses lignes, sauf celles déjà comptées).
//   ia : centimes du mois | null · emails : centimes | null · frais : normaliserCouts(...) (repères compris, marqués estimés)
export function coutsDuMois({ ia = null, emails = null, frais = [], raisons = {} }) {
  const fixes = (Array.isArray(frais) ? frais : []).map((c) => ligne('frais:' + c.id, mensuelDuCout(c), c.repere ? 'estime' : 'mesure', c.repere ? 'repere' : 'saisi'));
  const lignes = [
    ligne('ia', ia, 'mesure', 'ia_global', raisons.ia || 'migration-067'),
    ligne('emails', emails, 'mesure', 'emails', raisons.emails || 'pas-mesure'),
    ...fixes,
  ];
  return { lignes, ...sommeLignes(lignes) };
}

// LE RÉSULTAT : recettes nettes − coûts. Des coûts incomplets ⇒ « au plus » ; des recettes incomplètes ⇒ « au moins » ;
// les deux ⇒ « pas su » (aucun sens) ; un chiffre qui contient un repère ⇒ « estimé ».
export function resultatDuMois(rec, cou) {
  if (!rec || !cou) return { centimes: null, borne: 'pas-su' };
  const borne = !rec.complet && !cou.complet ? 'pas-su' : !cou.complet ? 'au-plus' : !rec.complet ? 'au-moins' : 'exact';
  return { centimes: borne === 'pas-su' ? null : rec.centimes - cou.centimes, borne, estime: rec.estime || cou.estime };
}

// PAR UTILISATEUR (clé anonyme) : taille, IA, ce qu'il paie, coût estimé, marge ; trié par coût ; gros consommateurs.
//   vendeurs : [{ v, octets|null, iaCentimes|null, plan|null, periode, statut }] · baseCentimes : le coût mensuel de la base
//   (frais saisis), réparti par la part d'octets (ESTIMÉ) · octetsTotal : la taille de toutes les données des vendeurs.
export function parUtilisateur({ vendeurs, baseCentimes = null, octetsTotal = null }) {
  if (!Array.isArray(vendeurs)) return null;
  const L = vendeurs.filter((x) => x && x.v).map((x) => {
    const actif = PLANS_ACTIFS.has(String(x.statut || '')) && x.statut !== 'trialing' && !x.test;
    const paie = actif && PRIX_PLANS[x.plan] ? mensuelDe(x.plan, x.periode) : actif ? null : 0;
    const part = Number.isFinite(x.octets) && Number.isFinite(octetsTotal) && octetsTotal > 0 && Number.isFinite(baseCentimes) ? Math.round(baseCentimes * x.octets / octetsTotal) : null;
    const ia = Number.isFinite(x.iaCentimes) ? x.iaCentimes : null;
    const cout = part == null && ia == null ? null : (part || 0) + (ia || 0);
    const frais = paie ? fraisStripe(paie) : paie === 0 ? 0 : null;
    return { v: String(x.v).slice(0, 12), plan: x.plan || null, octets: Number.isFinite(x.octets) ? x.octets : null, iaCentimes: ia, baseCentimes: part,
      coutCentimes: cout, coutComplet: part != null && ia != null, paieCentimes: paie, margeCentimes: paie == null || cout == null ? null : paie - frais - cout };
  });
  L.sort((a, b) => (b.coutCentimes ?? -1) - (a.coutCentimes ?? -1) || (b.octets ?? -1) - (a.octets ?? -1));
  // Gros consommateur : coûte plus qu'il ne paie, ou pèse plus de 3 fois la médiane des tailles (au moins 5 vendeurs).
  const tailles = L.map((x) => x.octets).filter(Number.isFinite).sort((a, b) => a - b);
  const mi = tailles.length >> 1;   // (23 déc.) la vraie médiane : deux du milieu moyennées si le nombre est pair
  const mediane = tailles.length >= 5 ? (tailles.length % 2 ? tailles[mi] : (tailles[mi - 1] + tailles[mi]) / 2) : null;
  for (const x of L) x.gros = (x.margeCentimes != null && x.margeCentimes < 0) || (mediane != null && mediane > 0 && x.octets != null && x.octets > 3 * mediane);
  return { lignes: L, gros: L.filter((x) => x.gros).length, mediane };
}

// LA COURBE SUR 12 MOIS : les relevés `mois` rangés dans SA ligne ([{ ym, recettes, couts, resultat, borne }]), le mois
// en cours remplacé par le calcul du jour. Un mois sans relevé reste `null` (jamais 0).
export function ajouterMois(releves, m) {
  const L = (Array.isArray(releves) ? releves : []).filter((x) => x && /^\d{4}-\d{2}$/.test(String(x.ym)));
  if (!m || !/^\d{4}-\d{2}$/.test(String(m.ym))) return L.slice(-24);
  return [...L.filter((x) => x.ym !== m.ym), { ym: m.ym, recettes: m.recettes ?? null, couts: m.couts ?? null, resultat: m.resultat ?? null, borne: m.borne || 'pas-su' }]
    .sort((a, b) => a.ym.localeCompare(b.ym)).slice(-24);
}
export function courbe12(releves, ymCourant) {
  const [a, mo] = String(ymCourant).split('-').map(Number);
  const par = new Map((Array.isArray(releves) ? releves : []).map((x) => [x.ym, x]));
  const out = [];
  for (let k = 11; k >= 0; k--) {
    // (23 déc.) le mois k mois avant, par l'arithmétique des mois (aucune date ni fuseau en jeu).
    const t = a * 12 + (mo - 1) - k, ym = `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`, x = par.get(ym);
    out.push({ ym, resultat: x && Number.isFinite(x.resultat) ? x.resultat : null, recettes: x && Number.isFinite(x.recettes) ? x.recettes : null, couts: x && Number.isFinite(x.couts) ? x.couts : null, borne: x ? x.borne : null });
  }
  return out;
}
