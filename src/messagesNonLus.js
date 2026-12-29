// ── UNE CONVERSATION « NON LUE » : UNE RÈGLE POUR TOUS LES ÉCRANS (§11) ──────
// (31 oct.) Mesuré le 20 oct. : Messages disait « Non lues 156 » pendant que
// Ma journée disait « 8 » — deux règles pour une notion. Ma journée suivait la
// décision de Julien du 16 oct. (« enlève répondre à 112 messages, c'est
// incohérent ») : seules comptent les conversations non lues qui ont bougé ces
// 7 derniers jours ; le reste est de vieux drapeaux « non lu » d'échanges jamais
// rouverts (souvent sur un compte qui n'a pas été relu). Messages, la tuile de
// Ma journée et le point « nouveau » de l'onglet lisent désormais TOUS cette
// règle. Une date illisible vaut « ancienne » (jamais « récente » par défaut).

export const MSG_RECENT_MS = 7 * 864e5;

export function messageRecent(quand, now = Date.now()) {
  const ms = Date.parse(quand);
  if (!Number.isFinite(ms)) return false;
  return now - ms < MSG_RECENT_MS;
}

// Une conversation captée (`unread`, `updated_at`).
export function conversationNonLue(c, now = Date.now()) {
  return !!(c && c.unread) && messageRecent(c.updated_at, now);
}

// Les non-lues PLUS ANCIENNES (drapeau Vinted encore posé, plus de 7 jours) :
// pas comptées, mais dites à part — jamais cachées en silence.
export function conversationNonLueAncienne(c, now = Date.now()) {
  return !!(c && c.unread) && !messageRecent(c.updated_at, now);
}

// (28 déc., Julien : « pas de surlignage quand le dernier message est le NÔTRE ») Le dernier message PROUVÉ de nous — l'extrait du fil
// capté (`extraitConversation`, source « fil », auteur lu par identité) : notre message, ou notre offre. Pas su ⇒ false (on ne cache rien).
export function dernierDeMoiProuve(ex) {
  return !!ex && ex.source === 'fil' && !ex.vinted && ((ex.kind === 'message' && ex.de === 'toi') || (ex.kind === 'offer' && !!ex.offre && ex.offre.sens === 'envoyee'));
}
// Une conversation à LIRE : non lue, récente, et son dernier message n'est pas prouvé le nôtre (un acheteur attend).
export function conversationALire(c, ex, now = Date.now()) {
  return conversationNonLue(c, now) && !dernierDeMoiProuve(ex);
}

// (29 déc., revue messages) LE POINT DE L'ONGLET MESSAGES suit la même règle que la liste : l'écran Messages (qui lit les fils captés)
// PUBLIE les conversations dont le dernier message est PROUVÉ le nôtre, avec l'instant de la boîte ; la coque les écarte de son compte.
// Un nouveau message (instant changé) n'est plus dans la liste publiée ⇒ compté. Rien de publié ⇒ « pas su », rien n'est caché.
const DE_MOI = { cles: new Set() };
export const cleDeMoi = (uid, id, quand) => String(uid || '') + '_' + String(id || '') + '_' + String(quand || '');
export function publierDernierDeMoi(cles) {
  const n = new Set(cles || []);
  if (n.size === DE_MOI.cles.size && [...n].every((k) => DE_MOI.cles.has(k))) return;
  DE_MOI.cles = n;
  try { window.dispatchEvent(new CustomEvent('vrm:conv-de-moi')); } catch (_) {}
}
export const dernierDeMoiPublie = (uid, id, quand) => DE_MOI.cles.has(cleDeMoi(uid, id, quand));
