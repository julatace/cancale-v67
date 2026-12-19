// ════════════════════════════════════════════════════════════════════════════
//  LES ANNEAUX DE FOCUS SEULEMENT AU CLAVIER (17 déc., lot boutons-propres — Julien : « les boutons moches qui ont des
//  contours moches quand on clique dessus »).
//
//  Greffon PostCSS (vite.config.js `greffonsCss`) : chaque sélecteur qui porte `:focus` ou `:focus-visible` reçoit, juste
//  derrière la pseudo-classe, la condition
//      :where([data-vrm-clavier] *)
//  — la règle ne s'applique plus qu'au clavier : src/natif/saisie.js pose `data-vrm-clavier` sur <html> après une touche de
//  navigation, ou quand un champ de texte prend le focus (le repère du champ où l'on écrit reste donc au toucher), et le
//  retire au premier doigt / clic ailleurs.
//  `:focus-within` n'est attaché que si la règle ne fait que DESSINER un contour (outline, ombre, bordure, fond, couleur) : une
//  règle qui montre ou cache quelque chose au focus (opacité, affichage…) reste telle quelle (la case photo d'une série).
//  Pourquoi au build : ~900 règles de focus dans ~245 feuilles, d'époques différentes (anneaux en `outline`, en `box-shadow`,
//  en bordure). Après un doigt, le code pose souvent le focus sur un bouton (une feuille le rend au bouton qui l'a ouverte) et
//  le navigateur le dit `:focus-visible` : chaque anneau se dessinait. Les réécrire à la main toucherait chaque écran.
//
//  Ce qui ne change pas :
//   · la SPÉCIFICITÉ : `:where()` compte zéro ; l'ordre des règles et leurs déclarations ne bougent pas ;
//   · au clavier, tout est comme avant (la condition est vraie dès la première touche Tab) ;
//   · une règle qui nomme déjà `data-vrm-clavier` (src/natif/boutons-parfaits.css, l'effacement des anneaux au doigt)
//     reste telle quelle.
//  `VRM_ANNEAUX_PARTOUT=1` livre les feuilles sans la réécriture (mesure avant/après, banc boutons-sans-anneau).
// ════════════════════════════════════════════════════════════════════════════
'use strict';

// Court exprès : la condition se répète ~900 fois dans les feuilles livrées (chaque octet compte au budget-vitesse).
const CONDITION = ':where([data-vrm-clavier] *)';
// `:focus`, `:focus-visible` (et `:focus-within` pour une règle de contour seulement) ; hors chaînes et crochets d'attribut.
const PSEUDO = /:focus(?:-visible)?(?![-\w])/g;
const PSEUDO_DEDANS = /:focus(?:-visible|-within)?(?![-\w])/g;
// Une règle de CONTOUR : chaque déclaration dessine (aucune ne montre, ne cache, ne déplace ni ne redimensionne).
const DESSIN = /^(outline|box-shadow|border|background|color|transition|text-decoration|fill|stroke|caret-color|--)/;

function attacher(sel, dedansAussi = false) {
  if (!sel || sel.indexOf(':focus') < 0 || sel.indexOf('data-vrm-clavier') >= 0) return sel;
  const re = dedansAussi ? PSEUDO_DEDANS : PSEUDO;
  let out = '', i = 0, crochet = 0, q = null;
  while (i < sel.length) {
    const c = sel[i];
    if (q) { out += c; if (c === '\\') { out += sel[i + 1] || ''; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'") { q = c; out += c; i++; continue; }
    if (c === '[') crochet++;
    else if (c === ']') crochet--;
    if (c === ':' && crochet === 0) {
      re.lastIndex = i;
      const m = re.exec(sel);
      if (m && m.index === i) { out += m[0] + CONDITION; i += m[0].length; continue; }
    }
    out += c; i++;
  }
  return out;
}

function greffonPostcss() {
  return {
    postcssPlugin: 'vrm-anneaux-clavier',
    // Après tous les autres greffons (les sélecteurs rangés gardent leur travail) : rien ne repasse derrière.
    OnceExit(root) {
      root.walkRules((r) => {
        if (r.parent && r.parent.type === 'atrule' && /keyframes$/i.test(r.parent.name)) return;
        let dessin = r.nodes && r.nodes.length > 0;
        if (dessin) r.each((d) => { if (d.type !== 'decl' || !DESSIN.test(d.prop)) dessin = false; });
        const s = attacher(r.selector, dessin);
        if (s !== r.selector) r.selector = s;
      });
    },
  };
}
greffonPostcss.postcss = true;

module.exports = { attacher, greffonPostcss, CONDITION };
