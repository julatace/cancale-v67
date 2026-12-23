// ════════════════════════════════════════════════════════════════════════════
//  « CE QUE TU RECEVRAS » AVANT DE PUBLIER SUR eBAY (23 déc. 2026, lot ebay-publier-ia) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « Ce que tu recevras avant de publier (frais eBay de la catégorie, grilles officielles, jamais devinés) ».
// UNE seule règle de frais (§5) : `modeleFraisEbay` (src/ebay/prixMemeNet.js) — 1. les frais LUS sur SES ventes eBay de
// CE compte ; 2. la grille OFFICIELLE datée d'ebay.fr, par statut (pro / particulier) et par catégorie (`TABLE_FRAIS_EBAY`,
// source et date dites) ; 3. sinon « — » avec la raison : jamais 0 €, jamais un taux supposé.
// Le port est payé par l'acheteur (§2.8) : ni ajouté ni retiré.
// ════════════════════════════════════════════════════════════════════════════
import { netAvecFixe, centimesDe } from '../prixMemeNet.js';

// `prix` : son prix (texte, nombre) ; `modele` : la sortie de `modeleFraisEbay` pour CE compte et CETTE catégorie.
export function ceQueTuRecevras({ prix, modele } = {}) {
  const prixC = centimesDe(prix);
  if (prixC == null) return { etat: 'sansPrix' };
  if (!modele || (modele.etat !== 'lu' && modele.etat !== 'estime')) return { etat: 'pasLu', prixC, raison: (modele && modele.raison) || 'pasLu' };
  const fixeC = modele.etat === 'estime' ? modele.fixeC : 0;   // « lu » : le fixe est déjà dans la part lue
  const netC = netAvecFixe(prixC, modele.taux, fixeC);
  return {
    etat: 'ok', source: modele.etat, prixC, netC, fraisC: prixC - netC, taux: modele.taux, fixeC,
    n: modele.n || 0, lien: modele.etat === 'estime' ? modele.source : null, depuis: modele.depuis || null, ht: modele.etat === 'estime' ? !!modele.ht : false,
    statut: modele.statut || null,
  };
}
