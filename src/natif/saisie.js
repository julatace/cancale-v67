// ── src/natif/saisie.js — le doigt ou le clavier (17 déc., lot boutons-propres) ─────────────────────────────────────────
// Julien, sur son iPhone : « les boutons moches qui ont des contours moches quand on clique dessus ». Ces contours sont des
// anneaux de focus : le code pose le focus sur un bouton (une feuille rend le focus au bouton qui l'a ouverte, une fenêtre le
// donne à son premier contrôle) et le navigateur le dit `:focus-visible` même après un doigt ; à l'ordinateur, un clic donne
// le focus au bouton et chaque règle `:focus` le dessine.
// Ici on retient COMMENT la personne se sert de l'app en ce moment :
//   · une touche de navigation au clavier (Tab, flèches, Entrée, Espace, Échap, Début/Fin, Page…), ou un champ de texte qui
//     prend le focus / reçoit une frappe ⇒ `<html data-vrm-clavier>` : les anneaux reviennent, fins, à la forme du bouton
//     (src/design/accessibilite.css), et le champ où l'on écrit garde son repère ;
//   · un doigt, une souris, un stylet ailleurs que dans le champ en cours ⇒ l'attribut s'en va : aucun anneau.
// Sans geste encore, rien n'est posé (= pas d'anneau) : la première touche Tab le pose avant que le focus ne bouge.
// Le build attache chaque règle `:focus` / `:focus-visible` (et `:focus-within` qui ne dessine qu'un contour) à ce drapeau
// (scripts/_anneaux-clavier.cjs, greffon PostCSS) ; filet de sécurité : src/natif/boutons-parfaits.css B20.
// Banc : scripts/bancs/boutons-sans-anneau.cjs.
// L'attribut ne change qu'au CHANGEMENT de façon de faire (jamais à chaque toucher d'un bouton).
const TOUCHES = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Spacebar', 'Escape', 'Home', 'End', 'PageUp', 'PageDown']);
const CHAMP = 'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]):not([type="image"]), textarea, [contenteditable]:not([contenteditable="false"])';
const champDe = (t) => (t && t.closest ? t.closest(CHAMP) : null);

export function poserSaisie(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || !doc.documentElement || doc.__vrmSaisie) return;
  doc.__vrmSaisie = true;
  const html = doc.documentElement;
  // (17 déc., clavier-nav) La VALEUR dit pourquoi le drapeau est là : « nav » = la personne navigue au clavier (Tab, flèches…),
  // « champ » = un champ de texte a le focus (au doigt ou à la souris) et garde son repère. Les règles qui ne regardent que la
  // présence (`[data-vrm-clavier]`) ne changent pas ; l'anneau fin d'un CHAMP de feuille ne vient qu'avec « nav »
  // (accessibilite.css, lot feuille du mot de passe). Banc : scripts/bancs/feuille-mot-de-passe.cjs (P7).
  const clavier = (v) => {
    const cur = html.getAttribute('data-vrm-clavier');
    if (v ? cur === v : cur === null) return;
    if (v) html.setAttribute('data-vrm-clavier', v); else html.removeAttribute('data-vrm-clavier');
  };
  // `nav` : la personne NAVIGUE au clavier (Tab partout ; flèches, Entrée, Échap… hors d'un champ de texte — dans un champ,
  // ce sont l'écriture, le curseur ou la touche « OK » du clavier de l'iPhone). Écrire dans un champ lui garde son repère, mais
  // quand le focus en sort vers un bouton (une fenêtre qui se ferme et rend le focus), seul `nav` rallume l'anneau.
  let nav = false;
  const touche = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const c = champDe(e.target);
    if (TOUCHES.has(e.key) && (!c || e.key === 'Tab')) { nav = true; clavier('nav'); }   // naviguer
    else if (c) clavier(nav ? 'nav' : 'champ');                                           // écrire dans un champ
  };
  // Un doigt ou une souris : plus d'anneau — le champ où l'on écrit déjà garde son repère (« champ »), sans l'anneau du clavier.
  const pointeur = (e) => { const c = champDe(e.target); nav = false; clavier(c && c === doc.activeElement ? 'champ' : null); };
  const focus = (e) => { clavier(nav ? 'nav' : (champDe(e.target) ? 'champ' : null)); };
  try {
    doc.addEventListener('keydown', touche, true);
    doc.addEventListener('focusin', focus, true);
    doc.addEventListener('pointerdown', pointeur, true);
    doc.addEventListener('mousedown', pointeur, true);
    doc.addEventListener('touchstart', pointeur, { capture: true, passive: true });
  } catch (_) {}
}

poserSaisie();
