// Les plafonds de scripts/bancs/textes-visibles.cjs : le nombre de textes de plus de 8 mots VISIBLES par écran et largeur,
// relevé (INVENTAIRE=1, données du banc) quand la règle « trop de texte, pas assez de beaux boutons » a été posée (23 nov.).
// (8 déc., moins-de-phrases — Julien : « le moins de phrases possible ») baissés à ce qui est vu : 0 partout (Ventes laissé à son chantier).
// Ils ne font que DESCENDRE : un chantier qui retire des phrases baisse le sien ; un écran ajouté reçoit le sien.
module.exports = {
  'journee@390': 0, 'cat_annonces@390': 0, 'ventes@390': 0, 'achats@390': 0, 'compta@390': 0, 'garage@390': 0, 'messages@390': 0, 'settings@390': 0, 'connexions@390': 0,
  'journee@1512': 0, 'cat_annonces@1512': 0, 'ventes@1512': 1, 'achats@1512': 0, 'compta@1512': 0, 'garage@1512': 0, 'messages@1512': 0, 'settings@1512': 0, 'connexions@1512': 0,
};
