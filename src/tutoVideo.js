// ══════════════════════════════════════════════════════════════════════════════
// LA VIDÉO DU TUTO « RELIER MA BOÎTE » (26 déc.) — l'emplacement, en attendant le film de Julien
// ══════════════════════════════════════════════════════════════════════════════
// Tant qu'une messagerie n'est pas dans `VIDEOS`, RIEN ne change : le tuto animé (src/TutoBoite.jsx) joue, aucun écran ne parle d'une vidéo.
// Pour la poser : public/tuto/<nom>.mp4 (H.264, moins de 15 Mo), <nom>.jpg (l'affiche), <nom>.<langue>.vtt pour les CINQ langues, puis
// la ligne ici. scripts/audit-emails-starter.cjs refuse une vidéo déclarée dont un fichier manque.
// ⚠️ Une vidéo publiée a été relue image par image : ni adresse, ni nom, ni e-mail, ni code.
// ══════════════════════════════════════════════════════════════════════════════
export const LANGUES_VIDEO = Object.freeze([['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['it', 'Italiano'], ['de', 'Deutsch']]);
export const VIDEOS = Object.freeze({
  // gmail: 'relier-gmail',
});
// { src, affiche, pistes: [{ langue, nom, src, defaut }] }, ou `null` (pas de film : l'animation).
export function videoTuto(messagerie, langue = 'fr', videos = VIDEOS) {
  const n = videos[messagerie === 'gmailtout' ? 'gmail' : messagerie]; if (!n) return null;
  const de = (suite) => `/tuto/${n}.${suite}`;
  return { src: de('mp4'), affiche: de('jpg'), pistes: LANGUES_VIDEO.map(([l, nom]) => ({ langue: l, nom, src: de(l + '.vtt'), defaut: l === langue })) };
}
