// ═══════════════════════════════════════════════════════════════════════════
// LES VENTES À DISTANCE DANS L'UE FACE AU SEUIL DE 10 000 € (24 déc. 2026, compta-juste, proposition 158)
// ═══════════════════════════════════════════════════════════════════════════
// Julien a validé : compter sur l'année les ventes à des particuliers d'AUTRES pays de l'UE face au seuil de 10 000 €
// (ventes à distance intracommunautaires de biens, guichet unique OSS). Un CONSTAT, jamais un conseil.
//
// LA RÈGLE, ET SES SOURCES (lues le 24 déc. 2026 par la recherche ; les pages n'étaient pas joignables directement) :
//   · BOFiP BOI-TVA-CHAMP-20-20-30-20240724 (https://bofip.impots.gouv.fr/bofip/13159-PGP.html/identifiant=BOI-TVA-CHAMP-20-20-30-20240724)
//     et impots.gouv.fr « Suis-je concerné ? » (https://www.impots.gouv.fr/professionnel/suis-je-concerne-0) : depuis le
//     1er juillet 2021, une vente à distance de biens à un particulier d'un autre État membre reste taxée dans l'État de
//     DÉPART tant que le montant annuel de ces ventes (toute l'UE confondue) ne dépasse pas 10 000 € hors TVA, sur
//     l'année en cours ET sur l'année précédente ; au-delà, la TVA est celle du pays de l'acheteur (déclarable par le
//     guichet unique OSS, sur option). Le seuil vient de la directive 2006/112/CE, art. 59 quater (harmonisé dans l'UE).
//   · ⚠️ L'article 258 A du CGI qui portait ce seuil a été abrogé par l'ordonnance n° 2025-1247 du 17 décembre 2025
//     (recodification de la TVA dans le code des impositions sur les biens et services, à droit constant). L'article du
//     nouveau code n'a pas pu être relu : la source citée est donc la directive et le BOFiP, et l'aide le dit.
//   · RÉGIME DE LA MARGE : les biens d'occasion vendus sous le régime de la marge suivent des règles propres (ils restent
//     en principe taxés en France) ⇒ VRM ne conclut rien pour ce régime : « à faire vérifier ».
//
// CE QUE VRM COMPTE — AUCUN CHIFFRE INVENTÉ (§5) :
//   · la population = les lignes de la tuile « Vendu » (`ventesFaites`, date de la VENTE, comptes écartés déjà retirés) ;
//   · le pays = `lieuDeVente` (src/lieuxVentes.js, la règle de la carte) : le pays de l'acheteur LU (Vinted) ou l'adresse
//     de livraison de SA commande (eBay) ; sans pays ⇒ « pays inconnu », compté à part : le total est alors « au moins » ;
//   · VRM ne sait pas si l'acheteur est un particulier ni le montant hors taxe exact (frais de port payés à la
//     plateforme non compris) : dit dans l'aide, jamais supposé en silence ;
//   · le régime n'est jamais deviné : seulement pour un statut professionnel CHOISI (micro, société, marge).
// Module PUR : src/RepartitionsArgent.jsx l'affiche ; scripts/audit-compta-juste.cjs l'exécute.
// ═══════════════════════════════════════════════════════════════════════════
import { lieuDeVente } from './lieuxVentes.js';

export const SEUIL_VAD_UE_CENTIMES = 1000000;   // 10 000,00 € — « ne dépasse pas » : 10 000,00 € pile reste dessous
export const PROCHE_VAD = 0.8;
// Les 26 autres États membres (la France est le pays de départ). La Grèce : 'GR' (ISO) ou 'EL' (code TVA).
export const PAYS_UE_AUTRES = Object.freeze(['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'GR', 'EL', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK']);
export const REGIMES_PRO = Object.freeze(['micro', 'societe', 'marge']);
const cents = (e) => (e != null && e !== '' && Number.isFinite(Number(e)) ? Math.round(Number(e) * 100) : null);

// Une année civile : { n, c (centimes), par: { pays: { n, c } }, plateformes: { nom: c }, inconnus: { n, c } }.
function anneeDe(lignes, annee, paysVinted, ebayParId) {
  const out = { n: 0, c: 0, par: {}, plateformes: {}, inconnus: { n: 0, c: 0 }, nonComptees: 0 };
  for (const l of lignes) {
    if (!l || !Number.isFinite(l.ts) || new Date(l.ts).getFullYear() !== annee) continue;
    const e = cents(l.eur);
    if (e == null) { out.nonComptees += 1; continue; }
    const lieu = lieuDeVente(l, { paysVinted, ebayParId });
    if (!lieu || !lieu.pays) { out.inconnus.n += 1; out.inconnus.c += e; continue; }
    const p = String(lieu.pays).toUpperCase();
    if (!PAYS_UE_AUTRES.includes(p)) continue;
    out.n += 1; out.c += e;
    const q = out.par[p] || (out.par[p] = { n: 0, c: 0 }); q.n += 1; q.c += e;
    const pl = String(l.plateforme || '—'); out.plateformes[pl] = (out.plateformes[pl] || 0) + e;
  }
  // Le verdict : 'depasse' (sûr : la partie connue dépasse déjà) · 'proche' · 'sous' (seulement si RIEN ne manque) · null (« au moins »).
  const manque = out.inconnus.n > 0 || out.nonComptees > 0;
  out.verdict = out.c > SEUIL_VAD_UE_CENTIMES ? 'depasse' : out.c >= SEUIL_VAD_UE_CENTIMES * PROCHE_VAD ? 'proche' : manque ? null : 'sous';
  out.partiel = manque;
  return out;
}

// `lignes` : la tuile Vendu (undefined = en cours, null = pas su) ; `paysVinted` : extras.txn ; `ebay` : commandes ;
// `regime` : SON statut (jamais deviné) ; `now` : l'année civile. Rend { etat, ... }.
export function ventesDistanceUE({ lignes, paysVinted, ebay, regime, now = new Date() } = {}) {
  if (regime === undefined || lignes === undefined) return { etat: 'encours' };
  if (!REGIMES_PRO.includes(regime)) return { etat: 'horsPro' };   // particulier ou pas choisi : rien de calculé
  if (!Array.isArray(lignes)) return { etat: 'passu' };
  const ebayParId = new Map();
  for (const o of (Array.isArray(ebay) ? ebay : [])) if (o && o.orderId != null) ebayParId.set(String(o.orderId), o);
  const annee = now.getFullYear();
  const cur = anneeDe(lignes, annee, paysVinted, ebayParId);
  const prec = anneeDe(lignes, annee - 1, paysVinted, ebayParId);
  return { etat: 'lu', annee, seuilC: SEUIL_VAD_UE_CENTIMES, cur, prec, marge: regime === 'marge', paysEnCours: paysVinted === undefined,
    // Dépassé l'an dernier ⇒ la TVA du pays de l'acheteur s'applique dès le 1er janvier de cette année (BOFiP).
    depasse: cur.verdict === 'depasse' || prec.verdict === 'depasse' };
}
