// ══════════════════════════════════════════════════════════════════════════
// LES AVIS PUBLICS (GOOGLE, TRUSTPILOT) APRÈS « TU RECOMMANDERAIS VRM ? » (24 déc., prop. 92)
// ══════════════════════════════════════════════════════════════════════════
// Décision de Julien du 24 déc. : après « Tu recommanderais VRM ? », proposer un avis Google ou Trustpilot. Les liens sont VIDES tant
// qu'il n'a pas créé ses pages (fiche Google Business Profile, page Trustpilot) : un lien vide ⇒ rien ne s'affiche.
// Pour les poser (geste de Julien) : coller l'adresse « laisser un avis » de chaque page ci-dessous, puis pousser.
//   · Google : Google Business Profile → « Demander des avis » → copier le lien (https://g.page/r/…/review).
//   · Trustpilot : business.trustpilot.com → Obtenir des avis → lien d'invitation (https://fr.trustpilot.com/evaluate/vrm.center).
// ⚠️ À SAVOIR AVANT D'ALLUMER : les règles de Google (« Contenu interdit : ne sollicitez pas sélectivement des avis positifs »)
// et de Trustpilot (« pas d'invitation sélective ») interdisent de n'inviter QUE les clients satisfaits ; un avis obtenu ainsi
// peut être retiré et la page signalée. NOTE_MIN_AVIS_PUBLIC = 0 invite tout client qui a répondu, quelle que soit sa note.
// Julien, 24 déc. (« Tous les clients ») : 0 = tout client qui a répondu, quelle que soit sa note — conforme aux règles
// de Google et Trustpilot. Ne pas remonter ce seuil.
// Rien n'est jamais offert en échange d'un avis, et rien n'est écrit à sa place.
// ══════════════════════════════════════════════════════════════════════════
export const LIEN_AVIS_GOOGLE = '';
export const LIEN_AVIS_TRUSTPILOT = '';
export const NOTE_MIN_AVIS_PUBLIC = 0;
// Seules les adresses des deux services passent (rien d'autre ne peut s'ouvrir depuis l'app).
const HOTES = { google: /^https:\/\/(g\.page|search\.google\.com|www\.google\.com|maps\.app\.goo\.gl)\//, trustpilot: /^https:\/\/([a-z]{2}\.|www\.)?trustpilot\.com\// };
export function liensAvisPublics({ google = LIEN_AVIS_GOOGLE, trustpilot = LIEN_AVIS_TRUSTPILOT } = {}) {
  const out = [];
  if (HOTES.google.test(String(google || ''))) out.push({ id: 'google', url: String(google) });
  if (HOTES.trustpilot.test(String(trustpilot || ''))) out.push({ id: 'trustpilot', url: String(trustpilot) });
  return out;
}
export const proposerAvisPublic = (note, liens = liensAvisPublics(), min = NOTE_MIN_AVIS_PUBLIC) => Number.isInteger(note) && note >= min && liens.length > 0;
