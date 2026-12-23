// ══════════════════════════════════════════════════════════════════════════════
// UNE ANNONCE PUBLIÉE SANS LE FILIGRANE VRM : SON N° EST POSÉ TOUT SEUL (17 déc. ; avant : 13 déc., lot sans-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ 17 déc., décision de Julien, mot pour mot : « N° posé tout seul ». Elle remplace celle du 13 déc. (« VRM le dit et
//    propose un numéro ; la personne dit oui ou non ») et suit sa règle du 11 déc. (aucune invitation à écrire un N°) :
//    plus de question, plus de feuille « VRM propose le N° 281 / Oui / Non, je choisis ». L'annonce sans N° reçoit le
//    prochain N° libre (`prochainLibre` : du plus haut, jamais un trou — CLAUDE.md §5, règle (a)), comme toute annonce
//    neuve ; il se lit dans la fiche de l'article, où il le change à la main s'il veut.
// ⚠️ « Sans filigrane » se PROUVE (l'extension a lu TOUTES ses photos, `photo_marque_{uid}.payload.sans`) ; « pas su »
//    ne change rien au N° neuf : il vaut pour l'identité seulement (jamais deviner QUELLE annonce), et une identité
//    (vente, même photo, référence, N° écrit, republication) passe toujours AVANT un N° neuf.
// ⚠️ Un N° déjà posé ne change jamais ; un N° n'est JAMAIS réattribué (§5).
// ⚠️ Une réponse qu'il avait déjà donnée à l'ancienne question (« oui, le 300 ») reste SA saisie : posée si ce N° est encore
//    libre (jamais écrasée), sinon le N° neuf.
// Ce fichier ne lit RIEN et n'écrit RIEN : il dit la règle (l'écran Annonces l'applique).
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
//   reponse   SA réponse d'avant le 17 déc. (CLE_SANS_FILIGRANE[id]) ou rien
// ⇒ { action: 'neuf' }             le N° neuf, posé tout seul (avec ou sans filigrane)
//   { action: 'poser', numero }    il avait dit oui à un N° (le proposé ou le sien) et ce N° est encore libre
export function decisionSansFiligrane({ sans = false, reponse = null, pris = () => false, reprenable = () => true, cle = (x) => str(x).toUpperCase() } = {}) {
  if (!sans) return { action: 'neuf' };
  const n = reponse && reponse.choix === 'oui' ? str(reponse.numero) : '';
  if (!n) return { action: 'neuf' };
  const v = verifierNumeroChoisi(n, { pris, reprenable, cle });
  return v.ok ? { action: 'poser', numero: v.numero } : { action: 'neuf' };
}

// La réponse rangée (jamais d'autre forme).
export const reponseOui = (numero, at = new Date().toISOString()) => ({ choix: 'oui', numero: str(numero), at });
