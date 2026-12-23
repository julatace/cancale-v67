// ════════════════════════════════════════════════════════════════════════════
//  CHOISIR LES BORDEREAUX À IMPRIMER (11 déc., Julien, iPhone, Ventes : « D'ici, je ne peux pas sélectionner mes
//  bordereaux que je n'ai pas imprimés. Je veux pouvoir sélectionner ce que je vais imprimer. »)
// ════════════════════════════════════════════════════════════════════════════
//  Au téléphone, chaque vente d'« À envoyer » porte un ROND de sélection à gauche (44 px). La règle est celle du lot
//  (src/lotSelection.js `cochesParDefaut`, src/ventesVerre.js `cochesEffectives` / `basculerCoche`) et de la case de
//  rangée (src/ventes/modeleVentes.js `caseDeRangee`) — la MÊME que la colonne de cases de l'ordinateur :
//   · bordereau prêt, pas encore imprimé ⇒ rond coché d'office ;
//   · déjà imprimé ⇒ rond décoché, toujours sélectionnable (réimprimer) ; la vente RESTE à envoyer (elle ne sort que sur
//     preuve de dépôt, §3) et dit « imprimé » ;
//   · sans bordereau prêt ⇒ AUCUN rond, la rangée dit pourquoi en un mot (`raison`) ; toucher la rangée ouvre sa fiche
//     (où vit « Générer » quand le geste existe) ;
//   · eBay sans étiquette reçue ⇒ aucun rond, « étiquette dans eBay » (VRM n'achète jamais d'étiquette, §2.8).
//  Le bouton « Imprimer N bordereaux » compte la sélection (`pleinImprimer`) et part en UN PDF (`imprimerLot`).
// ════════════════════════════════════════════════════════════════════════════

// La raison d'une rangée SANS rond : 'lecture' (bordereaux pas encore lus : pas su) · 'ebay' · 'attente' (pas encore là).
export function raisonSansRond(r) {
  if (!r || (r.coche && r.coche.possible)) return '';
  if (r.coche && r.coche.attente) return 'lecture';
  if (r.site === 'ebay') return 'ebay';
  return 'attente';
}

// Le rond d'une rangée « À envoyer » : { rond, on, raison }.
export function rondSelection(r) {
  if (!r || !r.coche) return { rond: false, on: false, raison: '' };
  if (r.coche.possible) return { rond: true, on: !!r.coche.on, raison: '' };
  return { rond: false, on: false, raison: raisonSansRond(r) };
}

// Le mot discret de la rangée (une clé de traduction, ou '') : « imprimé » pour une vente sélectionnable déjà imprimée,
// sinon la raison de l'absence de rond. « lecture » ne dit rien (le rond attend, pas su ≠ sans bordereau).
export function motChoix(r) {
  const s = rondSelection(r);
  if (s.rond) return r && r.bordereau === 'imprime' ? 'bc.imprime' : '';
  return s.raison === 'ebay' ? 'bc.sans.ebay' : s.raison === 'attente' ? 'bc.sans.attente' : '';
}
