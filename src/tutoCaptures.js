// ══════════════════════════════════════════════════════════════════════════════
// LES VRAIES CAPTURES DU TUTO « RELIER MA BOÎTE » (30 déc., lancement) — les emplacements, en attendant les images de Julien
// ══════════════════════════════════════════════════════════════════════════════
// Julien a refusé les fenêtres DESSINÉES (« nul ») : il veut les VRAIES images de Gmail, iCloud, Outlook. Chaque étape du
// parcours (src/relierMaBoite.js, ETAPES_MESSAGERIE) a son emplacement, nommé par sa clé sans « relier. » (« gmail.1 »,
// « icloud.2 »…). Tant qu'une étape n'est pas dans `CAPTURES`, l'écran montre seulement le libellé EXACT à toucher (le repère),
// aucune image inventée ; l'emplacement reste marqué dans la page (`data-capture-emplacement`, caché).
// Pour poser une image : public/tuto/captures/<fichier>.png (moins de 300 Ko, largeur 1200 px au plus), puis la ligne ici.
// ⚠️ Une capture publiée a été relue : ni adresse, ni nom, ni e-mail, ni code (le dépôt est PUBLIC).
// scripts/audit-lancement-structure.cjs refuse une capture déclarée dont le fichier manque, ou une clé d'étape qui n'existe pas.
// ══════════════════════════════════════════════════════════════════════════════
export const CAPTURES = Object.freeze({
  // 'gmail.1': 'gmail-1.png',
});
// La clé d'emplacement d'une étape : sa clé de texte sans « relier. ».
export const cleCapture = (cle) => String(cle || '').replace(/^relier\./, '');
// { src, cle } ou null (pas d'image : le repère seul).
export function captureEtape(cle, captures = CAPTURES) {
  const k = cleCapture(cle), f = captures[k];
  return f ? { cle: k, src: `/tuto/captures/${f}` } : null;
}
