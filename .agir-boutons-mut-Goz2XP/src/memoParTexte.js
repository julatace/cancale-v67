// ════════════════════════════════════════════════════════════════════════════
//  UNE RÈGLE DE TEXTE, CALCULÉE UNE FOIS PAR TEXTE (3 déc., vitesse-3dec)
//
//  Le tableau d'Achats refait, à CHAQUE rendu, la ligne de chacun des ~800 achats ; pour chacune, `extractColors(titre)`
//  (src/App.jsx) compile ~80 expressions régulières (une par mot de couleur, 6 langues). Mesuré au banc iphone-rapide
//  (build lisible, profil des changements d'onglet) : 56 à 118 ms par rendu d'Achats au processeur ×1 (×4 au téléphone),
//  rendu refait aussi au départ vers Argent. La règle ne change pas : elle reste celle de l'app, appelée telle quelle la
//  première fois qu'un texte se présente ; les fois d'après, le MÊME résultat est rendu (une copie : l'appelant peut la
//  modifier sans toucher la mémoire). Mémoire bornée (`max` textes ; au-delà, elle repart de zéro).
//  `extractColors` lui-même n'est PAS modifié : son texte est recopié tel quel dans l'extension
//  (scripts/regles-achat-extension.cjs) et exécuté seul par les audits de liaison.
// ════════════════════════════════════════════════════════════════════════════
export function memoParTexte(regle, max = 5000) {
  const memo = new Map();
  return (texte) => {
    const k = texte == null ? '' : String(texte);
    let v = memo.get(k);
    if (v === undefined) {
      v = regle(k);
      if (memo.size >= max) memo.clear();
      memo.set(k, v);
    }
    return Array.isArray(v) ? v.slice() : v;
  };
}
