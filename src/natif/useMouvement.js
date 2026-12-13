// Les crochets React du mouvement des écrans (5 déc., lot animations) — ⚠️ 13 déc. 2026 (Julien : « je veux qu'on n'ait
// plus d'animation ») : plus rien ne bouge. Les crochets restent (mêmes noms, mêmes appels) et rendent l'état final tout
// de suite : pas d'entrée en cascade, pas de révélation au lancement, pas de chiffre qui compte.
// Récit : docs/passation/2026-12-13-sans-animation.md ; garde : scripts/audit-sans-animation.cjs.

// L'ENTRÉE D'UN ÉCRAN : rien (l'écran est là d'un coup).
export function useEntreeEcran() {}

// LA RÉVÉLATION AU LANCEMENT : rien (le contenu est là dès la première image).
export const VOILE_DEPART = 0;
export function revelerLancement() { return false; }

// LE CHIFFRE : la vraie valeur, tout de suite (« pas su » rendu tel quel).
export function useValeurQuiCompte(cle, valeur) { return valeur; }
