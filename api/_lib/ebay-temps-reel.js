// api/_lib/ebay-temps-reel.js
// ════════════════════════════════════════════════════════════════════════════
//  eBAY EN DIRECT : LES NOTIFICATIONS D'eBAY (4 déc. 2026, lot ebay-temps-reel)
// ════════════════════════════════════════════════════════════════════════════
// Julien veut gérer tout eBay dans VRM. Jusqu'ici une vente, une offre ou une question n'arrivait qu'à la
// veille de chaque heure (`ebay-veille.js`) : jusqu'à une heure de retard. Ici, c'est eBay qui PRÉVIENT.
//
// LE CHOIX : les « Platform Notifications » de l'API Trading (SetNotificationPreferences), et pas la
// Notification API REST. Pourquoi : s'abonner, pour un vendeur, à la Notification API exige le droit
// `commerce.notification.subscription`, qui n'est PAS dans les droits accordés (`SCOPES`, api/_lib/ebay.js) —
// il faudrait que chaque vendeur reconsente ; et ses sujets « vendeur » ne couvrent ni l'offre ni la
// question. Trading accepte le jeton OAuth déjà accordé (en-tête X-EBAY-API-IAF-TOKEN) et couvre :
//   · FixedPriceTransaction, AuctionCheckoutComplete ⇒ « Vendu ! »   (charge : GetItemTransactionsResponse)
//   · BestOffer                                     ⇒ une offre     (charge : GetBestOffersResponse)
//   · AskSellerQuestion                             ⇒ une question  (charge : GetMemberMessagesResponse)
//
// LA SIGNATURE (doc « Platform Notifications », « Validating notification signatures ») : l'en-tête SOAP
// porte `<ebl:NotificationSignature>` = Base64( MD5( Timestamp + DevID + AppID + CertID ) ), où Timestamp est
// la balise `<Timestamp>` du CORPS. DevID/AppID/CertID sont les clés de l'application VRM (variables Vercel
// EBAY_DEV_ID, EBAY_APP_ID, EBAY_CERT_ID — jamais dans le navigateur). On exige aussi que l'horodatage soit à
// moins de 10 min de l'heure du serveur (doc : « no more than 10 minutes »), sinon une notification captée
// pourrait être rejouée sans fin. Signature absente, illisible, fausse ou périmée ⇒ 412, RIEN n'est lu ni écrit.
// Clés absentes sur Vercel ⇒ 503 (eBay renvoie ; on ne peut rien prouver, on ne range rien).
//
// À QUI ? (§5 « C'est l'adresse de RÉCEPTION qui décide » — ici, le DESTINATAIRE dit par eBay, signé) :
//   · eBay dit `<RecipientUserID>` (le pseudo) et, en tête, `<EIASToken>` (l'identifiant stable) ;
//   · la TABLE DE ROUTAGE `ebay_direct_routes` vit chez le propriétaire NEUTRE (aucun vendeur ne la lit), écrite
//     par le SERVEUR au clic « Activer » : `k:{clé du compte}` et `u:{pseudo en minuscules}` ⇒ {owner, cle} ;
//     la clé vient de `identiteEbay` (eBay le dit, avec SON jeton), jamais d'un champ du navigateur ;
//   · l'EIASToken d'abord (clé dérivée `cleCompteDe`), le pseudo seulement si eBay n'en donne pas ;
//   · puis le REGISTRE de ce vendeur (`ebay_comptes`) doit porter ce compte, actif : déconnecté depuis ⇒ ignoré ;
//   · personne ⇒ 200 « inconnu » (ce n'est pas à nous : eBay ne doit pas renvoyer sans fin), rien d'écrit.
//
// LA RÉPONSE (la logique des e-mails, §5) : 200 seulement quand l'écriture a ABOUTI ; une lecture ou une écriture
// ratée ⇒ 503 et eBay renvoie. L'écriture : la ligne `ebay_direct` du vendeur (comparer-et-échanger) — le mémo
// `vus` et les 30 derniers événements. Une notification déjà vue (eBay renvoie, ou la vente arrive deux fois :
// FixedPriceTransaction puis AuctionCheckoutComplete) ⇒ 200 « doublon », rien ne sonne.
//
// LA NOTIFICATION AU TÉLÉPHONE, UNE FOIS :
//   · la vente : le tag `vendu-ebay-{n° de commande}` réservé dans `push_dedup` — le MÊME que « Vendu ! » du
//     passage de 15 min (`ventes-sites-notif.js`) : l'un des deux se tait ;
//   · l'offre, la question : la clé `ebay-offre-{id}` / `ebay-msg-{id}` de la veille (`notifVeille`), et la clé
//     `o:{id}` / `m:{id}` posée « vue » dans le mémo de la veille (`ebay_veille{suffixe}`) : l'heure d'après se tait.
// Jamais le pseudo de l'acheteur dans une notification. Rien n'est envoyé à eBay ici (aucune réponse, §3).
//
// LA VEILLE DE CHAQUE HEURE RESTE (filet) : une notification perdue chez eBay sonne au plus tard l'heure d'après.
//
// ⚠️ NON MESURÉ : aucune notification réelle n'a encore été reçue. Formes et noms de balises : documentation
// officielle (developer.ebay.com/devzone/guides/features-guide/default.html#development/Notifications.html,
// …/xml/docs/reference/ebay/SetNotificationPreferences.html, GetItemTransactions, GetBestOffers,
// GetMemberMessages). Le n° de commande : `ContainingOrder.OrderID` (niveau 1149 : le format « 12-34567-89012 »
// de l'API REST), sinon `ExtendedOrderID`, sinon `{ItemID}-{TransactionID}` (l'ancien format).
// ════════════════════════════════════════════════════════════════════════════
import crypto from 'crypto';

export const LIGNE_DIRECT = 'ebay_direct';
export const LIGNE_ROUTES = 'ebay_direct_routes';
export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const FENETRE_MS = 10 * 60 * 1000;
export const DERNIERS_MAX = 30;
export const VUS_MAX = 2000;
// Les événements auxquels VRM s'abonne, et ce qu'ils deviennent.
export const EVENEMENTS = Object.freeze({ FixedPriceTransaction: 'vente', AuctionCheckoutComplete: 'vente', BestOffer: 'offre', AskSellerQuestion: 'message' });
// (23 déc., lot idees-dix, Julien : « tout ce qu'eBay peut annoncer en direct, comme les messages, comme absolument
// tout ») LES ÉVÉNEMENTS EN PLUS. Abonnés par un SECOND appel SetNotificationPreferences, jamais dans le premier : un
// nom qu'eBay refuserait ne fait pas tomber les quatre d'origine (ventes, offres, questions). Noms : la liste
// `NotificationEventTypeCodeType` de l'API Trading. ⚠️ NON MESURÉ : aucune de ces notifications n'a encore été reçue ;
// une charge sans identité lisible (n° de retour, de litige, d'annonce, d'avis) est ignorée (200), la veille de
// chaque heure reste le filet. Le PAIEMENT : eBay ne vend que payé, la vente le dit déjà ; le VERSEMENT n'a aucune
// notification chez eBay (la relecture le lit) ; le REMBOURSEMENT non plus.
// ⚠️ (1er janv. 2027, v24) `OrderInquiryOpened`, `OrderInquiryEscalatedToCase` et `OrderInquiryClosed` ne sont plus DEMANDÉS :
// eBay les a retirés de sa liste (notes de version Trading : « deprecated » ; absents de SetNotificationPreferences.html) et
// un seul nom refusé faisait refuser le 2e appel ENTIER (messages, retours, litiges, avis). Les événements EBP les couvrent
// (EBPMyResponseDue : « also sent … when the buyer has opened up … an Item Not Received inquiry »). Ils restent LUS s'ils
// arrivent encore (`ANCIENS`). Ajoutés : l'annulation demandée par l'acheteur (ne pas poster), le rappel avant litige.
export const EVENEMENTS_PLUS = Object.freeze({
  MyMessagesM2MMessage: 'message',                                     // message d'un acheteur (après achat compris)
  ReturnCreated: 'retour', ReturnShipped: 'retour', ReturnDelivered: 'retour', ReturnEscalated: 'retour',
  ReturnClosed: 'retour', ReturnWaitingForSellerInfo: 'retour', ReturnSellerInfoOverdue: 'retour', ReturnRefundOverdue: 'retour',
  OrderInquiryReminderForEscalation: 'litige',
  EBPMyResponseDue: 'litige', EBPEscalatedCase: 'litige', EBPClosedCase: 'litige', EBPMyPaymentDue: 'litige',
  BuyerCancelRequested: 'annulation',
  ItemUnsold: 'fin', ItemSuspended: 'fin',
  FeedbackReceived: 'avis',
});
export const ANCIENS = Object.freeze({ OrderInquiryOpened: 'litige', OrderInquiryEscalatedToCase: 'litige', OrderInquiryClosed: 'litige' });
// 2 : la liste corrigée du 1er janv. 2027 (posée une fois sur les comptes déjà allumés).
export const PLUS_VERSION = 2;
// Le groupe refusé par eBay : les événements demandés UN PAR UN (un nom retiré ne coupe plus les autres). Les premiers
// tous refusés ⇒ ce n'est pas un nom, c'est eBay : on s'arrête, l'heure d'après réessaie.
export const SEULS_REFUSES_MAX = 4;
// L'étape d'un retour ou d'un litige, en un mot (pour le texte et la clé : chaque étape sonne une fois).
export const ETAPES = Object.freeze({
  ReturnCreated: 'ouvert', ReturnShipped: 'renvoye', ReturnDelivered: 'arrive', ReturnEscalated: 'ebay', ReturnClosed: 'clos',
  ReturnWaitingForSellerInfo: 'attend', ReturnSellerInfoOverdue: 'retard', ReturnRefundOverdue: 'remboursement',
  OrderInquiryOpened: 'ouvert', OrderInquiryEscalatedToCase: 'ebay', OrderInquiryClosed: 'clos',
  EBPMyResponseDue: 'attend', EBPEscalatedCase: 'ebay', EBPClosedCase: 'clos', EBPMyPaymentDue: 'payer',
  OrderInquiryReminderForEscalation: 'rappel', BuyerCancelRequested: 'demandee',
  ItemUnsold: 'invendue', ItemSuspended: 'suspendue',
});
const sorteDe = (ev) => (Object.prototype.hasOwnProperty.call(EVENEMENTS, ev) ? EVENEMENTS[ev] : Object.prototype.hasOwnProperty.call(EVENEMENTS_PLUS, ev) ? EVENEMENTS_PLUS[ev] : Object.prototype.hasOwnProperty.call(ANCIENS, ev) ? ANCIENS[ev] : null);
const CLE_COMPTE = /^[0-9a-f]{16}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

// ── LIRE LE XML (sans dépendance : quelques balises connues, préfixes d'espace de noms tolérés) ──────────
const dexml = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;|&gt;|&quot;|&apos;|&#39;|&amp;/g, (m) => ({ '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&amp;': '&' })[m]);
const re = (t) => new RegExp(`<(?:[A-Za-z0-9_]+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[A-Za-z0-9_]+:)?${t}>`);
export const balise = (xml, t) => { const m = re(t).exec(String(xml || '')); return m ? dexml(m[1]).trim() : ''; };
const bloc = (xml, t) => { const m = re(t).exec(String(xml || '')); return m ? m[1] : ''; };
const attribut = (xml, t, a) => { const m = new RegExp(`<(?:[A-Za-z0-9_]+:)?${t}\\b[^>]*\\b${a}="([^"]*)"`).exec(String(xml || '')); return m ? m[1] : ''; };
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const euros = (xml, t) => { const v = Number(balise(xml, t)); return attribut(xml, t, 'currencyID') === 'EUR' && Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null; };
// Le CORPS SOAP : de la première balise <…:Body> à la DERNIÈRE </…:Body> — une question d'acheteur porte elle aussi
// une balise <Body> (son texte) : la première fermeture rencontrée n'est pas celle de l'enveloppe.
export function corpsSoap(xml) {
  const s = String(xml || '');
  const o = /<(?:[A-Za-z0-9_]+:)?Body(?:\s[^>]*)?>/.exec(s);
  if (!o) return '';
  const fin = s.lastIndexOf('Body>');
  const debutFin = fin < 0 ? -1 : s.lastIndexOf('</', fin);
  return debutFin > o.index ? s.slice(o.index + o[0].length, debutFin) : '';
}
const dateMs = (s) => { const t = Date.parse(String(s || '')); return Number.isFinite(t) ? t : null; };

// ── 1. LA SIGNATURE ─────────────────────────────────────────────────────────
export function signatureAttendue({ timestamp, devId, appId, certId }) {
  return crypto.createHash('md5').update(String(timestamp) + String(devId) + String(appId) + String(certId), 'utf8').digest('base64');
}
export const clesApplication = (env = process.env) => {
  const devId = String(env.EBAY_DEV_ID || '').trim(), appId = String(env.EBAY_APP_ID || '').trim(), certId = String(env.EBAY_CERT_ID || '').trim();
  return devId && appId && certId ? { devId, appId, certId } : null;
};
// ⚠️ (29 déc., revue sécurité v18) LA SIGNATURE NE COUVRE PAS LE CORPS : elle ne dépend que de l'horodatage. Une signature
// vue une fois pourrait porter un AUTRE corps (commande, offre, question inventées) pendant la fenêtre. Chaque signature
// retenue (en mémoire de l'instance, le temps de deux fenêtres) est liée à l'empreinte du corps qu'elle a portée : le MÊME
// corps (eBay renvoie après un 503) passe, un autre corps sous la même signature est refusé (`rejeu`).
const _signaturesVues = new Map();   // signature → { corps: empreinte, jusqua }
export function oublierSignaturesVues() { _signaturesVues.clear(); }
export function signatureDejaPortee(xml, maintenant = Date.now()) {
  const sig = balise(bloc(xml, 'Header') || xml, 'NotificationSignature');
  if (!sig) return false;
  for (const [k, v] of _signaturesVues) if (v.jusqua < maintenant) _signaturesVues.delete(k);
  const e = crypto.createHash('sha256').update(corpsSoap(xml) || '').digest('hex');
  const vu = _signaturesVues.get(sig);
  if (vu && vu.corps !== e) return true;
  if (!vu) { if (_signaturesVues.size > 5000) _signaturesVues.delete(_signaturesVues.keys().next().value); _signaturesVues.set(sig, { corps: e, jusqua: maintenant + 2 * FENETRE_MS }); }
  return false;
}
// `{ok:true}` · `{ok:false, raison}` (raison : 'absente' · 'horodatage' · 'perimee' · 'fausse').
export function verifierSignature(xml, cles, maintenant = Date.now()) {
  const sig = balise(bloc(xml, 'Header') || xml, 'NotificationSignature');
  if (!sig || !/^[A-Za-z0-9+/=]{16,64}$/.test(sig)) return { ok: false, raison: 'absente' };
  const corps = corpsSoap(xml);
  const ts = balise(corps, 'Timestamp');
  const t = dateMs(ts);
  if (!ts || t == null) return { ok: false, raison: 'horodatage' };
  if (Math.abs(maintenant - t) > FENETRE_MS) return { ok: false, raison: 'perimee' };
  const attendue = Buffer.from(signatureAttendue({ timestamp: ts, ...cles }), 'utf8');
  const recue = Buffer.from(sig, 'utf8');
  if (attendue.length !== recue.length || !crypto.timingSafeEqual(attendue, recue)) return { ok: false, raison: 'fausse' };
  return { ok: true };
}

// ── 2. CE QUE DIT LA NOTIFICATION (pur) ─────────────────────────────────────
// `{ evenement, sorte, destinataire:{pseudo, eias}, objet:{…} }` · `{ evenement, sorte:null }` (pas un des nôtres)
// · null (illisible).
export function lireNotification(xml) {
  const corps = corpsSoap(xml);
  if (!corps) return null;
  const evenement = balise(corps, 'NotificationEventName');
  let sorte = sorteDe(evenement);
  if (!sorte) return { evenement: txt(evenement, 60), sorte: null };
  // (23 déc.) La contre-offre d'un acheteur arrive par BestOffer, avec BestOfferCodeType « BuyerCounterOffer ».
  if (sorte === 'offre' && balise(bloc(corps, 'BestOffer'), 'BestOfferCodeType') === 'BuyerCounterOffer') sorte = 'contreoffre';
  // L'EIASToken du DESTINATAIRE : celui d'en-tête, AVANT tout bloc d'article (celui de l'acheteur ou du vendeur
  // d'un article est dans <Item>, <Buyer>, <Transaction>…, jamais pris).
  const tete = corps.split(/<(?:[A-Za-z0-9_]+:)?(?:Item|TransactionArray|BestOfferArray|MemberMessage|Transaction|Buyer|Seller)\b/)[0];
  const destinataire = { pseudo: txt(balise(corps, 'RecipientUserID'), 64), eias: txt(balise(tete, 'EIASToken'), 200) };
  const item = bloc(corps, 'Item');
  const itemId = /^\d{1,19}$/.test(balise(item, 'ItemID')) ? balise(item, 'ItemID') : '';
  const titre = txt(balise(item, 'Title'), 120);
  let objet = null;
  if (sorte === 'vente') {
    const tr = bloc(corps, 'Transaction');
    const txId = balise(tr, 'TransactionID');
    const orderId = balise(bloc(tr, 'ContainingOrder'), 'OrderID') || balise(tr, 'ExtendedOrderID') || (itemId && /^\d{1,19}$/.test(txId) ? `${itemId}-${txId}` : '');
    if (!ID.test(orderId)) return { evenement, sorte, destinataire, objet: null };
    objet = { id: orderId, itemId, titre, eur: euros(tr, 'TransactionPrice'), t: dateMs(balise(tr, 'CreatedDate')) };
  } else if (sorte === 'offre' || sorte === 'contreoffre') {
    const bo = bloc(corps, 'BestOffer');
    const id = balise(bo, 'BestOfferID');
    if (!ID.test(id)) return { evenement, sorte, destinataire, objet: null };
    objet = { id, itemId, titre, eur: euros(bo, 'Price'), expire: dateMs(balise(bo, 'ExpirationTime')), statut: txt(balise(bo, 'Status'), 20) };
  } else if (sorte === 'message' && evenement === 'MyMessagesM2MMessage') {
    // (23 déc.) GetMyMessagesResponse : <Messages><Message> MessageID, ItemID, Subject, Text (HTML), ReceiveDate.
    const m = bloc(corps, 'Message');
    const id = balise(m, 'MessageID');
    if (!ID.test(id)) return { evenement, sorte, destinataire, objet: null };
    const iid = balise(m, 'ItemID');
    objet = { id, itemId: /^\d{1,19}$/.test(iid) ? iid : itemId, titre: txt(balise(m, 'ItemTitle'), 120) || titre || txt(balise(m, 'Subject'), 120),
      extrait: txt(String(balise(m, 'Text') || '').replace(/<[^>]*>/g, ' '), 200), t: dateMs(balise(m, 'ReceiveDate')), m2m: true };
  } else if (sorte === 'retour' || sorte === 'litige') {
    // (23 déc.) L'identité : le n° de retour / de demande / de litige d'eBay, sinon la commande. Chaque ÉTAPE sonne une fois :
    // l'ouverture d'un retour garde la clé de la veille (`r:{n°}`), les autres étapes `{n°}-{étape}`.
    const base = sorte === 'retour'
      ? (balise(corps, 'ReturnId') || balise(corps, 'ReturnID') || balise(corps, 'returnId'))
      : (balise(corps, 'InquiryId') || balise(corps, 'CaseId') || balise(corps, 'caseId') || balise(corps, 'inquiryId') || balise(corps, 'DisputeID'));
    const cmd = balise(corps, 'OrderId') || balise(corps, 'OrderID') || balise(corps, 'orderId');
    const n0 = ID.test(base) ? base : (ID.test(cmd) ? 'c' + cmd : '');
    const etape = ETAPES[evenement] || 'autre';
    if (!n0) return { evenement, sorte, destinataire, objet: null };
    const id = sorte === 'retour' && etape === 'ouvert' && ID.test(base) ? base : `${n0}-${etape}`.slice(0, 64);
    if (!ID.test(id)) return { evenement, sorte, destinataire, objet: null };
    objet = { id, itemId, titre, etape };
  } else if (sorte === 'annulation') {
    // (1er janv. 2027) La demande d'annulation de l'acheteur : SA commande d'abord (la même clé que la veille de l'heure),
    // sinon le n° de la demande. Forme non décrite par eBay pour cet événement : sans n° lisible, rien (la veille la lit).
    const cmd = [balise(corps, 'LegacyOrderId'), balise(corps, 'legacyOrderId'), balise(corps, 'OrderId'), balise(corps, 'OrderID'), balise(corps, 'orderId')].find((x) => ID.test(x)) || '';
    const dem = [balise(corps, 'CancelId'), balise(corps, 'CancelID'), balise(corps, 'cancelId')].find((x) => ID.test(x)) || '';
    if (!cmd && !dem) return { evenement, sorte, destinataire, objet: null };
    objet = { id: cmd || dem, itemId, titre, etape: 'demandee' };
  } else if (sorte === 'fin') {
    // (23 déc.) GetItemResponse : l'annonce elle-même. Sans n° d'annonce, rien.
    if (!itemId) return { evenement, sorte, destinataire, objet: null };
    objet = { id: `${itemId}-${ETAPES[evenement] || 'fin'}`, itemId, titre, etape: ETAPES[evenement] || 'fin', sku: txt(balise(item, 'SKU'), 60) };
  } else if (sorte === 'avis') {
    // (23 déc.) GetFeedbackResponse : <FeedbackDetail> FeedbackID, CommentType (Positive · Neutral · Negative), ItemID, ItemTitle.
    // Jamais le pseudo de l'acheteur (CommentingUser) ni son texte dans la notification.
    const f = bloc(corps, 'FeedbackDetail');
    const id = balise(f, 'FeedbackID');
    if (!ID.test(id)) return { evenement, sorte, destinataire, objet: null };
    const ct = balise(f, 'CommentType');
    const iid = balise(f, 'ItemID');
    objet = { id, itemId: /^\d{1,19}$/.test(iid) ? iid : itemId, titre: txt(balise(f, 'ItemTitle'), 120) || titre,
      note: ct === 'Positive' ? 'positif' : ct === 'Neutral' ? 'neutre' : ct === 'Negative' ? 'negatif' : 'pas-su' };
  } else {
    const q = bloc(corps, 'Question');
    const id = balise(q, 'MessageID');
    if (!ID.test(id)) return { evenement, sorte, destinataire, objet: null };
    const itemM = bloc(bloc(corps, 'MemberMessageExchange'), 'Item') || item;
    objet = { id, itemId: /^\d{1,19}$/.test(balise(itemM, 'ItemID')) ? balise(itemM, 'ItemID') : itemId, titre: txt(balise(itemM, 'Title'), 120) || titre,
      extrait: txt(balise(q, 'Body'), 200), t: dateMs(balise(bloc(corps, 'MemberMessageExchange'), 'CreationDate')) };
  }
  return { evenement, sorte, destinataire, objet };
}
// La clé d'un objet (dans `ebay_direct.vus`) — la même lettre que la veille (`o:`, `m:`) ; `v:` pour une vente.
export const LETTRES = Object.freeze({ vente: 'v', offre: 'o', contreoffre: 'o', message: 'm', retour: 'r', litige: 'l', fin: 'f', avis: 'a', annulation: 'c' });
export const cleObjet = (sorte, id) => LETTRES[sorte] + ':' + id;
// Les sortes que la veille de chaque heure lit aussi (même clé : l'heure d'après se tait).
export const SORTES_VEILLE = new Set(['offre', 'contreoffre', 'message', 'retour', 'annulation']);
// (23 déc.) Un message d'acheteur peut venir deux fois (la question, puis le message de la messagerie) : si un message
// de la MÊME annonce a été reçu il y a moins de 2 minutes, le second se range sans sonner.
export const DOUBLE_MESSAGE_MS = 120 * 1000;

// ── 3. LA TABLE DE ROUTAGE (pure) ───────────────────────────────────────────
export const pseudoCle = (p) => 'u:' + String(p || '').trim().toLowerCase();
// Qui reçoit ? `{owner, cle}` ou null. L'EIASToken d'abord ; le pseudo seulement si eBay n'en donne pas.
export function routeDe(routes, destinataire, cleCompteDe) {
  const r = routes && typeof routes === 'object' ? routes : {};
  const ok = (x) => (x && typeof x === 'object' && /^[0-9a-f-]{36}$/i.test(String(x.owner || '')) && x.owner !== NEUTRE && CLE_COMPTE.test(String(x.cle || '')) ? { owner: String(x.owner), cle: String(x.cle) } : null);
  if (destinataire && destinataire.eias) return ok(r['k:' + cleCompteDe(destinataire.eias)]);
  if (destinataire && destinataire.pseudo) return ok(r[pseudoCle(destinataire.pseudo)]);
  return null;
}
// La table après l'abonnement (ou le désabonnement) d'UN compte. Une entrée d'un autre vendeur pour CE compte eBay
// est remplacée (le même compte eBay relié ailleurs : c'est le dernier qui l'a activé qui reçoit).
export function routesApres(routes, { owner, cle, pseudo, actif, maintenant = Date.now() }) {
  const out = {};
  for (const [k, v] of Object.entries(routes && typeof routes === 'object' ? routes : {})) {
    if (!v || typeof v !== 'object') continue;
    if (v.cle === cle) continue;                                   // l'ancienne entrée de CE compte (clé et pseudo)
    out[k] = v;
  }
  if (actif) {
    const e = { owner, cle, pseudo: txt(pseudo, 64), at: maintenant };
    out['k:' + cle] = e;
    if (e.pseudo) out[pseudoCle(e.pseudo)] = e;
  }
  return out;
}

// ── 4. LE MÉMO DU VENDEUR (pur) ─────────────────────────────────────────────
// `{ doublon:true }` (déjà vue : rien à écrire) · `{ doublon:false, apres }`.
export function memoApres(d, { cle, sorte, ref, objet, maintenant = Date.now() }) {
  const base = d && typeof d === 'object' ? d : {};
  const vus = { ...(base.vus && typeof base.vus === 'object' ? base.vus : {}) };
  const k = ref + '|' + cleObjet(sorte, objet.id);
  if (vus[k]) return { doublon: true };
  vus[k] = maintenant;
  const muet = sorte === 'message' && !!objet.itemId && (Array.isArray(base.derniers) ? base.derniers : []).some((e) => e && e.sorte === 'message' && e.ref === ref && String(e.itemId || '') === String(objet.itemId) && maintenant - Number(e.at) >= 0 && maintenant - Number(e.at) < DOUBLE_MESSAGE_MS);
  const cles = Object.keys(vus);
  if (cles.length > VUS_MAX) { cles.sort((a, b) => vus[a] - vus[b]); for (const x of cles.slice(0, cles.length - VUS_MAX)) delete vus[x]; }
  const ev = { sorte, ref, id: objet.id, itemId: objet.itemId || '', titre: objet.titre || '', eur: objet.eur != null ? objet.eur : null, at: maintenant,
    ...(objet.etape ? { etape: String(objet.etape).slice(0, 20) } : {}), ...(objet.note ? { note: String(objet.note).slice(0, 10) } : {}),
    // (9 déc., ebay-instantane) ce que la vente a fait partir ailleurs (nombres seulement) : l'écran « eBay en direct » le dit.
    ...(objet.retrait && typeof objet.retrait === 'object' ? { retrait: { masquer: Number(objet.retrait.masquer) || 0, retirer: Number(objet.retrait.retirer) || 0, rien: String(objet.retrait.rien || '').slice(0, 30) } } : {}) };
  const derniers = [ev, ...(Array.isArray(base.derniers) ? base.derniers : [])].slice(0, DERNIERS_MAX);
  const { rev: _rev, ...reste } = base;
  return { doublon: false, muet, apres: { ...reste, vus, derniers, recuLe: maintenant } };
}

// (9 déc., ebay-instantane) Les ventes « à relire » : 48 h au plus (au-delà, l'app a relu eBay et republié sa liste).
export const ATTENTE_MS = 48 * 3600 * 1000;
export function attentesFraiches(a, maintenant = Date.now()) {
  const out = {};
  for (const [k, v] of Object.entries(a && typeof a === 'object' ? a : {})) if (v && typeof v === 'object' && maintenant - Number(v.at) < ATTENTE_MS) out[k] = v;
  return out;
}
// La vente relue et traitée : elle sort de la file ; ce qu'elle a fait partir est noté sur SON événement (nombres seulement).
export function attenteFaite(d, { k, ref, id, retrait }) {
  const base = d && typeof d === 'object' ? d : {};
  const aRelire = { ...(base.aRelire && typeof base.aRelire === 'object' ? base.aRelire : {}) };
  const avait = Object.prototype.hasOwnProperty.call(aRelire, k);
  delete aRelire[k];
  let change = avait;
  const derniers = (Array.isArray(base.derniers) ? base.derniers : []).map((e) => {
    if (!e || e.sorte !== 'vente' || e.ref !== ref || String(e.id) !== String(id) || e.retrait) return e;
    change = true;
    return { ...e, retrait: { masquer: Number(retrait && retrait.masquer) || 0, retirer: Number(retrait && retrait.retirer) || 0, rien: String((retrait && retrait.rien) || '').slice(0, 30) } };
  });
  if (!change) return undefined;
  const { rev: _r, ...reste } = base;
  return { ...reste, aRelire, derniers };
}

// ── 5. LA FABRIQUE : traiter UNE livraison (dépendances injectées : le banc sert une fausse base) ─────────
//   lireDonnee(id, owner)          → undefined (pas su) · null (absente) · data
//   modifierDonnee(id, owner, fn)  → true · false · null
//   lireComptes(owner)             → undefined · {comptes}
//   comptesActifs(reg), cleCompteDe(eias)
//   avecVendeur(owner, fn)         → exécute fn « au nom » du vendeur (push, push_dedup)
//   reserverTag(tag)               → true (réservé maintenant) · autre (déjà pris, ou pas su)
//   pousser(notif)                 → la notification (sendPushToAll)
//   notifObjet(sorte, objet, pseudoCompte) → la notification à envoyer
//   venteDirect                    → (9 déc., ebay-instantane, api/_lib/ebay-vente-direct.js) une VENTE : la commande RELUE
//                                    chez eBay, puis la paire retirée des autres sites par identité ; « pas su » ⇒ 503
export function creerTempsReel({ cles = () => clesApplication(), lireDonnee, modifierDonnee, lireComptes, comptesActifs, cleCompteDe,
  avecVendeur = (o, fn) => fn(), reserverTag = async () => true, pousser = async () => {}, notifObjet = () => null, maintenant = () => Date.now(), venteDirect = null }) {
  const rep = (status, body) => ({ status, body });
  async function traiter(xml) {
    const k = cles();
    if (!k) return rep(503, { ok: false, reason: 'cles', error: 'Clés eBay absentes sur le serveur — rien n\'a été rangé, eBay renverra.' });
    const s = typeof xml === 'string' ? xml : '';
    if (!s || s.length > 512 * 1024) return rep(412, { ok: false, reason: 'signature', error: 'Notification sans signature — refusée.' });
    const now = maintenant();
    const v = verifierSignature(s, k, now);
    if (!v.ok) return rep(412, { ok: false, reason: 'signature', detail: v.raison, error: 'Signature eBay absente, fausse ou périmée — rien n\'a été fait.' });
    if (signatureDejaPortee(s, now)) return rep(412, { ok: false, reason: 'signature', detail: 'rejeu', error: 'Cette signature eBay a déjà porté une autre notification — rien n\'a été fait.' });
    const n = lireNotification(s);
    if (!n) return rep(400, { ok: false, error: 'Notification illisible.' });
    if (!n.sorte) return rep(200, { ok: true, ignore: 'evenement' });
    if (!n.objet) return rep(200, { ok: true, ignore: 'sans-identite' });
    // À QUI : la table de routage du serveur, puis le registre du vendeur.
    const tab = await lireDonnee(LIGNE_ROUTES, NEUTRE);
    if (tab === undefined) return rep(503, { ok: false, reason: 'base', error: 'La base n\'a pas répondu — eBay renverra.' });
    const route = routeDe(tab && tab.routes, n.destinataire, cleCompteDe);
    if (!route) return rep(200, { ok: true, ignore: 'inconnu' });
    const reg = await lireComptes(route.owner);
    if (reg === undefined) return rep(503, { ok: false, reason: 'base', error: 'La base n\'a pas répondu — eBay renverra.' });
    const compte = comptesActifs(reg).find((c) => c && c.cle === route.cle && !c.implicite);
    if (!compte) return rep(200, { ok: true, ignore: 'compte-parti' });
    const ref = compte.principal ? 'principal' : compte.cle;
    // (9 déc., ebay-instantane) UNE VENTE : jamais le corps seul pour AGIR. Le mémo et la notification au téléphone partent
    // comme avant (la signature prouve qu'eBay l'a dite) ; la vente est aussi posée « à relire » (`aRelire`). Puis la
    // commande est RELUE chez eBay et la paire part des autres sites par identité (api/_lib/ebay-vente-direct.js). Une
    // relecture ou une écriture ratée ⇒ 503 : eBay renvoie, le mémo dit « déjà vue » (aucune seconde notification) mais
    // « à relire » (la relecture est rejouée, la ligne `ebay_tokens_vendu_direct` est indexée par commande : jamais deux fois).
    const kVente = n.sorte === 'vente' && venteDirect ? ref + '|' + cleObjet('vente', n.objet.id) : '';
    // L'ÉCRITURE : 200 seulement si elle a abouti.
    let choix = null, enAttente = false;
    const w = await modifierDonnee(LIGNE_DIRECT, route.owner, (d) => {
      choix = memoApres(d, { cle: compte.cle, sorte: n.sorte, ref, objet: n.objet, maintenant: now });
      if (choix.doublon) { enAttente = !!(kVente && d && d.aRelire && d.aRelire[kVente]); return undefined; }
      enAttente = false;
      return kVente ? { ...choix.apres, aRelire: attentesFraiches({ ...(choix.apres.aRelire || {}), [kVente]: { o: n.objet.id, i: n.objet.itemId || '', at: now } }, now) } : choix.apres;
    });
    if (w !== true || !choix) return rep(503, { ok: false, reason: 'ecriture', error: 'Je n\'ai pas pu ranger la notification — eBay la renverra.' });
    if (choix.doublon && !enAttente) return rep(200, { ok: true, doublon: true });
    let sonne = false;
    if (!choix.doublon) {
      // La veille de l'heure d'après se tait sur cette offre / cette question (best effort : sa clé de notification
      // du jour la tait aussi).
      if (SORTES_VEILLE.has(n.sorte)) {
        const kv = cleObjet(n.sorte, n.objet.id);
        try { await modifierDonnee('ebay_veille' + (compte.suffixe || ''), route.owner, (d) => { const m = d && typeof d === 'object' ? d : {}; const vus = { ...(m.vus || {}) }; if (vus[kv]) return undefined; vus[kv] = now; const { rev: _r, ...r } = m; return { ...r, vus }; }); } catch (_) {}
      }
      try {
        await avecVendeur(route.owner, async () => {
          if (n.sorte === 'vente' && (await reserverTag(`vendu-ebay-${n.objet.id}`)) !== true) return;
          if (choix.muet) return;
          const notif = notifObjet(n.sorte, n.objet, String(compte.pseudo || '').slice(0, 24));
          if (notif) { await pousser(notif); sonne = true; }
        });
      } catch (_) {}
    }
    if (!kVente) return rep(200, { ok: true, sorte: n.sorte, sonne });
    let rv;
    try { rv = await venteDirect.traiter({ owner: route.owner, compte, orderId: n.objet.id, itemId: n.objet.itemId }); } catch (_) { rv = { ok: false, rejouer: true, raison: 'panne' }; }
    if (!rv || rv.rejouer || rv.ok !== true) return rep(503, { ok: false, reason: 'relecture', detail: String((rv && rv.raison) || 'panne').slice(0, 30), sonne, error: 'Vente pas encore relue chez eBay — eBay renverra.' });
    const retrait = { masquer: rv.masquer || 0, retirer: rv.retirer || 0, rien: String(rv.rien || '').slice(0, 30) };
    const w2 = await modifierDonnee(LIGNE_DIRECT, route.owner, (d) => attenteFaite(d, { k: kVente, ref, id: n.objet.id, retrait }));
    if (w2 !== true) return rep(503, { ok: false, reason: 'ecriture', sonne, error: 'Retrait rangé, mais pas noté — eBay renverra (rien ne partira deux fois).' });
    return rep(200, { ok: true, sorte: n.sorte, sonne, retrait });
  }
  return { traiter };
}

// ── 6. S'ABONNER / SE DÉSABONNER (SON clic, Réglages → eBay) ────────────────
// ApplicationDeliveryPreferences est celle de l'APPLICATION (une adresse pour tous les vendeurs) : posée à
// l'activation seulement, jamais « Disable » (ce serait couper tous les vendeurs). Le désabonnement n'éteint que
// les événements de CE compte eBay (UserDeliveryPreferenceArray).
export function xmlPreferences({ url, actif }) {
  const ev = Object.keys(EVENEMENTS).map((e) => `<NotificationEnable><EventType>${e}</EventType><EventEnable>${actif ? 'Enable' : 'Disable'}</EventEnable></NotificationEnable>`).join('');
  const app = actif ? `<ApplicationDeliveryPreferences><ApplicationEnable>Enable</ApplicationEnable><ApplicationURL>${String(url).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</ApplicationURL><DeviceType>Platform</DeviceType><PayloadVersion>1149</PayloadVersion></ApplicationDeliveryPreferences>` : '';
  return app + `<UserDeliveryPreferenceArray>${ev}</UserDeliveryPreferenceArray>`;
}
// GetNotificationPreferences (PreferenceLevel=User) ⇒ { EventType: 'Enable'|'Disable' }.
export function preferencesLues(xml) {
  const out = {};
  const r = /<(?:[A-Za-z0-9_]+:)?NotificationEnable>([\s\S]*?)<\/(?:[A-Za-z0-9_]+:)?NotificationEnable>/g; let m;
  while ((m = r.exec(String(xml || '')))) { const e = balise(m[1], 'EventType'); const v = balise(m[1], 'EventEnable'); if (e) out[e] = v; }
  return out;
}
export const tousActifs = (p) => Object.keys(EVENEMENTS).every((e) => p[e] === 'Enable');
// (23 déc.) Le SECOND appel : les événements en plus, pour CE compte seulement (jamais ApplicationDeliveryPreferences).
export function xmlPreferencesPlus({ actif, seulement = null }) {
  return '<UserDeliveryPreferenceArray>' + (seulement || Object.keys(EVENEMENTS_PLUS)).map((e) => `<NotificationEnable><EventType>${e}</EventType><EventEnable>${actif ? 'Enable' : 'Disable'}</EventEnable></NotificationEnable>`).join('') + '</UserDeliveryPreferenceArray>';
}
// `refus` : les noms qu'eBay n'accepte pas pour ce compte (notés par `poserPlus`) — ils ne rendent pas les autres « éteints ».
export const plusActifs = (p, refus = []) => Object.keys(EVENEMENTS_PLUS).every((e) => p[e] === 'Enable' || refus.includes(e));
// Faut-il poser les événements en plus ? (pur) — seulement sur un compte ALLUMÉ (par lui ou par VRM), jamais rallumer
// un compte qu'il a éteint ; un essai raté se retente l'heure d'après.
export function plusAPoser(d, ref) {
  const ab = d && typeof d === 'object' && d.abonnements && typeof d.abonnements === 'object' ? d.abonnements[ref] : null;
  return !!(ab && ab.actif === true && !(Number(ab.plus) >= PLUS_VERSION));
}
export const aucunActif = (p) => Object.keys(EVENEMENTS).every((e) => p[e] !== 'Enable');


// ── 7. (18 déc., lot ebay-direct-defaut) ALLUMÉ PAR DÉFAUT — décision de Julien : « Active les notifications eBay en
// temps réel », pour CHAQUE compte eBay relié, sans que personne ait à toucher quoi que ce soit :
//   · à la CONNEXION d'un compte eBay (retour du consentement), le serveur l'allume avec le jeton de CE compte ;
//   · les comptes déjà reliés : la veille de chaque heure l'allume UNE fois par compte, tant que le vendeur n'a
//     jamais choisi ;
//   · SON choix est noté (`abonnements[ref].choix` : 'vendeur' sur SON toucher ; tout abonnement noté sans `choix`
//     vient de son clic d'avant le 18 déc.) : un « éteint » posé par lui n'est JAMAIS rallumé ;
//   · un échec ne change rien (route remise si eBay refuse) et se NOTE (`essais[ref]` : l'écran le dit) ; l'heure
//     d'après réessaie. Rien d'autre que des NOTIFICATIONS : aucune acceptation, aucune réponse, aucune étiquette.
export const CHOIX_AUTO = 'auto';
export function choixDe(ab) {
  if (!ab || typeof ab !== 'object') return null;
  return ab.choix === CHOIX_AUTO ? CHOIX_AUTO : 'vendeur';
}
// Faut-il que le serveur l'allume ? (pur) — `connexion` : le retour du consentement (le compte vient d'être relié).
export function aAllumer(d, ref, { connexion = false } = {}) {
  const abs = d && typeof d === 'object' && d.abonnements && typeof d.abonnements === 'object' ? d.abonnements : {};
  const ab = ref ? abs[ref] : null;
  const c = choixDe(ab);
  if (c === 'vendeur') return { oui: false, raison: 'choisi' };
  if (c === CHOIX_AUTO && ab.actif === true && !connexion) return { oui: false, raison: 'deja' };
  return { oui: true, raison: null };
}
// Les entrées de la table de routage qui désignent CE compte eBay (pour les remettre si eBay refuse).
const entreesDe = (routes, cle) => Object.fromEntries(Object.entries(routes && typeof routes === 'object' ? routes : {}).filter(([, v]) => v && typeof v === 'object' && v.cle === cle));

//   jeton(ctx) → {ok, token}
//   tradingCall(token, appel, inner) → {ok, status, ack, err, xml}
//   identiteEbay(token) → {cle, pseudo} | null
//   lireComptes(owner), comptesActifs(reg) → le registre : le compte doit y être, actif, sous CETTE clé (sinon la
//   livraison ne le retrouverait pas)
export function creerAbonnementDirect({ jeton, tradingCall, identiteEbay, lireDonnee, modifierDonnee, lireComptes, comptesActifs, urlDirect, cles = () => clesApplication(), maintenant = () => Date.now() }) {
  const rep = (status, body) => ({ status, body });
  const refDe = (c) => (c && c.principal ? 'principal' : String((c && c.cle) || ''));
  // (23 déc.) Les événements en plus, pour CE compte, par un SECOND appel (un refus d'eBay ne touche pas les quatre
  // d'origine). Noté `abonnements[ref].plus` (version) : posé ⇒ l'heure d'après ne recommence pas ; raté ⇒ elle réessaie.
  async function poserPlus(owner, token, ref, actif) {
    let w = null;
    try { w = await tradingCall(token, 'SetNotificationPreferences', xmlPreferencesPlus({ actif })); } catch (_) { w = null; }
    let ok = !!(w && w.ok);
    // (1er janv. 2027) eBay a RÉPONDU et refusé (pas une panne) : un par un, les refusés notés (`plusRefus`).
    const refus = [];
    if (!ok && w && w.ack) {
      const noms = Object.keys(EVENEMENTS_PLUS); let pris = 0, panne = false;
      for (const e of noms) {
        let u = null; try { u = await tradingCall(token, 'SetNotificationPreferences', xmlPreferencesPlus({ actif, seulement: [e] })); } catch (_) { u = null; }
        if (u && u.ok) pris++; else if (u && u.ack) refus.push(e); else { panne = true; break; }
        if (!pris && refus.length >= SEULS_REFUSES_MAX) break;
      }
      ok = !panne && pris > 0;
    }
    if (actif) {
      const now = maintenant();
      try {
        await modifierDonnee(LIGNE_DIRECT, owner, (d) => {
          const m = d && typeof d === 'object' ? d : {};
          const ab = m.abonnements && typeof m.abonnements === 'object' ? m.abonnements[ref] : null;
          if (!ab || ab.actif !== true) return undefined;
          if (ok && Number(ab.plus) >= PLUS_VERSION) return undefined;
          const { rev: _r, ...r } = m;
          return { ...r, abonnements: { ...m.abonnements, [ref]: { ...ab, plus: ok ? PLUS_VERSION : 0, plusRefus: ok ? refus : [], plusAt: now } } };
        });
      } catch (_) {}
    }
    return ok;
  }
  async function lirePrefs(token) {
    const r = await tradingCall(token, 'GetNotificationPreferences', '<PreferenceLevel>User</PreferenceLevel>');
    return r && r.ok ? preferencesLues(r.xml) : null;
  }
  // LECTURE : l'état chez eBay (relu) et chez VRM (les derniers événements de CE compte).
  async function lire(b, ctx) {
    const d = await lireDonnee(LIGNE_DIRECT, ctx.owner);
    if (d === undefined) return rep(503, { ok: false, reason: 'base', error: 'Je n\'ai pas pu relire VRM.' });
    const ref = refDe(ctx.compte);
    const a = jeton ? await jeton(ctx) : null;
    const prefs = a && a.ok && a.token ? await lirePrefs(a.token) : null;
    const ab = d && d.abonnements && d.abonnements[ref] ? d.abonnements[ref] : null;
    const es = d && d.essais && d.essais[ref] && typeof d.essais[ref] === 'object' ? d.essais[ref] : null;
    return rep(200, { ok: true, pret: !!cles(), actif: prefs ? tousActifs(prefs) : null, partiel: prefs ? (!tousActifs(prefs) && !aucunActif(prefs)) : null,
      plus: prefs ? plusActifs(prefs, Array.isArray(ab && ab.plusRefus) ? ab.plusRefus : []) : null,
      depuis: ab && ab.actif ? Number(ab.at) || null : null, recuLe: Number(d && d.recuLe) || null,
      // (18 déc.) qui a choisi : 'vendeur' (SON toucher) · 'auto' (allumé par VRM) · null (personne : VRM l'allume dans l'heure)
      choix: choixDe(ab), essai: es ? { at: Number(es.at) || null, raison: String(es.raison || '').slice(0, 30) } : null,
      derniers: (Array.isArray(d && d.derniers) ? d.derniers : []).filter((e) => e && e.ref === ref).slice(0, 10).map((e) => ({ sorte: e.sorte, id: String(e.id || ''), titre: e.titre || '', eur: e.eur != null ? e.eur : null, at: e.at, ...(e.etape ? { etape: String(e.etape).slice(0, 20) } : {}), ...(e.note ? { note: String(e.note).slice(0, 10) } : {}), ...(e.retrait && typeof e.retrait === 'object' ? { retrait: { masquer: Number(e.retrait.masquer) || 0, retirer: Number(e.retrait.retirer) || 0, ...(e.retrait.rien ? { rien: String(e.retrait.rien).slice(0, 30) } : {}) } } : {}) })) });
  }
  // Activer ou couper CE compte, avec SON jeton. `choix` : 'vendeur' (SON toucher) ou 'auto' (le serveur, 18 déc.).
  async function appliquer(ctx, actif, choix) {
    const auto = choix === CHOIX_AUTO;
    if (actif && !cles()) return rep(503, { ok: false, reason: 'cles', error: 'EBAY_DEV_ID manque sur le serveur : eBay ne peut pas signer ses notifications pour VRM. Rien n\'a changé.' });
    const a = await jeton(ctx);
    if (!a || !a.ok || !a.token) return rep((a && a.status) || 502, { ok: false, reason: (a && a.reason) || 'jeton', error: (a && a.error) || 'Compte eBay indisponible.' });
    const id = await identiteEbay(a.token);
    if (!id || !CLE_COMPTE.test(String(id.cle || ''))) return rep(503, { ok: false, reason: 'identite', error: 'eBay n\'a pas dit qui est ce compte — rien n\'a changé. Réessaie.' });
    if (ctx.compte && ctx.compte.cle && ctx.compte.cle !== id.cle) return rep(409, { ok: false, reason: 'identite', error: 'Ce jeton n\'est pas celui de ce compte eBay — reconnecte-le. Rien n\'a changé.' });
    if (actif) {
      const reg = await lireComptes(ctx.owner);
      if (reg === undefined) return rep(503, { ok: false, reason: 'base', error: 'Je n\'ai pas pu relire tes comptes eBay — rien n\'a changé.' });
      if (!comptesActifs(reg).some((c) => c && c.cle === id.cle && !c.implicite)) return rep(409, { ok: false, reason: 'registre', error: 'VRM ne connaît pas encore l\'identité de ce compte eBay : rouvre Paramètres → Comptes et sites → eBay, puis réessaie. Rien n\'a changé.' });
    }
    const now = maintenant();
    const ref = ctx.compte && ctx.compte.principal ? 'principal' : id.cle;
    // Activer : la route d'abord (une notification qui arrive tout de suite trouve son vendeur), puis eBay.
    // Couper : eBay d'abord, la route ensuite (eBay refuse ⇒ la route reste, rien n'est perdu).
    let avant = {};
    const ecrireRoute = (on = actif) => modifierDonnee(LIGNE_ROUTES, NEUTRE, (d) => { avant = entreesDe(d && d.routes, id.cle); return { routes: routesApres(d && d.routes, { owner: ctx.owner, cle: id.cle, pseudo: id.pseudo, actif: on, maintenant: now }), maj: now }; });
    // (18 déc.) L'allumage du serveur refusé par eBay : la table remise comme avant (rien n'a changé).
    const remettreRoute = (entrees) => modifierDonnee(LIGNE_ROUTES, NEUTRE, (d) => { const r = {}; for (const [k, v] of Object.entries(d && d.routes && typeof d.routes === 'object' ? d.routes : {})) if (!(v && v.cle === id.cle)) r[k] = v; return { routes: { ...r, ...entrees }, maj: now }; });
    if (actif && (await ecrireRoute()) !== true) return rep(503, { ok: false, reason: 'base', error: 'Je n\'ai pas pu le noter dans VRM — rien n\'a été demandé à eBay.' });
    const routesAvant = avant;
    const w = await tradingCall(a.token, 'SetNotificationPreferences', xmlPreferences({ url: urlDirect(), actif }));
    if (!w || !w.ack) return rep(504, { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement. Rouvre cette page pour voir l\'état.' });
    if (!w.ok) {
      if (auto && actif) { try { await remettreRoute(routesAvant); } catch (_) {} }
      return rep(422, { ok: false, reason: 'refus', error: String(w.err || 'eBay a refusé.').slice(0, 300) });
    }
    const prefs = await lirePrefs(a.token);
    const vu = prefs ? (actif ? tousActifs(prefs) : aucunActif(prefs)) : null;
    if (!actif && vu === true && (await ecrireRoute()) !== true) return rep(503, { ok: false, reason: 'base', error: 'eBay a coupé, mais VRM n\'a pas pu le noter. Réessaie.' });
    if (auto) {
      // Pas relu allumé ⇒ rien noté : l'heure d'après réessaie.
      if (vu === false) return rep(409, { ok: false, reason: 'pas-relu', error: 'eBay a répondu, mais l\'état relu n\'est pas celui demandé.' });
      // SON choix posé PENDANT l'allumage gagne toujours : rien n'est noté, et s'il a éteint, c'est recoupé.
      let sien = null;
      const wa = await modifierDonnee(LIGNE_DIRECT, ctx.owner, (d) => {
        const m = d && typeof d === 'object' ? d : {};
        const ab = m.abonnements && typeof m.abonnements === 'object' ? m.abonnements[ref] : null;
        if (choixDe(ab) === 'vendeur') { sien = ab; return undefined; }
        sien = null;
        const { rev: _r, ...r } = m;
        const essais = { ...(m.essais && typeof m.essais === 'object' ? m.essais : {}) }; delete essais[ref];
        return { ...r, essais, abonnements: { ...(m.abonnements || {}), [ref]: { actif: true, at: now, pseudo: txt(id.pseudo, 64), choix: CHOIX_AUTO } } };
      });
      if (sien) {
        if (sien.actif !== true) {
          try { await tradingCall(a.token, 'SetNotificationPreferences', xmlPreferences({ url: urlDirect(), actif: false })); await ecrireRoute(false); } catch (_) {}
        }
        return rep(409, { ok: false, reason: 'choisi', error: 'Le vendeur a choisi entre-temps : son choix est gardé.' });
      }
      if (wa !== true) return rep(503, { ok: false, reason: 'base', error: 'eBay est prévenu, mais VRM n\'a pas pu le noter.' });
      const plus = await poserPlus(ctx.owner, a.token, ref, true);
      return rep(200, { ok: true, actif: true, relu: vu === true ? true : null, choix: CHOIX_AUTO, plus });
    }
    await modifierDonnee(LIGNE_DIRECT, ctx.owner, (d) => { const m = d && typeof d === 'object' ? d : {}; const { rev: _r, ...r } = m; return { ...r, abonnements: { ...(m.abonnements || {}), [ref]: { actif, at: now, pseudo: txt(id.pseudo, 64), choix: 'vendeur' } } }; });
    // (23 déc.) Les événements en plus suivent SON choix : allumés avec, coupés avec (une coupure ratée ne change rien d'autre).
    const plus = vu === false ? null : await poserPlus(ctx.owner, a.token, ref, actif);
    if (vu === null) return rep(200, { ok: true, actif, relu: null, plus });
    if (!vu) return rep(409, { ok: false, reason: 'pas-relu', error: 'eBay a répondu, mais l\'état relu n\'est pas celui demandé. Réessaie.' });
    return rep(200, { ok: true, actif, relu: true, plus });
  }
  // ÉCRITURE : SON clic (`confirme:true`), activer ou couper. Relu après : « fait » seulement si eBay le montre.
  async function regler(b, ctx) {
    if (b.confirme !== true) return rep(400, { ok: false, reason: 'confirmation', error: 'Confirme d\'abord — rien n\'a changé.' });
    return appliquer(ctx, b.actif === true, 'vendeur');
  }
  // (18 déc.) LE SERVEUR L'ALLUME, si le vendeur n'a jamais choisi (à la connexion, puis la veille de l'heure). Rend
  // `{fait, raison}` (des mots courts, jamais un pseudo) ; un échec est NOTÉ (`essais[ref]`) et réessayé l'heure d'après.
  async function allumerParDefaut(ctx, { connexion = false } = {}) {
    if (!ctx || !ctx.owner || !ctx.compte || ctx.compte.implicite) return { fait: false, raison: 'sans-compte' };
    const ref = refDe(ctx.compte);
    if (!ref) return { fait: false, raison: 'sans-compte' };
    const d = await lireDonnee(LIGNE_DIRECT, ctx.owner);
    if (d === undefined) return { fait: false, raison: 'base', echec: true };
    const q = aAllumer(d, ref, { connexion });
    if (!q.oui) {
      // (23 déc.) Un compte DÉJÀ allumé (par lui ou par VRM) reçoit les événements en plus, une fois.
      if (plusAPoser(d, ref) && cles()) {
        const a = await jeton(ctx);
        if (!a || !a.ok || !a.token) return { fait: false, raison: 'jeton', echec: true };
        const ok = await poserPlus(ctx.owner, a.token, ref, true);
        return ok ? { fait: true, raison: 'plus' } : { fait: false, raison: 'plus-refus', echec: true };
      }
      return { fait: false, raison: q.raison };
    }
    if (!cles()) return { fait: false, raison: 'cles' };
    let r;
    try { r = await appliquer(ctx, true, CHOIX_AUTO); } catch (_) { r = rep(503, { ok: false, reason: 'panne' }); }
    if (r && r.status === 200 && r.body && r.body.ok) return { fait: true, raison: null };
    const raison = String((r && r.body && r.body.reason) || 'panne').slice(0, 30);
    if (raison !== 'choisi') {
      try { await modifierDonnee(LIGNE_DIRECT, ctx.owner, (x) => { const m = x && typeof x === 'object' ? x : {}; if (choixDe(m.abonnements && m.abonnements[ref]) === 'vendeur') return undefined; const { rev: _r, ...rest } = m; return { ...rest, essais: { ...(m.essais && typeof m.essais === 'object' ? m.essais : {}), [ref]: { at: maintenant(), raison } } }; }); } catch (_) {}
    }
    return { fait: false, raison, echec: raison !== 'choisi' };
  }
  return { lire, regler, allumerParDefaut };
}

// (18 déc.) Les comptes d'UN vendeur, l'un après l'autre, dans un budget (la veille de chaque heure). Des NOMBRES.
export async function allumerComptes({ owner, comptes, allumer, budgetMs = 15000 }) {
  const fin = Date.now() + budgetMs;
  const out = { allumes: 0, echecs: 0, choisis: 0, deja: 0 };
  for (const c of comptes || []) {
    if (!c || c.implicite) continue;
    if (Date.now() > fin) break;
    let r;
    try { r = await allumer({ owner, compte: c }); } catch (_) { r = { fait: false, echec: true }; }
    if (r && r.fait) out.allumes++;
    else if (r && r.raison === 'choisi') out.choisis++;
    else if (r && r.raison === 'deja') out.deja++;
    else if (r && r.echec) out.echecs++;
  }
  return out;
}
