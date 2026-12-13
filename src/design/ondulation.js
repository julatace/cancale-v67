// ── src/design/ondulation.js — le changement d'espace (Studio bleu clair, 14 nov.) ──────
// Un anneau de lumière part de la pastille touchée et s'élargit à tout l'écran en s'effaçant
// (560 ms), pendant que le contenu glisse de 12 px en fondu (320 ms). Le bleu ne change pas :
// c'est la lumière qui passe. Rien de métier : un dessin posé sur <body>, retiré à la fin.
// Mouvement réduit : ni anneau ni glissé — un fondu court du contenu (studio.css §8).
// Le toucher ne lit AUCUNE mise en page de l'écran qui arrive : seulement le rectangle de
// l'onglet touché (déjà dessiné) et la taille de la fenêtre.
// ⚠️ 13 déc. 2026 (Julien : « je veux qu'on n'ait plus d'animation ») : plus d'anneau, plus de glissé, plus de fondu.
// Les deux fonctions restent (mêmes appels) et ne font plus rien : le nouvel espace est là d'un coup.
export function preparerOndulation() {}
export function onduler() { return false; }
