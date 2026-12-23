// ── src/natif/paletteV4.js — la palette `C` d'avant, appuyée sur les jetons v4 (20 déc. 2026) ─────────────────────────────
// Julien : « quand je fais relier un achat, ça me passe à un fond gris, plus du tout en raccord avec l'application, qui est
// noire maintenant ». Les écrans d'avant reçoivent `C` (src/themeMineral.js : nuit #22262B / #2E3339, jour #FFFFFF / #F3F3F3)
// et le posent en dur : une feuille ouverte au-dessus de la page v4 (#0B0B0D, cartes #17171A ; jour #F2F2F4 / #FFFFFF) y
// faisait une tache d'ardoise. Ici, chaque couleur de surface et d'encre devient le jeton --n-* de la coque, la valeur de `C`
// en repli (là où la v4 n'est pas posée). Aucune valeur n'est concaténée à une couleur rendue : réservé aux styles.
export function paletteV4(C = {}) {
  const v = (jeton, repli) => (repli ? `var(${jeton}, ${repli})` : `var(${jeton})`);
  return {
    ...C,
    bg: v('--n-fond', C.bg), haut: v('--n-fond', C.haut || C.bg), surface: v('--n-carte', C.surface),
    card: v('--n-carte', C.card), card2: v('--n-carte-2', C.card2),
    text: v('--n-encre', C.text), muted: v('--n-encre-2', C.muted), border: v('--n-trait', C.border),
    accent: v('--n-plein', C.accent), onAccent: v('--n-sur-plein', C.onAccent),
  };
}
