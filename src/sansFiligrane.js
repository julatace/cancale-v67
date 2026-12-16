// ══════════════════════════════════════════════════════════════════════════════
// UNE ANNONCE PUBLIÉE SANS LE FILIGRANE VRM : VRM le DIT et PROPOSE un N° (13 déc., lot sans-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 13 déc. : « quand VRM reconnaît qu'on a publié une annonce sans qu'elle passe par le filigrane VRM, je veux
// qu'elle le dise et qu'elle propose un numéro attribué pour l'annonce. La personne dit oui ou non. Et après, du coup,
// elle peut attribuer. Si par exemple elle met un numéro, par exemple 280, et qu'il est déjà pris, VRM lui dit et lui
// propose autre chose. »
//
// ⚠️ Remplace, pour CE cas seulement, le N° neuf posé sans rien demander (11 déc., studio-photo : « aucune photo
//    filigranée ⇒ un nouveau N° ») et la règle « aucun N° proposé » du 11 déc. : c'est SA nouvelle décision.
// ⚠️ « Sans filigrane » se PROUVE : l'extension a lu TOUTES les photos de l'annonce (`photo_marque_{uid}.payload.sans`,
//    src/enAttente/marquesLues.js `lireAnnoncesSansMarque`) et aucune ne porte SA marque. Pas lu ⇒ on attend, rien dit.
// ⚠️ Une identité (vente de la même annonce, même photo, référence, N° écrit, republication) passe AVANT : la question
//    ne vient que là où VRM aurait donné un N° NEUF.
// ⚠️ Un N° n'est JAMAIS réattribué (§5) : le N° choisi doit être libre (ni au pool, ni sur une fiche, une vente, le
//    garage, une réservation) et pas un N° d'archive (« B… », ni un ancien N° de la coupure).
// Ce fichier ne lit RIEN et n'écrit RIEN : il dit la règle (l'écran Annonces l'applique, la feuille la montre).
// ══════════════════════════════════════════════════════════════════════════════

// Ses réponses, synchronisées (SYNC_KEYS) : { [idAnnonce]: { choix: 'oui', numero: '281', at } }.
export const CLE_SANS_FILIGRANE = 'vrm_sans_filigrane_reponses';

const str = (v) => String(v == null ? '' : v).trim();

// Le N° qu'il choisit (ou accepte) : libre ⇒ { ok, numero } ; sinon la raison et un N° libre à proposer.
//   pris(cle)        vrai si ce N° (clé `cleNum`) est déjà donné, quelque part
//   reprenable(cle)  faux pour un N° d'archive (§5 : jamais redonné)
//   suivant          le prochain N° libre (à proposer à la place)
//   format           la règle d'un N° (chiffres, ou lettres puis chiffres)
export function verifierNumeroChoisi(brut, { pris = () => false, reprenable = () => true, cle = (x) => str(x).toUpperCase(), suivant = '', format = /^[A-Z]{0,3}\d{1,6}$/ } = {}) {
  const b = str(brut);
  if (!b) return { ok: false, raison: 'vide', propose: str(suivant) };
  const k = cle(b);
  if (!k || !format.test(k)) return { ok: false, raison: 'format', propose: str(suivant) };
  // « B… » est la série d'archive (013) : jamais une série de nouveaux N° (§5), quel que soit le reste.
  if (/^B\d/.test(k) || !reprenable(k)) return { ok: false, raison: 'archive', numero: k, propose: str(suivant) };
  if (pris(k)) return { ok: false, raison: 'pris', numero: /^\d+$/.test(b) ? String(Number(b)) : k, propose: str(suivant) };
  return { ok: true, numero: /^\d+$/.test(b) ? String(Number(b)) : k };
}

// Au passage de la numérotation, pour UNE annonce qui aurait reçu un N° NEUF :
//   sans      l'annonce est lue SANS filigrane (prouvé)
//   reponse   SA réponse (CLE_SANS_FILIGRANE[id]) ou rien
// ⇒ { action: 'neuf' }             pas « sans filigrane » : le chemin d'avant, inchangé
//   { action: 'poser', numero }    il a dit oui (au N° proposé ou au sien) et ce N° est encore libre
//   { action: 'demander', refuse } on lui pose la question ; `refuse` = le N° qu'il avait dit, pris entre-temps
export function decisionSansFiligrane({ sans = false, reponse = null, pris = () => false, reprenable = () => true, cle = (x) => str(x).toUpperCase() } = {}) {
  if (!sans) return { action: 'neuf' };
  const n = reponse && reponse.choix === 'oui' ? str(reponse.numero) : '';
  if (!n) return { action: 'demander', refuse: '' };
  const v = verifierNumeroChoisi(n, { pris, reprenable, cle });
  if (v.ok) return { action: 'poser', numero: v.numero };
  return { action: 'demander', refuse: v.numero || n };
}

// La réponse rangée (jamais d'autre forme).
export const reponseOui = (numero, at = new Date().toISOString()) => ({ choix: 'oui', numero: str(numero), at });
