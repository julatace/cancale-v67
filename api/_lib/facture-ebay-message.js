// ════════════════════════════════════════════════════════════════════════════
//  LE LIEN DE LA FACTURE PAR MESSAGE eBAY (29 nov., lot factures-acheteur-2)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 nov., « Fait tout ») : sur eBay, envoyer le lien de la facture par la messagerie d'eBay, sur SON toucher.
// Route : `/api/ebay` {action:'facturemessage', compte, id:'email_invoice_ebay<orderId>', orderId, confirme:true}
// (aucune fonction api/ de plus : une action de la route eBay existante).
// L'APPEL — l'API OFFICIELLE d'eBay, Trading `AddMemberMessageAAQToPartner` : un message entre les deux parties
// d'une COMMANDE (« order partners », jusqu'à 90 jours après la commande, corps texte de 2 000 caractères au plus,
// sans HTML, 75 appels par minute et par vendeur — documentation Trading d'eBay). C'est l'appel déjà utilisé par le
// CRM eBay (api/_lib/ebay-crm.js, C2) avec le MÊME jeton OAuth accordé : aucun droit (scope) de plus n'est demandé.
// LE DESTINATAIRE — l'acheteur de CETTE commande (`orderId` → `buyer.username` de la commande RANGÉE sur CE compte),
// jamais un pseudo tapé ni un nom ; l'annonce est celle de la commande (`legacyItemId`).
// LES GARDES — confirmation ; pièce ÉMISE, eBay, de CETTE commande, pas annulée ; UNE fois par pièce (`ebayMsg`
// posé « en cours » AVANT l'appel, comparer-et-échanger — deux touchers, un message) ; un envoi sans réponse
// lisible reste « incertain » et n'est JAMAIS renvoyé seul ; plafond de 50 messages de facture par jour ; lecture
// ratée ⇒ rien n'est envoyé. Aucune étiquette, rien de payant (§2.8).
// LA PREUVE gardée — la réponse de l'API : `Ack`, `Timestamp`, `CorrelationID` (eBay ne rend pas d'identifiant de
// message pour cet appel).
// ⚠️ NON MESURÉ sur ses comptes : eBay peut filtrer un lien dans un message (règles de la messagerie) ; l'Ack dit
//    qu'eBay a accepté le message, pas que l'acheteur l'a lu. L'ouverture du lien (notée) reste la vraie preuve.
// ════════════════════════════════════════════════════════════════════════════
import { lireLigne, modifierSi, creer, condRev, nouveauRev } from './facture-pro.js';
import { creerLien } from './facture-lien.js';
import { messagePiece } from '../../src/facturePro/messageConversation.js';
import { jourParis } from '../../src/facturePro/regle.js';

export const ID_EBAY_JOUR = 'vrm_facture_ebay_jour';
export const PLAFOND_EBAY_JOUR = 50;
export const EBAY_MSG_JOURS = 90;
const EN_COURS_MS = 3 * 60 * 1000;
const RE_ID = /^email_invoice_(?:av)?ebay([0-9A-Za-z-]{3,40})$/;
const xml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const balise = (x, t) => ((new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(String(x || '')) || [])[1] || '').trim().slice(0, 120);
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const jourIso = (t) => { const j = jourParis(t); return `${j.slice(6, 10)}-${j.slice(3, 5)}-${j.slice(0, 2)}`; };
const capture = () => ({ code: 0, corps: null, status(k) { this.code = k; return { json: (j) => { this.corps = j; return this; } }; } });

async function reserverJour(owner, maintenant) {
  const jour = jourIso(maintenant);
  for (let i = 0; i < 6; i++) {
    const d = await lireLigne(ID_EBAY_JOUR, owner);
    if (d === undefined) return 'pas-su';
    const n = d && d.jour === jour && Number.isInteger(d.n) ? d.n : 0;
    if (n >= PLAFOND_EBAY_JOUR) return 'plein';
    const data = { jour, n: n + 1, rev: nouveauRev() };
    const w = d == null ? await creer(ID_EBAY_JOUR, owner, data) : await modifierSi(ID_EBAY_JOUR, owner, condRev(d.rev), data);
    if (w === 'ok') return 'ok';
    if (w === 'ko') return 'pas-su';
  }
  return 'pas-su';
}

// deps : { jeton: async () => ({ ok, token, error, status }), lireCommandes: async (ctx) => orders|undefined,
//          tradingCall(token, appel, inner) → { status, ok, ack, err, xml }, env, maintenant }
export async function envoyerFactureEbay(b, ctx, { jeton, lireCommandes, tradingCall, env = process.env, maintenant = Date.now() } = {}) {
  const owner = ctx && ctx.owner;
  const id = String((b && b.id) || '');
  const m = RE_ID.exec(id);
  if (!b || b.confirme !== true) return echec('Confirme l’envoi du message.', 400, 'confirmation');
  if (!m || String(b.orderId || '') !== m[1]) return echec('Pièce ou commande illisible — rien n’a été envoyé.', 400, 'id');
  const orderId = m[1];
  const d = await lireLigne(id, owner);
  if (d === undefined) return echec("La base n'a pas répondu : rien n'a été envoyé. Réessaie.", 503, 'pas-su');
  if (!d || !d.contenu || !d.emiseLe || !(d.type === 'facture_pro' || d.type === 'avoir_pro')) return echec("La facture n'est pas émise : rien n'a été envoyé.", 409, 'pas-emise');
  if (d.annuleePar && d.type === 'facture_pro') return echec(`Facture annulée par l'avoir ${d.annuleePar} : envoie plutôt l'avoir.`, 409, 'annulee');
  if (d.type === 'facture_pro' && String(d.reference || '') !== orderId) return echec('Cette facture n’est pas celle de cette commande — rien n’a été envoyé.', 409, 'commande');
  const e = d.ebayMsg || null;
  if (e && e.etat === 'envoyee') return echec('Le lien de cette facture est déjà parti par message eBay.', 409, 'deja');
  if (e && e.etat === 'incertaine') return echec('Un envoi précédent est incertain : regarde dans tes messages eBay avant de recommencer.', 409, 'incertain');
  if (e && e.etat === 'en-cours' && maintenant - (Date.parse(e.at || '') || 0) < EN_COURS_MS) return echec('Un envoi est déjà en cours. Attends une minute.', 409, 'en-cours');
  const cfg = await lireLigne('vrm_pro_facture', owner);
  if (cfg === undefined) return echec("La base n'a pas répondu : rien n'a été envoyé. Réessaie.", 503, 'pas-su');
  // L'acheteur de CETTE commande, rangée sur CE compte eBay.
  const orders = await lireCommandes(ctx);
  if (!Array.isArray(orders)) return echec('Je n’ai pas pu relire tes commandes eBay — rien n’a été envoyé.', 503, 'pas-su');
  const ref = ctx.compte && !ctx.compte.principal && ctx.compte.cle ? String(ctx.compte.cle) : 'principal';
  const o = orders.find((x) => x && String(x.orderId) === orderId && (x._compte || 'principal') === ref);
  const item = o && Array.isArray(o.lineItems) && o.lineItems[0] ? String(o.lineItems[0].legacyItemId || '') : '';
  const acheteur = o && o.buyer ? String(o.buyer.username || '') : '';
  if (!o || !acheteur || !/^\d{1,24}$/.test(item)) return echec('Cette commande n’est pas rangée sur ce compte eBay, ou eBay n’a pas donné son acheteur — rien n’a été envoyé.', 409, 'commande');
  const t0 = Date.parse(o.creationDate || '');
  if (Number.isFinite(t0) && maintenant - t0 > EBAY_MSG_JOURS * 86400000) return echec('eBay ne permet plus d’écrire à cet acheteur (plus de 90 jours après la commande) : partage le PDF.', 409, 'trop-vieux');
  // Le lien (le même tant qu'il vit), puis le texte de SA fiche.
  const cap = capture();
  await creerLien(owner, { id, confirme: true }, cap, env, maintenant);
  if (cap.code !== 200 || !cap.corps || !cap.corps.lien) return echec((cap.corps && cap.corps.message) || 'Le lien n’a pas pu être créé — rien n’a été envoyé.', cap.code === 503 ? 503 : 409, 'lien');
  const c = d.contenu;
  const msg = messagePiece(cfg || {}, { numero: d.number || c.numero, lien: cap.corps.lien.url, prenom: (c.acheteur && c.acheteur.nom) || '', centimes: c.totaux && c.totaux.ttc, avoir: d.type === 'avoir_pro', anglais: !!c.anglais });
  if (!msg.texte) return echec(msg.refus ? 'Ton texte de message (Ma facture) contient une variable inconnue : rien n’a été envoyé.' : 'Le message n’a pas pu être rempli — rien n’a été envoyé.', 409, 'texte');
  if (msg.texte.length > 2000) return echec('Ton message dépasse 2 000 caractères (limite d’eBay).', 409, 'texte');
  const r0 = await reserverJour(owner, maintenant);
  if (r0 === 'pas-su') return echec("La base n'a pas répondu : rien n'a été envoyé. Réessaie.", 503, 'pas-su');
  if (r0 === 'plein') return echec(`Plafond atteint : ${PLAFOND_EBAY_JOUR} messages de facture eBay aujourd'hui. Rien n'est parti.`, 429, 'plafond');
  // « En cours » AVANT l'appel (relu : la pièce a pu changer pendant la lecture des commandes).
  const d2 = await lireLigne(id, owner);
  if (d2 === undefined) return echec("La base n'a pas répondu : rien n'a été envoyé. Réessaie.", 503, 'pas-su');
  const e2 = d2 && d2.ebayMsg;
  if (!d2 || (e2 && (e2.etat === 'envoyee' || e2.etat === 'incertaine' || (e2.etat === 'en-cours' && maintenant - (Date.parse(e2.at || '') || 0) < EN_COURS_MS)))) return echec('La facture a changé à l’instant — rouvre-la.', 409, 'course');
  const marque = { ...d2, ebayMsg: { etat: 'en-cours', at: new Date(maintenant).toISOString(), a: acheteur }, rev: nouveauRev() };
  const w = await modifierSi(id, owner, condRev(d2.rev), marque);
  if (w === 'conflit') return echec('La facture a changé à l’instant — rouvre-la.', 409, 'course');
  if (w !== 'ok') return echec("La base n'a pas répondu : rien n'a été envoyé. Réessaie.", 503, 'base');
  const finir = async (ebayMsg, envoyee) => {
    const at = ebayMsg.at;
    const fin = { ...marque, ebayMsg,
      ...(envoyee && !(marque.envoi && marque.envoi.etat === 'envoyee') ? { envoi: { etat: 'envoyee', at, via: 'ebay' } } : {}),
      envois: [...(Array.isArray(marque.envois) ? marque.envois : []), { etat: ebayMsg.etat, at, via: 'ebay', a: '' }].slice(-20), rev: nouveauRev() };
    let k = await modifierSi(id, owner, condRev(marque.rev), fin);
    if (k === 'ko') k = await modifierSi(id, owner, condRev(marque.rev), fin);
    return k === 'ok';
  };
  const j = await jeton();
  if (!j || !j.ok || !j.token) {
    await finir({ etat: 'refusee', at: new Date(maintenant).toISOString(), message: 'Compte eBay indisponible : reconnecte-le.' }, false);
    return echec((j && j.error) || 'Compte eBay indisponible — rien n’a été envoyé.', (j && j.status) || 502, 'jeton');
  }
  const sujet = `${d.type === 'avoir_pro' ? 'Avoir' : 'Facture'} ${d.number || c.numero}`.slice(0, 80);
  const r = await tradingCall(j.token, 'AddMemberMessageAAQToPartner', `<ItemID>${item}</ItemID><MemberMessage><RecipientID>${xml(acheteur)}</RecipientID><Subject>${xml(sujet)}</Subject><Body>${xml(msg.texte)}</Body><QuestionType>General</QuestionType><EmailCopyToSender>true</EmailCopyToSender></MemberMessage>`);
  const at = new Date(maintenant).toISOString();
  if (r && r.ok && /^(Success|Warning)$/.test(String(r.ack || ''))) {
    const ebayMsg = { etat: 'envoyee', at, a: acheteur, item, ack: String(r.ack), horodatage: balise(r.xml, 'Timestamp'), correlation: balise(r.xml, 'CorrelationID') };
    const note = await finir(ebayMsg, true);
    return { status: 200, body: { ok: true, envoye: true, ebayMsg, noteRatee: !note } };
  }
  if (r && r.ack) {
    await finir({ etat: 'refusee', at, message: String(r.err || 'eBay a refusé ce message.').slice(0, 200) }, false);
    return echec(`eBay a refusé ce message${r.err ? ` : ${String(r.err).slice(0, 160)}` : ''}.`, 422, 'refus');
  }
  await finir({ etat: 'incertaine', at, message: 'eBay n’a pas répondu.' }, false);
  return echec('eBay n’a pas répondu — je ne sais pas si le message est parti. Regarde dans tes messages eBay avant de recommencer.', 504, 'incertain');
}
