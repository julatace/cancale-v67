// ═══════════════════════════════════════════════════════════════════════════
// « PARTAGER MON MOIS » — LES CHIFFRES DE L'IMAGE (17 déc., choix de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Une image sobre du mois, à partager : VENDU, le nombre de ventes, le bénéfice s'il est connu (et sa couverture, jamais « ≥ »
// ni « au moins »), la part de chaque site, une petite courbe des jours. Au choix : les MONTANTS, ou seulement des POURCENTAGES.
// Aucun nom d'acheteur, aucun pseudo, aucun titre d'annonce, aucune donnée personnelle : des nombres seulement.
//
// AUCUN CALCUL D'ARGENT ICI (§5, une règle par notion, un propriétaire) : tout arrive calculé dans la vue d'Argent `V` (mode
// « mois ») bâtie par src/ecrans/Compta.jsx (`ArgentMoisV2`) —
//   · vendu   = `V.vendu` (le vendu du mois en cours, `questionsArgent` sur `valeurChiffre('vendu')`, date de VENTE), sinon pour un
//               mois passé le total des ventes finalisées du mois (`V.R.ca`, `beneficePeriode`, le même que le graphique) ;
//   · ventes  = `V.vendu.n`, sinon `V.R.n` ;
//   · bénéfice= `V.heros` (`herosBenefice`) : sa valeur, sa marge ; « — » s'il n'est pas su ; sa couverture = les prix d'achat
//               connus (`V.R.nCout` sur `V.R.n`), écrite SOUS le chiffre ;
//   · sites   = `V.R.parSite` (`beneficeParSite`) : la part de chaque site dans les ventes, seulement si TOUS les montants sont lus
//               (sinon aucune part : une part calculée sur un total incomplet serait fausse) ;
//   · courbe  = `V.graphe.points` (`serieJours`, `vrm_benefice_jours`) : les centimes de chaque jour.
// Trois états : `undefined` en lecture · `null` pas su · valeur. Module PUR (scripts/audit-partage-mois.cjs l'exécute).
// ═══════════════════════════════════════════════════════════════════════════

import { trOu } from './i18n/index.js';   // (17 déc., train #2226) le nom du fichier passe par la langue
export const MODES_PARTAGE = ['montants', 'pourcents'];
const SITES = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Ebay: 'ebay', Vestiaire: 'vestiaire', 'Vestiaire Collective': 'vestiaire' };
const ORDRE = ['vinted', 'leboncoin', 'ebay', 'vestiaire', 'ailleurs'];
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const c = (eur) => (eur == null ? null : Math.round(eur * 100));

// V : la vue d'Argent (mode « mois »). Rend null quand rien n'est lu, sinon les nombres de l'image (en centimes).
export function donneesPartage(V, mode = 'montants') {
  if (!V || V.mode !== 'mois') return undefined;
  const R = V.R || null, H = V.heros, VD = V.vendu || null, G = V.graphe;
  const pourcents = mode === 'pourcents';
  const venduEur = VD ? num(VD.valeur) : R ? num(R.ca) : null;
  const n = VD && VD.n != null ? num(VD.n) : R ? num(R.n) : null;
  if (venduEur == null && n == null) return null;
  // La couverture du vendu : la phrase de SA règle (une lecture incomplète), jamais un « au moins ».
  const venduCouverture = VD ? (VD.partiel ? 'partiel' : '') : '';
  // Le bénéfice : la valeur du héros, sa marge ; les prix connus sur les ventes de la même base.
  const benefEur = H ? num(H.valeur) : null;
  const marge = H && H.marge != null && Number.isFinite(Number(H.marge)) ? Number(H.marge) : null;
  const connus = R && num(R.nCout) != null && num(R.n) != null ? { k: num(R.nCout), n: num(R.n) } : null;
  const benefice = benefEur == null ? null : { c: pourcents ? null : c(benefEur), marge, connus: connus && connus.k < connus.n ? connus : null, notion: H && H.notion === 'brut' ? 'brut' : 'net' };
  // Les sites : une part seulement si chaque montant est lu.
  const L = R && Array.isArray(R.parSite) ? R.parSite : [];
  const tous = L.length > 0 && L.every((x) => num(x.ca) != null);
  const total = tous ? L.reduce((t, x) => t + Number(x.ca), 0) : 0;
  const sites = tous && total > 0 ? L.map((x) => {
    const site = SITES[x.site] || (x.site === 'Ailleurs' ? 'ailleurs' : String(x.site || '').toLowerCase());
    return { site, part: Number(x.ca) / total, c: pourcents ? null : c(Number(x.ca)), n: num(x.n) };
  }).filter((x) => x.part > 0).sort((a, b) => (ORDRE.indexOf(a.site) + 1 || 9) - (ORDRE.indexOf(b.site) + 1 || 9)) : [];
  // La courbe : les jours passés seulement (un jour à venir n'a pas de barre).
  const jours = G && Array.isArray(G.points) && !G.pasPublie ? G.points.map((p) => (p.futur ? null : Math.max(0, Number(p.c) || 0))) : [];
  return {
    mode: pourcents ? 'pourcents' : 'montants', periode: String(V.periode || ''), cle: String(V.cle || ''),
    vendu: { c: pourcents ? null : c(venduEur), connu: venduEur != null, couverture: venduCouverture }, n,
    benefice, sites, jours: jours.some((x) => x > 0) ? jours : [],
    // (1er janv. 2027) Le bénéfice et la part des sites se comptent sur l'argent REÇU ; quand il diffère du Vendu écrit au-dessus
    // (un 1er janvier : 141 € vendus, 1 284 € reçus), l'image le DIT — sinon un bénéfice plus grand que le vendu n'a aucun sens.
    surRecu: !!(R && num(R.ca) != null && venduEur != null && c(num(R.ca)) !== c(venduEur)),
  };
}

// Le nom du fichier de l'image (aucun nom, aucun pseudo).
export const nomFichierPartage = (D) => trOu('pm.fichier', 'VRM-mois-{c}.png', { c: (D && D.cle) || trOu('pm.fichierMois', 'mois') });   // (17 déc., train #2226) le nom du fichier dans la langue
