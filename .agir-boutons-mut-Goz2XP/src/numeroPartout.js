// ════════════════════════════════════════════════════════════════════════════
//  UN N° POUR CHAQUE ARTICLE, PARTOUT (14 déc. 2026, lot numeros-partout)
//
//  Julien, 14 déc. : « Le suivi des numéros, on ne doit pas retrouver une annonce sans numéro, ce
//  n'est pas possible. Même si on publie… qu'on change d'extension [publiée depuis un autre outil],
//  c'est totalement nouveau. Mais il faut quand même attribuer un numéro, même si l'article est
//  déjà vendu. »
//
//  C'est la règle (a) de §5 (« une annonce SANS numéro en reçoit un »), appliquée là où elle ne
//  l'était pas : une annonce Vinted d'avant la coupure ou sans date, une annonce qui attendait une
//  réponse sans fin (photo ambiguë, « C'est celle-ci ? », « Publiée sans le filigrane ? »,
//  « republiée ? », « tes cartons portent-ils déjà leurs N° ? »), une vente vue déjà vendue après
//  la coupure mais hors des 60 jours, une annonce Leboncoin / eBay d'un vendeur qui a AUSSI Vinted
//  (« à relier »), vendue ou « à confirmer », une vente Vestiaire déjà expédiée.
//
//  ⚠️ RIEN NE CHANGE DANS LA FAÇON DE DONNER UN N° : `prochainLibre` d'App.jsx (après le plus
//     haut, jamais un trou, jamais un N° servi, jamais un N° d'archive « B… »), pool append-only.
//  ⚠️ LES IDENTITÉS PASSENT TOUJOURS D'ABORD (vente de la même annonce, même photo, référence
//     VRM-n°, SKU, lien, republication) : ce module ne décide que du DERNIER RECOURS — le N° neuf.
//  ⚠️ UNE QUESTION D'IDENTITÉ GARDE 24 h : une annonce qui attend SA réponse (ou une lecture) n'est
//     pas numérotée tout de suite — une republication reconnue reprend son N° sans en brûler un.
//     Passé 24 h depuis sa mise en ligne (date de Vinted), ou sans date lisible, elle reçoit son
//     N° neuf : elle n'attend plus sans N°. Sa réponse posée AVANT reste appliquée (chemin d'avant).
//  ⚠️ Jamais par ressemblance : deux annonces au même titre ⇒ deux N° ; une annonce d'un autre
//     site sans identité ⇒ son propre N° (elle reste proposée « à relier » : relier lui donne le
//     N° de l'article, celui qu'elle portait reste servi, jamais redonné).
//  ⚠️ « Je numérote moi-même » (src/numeroEcrit.js) : inchangé, aucun N° neuf (son choix).
//  Module PUR : `scripts/audit-numeros-partout.cjs` l'exécute.
// ════════════════════════════════════════════════════════════════════════════

export const DELAI_QUESTION_MS = 24 * 3600e3;

// Une question d'identité a-t-elle assez attendu ? `creeMs` : la mise en ligne (ms) — inconnue ⇒ oui
// (on n'attend pas une chose qu'on ne saura jamais dater).
export function questionEchue(creeMs, maintenant = Date.now(), delai = DELAI_QUESTION_MS) {
  const t = Number(creeMs);
  if (!(Number.isFinite(t) && t > 0)) return true;
  return maintenant - t >= delai;
}

// Une annonce Vinted présente (en ligne ou masquée sur l'étagère) se numérote, quelle que soit sa
// date (la coupure de la 013 ne retient plus une annonce sans N° : elle reçoit un N° NEUF, jamais
// son ancien « B… »).
export const annonceNumerotablePartout = () => true;

// Une vente Vinted SANS identité reçoit-elle un N° neuf ?
//   aEnvoyer     : la vente attend l'envoi (bordereau)
//   recente      : faite dans les 60 derniers jours (la borne d'avant, qui reste pour un vendeur sans coupure)
//   apresCoupure : faite après la coupure de la 013 (son historique d'avant reste en « B… »)
//   annulee      : annulée / masquée ⇒ jamais
export function venteNumerotable({ aEnvoyer = false, recente = false, apresCoupure = false, annulee = false } = {}) {
  if (annulee) return false;
  return !!(aEnvoyer || recente || apresCoupure);
}
