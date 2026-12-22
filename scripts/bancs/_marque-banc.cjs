// La marque d'un titre INVENTÉ de banc, comme Vinted l'écrirait dans `brand_title` : la plus LONGUE marque connue qui ouvre
// le titre (« New Balance 550 » ⇒ « New Balance », jamais « New ») ; sinon le premier mot (titres « Nike … », « Asics … »).
// (21 déc.) Les bases de banc coupaient au premier mot : la feuille Filtres montrait « New 47 » ET « New Balance 12 ».
const MARQUES = ['Comme des Garçons', 'Maison Margiela', 'Le Coq Sportif', 'Sergio Tacchini', 'Onitsuka Tiger', 'Golden Goose',
  'Stone Island', 'Under Armour', 'New Balance', 'Ralph Lauren', 'Dr. Martens', 'Air Jordan', 'On Running', 'New Era']
  .sort((a, b) => b.length - a.length);
module.exports = function marqueBanc(titre) {
  const t = String(titre || '').trim();
  const m = MARQUES.find((x) => t.toLowerCase().startsWith(x.toLowerCase() + ' ') || t.toLowerCase() === x.toLowerCase());
  return m || t.split(' ')[0];
};
module.exports.MARQUES = MARQUES;
