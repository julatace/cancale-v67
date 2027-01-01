// (1er janv. 2027) La feuille de l'espace eBay au téléphone, À LA DEMANDE (87 Ko, budget de vitesse). Commandes est l'écran commun de
// Ventes : il ne charge ni ecrans/Ebay.jsx ni ebayGestion.jsx, et n'avait son dessin eBay que si on était passé avant par Annonces
// ou Retours. Une seule promesse ; ratée, la suivante réessaie.
let promesse = null;
export function chargerCssTelEbay() {
  if (!promesse) promesse = import('./refonte-tel-ebay.css').catch(() => { promesse = null; });
  return promesse;
}
