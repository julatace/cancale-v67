// ════════════════════════════════════════════════════════════════════════════
//  audit-bouton-plein (17 déc., finitions — audit visuel #4 : le bouton plein avait trois rayons, 27, 999 et 8 px, et deux
//  encres, le jeton et le noir pur)
//
//  ⚠️ 21 déc. (Julien : « les boutons arrondis comme ça, j'aime pas trop ») : le rayon UNIQUE passe de 999 à 12 px, pour TOUS
//  les boutons pleins (les quatre familles de bouton de page ajoutées : `.n-v4a-plein`, `.nv-v4-plein`, `.rpg-plein`, `.vrm-rtv-plein`).
//  UN bouton plein : rayon 12 px (`RAYON`), une hauteur par contexte (54 pour l'action de la page, 44 en ligne), une
//  encre (le jeton `--n-v3-actif`, jamais un noir écrit en dur).
//    P1 · toute règle CSS qui vise un bouton plein (`.n-v4-plein`, `.n-bouton[data-n-variante="plein"]`, `.n-v3-pilule.n-v3-grand`)
//         ne pose que `border-radius: 12px` (les styles au choix de l'appareil, `[data-style]`, gardent leur jeton) ;
//    P2 · aucune de ces règles ne pose un fond noir écrit en dur (#000, #000000, black, rgb(0 0 0)) ;
//    P3 · les écrans « autres » (Connexions, Extension, eBay) ont la règle du bouton plein en ligne : 44, 12, `--n-v3-actif` ;
//    P4 · le bouton de la page reste à 54 (`.n-v4-plein`, et le plein des écrans v4).
//  `--mutation` : la capsule 999 px remise, un rayon 8 px remis, un noir remis, la règle « autres » retirée ⇒ rouge.
//  Le rendu (styles calculés, 390 et 1512, clair et sombre) : scripts/bancs/bouton-plein.cjs.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.BANC_RACINE || path.join(__dirname, '..');
const lister = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lister(path.join(d, e.name)) : e.name.endsWith('.css') ? [path.join(d, e.name)] : []));
const VISE = /\.n-v4-plein(?![-\w])|\.n-bouton\[data-n-variante="plein"\]|\.n-v3-pilule\.n-v3-grand(?![-\w])|\.n-v4a-plein(?![-\w])|\.nv-v4-plein(?![-\w])|\.rpg-plein(?![-\w])|\.vrm-rtv-plein(?![-\w])|\.e(?:bc|bf)-touche\)?\.est-plein(?![-\w])/;   // (29 déc., revue eBay) + les pleins de l'espace eBay
const RAYON = '12px';
const NOIR = /#000\b|#000000\b|\bblack\b|rgba?\(\s*0[\s,]+0[\s,]+0\s*(?:[,/]\s*1\s*)?\)/i;

function juger(fichiers) {
  let ko = 0;
  const dit = (c, l, d) => { console.log(`${c ? '✅' : '❌'} ${l}${!c && d ? '\n     ' + d.join('\n     ') : ''}`); if (!c) ko++; };
  const rayons = [], noirs = [];
  let autres = false, page54 = false, ebay12 = false;
  for (const [f, src] of fichiers) {
    const s = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(), corps = m[2];
      if (!VISE.test(sel)) continue;
      // Les sélecteurs de la liste qui visent un bouton plein (une liste peut mêler d'autres choses).
      const parts = sel.split(/,(?![^(]*\))/).map((x) => x.trim()).filter((x) => VISE.test(x));
      if (!parts.length) continue;
      const choix = parts.every((x) => /\[data-style\]/.test(x));
      for (const r of corps.matchAll(/border-radius\s*:\s*([^;!}]+)/g)) if (!choix && r[1].trim() !== RAYON) rayons.push(`${f} · ${parts[0].slice(-80)} → ${r[1].trim()}`);
      for (const b of corps.matchAll(/background(?:-color)?\s*:\s*([^;!}]+)/g)) if (NOIR.test(b[1])) noirs.push(`${f} · ${parts[0].slice(-80)} → ${b[1].trim()}`);
      if (parts.some((x) => /\.vrm-main\[data-espace="autres"\] \.n-bouton\[data-n-variante="plein"\]$/.test(x))
        && /min-height:\s*44px/.test(corps) && new RegExp('border-radius:\\s*' + RAYON).test(corps) && /background:\s*var\(--n-(?:v3-actif|plein)\)/.test(corps)) autres = true;   // (30 déc., planche) le jeton du plein (teal)
      if (parts.some((x) => /\.n-v4-plein$/.test(x)) && /(?:^|[\s;])height:\s*54px/.test(corps)) page54 = true;
      if (parts.some((x) => /:is\(\.ebc-touche, \.ebf-touche\)\.est-plein/.test(x)) && new RegExp('border-radius:\\s*' + RAYON).test(corps) && /background:\s*var\(--n-v3-actif\)/.test(corps)) ebay12 = true;
    }
  }
  dit(!rayons.length, `P1 un seul rayon pour le bouton plein : ${RAYON} (${rayons.length} écart(s))`, rayons);
  dit(!noirs.length, `P2 aucun noir écrit en dur sous un bouton plein (${noirs.length})`, noirs);
  dit(autres, `P3 écrans « autres » : le bouton plein en ligne (44, ${RAYON}, un jeton : --n-plein ou --n-v3-actif)`);
  dit(page54, 'P4 le bouton de la page reste à 54 (.n-v4-plein)');
  dit(ebay12, `P5 les pleins de l'espace eBay (.ebc-touche / .ebf-touche .est-plein) : ${RAYON} et --n-v3-actif, plus forts que les coins carrés`);
  return ko;
}

const fichiers = lister(path.join(R, 'src')).map((f) => [path.relative(R, f), fs.readFileSync(f, 'utf8')]);
if (!process.argv.includes('--mutation')) {
  const ko = juger(fichiers);
  console.log(`\n${ko ? '❌' : '✅'} audit-bouton-plein : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
}
const muter = (f, de, vers) => fichiers.map(([n, s]) => [n, n === f ? s.replace(de, vers) : s]);
const V4 = 'src/natif/v4.css';
const mutants = [
  ['rayon 27 px remis', muter(V4, /(\.n-v4-plein \{[\s\S]*?border-radius: )12px/, '$127px')],
  ['capsule 999 px remise', muter(V4, /(\.n-v4-plein \{[\s\S]*?border-radius: )12px/, '$1999px')],
  ['capsule 27 px remise sur « Voir N annonces »', muter('src/natif/v4-annonces.css', /(\.n-v4a-plein \{[\s\S]*?border-radius: )12px/, '$127px')],
  ['rayon 8 px dans « autres »', muter(V4, /(\[data-espace="autres"\] \.n-bouton\[data-n-variante="plein"\] \{[^}]*border-radius: )12px/, '$18px')],
  ['noir pur dans « autres »', muter(V4, /(\[data-espace="autres"\] \.n-bouton\[data-n-variante="plein"\] \{[^}]*background: )var\(--n-(?:v3-actif|plein)\)/, '$1#000000')],
  ['pleins eBay à 4 px', muter('src/ebay/sobre-ebay.css', /(:is\(\.ebc-touche, \.ebf-touche\)\.est-plein\.est-plein\.est-plein \{\s*border-radius: )12px/, '$14px')],
  ['règle « autres » retirée', muter(V4, /\s*:root:root body \.vrm-main\[data-espace="autres"\] \.n-bouton\[data-n-variante="plein"\] \{[^}]*\}/, '')],
];
let tues = 0;
for (const [nom, fx] of mutants) { console.log(`── mutation « ${nom} »`); const k = juger(fx); console.log(k ? '   → tuée' : '   → SURVIT'); if (k) tues++; }
console.log(`\n${tues === mutants.length ? '✅' : '❌'} audit-bouton-plein --mutation : ${tues}/${mutants.length} tuées`);
process.exit(tues === mutants.length ? 0 : 1);
