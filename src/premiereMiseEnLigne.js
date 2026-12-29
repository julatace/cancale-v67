// ════════════════════════════════════════════════════════════════════════════
//  LA PREMIÈRE MISE EN LIGNE D'UN ARTICLE (29 déc., v18-stats) — module PUR.
//  Julien : « Marques les plus rapides » disait « < 1 j » partout. Le délai de vente partait de l'annonce ACTUELLE : il republie souvent,
//  et chaque republication remettait le compteur à zéro. Le délai part désormais de la PREMIÈRE annonce du même article, remontée par
//  IDENTITÉ seulement : la fiche de numéro de l'annonce republiée porte `repriseDe` (l'annonce d'avant, posée par src/repriseNumero.js,
//  jamais par un titre). La date de chaque annonce de la chaîne est celle de l'app (`dateMiseEnLigneMs` : la date Vinted, puis la date
//  lue sur la page). Une annonce jamais republiée garde SA date. Une chaîne dont une annonce n'est pas datée ⇒ null (« — », hors de la
//  médiane) : mieux vaut un blanc qu'un délai faux.
// ════════════════════════════════════════════════════════════════════════════
export const CHAINE_MAX = 40;
export function premiereMiseEnLigne(it, { items = null, dates = null, fiches = null, dateDe }) {
  if (!it || typeof dateDe !== 'function') return null;
  let t = dateDe(it, dates);
  if (t == null) return null;
  const F = fiches && typeof fiches === 'object' ? fiches : null;
  if (!F || it.id == null) return t;
  const vus = new Set([String(it.id)]);
  let e = F[String(it.id)];
  while (e && e.repriseDe != null && String(e.repriseDe) !== '' && vus.size < CHAINE_MAX) {
    const cle = String(e.repriseDe);
    if (vus.has(cle)) break;
    vus.add(cle);
    const avant = dateDe((items && items[cle]) || { id: cle }, dates);
    if (avant == null) return null;
    if (avant < t) t = avant;
    e = F[cle];
  }
  return t;
}
