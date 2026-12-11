// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE PRO — LE BON ACHETEUR, PROUVÉ (6 novembre)
// ════════════════════════════════════════════════════════════════════════════
// Julien (6 nov.) : « je veux avoir à côté le bouton pour envoyer la facture à
// l'acheteur car on a toutes ses infos ; tu dois relier avec l'heure de la vente
// pour être sûr d'envoyer à la bonne personne. »
//
// Module PUR (aucun réseau, aucun DOM) : l'app l'exécute pour dire, sur chaque
// vente, si le bouton existe ; le serveur (api/_lib/facture-pro.js) le RÉEXÉCUTE
// sur ses propres lectures avant d'émettre et avant d'envoyer — la même règle
// des deux côtés (§11), jamais l'acheteur que le navigateur prétend.
//
// ── LA RÈGLE (§5 : jamais par titre, jamais par pseudo, jamais par ressemblance)
// Une facture n'est rattachée à une vente QUE par le n° de transaction :
//   1. la vente Vinted (`orders_sold` d'un compte) porte ce n° — UNE seule ;
//   2. l'e-mail de vente Vinted Pro (`email_sale_*`, pro:true) porte ce n° —
//      un seul acheteur (deux e-mails au même n° et au même acheteur = le même
//      e-mail reçu deux fois ; deux acheteurs = rien) ;
//   3. CONTRÔLES en plus (ils ne relient rien, ils peuvent seulement refuser) :
//      · le compte : l'e-mail et la vente sont du même compte Vinted ;
//      · l'heure : l'e-mail est arrivé entre 2 min AVANT et 15 min APRÈS
//        l'heure de la vente Vinted. Mesuré le 6 nov. sur les 10 ventes Pro
//        réelles : écart de 33 à 118 s (toujours après) ; la fenêtre laisse
//        ~7 fois le pire écart vu, et 2 min d'avance pour des horloges qui ne
//        s'accordent pas à la seconde ;
//      · le montant : le prix de l'e-mail = le prix de la vente, au centime,
//        en euros ;
//      · le brouillon de facture (`email_invoice_tx{n°}`) s'il existe : même
//        n°, même adresse e-mail d'acheteur ;
//   4. l'acheteur a un nom, une adresse postale et une adresse e-mail valide.
// Un seul manque ⇒ PAS de facture, et la raison en mots (« acheteur pas
// prouvé : … »). Mieux vaut un blanc qu'un faux : une facture à la mauvaise
// personne envoie le nom, l'adresse et l'achat d'un client à un autre.
import { paysAdresse } from './langues.js';   // (1er déc.) le pays de l'adresse, pour la langue de la facture

export const FENETRE_AVANT_S = 2 * 60;
export const FENETRE_APRES_S = 15 * 60;
export const TX_RE = /^\d{4,20}$/;

const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const emailOk = (v) => /^[^\s@<>"',;()[\]\\]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(txt(v));
const minuscules = (v) => txt(v).toLowerCase();

// Un prix en CENTIMES entiers : « 30.00 », « 30,00 », 30, { amount: '30.00' }.
// `null` = pas su (jamais 0).
export function centimesDe(v) {
  const brut = v && typeof v === 'object' ? v.amount : v;
  if (brut == null || brut === '') return null;
  const n = Number(String(brut).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}
const deviseDe = (v) => (v && typeof v === 'object' && v.currency_code ? String(v.currency_code).toUpperCase() : 'EUR');
const instant = (v) => { const t = typeof v === 'number' ? v : Date.parse(v || ''); return Number.isFinite(t) ? t : null; };
const enMinutes = (s) => { const m = Math.round(Math.abs(s) / 60); return m < 1 ? `${Math.round(Math.abs(s))} s` : m < 120 ? `${m} min` : `${Math.round(m / 60)} h`; };

// Le refus, toujours avec sa raison.
const non = (code, raison) => ({ prouve: false, code, raison });
export const phraseRefus = (p) => (p && !p.prouve ? `acheteur pas prouvé : ${p.raison}` : '');

// `tx`        le n° de transaction de la vente (la ligne de Ventes)
// `mails`     les e-mails de vente Vinted Pro rangés (projection scalaire) :
//             { transaction, receivedAt, prix, email, nom|nomComplet, adresse, uid, designation, pro }
// `commandes` les ventes Vinted lues (une entrée de `my_orders` + son compte) :
//             { transaction_id, date, price:{amount,currency_code}, uid, title }
// `brouillon` (facultatif) la ligne `email_invoice_tx{tx}` : { transaction, buyerEmail }
// `adresseLisible` (facultatif) remet l'adresse Vinted en lignes postales.
// ── (30 nov., lot facture-acheteur-pro-bouton) LA VENTE LUE PAR SA TRANSACTION OU SA CONVERSATION ─────────────
// Julien (30 nov.) : « J'ai toujours pas le bouton pour les comptes pro pour envoyer la facture. » Mesuré le 29 nov. :
// la liste des ventes Vinted (`orders_sold`) n'est plus relue depuis le 23 nov. ⇒ la règle 1 refusait TOUTES les ventes
// Pro récentes (« la vente n'est pas (encore) lue »), alors que VRM lit encore, de Vinted, la TRANSACTION de la vente
// (`harvest_{uid}_txn_{tx}` : `user_side`, `buyer.login`, `offer.price`, `status`) et sa CONVERSATION
// (`harvest_{uid}_conv_{id}` : `transaction.id`, `current_user_side`, `opposite_user.login`, `transaction.status`).
// `transactions` : ces lectures, une entrée par ligne { transaction_id, uid, source: 'transaction'|'conversation',
// cote, acheteur, statut, prix, devise }. Quand AUCUNE vente de la liste ne porte ce n°, la vente est prouvée par elles
// SEULEMENT si (rien d'autre ne relie, §5 — l'identité reste le n° de transaction) :
//   · elles sont du MÊME compte Vinted que l'e-mail Pro (les deux connus) — un seul compte ;
//   · ce compte y est le VENDEUR (`seller`), et la transaction est une vente (état 200 à 499 : ni une simple
//     conversation, 1, ni une annulation, ≥ 500) ;
//   · l'ACHETEUR y est la même personne que dans l'e-mail : le pseudo Vinted de l'e-mail = `buyer.login` /
//     `opposite_user.login` (sans casse) — deux pseudos différents ⇒ rien ;
//   · la devise, quand la transaction la porte, est l'euro (le montant facturé est celui de l'e-mail Pro).
// Le contrôle de l'HEURE (règle 3) ne s'applique pas ici (ni la transaction ni la conversation ne disent l'heure de la
// vente) : le pseudo de l'acheteur, lu des DEUX côtés, le remplace. La date de la vente est alors l'arrivée de
// l'e-mail de vente (Vinted l'envoie à la vente ; mesuré le 6 nov. : 33 à 118 s après).
const ETAT_VENTE = (s) => { const n = Number(s); return Number.isFinite(n) && n >= 200 && n < 500; };
export function preuveAcheteur({ tx, mails = [], commandes = [], transactions = [], brouillon = null, adresseLisible = (a) => a } = {}) {
  const t = txt(tx);
  if (!TX_RE.test(t)) return non('tx', 'la vente n’a pas de n° de transaction lu');

  // 1. LA VENTE VINTED portant ce n° (une par compte au plus ; deux comptes = deux candidats).
  const vues = new Map();
  for (const c of Array.isArray(commandes) ? commandes : []) {
    if (!c || txt(c.transaction_id) !== t) continue;
    const k = txt(c.uid) || '?';
    if (!vues.has(k)) vues.set(k, c);
  }
  if (vues.size > 1) return non('ventes', 'deux ventes Vinted portent ce n° de transaction');
  if (!vues.size) return preuveParTransaction({ t, mails, transactions, brouillon, adresseLisible });
  const cmd = [...vues.values()][0];

  // 2. L'E-MAIL DE VENTE PRO portant ce n° (un seul acheteur).
  const siens = (Array.isArray(mails) ? mails : []).filter((m) => m && txt(m.transaction) === t && (m.pro === true || m.pro === 'true' || m.pro === undefined));
  if (!siens.length) return non('mail', 'aucun e-mail de vente Vinted Pro pour cette transaction n’est arrivé dans VRM');
  const acheteurs = new Map();
  for (const m of siens) {
    const k = `${minuscules(m.email)}|${minuscules(m.nom != null ? m.nom : m.nomComplet)}`;
    if (!acheteurs.has(k)) acheteurs.set(k, m);
  }
  if (acheteurs.size > 1) return non('mails', 'deux e-mails de vente portent ce n° avec des acheteurs différents');
  const mail = [...acheteurs.values()][0];

  // 3. CONTRÔLES. Le compte.
  if (txt(mail.uid) && txt(cmd.uid) && txt(mail.uid) !== txt(cmd.uid)) return non('compte', 'l’e-mail de vente est celui d’un autre compte Vinted que la vente');
  // L'heure.
  const tMail = instant(mail.receivedAt); const tVente = instant(cmd.date);
  if (tMail == null) return non('heure', 'l’heure d’arrivée de l’e-mail de vente n’est pas lue');
  if (tVente == null) return non('heure', 'l’heure de la vente Vinted n’est pas lue');
  const ecartS = Math.round((tMail - tVente) / 1000);
  if (ecartS < -FENETRE_AVANT_S) return non('heure', `l’e-mail de vente est arrivé ${enMinutes(ecartS)} AVANT la vente Vinted`);
  if (ecartS > FENETRE_APRES_S) return non('heure', `l’e-mail de vente est arrivé ${enMinutes(ecartS)} après la vente (au-delà de ${FENETRE_APRES_S / 60} min)`);
  // Le montant.
  if (deviseDe(cmd.price) !== 'EUR') return non('montant', `la vente est en ${deviseDe(cmd.price)}, pas en euros`);
  const cMail = centimesDe(mail.prix); const cVente = centimesDe(cmd.price);
  if (cMail == null || cVente == null) return non('montant', 'le prix de l’e-mail ou de la vente n’est pas lu');
  if (cMail !== cVente) return non('montant', `le prix diffère (e-mail ${(cMail / 100).toFixed(2).replace('.', ',')}\u00a0€, Vinted ${(cVente / 100).toFixed(2).replace('.', ',')}\u00a0€)`);
  // Le brouillon de facture, s'il existe.
  if (brouillon && typeof brouillon === 'object') {
    if (txt(brouillon.transaction) && txt(brouillon.transaction) !== t) return non('brouillon', 'le brouillon de facture porte un autre n° de transaction');
    if (txt(brouillon.buyerEmail) && minuscules(brouillon.buyerEmail) !== minuscules(mail.email)) return non('brouillon', 'le brouillon de facture porte une autre adresse e-mail d’acheteur');
  }
  // 4. L'acheteur complet.
  const nom = txt(mail.nom != null ? mail.nom : mail.nomComplet);
  const adresse = String(adresseLisible(String(mail.adresse || '')) || '').trim();
  const manque = [];
  if (!nom) manque.push('son nom');
  if (!adresse) manque.push('son adresse');
  if (!emailOk(mail.email)) manque.push('son adresse e-mail');
  if (manque.length) return non('acheteur', `l’e-mail de vente ne donne pas ${manque.join(', ni ')}`);

  return {
    prouve: true,
    tx: t,
    uid: txt(cmd.uid || mail.uid),
    ecartS,
    centimes: cVente,
    venteLe: new Date(tVente).toISOString(),
    designation: txt(mail.designation) || txt(cmd.title),
    acheteur: { nom, adresse, email: txt(mail.email) },
    ...destination(mail.adresse, transactions, t),
  };
}

// (1er déc.) Le PAYS de l'acheteur, pour la langue de la facture (./langues.js) : celui de l'ADRESSE de
// livraison de l'e-mail Pro (`pays`), et celui que Vinted donne dans la transaction de CE n° (`paysVinted`).
// Ce n'est pas une preuve : un indice affiché, que la puce de la feuille d'envoi laisse changer.
function destination(adresseBrute, transactions, t) {
  const pays = paysAdresse(adresseBrute);
  const vus = [...new Set((Array.isArray(transactions) ? transactions : []).filter((x) => x && txt(x.transaction_id) === t && /^[A-Z]{2}$/.test(txt(x.pays))).map((x) => txt(x.pays)))];
  return { pays, paysVinted: vus.length === 1 ? vus[0] : '' };
}

// Le 2e chemin (voir plus haut) : la vente Vinted lue par SA transaction ou SA conversation. Chaque refus dit
// précisément ce qui manque (jamais « ouvre Vinted » quand une donnée lue suffit).
function preuveParTransaction({ t, mails, transactions, brouillon, adresseLisible }) {
  const lues = (Array.isArray(transactions) ? transactions : []).filter((x) => x && txt(x.transaction_id) === t);
  // (11 déc., lot factures-pro-11dec) 3e chemin : RIEN de Vinted n'est lu (ni liste, ni transaction, ni conversation), mais
  // l'E-MAIL DE VENTE PRO est AUTHENTIQUE — signé par Vinted (DKIM/DMARC « pass » de son domaine) ou relayé par le relais
  // d'Apple signé (`expediteur`, rangé par api/email-inbound.js depuis le 11 déc.). Julien : « pouvoir envoyer la facture à
  // l'acheteur sans avoir même vu la vente sur Vinted ». Ce que Vinted écrit lui-même : « envoie une facture séparée par e-mail
  // en utilisant les coordonnées de l'acheteur ci-dessous ». Un e-mail non signé (ou d'avant le 11 déc.) n'y entre jamais.
  if (!lues.length) { const p = preuveParEmailSigne({ t, mails, brouillon, adresseLisible }); if (p) return p; }
  if (!lues.length) return non('vinted', `Vinted n’a encore rien transmis de cette vente à VRM : ni ta liste de ventes, ni sa transaction, ni sa conversation (n° ${t}) ne sont lues`);
  const comptes = new Set(lues.map((x) => txt(x.uid)).filter(Boolean));
  if (comptes.size > 1) return non('ventes', 'deux comptes Vinted portent ce n° de transaction');
  const siens = (Array.isArray(mails) ? mails : []).filter((m) => m && txt(m.transaction) === t && (m.pro === true || m.pro === 'true' || m.pro === undefined));
  if (!siens.length) return non('mail', 'aucun e-mail de vente Vinted Pro pour cette transaction n’est arrivé dans VRM');
  const acheteurs = new Map();
  for (const m of siens) { const k = `${minuscules(m.email)}|${minuscules(m.nom != null ? m.nom : m.nomComplet)}`; if (!acheteurs.has(k)) acheteurs.set(k, m); }
  if (acheteurs.size > 1) return non('mails', 'deux e-mails de vente portent ce n° avec des acheteurs différents');
  const mail = [...acheteurs.values()][0];
  const uid = [...comptes][0] || '';
  if (!txt(mail.uid) || !uid) return non('compte', 'le compte Vinted de l’e-mail ou de la transaction n’est pas su');
  if (txt(mail.uid) !== uid) return non('compte', 'l’e-mail de vente est celui d’un autre compte Vinted que la transaction');
  if (lues.some((x) => txt(x.cote) && txt(x.cote) !== 'seller')) return non('cote', 'sur Vinted, ce compte n’est pas le vendeur de cette transaction');
  if (!lues.some((x) => txt(x.cote) === 'seller')) return non('cote', 'Vinted ne dit pas que ce compte est le vendeur de cette transaction');
  const etats = lues.map((x) => x.statut).filter((s) => s != null && s !== '');
  if (!etats.length || !etats.every(ETAT_VENTE)) return non('statut', etats.some((s) => Number(s) >= 500) ? 'la transaction est annulée sur Vinted' : 'Vinted ne dit pas encore que la transaction est payée');
  const pseudo = minuscules(mail.pseudo);
  if (!pseudo) return non('pseudo', 'l’e-mail de vente ne donne pas le pseudo Vinted de l’acheteur (rien à comparer)');
  const vus = new Set(lues.map((x) => minuscules(x.acheteur)).filter(Boolean));
  if (!vus.size) return non('pseudo', 'ni la transaction ni la conversation ne donnent le pseudo de l’acheteur');
  if (vus.size > 1 || !vus.has(pseudo)) return non('pseudo', 'le pseudo de l’acheteur diffère entre l’e-mail de vente et Vinted');
  const cMail = centimesDe(mail.prix);
  if (cMail == null) return non('montant', 'le prix de l’e-mail de vente n’est pas lu');
  // Le MONTANT n'est pas comparé à `offer.price` : sur un compte Pro, c'est le prix de l'ARTICLE, qui diffère du prix de
  // la vente sur 56 ventes sur 77 (+0,47 à +1,25 €, mesuré le 11 nov., src/vintedPro.js §3 bis). Seule la devise compte.
  for (const x of lues) {
    const dev = txt(x.devise).toUpperCase();
    if (dev && dev !== 'EUR') return non('montant', `la vente est en ${dev}, pas en euros`);
  }
  const tMail = instant(mail.receivedAt);
  if (tMail == null) return non('heure', 'l’heure d’arrivée de l’e-mail de vente n’est pas lue');
  if (brouillon && typeof brouillon === 'object') {
    if (txt(brouillon.transaction) && txt(brouillon.transaction) !== t) return non('brouillon', 'le brouillon de facture porte un autre n° de transaction');
    if (txt(brouillon.buyerEmail) && minuscules(brouillon.buyerEmail) !== minuscules(mail.email)) return non('brouillon', 'le brouillon de facture porte une autre adresse e-mail d’acheteur');
  }
  const nom = txt(mail.nom != null ? mail.nom : mail.nomComplet);
  const adresse = String(adresseLisible(String(mail.adresse || '')) || '').trim();
  const manque = [];
  if (!nom) manque.push('son nom');
  if (!adresse) manque.push('son adresse');
  if (!emailOk(mail.email)) manque.push('son adresse e-mail');
  if (manque.length) return non('acheteur', `l’e-mail de vente ne donne pas ${manque.join(', ni ')}`);
  return {
    prouve: true, tx: t, uid, ecartS: null, par: lues.some((x) => x.source === 'transaction') ? 'transaction' : 'conversation', pseudo: txt(mail.pseudo),
    centimes: cMail, venteLe: new Date(tMail).toISOString(), designation: txt(mail.designation),
    acheteur: { nom, adresse, email: txt(mail.email) },
    ...destination(mail.adresse, lues, t),
  };
}

// Le 3e chemin. null = ce chemin ne s'applique pas (aucun e-mail signé : on dit la raison d'avant) ; sinon la preuve ou SON refus.
export const EXPEDITEURS_SURS = ['authentifie', 'relais'];
export const emailSigne = (m) => !!(m && EXPEDITEURS_SURS.includes(txt(m.expediteur)));
function preuveParEmailSigne({ t, mails, brouillon, adresseLisible }) {
  const siens = (Array.isArray(mails) ? mails : []).filter((m) => m && txt(m.transaction) === t && (m.pro === true || m.pro === 'true' || m.pro === undefined));
  if (!siens.length || !siens.some(emailSigne)) return null;
  // Deux e-mails au même n° avec deux acheteurs : jamais choisi.
  const acheteurs = new Map();
  for (const m of siens) { const k = `${minuscules(m.email)}|${minuscules(m.nom != null ? m.nom : m.nomComplet)}`; if (!acheteurs.has(k)) acheteurs.set(k, m); }
  if (acheteurs.size > 1) return non('mails', 'deux e-mails de vente portent ce n° avec des acheteurs différents');
  const mail = siens.find(emailSigne);
  // Le compte : un de SES comptes Vinted, reconnu dans l'e-mail (jamais une vente d'un inconnu transférée chez lui).
  if (!txt(mail.uid)) return non('compte', 'l’e-mail de vente ne dit pas lequel de tes comptes Vinted a vendu');
  const cMail = centimesDe(mail.prix);
  if (cMail == null) return non('montant', 'le prix de l’e-mail de vente n’est pas lu');
  const tMail = instant(mail.receivedAt);
  if (tMail == null) return non('heure', 'l’heure d’arrivée de l’e-mail de vente n’est pas lue');
  if (brouillon && typeof brouillon === 'object') {
    if (txt(brouillon.transaction) && txt(brouillon.transaction) !== t) return non('brouillon', 'le brouillon de facture porte un autre n° de transaction');
    if (txt(brouillon.buyerEmail) && minuscules(brouillon.buyerEmail) !== minuscules(mail.email)) return non('brouillon', 'le brouillon de facture porte une autre adresse e-mail d’acheteur');
  }
  const nom = txt(mail.nom != null ? mail.nom : mail.nomComplet);
  const adresse = String(adresseLisible(String(mail.adresse || '')) || '').trim();
  const manque = [];
  if (!nom) manque.push('son nom');
  if (!adresse) manque.push('son adresse');
  if (!emailOk(mail.email)) manque.push('son adresse e-mail');
  if (manque.length) return non('acheteur', `l’e-mail de vente ne donne pas ${manque.join(', ni ')}`);
  return {
    prouve: true, tx: t, uid: txt(mail.uid), ecartS: null, par: 'email-signe', pseudo: txt(mail.pseudo),
    centimes: cMail, venteLe: new Date(tMail).toISOString(), designation: txt(mail.designation),
    acheteur: { nom, adresse, email: txt(mail.email) },
    ...destination(mail.adresse, [], t),
  };
}

// (30 nov.) Les lectures du 2e chemin, rangées par la MÊME fonction dans l'app et sur le serveur. `lignesTxn` :
// projection `id, cote, acheteur, statut, prix, devise` des `harvest_{uid}_txn_{tx}` ; `lignesConv` : projection
// `id, tx, cote, acheteur, statut` des `harvest_{uid}_conv_{id}`. L'uid vient de l'IDENTIFIANT de la ligne.
export function transactionsLues(lignesTxn = [], lignesConv = []) {
  const out = [];
  for (const r of Array.isArray(lignesTxn) ? lignesTxn : []) {
    const m = /^harvest_(\d+)_txn_(\d+)$/.exec(String((r && r.id) || ''));
    if (m) out.push({ transaction_id: m[2], uid: m[1], source: 'transaction', item: txt(r.item), cote: txt(r.cote), acheteur: txt(r.acheteur), statut: r.statut != null && r.statut !== '' ? Number(r.statut) : null, prix: r.prix != null && r.prix !== '' ? r.prix : null, devise: txt(r.devise), pays: txt(r.pays).toUpperCase(), taille: txt(r.taille), etat: txt(r.etat), nArticles: r.nArticles != null && r.nArticles !== '' ? Number(r.nArticles) : null });
  }
  for (const r of Array.isArray(lignesConv) ? lignesConv : []) {
    const m = /^harvest_(\d+)_conv_(\d+)$/.exec(String((r && r.id) || ''));
    if (m && TX_RE.test(txt(r.tx))) out.push({ transaction_id: txt(r.tx), uid: m[1], source: 'conversation', item: txt(r.item), photo: txt(r.photo), conv: m[2], cote: txt(r.cote), acheteur: txt(r.acheteur), statut: r.statut != null && r.statut !== '' ? Number(r.statut) : null, prix: null, devise: '' });
  }
  return out;
}
// Les projections (le serveur filtre par UN n° ; l'app par une liste). Jamais `select=data` (§4.4).
export const SELECT_TXN_PREUVE = 'select=id,item:meta->>item_id,cote:data->payload->transaction->>user_side,acheteur:data->payload->transaction->buyer->>login,statut:meta->>status,prix:data->payload->transaction->offer->price->>amount,devise:data->payload->transaction->offer->price->>currency_code,pays:data->payload->transaction->buyer->>country_code,taille:data->payload->transaction->order->items->0->>size_title,etat:data->payload->transaction->order->items->0->>status,nArticles:data->payload->transaction->order->>item_count';
export const SELECT_CONV_PREUVE = 'select=id,item:data->payload->conversation->transaction->>item_id,photo:data->payload->conversation->transaction->item_photo->>url,tx:data->payload->conversation->transaction->>id,cote:data->payload->conversation->transaction->>current_user_side,acheteur:data->payload->conversation->opposite_user->>login,statut:data->payload->conversation->transaction->>status';
