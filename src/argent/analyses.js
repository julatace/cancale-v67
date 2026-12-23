// ═══════════════════════════════════════════════════════════════════════════
// ARGENT · ANALYSES (23 déc. 2026, lot argent-analyses — offre « Tout VRM », 19,99 €)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « améliorer l'onglet Argent avec les statistiques ; tout doit être parfaitement perceptible ; à 19,99 la
// différence n'est pas flagrante : paniers moyens, stocks, rotation de stock… mais bien encadré, bien fait ».
//
// Module PUR (aucune lecture, aucune écriture, aucun React). AUCUNE notion neuve : il ASSEMBLE les règles qui ont
// déjà leur propriétaire (CLAUDE.md §5 « une règle par notion, un propriétaire ») et range leurs résultats par
// QUESTION, pour l'écran (src/argent/AnalysesArgent.jsx) :
//   · les ventes : les lignes du relevé de Ventes (`vrm_stats_ventes`, src/lignesReleve.js), ventes FINALISÉES, prix
//     d'achat relié par IDENTITÉ seulement ⇒ `articlesVendus`, `filtrer`, `bornesSv` (src/statsVendeur.js) ;
//   · panier moyen, bénéfice, marge, délai : `resume` et `classement` (src/statsVendeur.js, sur `margesPar` et
//     `delaisPar` de src/statsVentes.js) — le panier d'un mois, d'un site, d'un compte est `resume` / `classement` sur
//     CES ventes : jamais une seconde formule ;
//   · bénéfice par article : `lignesArticles` (src/statsVendeur.js) ;
//   · jours et heures : `quandJeVends` ; offres : `offresConverties` (sur la transaction projetée, `lireOffresTxn`) ;
//   · stock : la valeur publiée par Annonces (`vrm_valeur_stock`, `valeurStock` sur `annoncesPresentes`) et l'âge publié
//     par Annonces (`vrm_stats_stock.dort`, `stockQuiDort`) — les tranches d'âge ne sont que la DIFFÉRENCE des seuils
//     cumulés publiés (≥ 30, ≥ 60, ≥ 90 jours) ;
//   · rotation et taux de vente : `rotationStock` et `tauxVenteMois` (src/statsVentes.js), avec les MÊMES entrées que
//     Statistiques (ventes Vinted des 30 derniers jours et du mois sur `ventesFaites`, annonces publiées par Annonces) ;
//   · pays : eBay SEULEMENT (décision de Julien, 23 déc. : « pour eBay, pas pour Vinted ») — `repartitionPays`
//     (src/argentRepartitions.js, la règle `lieuDeVente` : l'adresse de livraison de la commande eBay).
// Trois états partout : `undefined` en lecture · `null` pas su (« — » et sa raison) · la valeur. Un total partiel porte
// sa couverture (`k` sur `n`) ; une moyenne sur moins de MIN_CAS ventes vaut `null` (« pas assez »), jamais un faux
// chiffre. Exécuté par scripts/audit-argent-analyses.cjs (jeu de démonstration calculé à la main, mutations).
// ═══════════════════════════════════════════════════════════════════════════
import { articlesVendus, filtrer, resume, classement, parMois, quandJeVends, lignesArticles, offresConverties, bornesSv, MIN_CAS, MIN_CLASSER } from '../statsVendeur.js';
import { rotationStock, tauxVenteMois, TRANCHES_PRIX } from '../statsVentes.js';
import { repartitionPays } from '../argentRepartitions.js';

export { MIN_CAS, MIN_CLASSER };
export const PERIODES_ANALYSES = ['mois', 'annee', 'tout'];
export const AXES_ROTATION = ['marque', 'taille', 'prix'];
export const TOP_LIGNES = 5;
const J = 86400000;

// La période : le mois en cours, l'année en cours (calendrier, la règle de Mes chiffres) ou tout l'historique lu.
export function bornesAnalyses(type, maintenant = Date.now()) {
  if (type === 'tout') return { type: 'tout', de: null, a: null };
  const b = bornesSv(type === 'mois' ? 'mois' : 'annee', maintenant);
  return { type: b.type === 'mois' ? 'mois' : 'annee', de: b.de, a: b.a };
}

// Le compte d'une clé de classement `plateforme|compte` (le pseudo seul, pour l'écran).
export const compteDeCle = (k) => { const s = String(k || ''); const i = s.indexOf('|'); return i < 0 ? { site: '', compte: s } : { site: s.slice(0, i), compte: s.slice(i + 1) }; };
// L'indice d'une tranche de prix (TRANCHES_PRIX porte des libellés : l'écran les traduit par leur rang).
export const rangTranche = (lib) => TRANCHES_PRIX.findIndex((t) => t[2] === lib);

// ── LE PANIER MOYEN ─────────────────────────────────────────────────────────
// Le panier de la période (`resume`), puis chaque mois des 12 derniers (`resume` sur les ventes du mois), chaque site et
// chaque compte (`classement`). Un groupe sous MIN_CAS ventes au montant lu : `null` (dit « pas assez »).
function panierDe(tous, A, maintenant) {
  const R = resume(A);
  const mois = parMois(tous, maintenant, 12).map((m) => {
    const P = resume(filtrer(tous, { de: m.de, a: m.a })).panier;
    return { de: m.de, enCours: m.enCours, n: m.n, valeur: P.valeur, k: P.k };
  });
  const groupes = (axe) => classement(A, axe).groupes.map((g) => ({ k: g.k, n: g.n, panier: g.panier, ca: g.ca, part: g.part }));
  return { valeur: R.panier.valeur, k: R.panier.k, n: R.panier.n, mois, sites: groupes('site'), comptes: groupes('compte') };
}

// ── LE BÉNÉFICE ET LA MARGE ─────────────────────────────────────────────────
// `resume().benefice` : brut, marge, bénéfice moyen par vente (sur les ventes au prix d'achat RELIÉ, `k` sur `n`) ; par
// marque : `classement(…, 'marque')` (seulement les marques qui ont au moins une vente reliée) ; les meilleurs articles :
// `lignesArticles` (bénéfice brut d'un article relié). `aRelier` = les ventes sans prix d'achat : la porte de la saisie.
function beneficeDe(A) {
  const R = resume(A);
  const B = R.benefice;
  const marques = classement(A, 'marque').groupes.filter((g) => g.nCout > 0 && g.brut != null)
    .map((g) => ({ k: g.k, n: g.n, nCout: g.nCout, brut: g.brut, marge: g.marge }))
    .sort((x, y) => y.brut - x.brut || y.nCout - x.nCout || (x.k < y.k ? -1 : 1));
  const articles = lignesArticles(A).filter((l) => l.brut != null)
    .sort((x, y) => y.brut - x.brut || y.a.ts - x.a.ts)
    .slice(0, TOP_LIGNES)
    .map((l) => ({ cle: l.cle, titre: l.a.titre, numero: l.a.numero, plateforme: l.a.plateforme, eur: l.a.eur, achat: l.a.achat, brut: l.brut, jours: l.jours }));
  return { brut: B.brut, net: B.net, marge: B.marge, parVente: B.parVente, k: B.k, n: B.n, aRelier: B.n - B.k, coutMoyen: R.cout.moyenne, marques, articles };
}

// ── LE STOCK ────────────────────────────────────────────────────────────────
// valeur : la publication `vrm_valeur_stock` lue par `lireValeurStock` ({ centimes, n, nPrix, nSans, partiel }) — au prix d'achat CONNU, jamais deviné ;
// âge : la publication `vrm_stats_stock` ({ dort: { total, datesConnues, seuils: { 30, 60, 90 } } }) — `seuils[s].n`
// compte les annonces d'au moins `s` jours (cumulés), donc : moins de 30 j = datesConnues − n30, 30 à 60 = n30 − n60,
// 60 à 90 = n60 − n90, 90 et plus = n90, âge pas su = total − datesConnues.
export function stockDe(valeurPub, stockPub) {
  const v = valeurPub === undefined ? undefined : !valeurPub || typeof valeurPub !== 'object' ? null : {
    centimes: valeurPub.centimes == null || !Number.isFinite(Number(valeurPub.centimes)) ? null : Number(valeurPub.centimes),
    n: Number(valeurPub.n) || 0, nPrix: Number(valeurPub.nPrix) || 0, nSans: Number(valeurPub.nSans) || 0, partiel: !!valeurPub.partiel,
  };
  const d = stockPub === undefined ? undefined : stockPub && stockPub.dort && typeof stockPub.dort === 'object' ? stockPub.dort : null;
  let ages = d === undefined ? undefined : null;
  if (d) {
    const s = (k) => Number(d.seuils && d.seuils[k] && d.seuils[k].n) || 0;
    const dc = Number(d.datesConnues) || 0, tot = Number(d.total) || 0;
    const tranches = [
      { k: 'moins30', n: dc - s(30) }, { k: 'de30a60', n: s(30) - s(60) }, { k: 'de60a90', n: s(60) - s(90) }, { k: 'plus90', n: s(90) },
    ];
    // Une publication incohérente (une tranche négative) n'est pas montrée : « pas su », jamais une barre fausse.
    ages = tranches.some((t) => t.n < 0) || dc > tot ? null : { total: tot, datesConnues: dc, sansDate: tot - dc, tranches,
      valeurAffichee90: d.seuils && d.seuils[90] ? Number(d.seuils[90].valeur) || 0 : null };
  }
  return { valeur: v, ages };
}

// ── LA ROTATION ─────────────────────────────────────────────────────────────
// délai : `resume().delai` (mise en ligne → vente, médiane et moyenne sur `k` ventes datées, `n` ventes) ; par marque,
// taille, tranche de prix : `classement` (médiane d'un groupe à partir de MIN_CAS ventes datées). « Part vite » = les
// groupes à la médiane la plus courte, « part lentement » = la plus longue — classés seulement s'ils sont au moins deux.
// jours de stock et taux de vente : `rotationStock` / `tauxVenteMois` (les entrées de Statistiques, Vinted).
function rotationDe(A, axe, vendu, enLigne, maintenant) {
  const R = resume(A);
  const groupes = classement(A, AXES_ROTATION.includes(axe) ? axe : 'marque').groupes
    .filter((g) => g.mediane != null).map((g) => ({ k: g.k, n: g.n, nDelai: g.nDelai, mediane: g.mediane }))
    .sort((x, y) => x.mediane - y.mediane || y.nDelai - x.nDelai || (x.k < y.k ? -1 : 1));
  let vint30 = null, vintMois = null;
  if (Array.isArray(vendu)) {
    const d = new Date(maintenant);
    const de30 = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29).getTime();
    const deMois = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    vint30 = vendu.filter((l) => l && l.plateforme === 'Vinted' && l.ts >= de30).length;
    vintMois = vendu.filter((l) => l && l.plateforme === 'Vinted' && l.ts >= deMois).length;
  }
  return {
    axe: AXES_ROTATION.includes(axe) ? axe : 'marque',
    mediane: R.delai.mediane, moyenne: R.delai.moyenne, k: R.delai.k, n: R.delai.n,
    groupes, vite: groupes.length >= 2 ? groupes.slice(0, Math.min(3, groupes.length - 1)) : [],
    lent: groupes.length >= 2 ? groupes.slice(-Math.min(3, groupes.length - 1)).reverse() : [],
    joursStock: vendu === undefined || enLigne === undefined ? undefined : rotationStock(enLigne, vint30),
    tauxVente: vendu === undefined || enLigne === undefined ? undefined : tauxVenteMois(vintMois, enLigne),
    vint30, vintMois, enLigne: enLigne == null ? null : enLigne,
  };
}

// ── QUAND JE VENDS ──────────────────────────────────────────────────────────
// `quandJeVends` ; les heures LUES rangées en quatre moments (nuit 0–6, matin 6–12, après-midi 12–18, soir 18–24) pour
// une lecture d'un coup d'œil — une somme des heures lues, rien d'autre.
export const MOMENTS = [['nuit', 0, 6], ['matin', 6, 12], ['apresmidi', 12, 18], ['soir', 18, 24]];
function quandDe(A) {
  const Q = quandJeVends(A);
  const moments = MOMENTS.map(([k, de, a]) => ({ k, n: Q.heures.filter((h) => h.h >= de && h.h < a).reduce((s, h) => s + h.n, 0) }));
  return { ...Q, moments };
}

// ── L'ENSEMBLE ──────────────────────────────────────────────────────────────
// lignes      : lignes du relevé (`lignesDuReleve`) — undefined en lecture, null pas su ;
// vendu       : `liveStats.venduLignes` (`ventesFaites`) — pour la rotation (Vinted) et les pays eBay ;
// valeurStock : publication `vrm_valeur_stock` | null | undefined ; stockPub : `vrm_stats_stock` | null | undefined ;
// txn         : transactions projetées (`lireOffresTxn`) | null | undefined ; ebay : commandes eBay | null | undefined ;
// nomPays(cc) : le nom d'un pays dans la langue de l'écran.
export function analysesArgent({ lignes, vendu, valeurStock, stockPub, txn, ebay, periode = 'annee', axeRotation = 'marque', maintenant = Date.now(), nomPays = (cc) => cc } = {}) {
  const b = bornesAnalyses(periode, maintenant);
  const stock = stockDe(valeurStock, stockPub);
  if (lignes === undefined) return { etat: 'encours', periode: b, stock };
  if (!Array.isArray(lignes)) return { etat: 'passu', periode: b, stock };
  const tous = articlesVendus(lignes);
  const A = filtrer(tous, { de: b.de, a: b.a });
  const enLigne = stock.ages === undefined ? undefined : stock.ages ? stock.ages.total : null;
  const cSites = classement(A, 'site').groupes;
  const cComptes = classement(A, 'compte').groupes;
  // Les ventes eBay de la période (ventesFaites, date de la vente) : leur pays par l'adresse de livraison de LEUR commande.
  let paysEbay = undefined;
  if (vendu !== undefined && ebay !== undefined) {
    const L = Array.isArray(vendu) ? vendu.filter((l) => l && l.plateforme === 'eBay') : null;
    paysEbay = !L ? null : !L.length ? { etat: 'aucune', n: 0 }
      : repartitionPays({ lignes: L, paysVinted: null, ebay: Array.isArray(ebay) ? ebay : null, de: b.de == null ? -Infinity : b.de, a: b.a == null ? Infinity : b.a, nomDe: nomPays, nomAutres: 'Autres', nomInconnu: '?' });
    if (paysEbay && paysEbay.etat === 'lu' && paysEbay.n === 0) paysEbay = { etat: 'aucune', n: 0 };
  }
  const R = resume(A);
  return {
    etat: 'lu', periode: b, n: A.length, nTotal: tous.length,
    ca: R.ca,
    panier: panierDe(tous, A, maintenant),
    benefice: beneficeDe(A),
    stock,
    rotation: rotationDe(A, axeRotation, vendu, enLigne, maintenant),
    offres: txn === undefined ? undefined : offresConverties(A, txn || null),
    quand: quandDe(A),
    sites: cSites.map((g) => ({ k: g.k, n: g.n, ca: g.ca, part: g.part, panier: g.panier })),
    comptes: cComptes.map((g) => ({ k: g.k, n: g.n, ca: g.ca, part: g.part, panier: g.panier })),
    paysEbay,
  };
}

// Pour l'écran : la largeur relative d'une barre (0–100), un maximum à 0 ⇒ 0.
export const largeur = (v, max) => (v == null || !(max > 0) ? 0 : Math.max(0, Math.min(100, (v / max) * 100)));
// Le nombre de jours, lisible : « < 1 j », « 12 j ».
export const jours = (x) => (x == null ? null : x < 1 ? '<1' : String(Math.round(x)));
export { J };
