// ── LE N° RÉELLEMENT IMPRIMÉ, ET L'ÉTIQUETTE DEVENUE FAUSSE (1er janv. 2027) ───────────────────────────────────────────────────────
// Trois étiquettes sont parties avec un N° donné d'office, remplacé ensuite par celui de l'article (27 au lieu de 24). Rien ne gardait ce qui
// avait été imprimé : impossible de le dire. `vinted_bords_printed` garde donc, à côté de la date (`{tx}` : inchangée, lue partout), une entrée
// `n:{tx}` : { n : le N° écrit sur l'étiquette ('' = aucun), at, dit : le N° pour lequel il a déjà été prévenu }. Un objet n'est pas une date :
// les compteurs d'impressions (src/tournee.js, src/accueilReste/essaiBilan.js) ne le comptent pas.
export const cleNumImprime = (tx) => 'n:' + String(tx);
export function avecNumImprime(registre, tx, n, at = new Date().toISOString()) {
  const t = tx == null ? '' : String(tx).trim(); if (!t) return registre || {};
  return { ...(registre || {}), [cleNumImprime(t)]: { n: String(n == null ? '' : n).trim(), at } };
}
// L'étiquette de cette vente porte un AUTRE N° que celui de l'article ? { imprime, article, dit } ou null. Un N° absent d'un côté (pas imprimé,
// ou l'article pas encore prouvé) ne dit rien : mieux vaut se taire que prévenir à tort. « 007 » et « 7 » sont le même (`cle`).
export function etiquettePerimee(registre, tx, numero, cle = (x) => String(x)) {
  const e = registre && typeof registre === 'object' ? registre[cleNumImprime(tx)] : null, a = String(numero == null ? '' : numero).trim();
  if (!e || typeof e !== 'object' || !e.n || !a) return null;
  const k = (x) => String(x).split('·').map((y) => cle(y.trim())).sort().join('·');
  return k(e.n) === k(a) ? null : { imprime: String(e.n), article: a, dit: e.dit === a };
}
// Prévenu pour CE N° : plus une seconde fois (un autre changement se dira).
export function avecDit(registre, tx, numero) {
  const k = cleNumImprime(tx), e = registre && registre[k];
  return e && typeof e === 'object' ? { ...registre, [k]: { ...e, dit: String(numero) } } : (registre || {});
}
// Le N° que l'étiquette porte VRAIMENT : aucun si l'offre n'en a pas (ou n'est pas lue), ni si l'un de ses réglages de tampon l'enlève (on ne sait
// alors pas toujours lequel a servi : rien n'est noté plutôt qu'un N° qui n'est peut-être pas sur le papier).
export function numSurEtiquette(n, { permis = false, lue = false, tampons = null } = {}) {
  const t = tampons && typeof tampons === 'object' ? tampons : {}, C = [t.a4, t.th, ...Object.values(t.types || {}).map((x) => x && x.contenu)];
  return permis && lue && !C.some((c) => c && c.num === false) ? String(n == null ? '' : n).trim() : '';
}
