// ── src/messages/aRepondre.js — « NON LUES » ET « À RÉPONDRE » DE MESSAGES (28 déc., v18) ─────────────────────────────────────
// Une règle par notion (§11) : la borne des 7 jours est celle de src/messagesNonLus.js, la même qu'Aujourd'hui (avant, Messages
// comptait tous les vieux drapeaux « non lu ») ; « à répondre » laisse dehors SES achats, les ventes terminées et les offres closes.
import { messageRecent } from '../messagesNonLus.js';
const recent = (at, now) => at != null && messageRecent(typeof at === 'number' ? new Date(at) : at, now);
const convsDe = (f) => (f && Array.isArray(f.convs) ? f.convs : []);
export const filNonLu = (f, now = Date.now()) => convsDe(f).some((c) => c && c.nonLu === true && recent(c.at, now));
// Le drapeau posé depuis plus de 7 jours : pas compté, mais dit (« + N plus anciennes »), jamais caché en silence.
export const filNonLuAncien = (f, now = Date.now()) => !!f && f.nonLu === true && !filNonLu(f, now);
// L'état d'une vente qui n'attend plus de réponse (`etatConversation` de l'app).
export const ETATS_CLOS = Object.freeze(['achat', 'finalisee', 'annulee', 'paiement-echoue']);
// `dernier` : la dernière conversation du fil. Vinted porte `attend` (true/false : le côté, l'état, l'offre close, jugés avec la
// transaction) ; les autres sites : le dernier message PROUVÉ de l'autre. `question` : une question eBay sans réponse, sans âge.
export function filARepondre(f, question = false, now = Date.now()) {
  if (question) return true;
  const d = (f && f.dernier) || convsDe(f)[convsDe(f).length - 1];
  if (!d || d.deMoi !== false || !recent(d.at, now)) return false;
  return d.plateforme === 'vinted' ? d.attend === true : true;
}
// Une conversation Vinted attend-elle SA réponse ? `cote` seller/buyer/null (pas su : aucune transaction lue, une question).
export const attendVinted = ({ cote = null, etat = null, offreClose = false }) => cote !== 'buyer' && !offreClose && !ETATS_CLOS.includes(etat);
