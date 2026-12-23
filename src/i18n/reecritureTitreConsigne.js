// La CONSIGNE donnée à l'IA du navigateur pour réécrire un titre (src/republier/reecritureIA.js) : un texte pour l'IA,
// jamais affiché à la personne (23 déc., train ext 15 : rangée ici avec les autres textes, audit-traduction-restes).
export const consigneReecritureTitre = (langue, max) => `Tu réécris le titre d'une annonce de vente d'occasion, en ${langue === 'fr' ? 'français' : langue}. `
  + `Garde la marque, le modèle, la taille et l'état tels quels ; n'ajoute aucun chiffre ni aucune information ; ${max} caractères au plus. `
  + 'Réponds en JSON : {"titre": "..."}';
