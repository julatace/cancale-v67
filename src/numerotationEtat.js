// (8 déc., cases-fixes-2) LA NUMÉROTATION DES ANNONCES VINTED EST-ELLE PASSÉE ?
// L'écran Annonces Vinted (monté caché sous Annonces, src/ecrans/Comptabilite.jsx) pose les N° des annonces neuves
// APRÈS la lecture du dressing. La liste à égalité (src/ecrans/AnnoncesEgalite.jsx) les affichait d'abord SANS N°, puis
// le N° naissait dans la ligne et poussait ses voisins (banc cases-fixes, Annonces froid). Ici, un seul propriétaire
// publie « réglée » (passée, rien à numéroter, ou sa borne de 8 s) ; la liste attend ce signal — jamais un N° deviné.
let regle = false;
const abonnes = new Set();
export const numerotationReglee = () => regle;
export function poserNumerotationReglee(v) {
  const n = !!v; if (!n || regle) return;   // une fois réglée, elle le reste pour la visite (un remontage ne refait pas attendre)
  regle = n; for (const f of [...abonnes]) { try { f(n); } catch (_) {} }
  // (12 déc., vitesse-12dec) Le moment (ms depuis l'ouverture) où elle est passée : invisible, lu par le banc `ouverture`
  // (scénario 11, Annonces) qui exige qu'elle passe d'elle-même, pas par la borne de 8 s de la liste.
  try { document.documentElement.dataset.vrmNumRegle = String(Math.round(performance.now())); } catch (_) {}
}
export function abonnerNumerotation(f) { abonnes.add(f); return () => abonnes.delete(f); }
