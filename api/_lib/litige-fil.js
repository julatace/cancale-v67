// ════════════════════════════════════════════════════════════════════════════
//  UNE VENTE EN LITIGE, LUE DANS SA CONVERSATION (28 déc. 2026, ext. 5.818.0)
// ════════════════════════════════════════════════════════════════════════════
// Julien, 28 déc. (captures réelles) : « le manteau est un litige, la personne va me retourner l'article — ça ne doit pas
// être considéré comme une vente. C'est une erreur totale. » VRM montrait la vente « Bordereau prêt », comptée dans
// « À expédier », Litiges 0, et dans le chiffre d'affaires.
//
// MESURÉ (lecture seule, sa base, 28 déc.) :
//   · la TRANSACTION relue ne dit RIEN du litige : `status` 230, « Le paiement a été validé », expédition 400 « Commande
//     livrée ! », `suspending_complaint_id` vide, `available_actions` ["use_payments"] ; aucun champ complaint/dispute/return ;
//   · la LISTE des ventes garde une copie figée « Bordereau envoyé au vendeur » (relue après la transaction : elle gagnait) ;
//   · SEULE la CONVERSATION le dit : un message système (`status_message`) « Problème signalé » (ou « Problème après la
//     livraison ») dont le sous-titre porte le lien de Vinted `/issue_details/{n° de transaction}` (« Voir les détails du
//     litige »), puis « L'acheteur va expédier le colis » ; ensuite « Le bordereau d'envoi sera prêt sous peu » — c'est le
//     bordereau du RETOUR (pour l'acheteur), jamais un colis à poster par le vendeur.
// ⇒ LA PREUVE est ce lien : une IDENTITÉ écrite par Vinted (le n° de transaction), la même dans toutes les langues — jamais
//   le texte du titre. L'extension la lit dans chaque conversation captée et range une ligne légère
//   `harvest_{uid}_litige_{tx}` ({ transaction_id, signale_le, conversation_id, source: 'conversation' }) ; l'app, le
//   serveur et le panneau la lisent par ce n°, rien d'autre.
//
// LA RÈGLE (fonctions PURES ; bloc <litige-fil-regle> recopié TEL QUEL par `node scripts/recopie-litige-fil.cjs` dans
// vinted-sync-extension/background.js et api/_lib/litige-fil.js — jamais modifier une copie à la main) :
//   · un litige est OUVERT tant que la transaction relue n'est pas finalisée (450) ni annulée/remboursée (≥ 500) APRÈS le
//     signalement ; une transaction en retour (440) ⇒ « retour » ; un litige clos en faveur du vendeur (450 après lui) ⇒ la
//     vente revient (finalisée, versée) ;
//   · ouvert ⇒ la vente prend l'état de Vinted pour une vente suspendue (`s` 430, « Litige en cours - transaction
//     suspendue ») : hors de « À expédier », sans « Bordereau prêt », rangée dans Litiges, hors du Vendu et du Reçu — les
//     règles existantes (PAS_UNE_VENTE, PAS_UN_ENVOI, txnBloqueEnvoi, cmdLecture, quatreCases) le disent déjà toutes ;
//   · un bordereau arrivé APRÈS le signalement est celui du retour : il ne remet jamais la vente « à expédier » (l'état
//     suspendu passe devant, cmdFusion ne le fait reculer que vers « finalisée ») ;
//   · « pas su » (litiges pas lus) ne se fait jamais passer pour « aucun litige » : l'appelant le dit (`null`).

// <litige-fil-regle>
const LITIGE_FIL_LIEN = /\/issue_details\/(\d{1,20})(?!\d)/;
const LITIGE_FIL_STATUT = 'Litige en cours - transaction suspendue';
const LITIGE_FIL_CODE = 430;
// Un horodatage de Vinted : secondes (nombre ou chaîne de chiffres) ou date ISO ⇒ ms ; illisible ⇒ NaN.
function litigeFilMs(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? (v < 1e12 ? v * 1000 : v) : NaN;
  const s = String(v == null ? '' : v).trim();
  if (/^\d{9,13}$/.test(s)) { const n = Number(s); return n < 1e12 ? n * 1000 : n; }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : NaN;
}
// La réponse de Vinted pour UNE conversation (`{ conversation }`, ou la conversation elle-même) ⇒ { tx, at, cid } ou null.
// Seulement les messages SYSTÈME (jamais le texte d'une personne) qui portent le lien `/issue_details/{n°}` ; deux n°
// différents, ou un n° qui contredit la transaction de la conversation ⇒ null (doute) ; vue du côté ACHETEUR ⇒ null
// (un litige sur un achat n'est pas une vente qui revient).
function litigeDuFil(json) {
  const c = json && typeof json === 'object' ? (json.conversation && typeof json.conversation === 'object' ? json.conversation : json) : null;
  if (!c || !Array.isArray(c.messages)) return null;
  const t = c.transaction && typeof c.transaction === 'object' ? c.transaction : null;
  const cote = t ? String(t.current_user_side || t.user_side || '') : '';
  if (cote && cote !== 'seller') return null;
  const txConv = t && t.id != null ? String(t.id) : '';
  let tx = '', at = NaN;
  for (const m of c.messages) {
    if (!m || typeof m !== 'object' || m.entity_type === 'message') continue;
    const e = m.entity && typeof m.entity === 'object' ? m.entity : {};
    const k = LITIGE_FIL_LIEN.exec([e.title, e.subtitle, e.body].map((x) => (typeof x === 'string' ? x : '')).join(' '));
    if (!k) continue;
    if (tx && k[1] !== tx) return null;
    tx = k[1];
    const ms = litigeFilMs(m.created_at_ts != null ? m.created_at_ts : m.created_at);
    if (Number.isFinite(ms) && !(ms >= at)) at = ms;
  }
  if (!tx || (txConv && txConv !== tx)) return null;
  const cid = c.id != null && /^\d{1,20}$/.test(String(c.id)) ? String(c.id) : '';
  // `cote` : 'seller' seulement si la transaction de la conversation le DIT ; sinon '' (à prouver par l'appelant, par identité).
  return { tx, at: Number.isFinite(at) ? new Date(at).toISOString() : null, cid, cote: cote === 'seller' ? 'seller' : '' };
}
// Les lignes `harvest_{uid}_litige_*` lues (projection `id, tx, tx2, at, at2, cid, cote`) ⇒ Map n° de transaction → { at (ms|NaN), cid }.
// (28 déc., Julien : « on reçoit un bordereau seulement si c'est un litige sur un ACHAT ») Seules les lignes d'une VENTE PROUVÉE
// (`cote: 'seller'`, établi par la transaction elle-même) comptent : un litige d'achat (son bordereau à lui, Achats → Retours et
// litiges) n'est jamais posé sur une vente, et une ligne au côté pas su ne compte pas. Une ligne sans n° lisible ne compte pas ;
// deux lignes du même n° : le signalement le plus ANCIEN.
function litigesParTransaction(lignes) {
  const out = new Map();
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || String(r.cote || '') !== 'seller') continue;
    const suffixe = (/_litige_(\d{1,20})$/.exec(String(r.id || '')) || [])[1] || '';
    const tx = [r.tx, r.tx2, suffixe].map((x) => String(x == null ? '' : x).trim()).find((x) => /^\d{1,20}$/.test(x));
    if (!tx) continue;
    const at = [r.at, r.at2].map(litigeFilMs).find((x) => Number.isFinite(x));
    const a = out.get(tx), ms = Number.isFinite(at) ? at : NaN;
    if (!a) out.set(tx, { at: ms, cid: String(r.cid || '') });
    else if (Number.isFinite(ms) && !(ms >= a.at)) a.at = ms;
  }
  return out;
}
// L'état d'un litige face à la transaction relue (`etat` = { s, su } ou null) : 'litige' (ouvert) · 'retour' (440) ·
// null (pas de litige, ou clos : 450 / ≥ 500 relu APRÈS le signalement, ou signalement non daté).
function litigeFilEtat(lit, etat) {
  if (!lit) return null;
  const s = Number(etat && etat.s);
  if (s === 440) return 'retour';
  if (s === 450 || s >= 500) {
    const su = litigeFilMs(etat && etat.su);
    if (!Number.isFinite(lit.at) || !Number.isFinite(su) || su >= lit.at) return null;
  }
  return 'litige';
}
// Une ligne d'état de transaction ({ tx, s, su, ss, ti… }) avec son litige : ouvert ⇒ l'état d'une vente suspendue.
function txnAvecLitige(row, litiges) {
  if (!row || !(litiges instanceof Map)) return row;
  const lit = litiges.get(String(row.tx == null ? '' : row.tx));
  return litigeFilEtat(lit, row) === 'litige' ? Object.assign({}, row, { s: String(LITIGE_FIL_CODE), ti: LITIGE_FIL_STATUT, litige: 'conversation' }) : row;
}
// Une vente de la liste ({ transaction_id, status… }) : litige ouvert (ou retour, 440) ⇒ l'état de Vinted qui le dit ;
// `etats(tx)` rend { s, su } (la transaction relue) ou null.
function venteAvecLitige(o, litiges, etats) {
  if (!o || o.transaction_id == null || !(litiges instanceof Map)) return o;
  const tx = String(o.transaction_id), lit = litiges.get(tx);
  if (!lit) return o;
  const e = litigeFilEtat(lit, typeof etats === 'function' ? etats(tx) : null);
  if (!e) return o;
  // une COPIE qui garde tout, champs cachés compris (`_acc`, le compte de la vente, est posé non énumérable par ses lecteurs)
  const c = Object.defineProperties({}, Object.getOwnPropertyDescriptors(o));
  Object.defineProperty(c, 'status', { value: e === 'retour' ? 'Retour initié' : LITIGE_FIL_STATUT, enumerable: true, writable: true, configurable: true });
  Object.defineProperty(c, '_litige', { value: e === 'retour' ? 'retour' : 'conversation', enumerable: true, writable: true, configurable: true });
  return c;
}
// </litige-fil-regle>

export { LITIGE_FIL_LIEN, LITIGE_FIL_STATUT, LITIGE_FIL_CODE, litigeFilMs, litigeDuFil, litigesParTransaction, litigeFilEtat, txnAvecLitige, venteAvecLitige };
// La lecture des lignes de litige (légère : des scalaires, jamais `data`).
export const SELECT_LITIGES = 'id,tx:data->payload->>transaction_id,tx2:data->payload->complaint->>transaction_id,at:data->payload->>signale_le,at2:data->payload->complaint->>created_at,cid:data->payload->>conversation_id,cote:data->payload->>cote';
// MESSAGES · « Litiges » : les conversations Vinted d'une vente en litige ouvert (ou en retour), par IDENTITÉ — le n° de
// conversation rangé avec le litige, ou le n° de transaction de la paire reliée au fil ; jamais un mot du message.
// `litiges` : Map (litigesParTransaction) ; `etats(tx)` : { s, su } relu ou null. Rend un Set des n° de conversation ET de
// transaction concernés, ou null (litiges pas lus).
export function identitesEnLitige(litiges, etats) {
  if (!(litiges instanceof Map)) return null;
  const out = new Set();
  for (const [tx, l] of litiges) {
    if (!litigeFilEtat(l, typeof etats === 'function' ? etats(tx) : null)) continue;
    out.add('tx:' + tx);
    if (l.cid) out.add('conv:' + l.cid);
  }
  return out;
}
// Un fil (src/filUnique.js : `convs` = [{ plateforme, conv, tx: 'vinted:{n°}' }]) est-il en litige ?
export const filEnLitige = (f, ids) => !!(ids && ids.size && f && Array.isArray(f.convs) && f.convs.some((c) => c && c.plateforme === 'vinted'
  && ((c.conv != null && ids.has('conv:' + String(c.conv))) || (c.tx != null && String(c.tx) !== '' && ids.has('tx:' + String(c.tx).replace(/^vinted:/, ''))))));
// LES VENTES LUES AVEC LEURS LITIGES — la même pose pour l'app (`ventesAvecLitiges`, src/App.jsx) et le serveur (bilan de la
// semaine et du mois, contrôle de nuit, widget : `ventesFaites` / `ventesDeclarables` reçoivent les ventes ainsi posées, la même
// suite ⇒ le même CA partout). `lignesLitiges` : les lignes `harvest_*_litige_*` (projection SELECT_LITIGES) ; `txns` : les états
// relus ({ tx, s, su }). L'une ou l'autre pas lue ⇒ `null` (pas su : jamais une vente en litige comptée vendue).
export function ventesAvecLitigesLues(orders, lignesLitiges, txns) {
  if (!Array.isArray(lignesLitiges) || !Array.isArray(txns)) return null;
  const lit = litigesParTransaction(lignesLitiges);
  if (!lit.size || !Array.isArray(orders)) return orders;
  const par = new Map(txns.filter((r) => r && r.tx != null).map((r) => [String(r.tx), r]));
  return orders.map((o) => venteAvecLitige(o, lit, (tx) => par.get(tx) || null));
}
