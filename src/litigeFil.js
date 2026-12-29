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
  if (s === 450 || s === 220 || s >= 500) {   // (28 déc.) un paiement échoué relu après le signalement le clôt aussi
    const su = litigeFilMs(etat && etat.su);
    if (!Number.isFinite(lit.at) || !Number.isFinite(su) || su >= lit.at) return null;
  }
  return 'litige';
}
// Une ligne d'état de transaction ({ tx, s, su, ss, ti… }) avec son litige : ouvert ⇒ l'état d'une vente suspendue.
function txnAvecLitige(row, litiges) {
  if (!row || !(litiges instanceof Map)) return row;
  const lit = litiges.get(String(row.tx == null ? '' : row.tx));
  // `litigeAt` : l'heure du signalement — la décision « la liste garde son état » (listeGardeSonEtat) se prend sur ELLE, pas sur
  // l'heure de la lecture de la transaction (le code 430 est celui du litige, pas une lecture de Vinted).
  if (Number(row.s) === LITIGE_FIL_CODE) return row;   // (28 déc.) Vinted le dit déjà suspendu : SA lecture (et son heure) fait foi
  return litigeFilEtat(lit, row) === 'litige' ? Object.assign({}, row, { s: String(LITIGE_FIL_CODE), ti: LITIGE_FIL_STATUT, litige: 'conversation', litigeAt: lit.at }) : row;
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
// ── (28 déc., matrice des états) L'ÉTAT RELU DE LA TRANSACTION FACE À UNE LISTE DES VENTES FIGÉE ──
// Mesuré (sa base, comptes groupés) : des ventes que la liste dit encore vivantes (« Bordereau envoyé au vendeur »,
// « Commande expédiée… ») alors que leur transaction relue dit 440 « Retour initié » — l'étiquette disait « Retour en cours »,
// le Vendu, le Reçu et le bilan les comptaient. UNE règle pour toutes les surfaces : la vente prend l'état relu, puis chaque
// règle existante (PAS_UNE_VENTE, aExpedier, categorieVente, quatreCases, ventesAnnulees) lit le même mot.
// Codes de Vinted (`status` de la transaction) : 220 paiement échoué et ≥ 500 annulée (définitifs, rien ne les défait) ·
// 450 finalisée (définitif) · 430 suspendue et 440 retour (en cours). `etat` = { s, ti (intitulé), cap (heure de la lecture) } ;
// `listeMs` = l'heure de la lecture de la liste (NaN : pas sue).
//   · une annulation (220, ≥ 500) relue passe devant tout ; une liste déjà annulée ne se ressuscite jamais ;
//   · un retour ou une suspension relus (440, 430) passent devant une vente en cours (à envoyer, en route, livrée), quelle que
//     soit l'heure (mesuré : la liste relue après un 440 montre le colis du RETOUR, « Commande expédiée… ») ; devant une liste
//     finalisée seulement s'ils sont relus APRÈS elle ;
//   · une finalisée relue (450) clôt une vente en cours ; devant une liste en retour ou suspendue, l'état relu APRÈS elle gagne ;
//   · « pas su » (heures inconnues) : la liste garde son état, sauf devant une annulation — la même décision que le panneau.
const ETAT_RELU_REVENUE = /annul|cancel|refus|rembours|retour|suspend|[ée]chou|[ée]chec\s+du\s+paiement/i;   // = PAS_UNE_VENTE (App.jsx)
const ETAT_RELU_MOT = { 220: 'Le paiement a échoué', 430: 'Transaction suspendue', 440: 'Retour initié', 450: 'Commande finalisée', 500: 'Commande annulée' };
const listeFinalisee = (o) => String(o.transaction_user_status || '').toLowerCase() === 'completed' || /finalis/i.test(String(o.status || ''));
const listeAnnulee = (o) => /annul|cancel|refus|rembours|[ée]chou|[ée]chec\s+du\s+paiement/i.test(String(o.status || '')) || String(o.transaction_user_status || '').toLowerCase() === 'failed';
const listeRevenue = (o) => listeAnnulee(o) || ETAT_RELU_REVENUE.test(String(o.status || ''));
// La LISTE garde-t-elle son état face à la transaction relue `etat` ? (aussi lu par l'étiquette d'une vente, src/App.jsx
// `etapeVente` : la même décision, jamais deux ; et la même que le cycle des commandes du panneau, <commande-etat-regle>
// `cmdFusion` : une annulation passe devant tout, un retour ou un litige devant une vente en cours, la plus fraîche entre
// une finalisée et un retour.) Rien à appliquer (code < 430, sauf 220) ⇒ oui.
function listeGardeSonEtat(o, etat, listeMs) {
  const s = Number(etat && etat.s);
  if (!o || !Number.isFinite(s) || !(s === 220 || s >= 430)) return true;
  const lu = etat.litige === 'conversation' ? Number(etat.litigeAt) : litigeFilMs(etat.cap), liste = Number(listeMs);
  const reluPlusFrais = Number.isFinite(lu) && Number.isFinite(liste) && lu > liste;
  if (listeAnnulee(o)) return true;                            // une annulation ne se défait pas
  if (s === 220 || s >= 500) return false;                     // l'annulation relue passe devant tout
  if (listeRevenue(o)) return !reluPlusFrais;                 // en retour / suspendue : la plus fraîche gagne (retour, litige, finalisée)
  if (listeFinalisee(o)) return s === 450 || !reluPlusFrais;   // finalisée : seul un retour / litige relu APRÈS elle la défait
  return false;                                                // à envoyer, en route, livrée : l'état relu l'emporte
}
function venteEtatRelu(o, etat, listeMs) {
  if (!o || !etat || o._litige || listeGardeSonEtat(o, etat, listeMs)) return o;
  const s = Number(etat.s);
  const mot = ETAT_RELU_MOT[s >= 500 ? 500 : s] || '';
  const ti = String(etat.ti == null ? '' : etat.ti).trim();
  // L'intitulé de Vinted s'il dit bien la même chose que le code (sinon le mot de la règle) : le statut brut reste visible.
  const dit = (x) => (s === 450 ? /finalis/i.test(x) : s === 440 ? /retour/i.test(x) : s === 430 ? /suspend/i.test(x) : ETAT_RELU_REVENUE.test(x));
  const status = ti && dit(ti) ? ti : mot;
  if (String(o.status || '') === status) return o;
  return Object.assign({}, o, { status, _etatRelu: s, _statutListe: String(o.status || '') });
}
// Les ventes d'une liste ⇒ avec leur litige (ouvert, retour) puis leur état relu. `etats(tx)` rend la ligne relue
// ({ s, su, ti, cap }) ou null ; `litiges` : Map (litigesParTransaction), vide si aucune.
function ventesEtatRelu(items, litiges, etats, listeMs) {
  const lit = litiges instanceof Map ? litiges : new Map();
  return (Array.isArray(items) ? items : []).map((o) => {
    if (!o || o.transaction_id == null) return o;
    const e = typeof etats === 'function' ? etats(String(o.transaction_id)) : null;
    const li = lit.get(String(o.transaction_id)), apres = !!li && Number.isFinite(li.at) && Number.isFinite(Number(listeMs)) && li.at > Number(listeMs);
    // Une liste ANNULÉE (remboursée) clôt le litige ; une liste en retour, suspendue ou finalisée ne cède qu'à un litige signalé
    // APRÈS sa lecture (la plus fraîche gagne, comme `cmdFusion`) ; une vente en cours le prend toujours.
    const l = listeAnnulee(o) || ((listeRevenue(o) || listeFinalisee(o)) && !apres) ? o : venteAvecLitige(o, lit, () => e);
    return l !== o ? l : venteEtatRelu(o, e, listeMs);
  });
}
// </litige-fil-regle>

export { LITIGE_FIL_LIEN, LITIGE_FIL_STATUT, LITIGE_FIL_CODE, litigeFilMs, litigeDuFil, litigesParTransaction, litigeFilEtat, txnAvecLitige, venteAvecLitige, venteEtatRelu, ventesEtatRelu, listeGardeSonEtat };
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
// suite ⇒ le même CA partout). (28 déc., réunion des deux règles) C'est `ventesEtatRelu` — le litige ET l'état relu de la
// transaction, la décision « la liste garde son état » comprise — jamais une pose à part. `lignesLitiges` : les lignes de litige
// (`lireLignesLitiges`, projection SELECT_LITIGES) ; `txns` : les états relus ({ tx, s, su, ti, cap }) ; `listeMs` : l'heure de la
// lecture de la liste (un nombre, ou une fonction de la vente quand la liste réunit plusieurs comptes). L'une ou l'autre pas lue
// ⇒ `null` (pas su : jamais une vente en litige comptée vendue).
export function ventesAvecLitigesLues(orders, lignesLitiges, txns, listeMs) {
  if (!Array.isArray(lignesLitiges) || !Array.isArray(txns)) return null;
  if (!Array.isArray(orders)) return orders;
  const lit = litigesParTransaction(lignesLitiges);
  const par = new Map(txns.filter((r) => r && r.tx != null).map((r) => [String(r.tx), r]));
  const etats = (tx) => par.get(tx) || null;
  if (typeof listeMs !== 'function') return avecHeureLitige(ventesEtatRelu(orders, lit, etats, listeMs), lit);
  return avecHeureLitige(orders.map((o) => ventesEtatRelu([o], lit, etats, listeMs(o))[0]), lit);
}
// (29 déc., revue « ventes ») L'HEURE DU SIGNALEMENT sur une vente en litige (`_litigeAt`, ms) : un VERSEMENT daté APRÈS elle clôt le
// litige (`finaliseeAuVersement`, src/App.jsx : Vinted ne verse qu'une fois le litige réglé). Pas d'heure lue ⇒ rien (le litige reste).
// Les copies faites par `venteAvecLitige` seulement (jamais l'objet de la liste) ; hors du bloc recopié dans l'extension.
export function avecHeureLitige(ventes, litiges) {
  if (!Array.isArray(ventes) || !(litiges instanceof Map)) return ventes;
  for (const o of ventes) {
    if (!o || !o._litige || o.transaction_id == null) continue;
    const l = litiges.get(String(o.transaction_id));
    if (l && Number.isFinite(l.at)) Object.defineProperty(o, '_litigeAt', { value: l.at, enumerable: true, writable: true, configurable: true });
  }
  return ventes;
}

// LES ACHATS D'UNE LISTE LUE ET L'ÉTAT RELU DE LEUR TRANSACTION (28 déc., matrice des états) : la même décision que pour une vente
// (`venteEtatRelu`, « la liste garde son état ») — un achat que la liste dit encore « Commande livrée ! » dont la transaction relue
// dit 440 est À RENVOYER (le bordereau du retour est le sien : Achats → Retours et litiges), 430 suspendu, ≥ 500 annulé, 450
// arrivé. Jamais un litige de conversation (`_litige`) : un litige lu n'est posé que sur une VENTE au côté prouvé.
// `etats(tx)` ⇒ { s, ti, cap } ou null ; rien de relu ⇒ l'achat tel quel (pas su : la liste garde son état).
export function achatsEtatRelu(items, etats, listeMs) {
  return (Array.isArray(items) ? items : []).map((o) => (o && o.transaction_id != null && typeof etats === 'function'
    ? venteEtatRelu(o, etats(String(o.transaction_id)), listeMs) : o));
}

// ── (28 déc., réunion) LES LITIGES DÉJÀ DANS LA BASE : LES CONVERSATIONS RANGÉES AVANT LA 5.818 ──
// Mesuré (lecture seule, sa base, comptes groupés) : des conversations `harvest_{uid}_conv_{n°}` déjà rangées portent le lien
// `/issue_details/{n°}` — le manteau en est une, sans ligne `harvest_*_litige_*` (l'extension qui la range n'est pas encore
// installée) ; certaines n'ont PAS d'objet transaction (le côté n'y est pas écrit) — l'une d'elles est un ACHAT (440). Donc :
//   · la lecture est LÉGÈRE : seules les conversations dont les messages contiennent ce lien (filtre côté base), et seulement
//     les scalaires utiles + le tableau des messages de CES quelques conversations — jamais `select=data` ;
//   · la conversation passe par `litigeDuFil` (la même règle que l'extension) ;
//   · le CÔTÉ se PROUVE avant toute pose sur une vente (la preuve de l'extension, `coteLitigeVendeur`) : la transaction de la
//     conversation, sinon `user_side` de SA transaction relue, sinon la vente présente dans la liste des ventes de CE compte.
//     Rien de tout ça ⇒ « à vérifier » (`aVerifier`, `cote: ''`) : jamais posé sur une vente (`litigesParTransaction` ne garde
//     que `cote: 'seller'`). Un achat (`buyer`) n'est jamais une vente qui revient : son retour est dans Achats.
export const FILTRE_LITIGES_CONV = 'id=like.harvest_%25_conv_%25&data->payload->conversation->>messages=like.*%2Fissue_details%2F*';
export const SELECT_LITIGES_CONV = 'id,cid:data->payload->conversation->>id,tid:data->payload->conversation->transaction->>id,tside:data->payload->conversation->transaction->>current_user_side,tside2:data->payload->conversation->transaction->>user_side,ms:data->payload->conversation->messages';
const uidLitigeDe = (id, famille) => (new RegExp(`^harvest_(\\d{1,20})_${famille}_`).exec(String(id || '')) || [])[1] || '';
// Les conversations lues (projection SELECT_LITIGES_CONV) ⇒ des lignes de litige à la forme de SELECT_LITIGES (côté : celui que
// la conversation DIT, sinon '').
export function lignesLitigeDesConversations(rows) {
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const uid = uidLitigeDe(r && r.id, 'conv');
    if (!uid || !Array.isArray(r.ms)) continue;
    const tid = r.tid != null && String(r.tid) !== '' ? String(r.tid) : null, side = String(r.tside || r.tside2 || '');
    const l = litigeDuFil({ id: r.cid, messages: r.ms, ...(tid || side ? { transaction: { id: tid, current_user_side: side } } : {}) });
    if (l) out.push({ id: `harvest_${uid}_litige_${l.tx}`, tx: l.tx, at: l.at, cid: l.cid, cote: l.cote, source: 'conversation_rangee' });
  }
  return out;
}
// Le côté des lignes qui ne le disent pas, PROUVÉ par identité (`lire(requête)` ⇒ lignes, ou null si la lecture a raté) :
// `user_side` de SA transaction relue, sinon la vente dans la liste des ventes de CE compte. Rend les lignes (côté posé, ou
// `aVerifier`), ou `null` si une lecture a raté (pas su ⇒ l'appelant le dit, jamais « aucun litige »).
export async function coteDesLitiges(lignes, lire) {
  const pas = (Array.isArray(lignes) ? lignes : []).filter((l) => l && String(l.cote || '') === '' && uidLitigeDe(l.id, 'litige'));
  if (!pas.length) return lignes;
  const cle = (l) => `harvest_${uidLitigeDe(l.id, 'litige')}_txn_${l.tx}`;
  const t = await lire(`id=in.(${[...new Set(pas.map(cle))].join(',')})&select=id,cote:data->payload->transaction->>user_side`);
  if (!Array.isArray(t)) return null;
  const parId = new Map(t.map((r) => [String(r && r.id), String((r && r.cote) || '')]));
  const out = [];
  for (const l of lignes) {
    if (!pas.includes(l)) { out.push(l); continue; }
    let c = parId.get(cle(l)) || '';
    if (c !== 'seller' && c !== 'buyer') {
      const v = await lire(`id=eq.harvest_${uidLitigeDe(l.id, 'litige')}_orders_sold&data->payload->my_orders=cs.${encodeURIComponent(JSON.stringify([{ transaction_id: Number(l.tx) }]))}&select=id`);
      if (!Array.isArray(v)) return null;
      c = v.length ? 'seller' : '';
    }
    out.push(Object.assign({}, l, { cote: c }, c ? {} : { aVerifier: true }));
  }
  return out;
}
// LA lecture des litiges — l'app (`lireLitigesTxn`), le bilan, le widget : les lignes rangées par l'extension ET les conversations
// déjà rangées qui le disent (côté prouvé). `lire(requête sans « app_data? »)` ⇒ lignes ou null. Une lecture ratée ⇒ `null`.
// (29 déc., revue « ventes ») `convsGardees()` (facultatif) : les conversations rangées déjà lues, encore fraîches (un tableau) — la
// passe LOURDE (un filtre sur `data` de chaque conversation) n'est alors pas relancée ; sinon `undefined` (lue comme avant).
export async function lireLignesLitiges(lire, { convsGardees = null } = {}) {
  const convsDeja = typeof convsGardees === 'function' ? convsGardees() : undefined;
  const [rangees, convs] = await Promise.all([
    lire(`id=like.harvest_%25_litige_%25&select=${SELECT_LITIGES}`),
    Array.isArray(convsDeja) ? convsDeja : lire(`${FILTRE_LITIGES_CONV}&select=${SELECT_LITIGES_CONV}`),
  ]);
  if (!Array.isArray(rangees) || !Array.isArray(convs)) return null;
  const deja = new Set(rangees.map((r) => String((r && r.id) || '')));
  const lues = lignesLitigeDesConversations(convs).filter((l) => !deja.has(l.id));
  // (29 déc., revue « ventes ») Les lignes rangées par la capture d'une RÉCLAMATION (`complaint`, sans `cote`) : leur suffixe est le n° de
  // la réclamation, jamais celui de la transaction — seul `complaint.transaction_id` (tx2) l'est ; leur côté se PROUVE comme celui des
  // conversations rangées (`coteDesLitiges`), sinon « à vérifier » ; de même toute ligne rangée au côté pas dit. Sans n° de transaction
  // lisible : jamais posées sur une vente.
  const sansCote = [], gardees = [];
  for (const r of rangees) {
    if (r && String(r.cote || '') === '') {
      const tx = String(r.tx != null && String(r.tx) !== '' ? r.tx : r.tx2 == null ? '' : r.tx2).trim();
      if (/^\d{1,20}$/.test(tx) && uidLitigeDe(r.id, 'litige')) sansCote.push({ id: `harvest_${uidLitigeDe(r.id, 'litige')}_litige_${tx}`, tx, at: r.at2 != null ? r.at2 : r.at, cid: r.cid || '', cote: '', source: 'reclamation' });
      continue;
    }
    gardees.push(r);
  }
  const prouvees = await coteDesLitiges(lues.concat(sansCote), lire);
  return prouvees === null ? null : gardees.concat(prouvees);
}
// Les litiges au côté pas prouvé (« à vérifier ») : n° de transaction, jamais posés sur une vente.
export const litigesAVerifier = (lignes) => (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.aVerifier).map((l) => String(l.tx));
