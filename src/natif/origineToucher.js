// ── src/natif/origineToucher.js — « l'élément part du bouton touché » (23 déc. 2026, règle 3 du mouvement) ──────────────────────
// Au toucher (pointerdown, phase de capture, passif), le point touché est GARDÉ ici (aucune écriture dans la page : une variable
// posée sur la racine ferait recalculer le style de tout l'écran à chaque toucher). Une feuille qui s'ouvre le lit
// (`origineDuToucher`, src/natif/Feuille.jsx) et le pose sur SA couche (--m-ox / --m-oy) : à l'ordinateur elle grandit depuis là
// et s'y referme (src/natif/mouvement-v5.css). Au téléphone (feuilles du bas) l'origine reste le bas de l'écran.
let pose = false;
let dernier = null;
export function poserOrigineToucher(fen = typeof window !== 'undefined' ? window : null) {
  if (pose || !fen || !fen.addEventListener) return;
  pose = true;
  fen.addEventListener('pointerdown', (e) => { dernier = { x: Math.round(e.clientX), y: Math.round(e.clientY), t: Date.now() }; }, { capture: true, passive: true });
}
// Le point du dernier toucher s'il date de moins d'une seconde (sinon la feuille vient d'ailleurs : clavier, programme) ⇒ null.
export function origineDuToucher(maintenant = Date.now()) {
  return dernier && maintenant - dernier.t < 1000 ? { '--m-ox': dernier.x + 'px', '--m-oy': dernier.y + 'px' } : null;
}
poserOrigineToucher();
