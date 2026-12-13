// ════════════════════════════════════════════════════════════════════════════
//  (13 déc. 2026, annulation-email) « COMMANDE MISE À JOUR » — « LA TRANSACTION A ÉTÉ ANNULÉE »
// ════════════════════════════════════════════════════════════════════════════
// Julien (13 déc.) : « Regarde l'acheteur a annulé je veux que ça soit mis à jour avant de capter sur Vinted ».
// La FORME (sa capture, valeurs inventées dans les bancs) : e-mail de Vinted au VENDEUR, sujet « Commande mise à
// jour pour <titre de l'article> », corps « La transaction a été annulée. L'acheteur va recevoir un
// remboursement. », bouton « Aller sur la conversation » (lien `links.vinted.com/t/<base64>` ⇒
// `vinted.fr/inbox/<conversation>`). Aucun n° de transaction dans l'e-mail.
//
// LA RÈGLE :
//   · l'expéditeur est Vinted (domaine exact, signé ou relais Apple — `verdictExpediteurSite`) ;
//   · le sujet est « Commande mise à jour pour … » (seule forme mesurée : en français) ;
//   · le corps CONSTATE l'annulation (`familleDuCorps` du classeur des ventes : une phrase conditionnelle,
//     au futur, une question ne décident rien) ET dit que l'ACHETEUR est remboursé (une vente, pas un achat) ;
//   · l'identité est la CONVERSATION du lien, une seule (deux ⇒ aucune). Jamais le titre (§5 : 50 articles
//     identiques) — le titre n'est qu'un libellé.
// La conversation se relie à SA transaction sur le serveur (`venteDeLaConversation`, api/email-inbound.js) par
// la liste des ventes du compte (`conversation_id`) et le détail des transactions (`user_msg_thread_id`, côté
// vendeur) ; aucune ou plusieurs ⇒ rien n'est changé. Pur : aucune lecture ici.
// ════════════════════════════════════════════════════════════════════════════
import { identitesDesLiens } from './commande-recue.js';
import { familleDuCorps, verdictExpediteurSite, plat } from './vente-email-classeur.js';
import { PREFIXE_ANNULEE_EMAIL } from './annulation-email-regle.js';
export { PREFIXE_ANNULEE_EMAIL } from './annulation-email-regle.js';

const SUJET = /^\s*(?:(?:TR|Fwd?|Re)\s*:\s*)*Commande mise [àa] jour pour\s+(.+?)\s*$/i;
// L'ACHETEUR remboursé (le vendeur reçoit cet e-mail) : « L'acheteur va recevoir un remboursement », « L'acheteur
// sera remboursé », « L'acheteur a été remboursé ». « Tu vas recevoir un remboursement » (un de SES achats) n'y est pas.
const ACHETEUR_REMBOURSE = /\bl'acheteu(?:r|se)\s+(?:va\s+recevoir|recevra|a\s+recu|a\s+ete|sera|est)\b[^.!?]{0,40}\brembours/;
const EXPEDITEURS_OK = ['authentifie', 'domaine', 'relais'];

// L'e-mail ⇒ { conv, nConv, titre } ou null (ce n'est pas une annulation de vente constatée).
// `mail` : { subject, from, text, html, authentification } ; `texte` : le texte utile (sinon `mail.text`).
export function lireAnnulationVente(mail, texte) {
  const sujet = String((mail && mail.subject) || '');
  const ms = SUJET.exec(sujet);
  if (!ms) return null;
  let v = { site: '', verdict: '' };
  try { v = verdictExpediteurSite(mail.from, mail.authentification || '', { sujet, texte: '' }); } catch (_) { v = { site: '', verdict: '' }; }
  if (v.site !== 'vinted' || !EXPEDITEURS_OK.includes(v.verdict)) return null;
  const corps = texte != null ? texte : String((mail && mail.text) || '');
  if (familleDuCorps(corps) !== 'annulation') return null;
  if (!ACHETEUR_REMBOURSE.test(plat(corps))) return null;
  const id = identitesDesLiens(`${(mail && mail.html) || ''}\n${(mail && mail.text) || ''}\n${corps || ''}`);
  return { conv: id.conv, nConv: id.nConv, titre: ms[1].slice(0, 140) };
}

// Les n° de transaction d'une conversation, lus (forme projetée) :
//   ventes : [{ id: 'harvest_{uid}_orders_sold', v: [commandes] }] ; details : [{ id, tx, side }].
// Rend { tx, uid } (une seule), { rien: 'aucune-vente' | 'ambigu', n } — jamais un choix.
export function venteDesLignes(conv, { ventes = [], details = [] } = {}) {
  const c = String(conv || '').toLowerCase();
  const trouvees = new Map();   // tx → uid
  if (!c) return { rien: 'sans-conversation', n: 0 };
  for (const r of Array.isArray(ventes) ? ventes : []) {
    const uid = (/^harvest_(\d+)_orders_sold$/.exec(String((r && r.id) || '')) || [])[1] || '';
    for (const o of Array.isArray(r && r.v) ? r.v : []) {
      if (o && o.transaction_id != null && o.conversation_id != null && String(o.conversation_id).toLowerCase() === c) trouvees.set(String(o.transaction_id), uid);
    }
  }
  for (const d of Array.isArray(details) ? details : []) {
    const m = /^harvest_(\d+)_txn_(\d+)$/.exec(String((d && d.id) || ''));
    if (!m || String((d && d.side) || '') !== 'seller') continue;
    if (d.tx != null && String(d.tx) !== m[2]) continue;
    if (!trouvees.has(m[2])) trouvees.set(m[2], m[1]);
  }
  if (trouvees.size === 1) { const [[tx, uid]] = [...trouvees]; return { tx, uid }; }
  return { rien: trouvees.size ? 'ambigu' : 'aucune-vente', n: trouvees.size };
}

// La ligne rangée : des scalaires seulement (`meta` les recopie, migration 004).
export function ligneAnnulation(lu, { tx, uid = '', emailAt = null, recuLe = null, messageId = '', account = '' } = {}) {
  return {
    type: 'vente-annulee-email', tx: String(tx), uid: String(uid || ''), conv: String(lu.conv || ''), article: String(lu.titre || ''),
    emailAt: emailAt || recuLe || null, receivedAt: recuLe || emailAt || null, messageId: String(messageId || '').slice(0, 300), account: String(account || ''),
  };
}
export const idAnnulation = (tx) => `${PREFIXE_ANNULEE_EMAIL}${tx}`;
