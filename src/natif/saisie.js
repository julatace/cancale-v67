// ── src/natif/saisie.js — le doigt ou le clavier (17 déc., lot boutons-propres) ─────────────────────────────────────────
// Julien, sur son iPhone : « les boutons moches qui ont des contours moches quand on clique dessus ». Ces contours sont des
// anneaux de focus : le code pose le focus sur un bouton (une feuille rend le focus au bouton qui l'a ouverte, une fenêtre le
// donne à son premier contrôle) et le navigateur le dit `:focus-visible` même après un doigt ; à l'ordinateur, un clic donne
// le focus au bouton et chaque règle `:focus` le dessine.
// Ici on retient COMMENT la personne s'est servie de l'app en dernier :
//   · une touche de navigation au clavier (Tab, flèches, Entrée, Espace, Échap, Début/Fin, Page…) hors d'un champ de texte ⇒
//     `<html data-vrm-clavier>` : les anneaux reviennent, fins, à la forme du bouton (src/design/accessibilite.css) ;
//   · un doigt, une souris, un stylet ⇒ l'attribut s'en va : aucun anneau.
// Sans geste encore, rien n'est posé (= pas d'anneau) : la première touche Tab le pose avant que le focus ne bouge.
// Le build attache chaque règle `:focus` / `:focus-visible` à ce drapeau (scripts/_anneaux-clavier.cjs, greffon PostCSS) ;
// les champs (input, textarea) gardent leur repère au toucher ; filet de sécurité : src/natif/boutons-parfaits.css B20. Banc : scripts/bancs/boutons-sans-anneau.cjs.
// L'attribut ne change qu'au CHANGEMENT de façon de faire (jamais à chaque toucher) : un seul recalcul de style à la bascule.
const TOUCHES = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Spacebar', 'Escape', 'Home', 'End', 'PageUp', 'PageDown']);
const enSaisie = (t) => !!(t && t.closest && t.closest('input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]):not([type="image"]), textarea, [contenteditable]:not([contenteditable="false"])'));

export function poserSaisie(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || !doc.documentElement || doc.__vrmSaisie) return;
  doc.__vrmSaisie = true;
  const html = doc.documentElement;
  const clavier = (oui) => {
    if (oui === html.hasAttribute('data-vrm-clavier')) return;
    if (oui) html.setAttribute('data-vrm-clavier', ''); else html.removeAttribute('data-vrm-clavier');
  };
  const touche = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!TOUCHES.has(e.key)) return;
    if (e.key !== 'Tab' && e.key !== 'Escape' && enSaisie(e.target)) return;   // écrire dans un champ n'est pas naviguer
    clavier(true);
  };
  const pointeur = () => clavier(false);
  try {
    doc.addEventListener('keydown', touche, true);
    doc.addEventListener('pointerdown', pointeur, true);
    doc.addEventListener('mousedown', pointeur, true);
    doc.addEventListener('touchstart', pointeur, { capture: true, passive: true });
  } catch (_) {}
}

poserSaisie();
