// (29 déc., revue api-sécurité) UNE CELLULE DE TABLEUR N'EST JAMAIS UNE FORMULE — côté serveur.
// Les CSV que fabrique `api/` (relevé des créateurs, virements, export d'un partenaire, suivi, frais eBay) portent un NOM tapé
// dans le formulaire PUBLIC « Devenir créateur VRM ». Une cellule qui commence par = + - @, une tabulation ou un retour chariot
// serait exécutée par Excel ou LibreOffice (lien qui envoie la feuille ailleurs, DDE) : on la précède d'une apostrophe.
// ⚠️ COPIE EXACTE de `sansFormule` de src/celluleCsv.js (la règle de l'app) : `audit-csv-serveur-sans-formule` exige que
// les deux corps soient identiques. Ne pas la modifier à la main sans changer l'autre.
const NOMBRE = /^(?:[-+]?\d[\d\s\u00a0\u202f.,]*\s?%?|[-+])$/;   // un tiret seul (« pas de valeur ») n'est pas une formule non plus
export const sansFormule = (v) => {
  const s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) && !NOMBRE.test(s) ? "'" + s : s;
};
// La cellule « ; » des exports de VRM (Excel en français) : neutralisée, puis entre guillemets si elle porte ; " ou un saut.
export const champCsv = (v) => { const t = sansFormule(v); return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
// Un NOM (créateur, partenaire) ne commence jamais par un signe de formule.
export const commenceParFormule = (t) => /^[=+\-@\t\r]/.test(String(t == null ? '' : t));
