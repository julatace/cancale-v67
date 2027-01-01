// (1er janv., banc rendus-moteur M3) LES CALCULS D'UN ÉCRAN FERMÉ. Un `useMemo` qui commence par « écran pas ouvert ⇒ rien » repartait quand même
// à chaque donnée arrivée (ventes, achats, numéros…) pour rendre encore « rien ». `siOuvert(ouvert, deps)` : fermé, les dépendances sont
// neutres (rien ne repart) ; ouvert, ce sont les vraies. Le nombre de dépendances ne change jamais (règle de React) et l'ouverture relance
// le calcul avec les données du moment. ⚠️ Seulement quand la PREMIÈRE ligne du calcul rend une valeur fixe si l'écran est fermé.
export const siOuvert = (ouvert, deps) => (ouvert ? [true, ...deps] : [false, ...deps.map(() => null)]);
