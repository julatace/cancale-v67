// (29 déc., revue argent n° 1-2) UNE CELLULE DE TABLEUR N'EST JAMAIS UNE FORMULE.
// Les exports CSV (factures, ventes, registres, URSSAF, DAC7, récap) portent du texte écrit par d'autres : le titre d'un
// article acheté, le nom ou l'adresse qu'un acheteur a tapés sur Vinted. Une cellule qui commence par = + - @, une
// tabulation ou un retour chariot serait exécutée par Excel ou LibreOffice (lien qui envoie la feuille ailleurs, DDE).
// On la précède d'une apostrophe, comme src/inventaireAnnuel.js et src/ebay/complet.js. Un NOMBRE (« -12,50 », « +3 »,
// « -5 % ») reste un nombre : le comptable doit pouvoir additionner une colonne de montants.
const NOMBRE = /^(?:[-+]?\d[\d\s\u00a0\u202f.,]*\s?%?|[-+])$/;   // un tiret seul (« pas de valeur ») n'est pas une formule non plus
export const sansFormule = (v) => {
  const s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) && !NOMBRE.test(s) ? "'" + s : s;
};
