// (31 déc.) Quand montrer les trois images, et à quelle étape il en est (pur, scripts/audit-menu-offres.cjs).
// Où en est-il ? 1 · 2 · 3 (pur). L'étape 1 = installer ET connecter (la connexion se fait seule en revenant sur VRM).
export function pasDuTuto(etat) {
  const de = (cle) => ((etat && etat.etapes) || []).find((e) => e.cle === cle) || {};
  if (de('installer').etat !== 'fait' || de('connecter').etat !== 'fait') return 1;
  return de('comptes').etat === 'fait' ? 3 : 2;
}
// Montré seulement avant le premier compte : ensuite, l'état des comptes dit mieux.
export const tutoMontre = (etat) => !!etat && Array.isArray(etat.comptes) && etat.comptes.length === 0 && !!etat.global && !['pret', 'lecture'].includes(etat.global.code);
