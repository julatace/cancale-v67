// ─────────────────────────────────────────────────────────────────────────────
// LES COLIS eBAY À POSTER — UNE règle pour Colis, Ma journée, la cloche, le
// widget et le rappel du matin (§11). Pure : aucune lecture, aucun appel.
//
// (19 octobre) « Rien ne se passe après une vente eBay » : la commande n'était
// visible que dans eBay → Ventes. Colis, Ma journée, le widget et le rappel du
// matin ne comptaient que Vinted. Cette règle dit, pour les commandes RANGÉES
// (`ebay_orders*`, écrites par la synchro), lesquelles attendent un envoi.
//
// ⚠️ Sur eBay c'est l'ACHETEUR qui paie le bordereau (§2.8) : l'étiquette se
//    prend DANS eBay (prépayée par le port que l'acheteur a payé). VRM ne
//    l'achète jamais ; il dit seulement qu'il y a un colis à faire, et où.
//
// Trois états, jamais deux : `orders` qui n'est pas un tableau ⇒ `null`
// (« pas su »), jamais une liste vide.
//
// ⚠️ NON MESURÉ sur son compte (aucune vente eBay chez lui au 19 octobre) : les
// noms viennent de la documentation de l'API Fulfillment d'eBay —
// `lineItems[].lineItemFulfillmentInstructions.shipByDate`,
// `fulfillmentStartInstructions[].fulfillmentInstructionsType`
// (SHIP_TO · PREPARE_FOR_PICKUP · FULFILLED_BY_EBAY · DIGITAL),
// `lineItems[].program.authenticityVerification`. Un champ absent ne cache
// jamais un colis (« un colis caché est un colis perdu ») : sans type connu, on
// le garde ; sans date limite, il est à poster sans date.
// ─────────────────────────────────────────────────────────────────────────────
import { etatCommandeEbay } from './ebay-etat-commande.js';
// (23 déc., ebay-innov chantier 12) l'envoi hors Union européenne expliqué : étapes, papiers, sources (règle pure).
import { envoiHorsUE } from '../../src/ebay/horsUE.js';

const JOUR = 86400000;
const PARIS = 'Europe/Paris';
const jourParis = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: PARIS });
// Écart en jours CALENDAIRES (heure de Paris) entre aujourd'hui et `ms`.
export function joursAvant(ms, maintenant = Date.now()) {
  if (ms == null || !Number.isFinite(ms)) return null;
  const a = Date.parse(jourParis(maintenant) + 'T00:00:00Z'), b = Date.parse(jourParis(ms) + 'T00:00:00Z');
  return Math.round((b - a) / JOUR);
}

// La date limite d'envoi d'une commande : la plus proche de ses lignes. Le nom
// documenté d'abord, l'ancien nom lu par `ebay-agent.js` en repli.
export function limiteEnvoiEbay(o) {
  const ts = (Array.isArray(o && o.lineItems) ? o.lineItems : [])
    .map((l) => Date.parse((l && ((l.lineItemFulfillmentInstructions && l.lineItemFulfillmentInstructions.shipByDate)
      || (l.fulfillmentInstructions && l.fulfillmentInstructions.shipByDate))) || ''))
    .filter((t) => Number.isFinite(t));
  return ts.length ? Math.min(...ts) : null;
}

// ── LE DÉLAI D'ENVOI, EN DIRECT (9 déc., lot ebay-heure-delai) ──────────────
// Le temps qui reste jusqu'à la date limite LUE chez eBay (`limiteEnvoiEbay` :
// `lineItems[].lineItemFulfillmentInstructions.shipByDate`, la plus proche des
// lignes). Pure : `maintenant` est donné par l'écran (qui se redessine à la
// minute). Aucune date lue ⇒ `null` : l'écran écrit « — », jamais une estimation
// (« vente + N jours » n'est pas la date d'eBay). Passée ⇒ `{ passe: true }`,
// dit sans reproche (c'est la date d'eBay, pas un jugement).
//   { ms, passe, j, h, m }   j jours, h heures, m minutes restantes (arrondi bas)
export function delaiEnvoiEbay(limite, maintenant = Date.now()) {
  if (limite == null || !Number.isFinite(limite) || !Number.isFinite(maintenant)) return null;
  const ms = limite - maintenant;
  if (ms <= 0) return { ms, passe: true, j: 0, h: 0, m: 0 };
  const min = Math.floor(ms / 60000);
  return { ms, passe: false, j: Math.floor(min / 1440), h: Math.floor((min % 1440) / 60), m: min % 60 };
}
// Le texte du délai (clés `ebd.*`, src/i18n/langues/*/ebayHeureDelai.js) : `tr` est donné par l'écran.
export function texteDelaiEbay(d, tr) {
  if (!d) return '—';
  if (d.passe) return tr('ehd.passe');
  if (d.j >= 1) return tr('ehd.reste.j', { j: d.j, h: d.h });
  if (d.h >= 1) return tr('ehd.reste.h', { h: d.h, m: d.m });
  return tr('ehd.reste.m', { m: Math.max(1, d.m) });
}

// ── OÙ PART CE COLIS (26 octobre) ──────────────────────────────────────────
// Julien : « une marketplace mondiale… les frais de port, la douane, les envois
// internationaux ». eBay.fr vend dans toute l'Europe et au-delà. Une commande
// internationale n'arrive pas toujours au même endroit :
//   · par un PROGRAMME d'eBay (Livraison internationale / Global Shipping) :
//     `ebaySupportedFulfillment: true` ⇒ le vendeur poste vers l'adresse
//     d'expédition donnée par eBay (un centre en FRANCE) ; eBay fait la douane,
//     l'acheteur a payé droits et taxes ; `finalDestinationAddress` = le pays
//     final. ⚠️ Le même drapeau vaut pour la garantie d'authenticité
//     (authentificateur, en France) : ce n'est PAS un envoi international.
//   · en DIRECT : `shippingStep.shipTo` est l'acheteur à l'étranger. Hors Union
//     européenne (Royaume-Uni, Suisse, États-Unis…), une déclaration en douane
//     (CN22/CN23) doit accompagner le colis ; dans l'UE, aucune.
// Lu dans la doc de l'API Fulfillment (FulfillmentStartInstruction).
// ⚠️ NON MESURÉ sur une vraie commande (aucune vente eBay chez lui au 26 oct.).
// Rien n'est deviné : pays illisible ⇒ `pays: null`, on ne dit pas « France ».
// Jamais le nom ni l'adresse de l'acheteur : le CODE pays seulement.
export const PAYS_UE = new Set(['AT','BE','BG','CY','CZ','DE','DK','EE','ES','FI','FR','GR','HR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK']);
const codePays = (a) => { const c = String((a && (a.countryCode || (a.contactAddress && a.contactAddress.countryCode))) || '').trim().toUpperCase(); return /^[A-Z]{2}$/.test(c) ? c : null; };
export function destinationEbay(o, paysVendeur = 'FR') {
  const fs = (Array.isArray(o && o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions : []).filter((f) => f && typeof f === 'object');
  const f = fs.find((x) => x.ebaySupportedFulfillment === true) || fs.find((x) => String(x.fulfillmentInstructionsType || '').toUpperCase() === 'SHIP_TO') || fs[0] || null;
  if (!f) return { pays: null, programme: null, international: null, horsUE: null, douane: null };
  const auth = (Array.isArray(o && o.lineItems) ? o.lineItems : []).some((l) => !!(l && l.program && l.program.authenticityVerification));
  const step = f.shippingStep || {};
  const paysEnvoi = codePays(step.shipTo);
  if (f.ebaySupportedFulfillment === true) {
    if (auth) return { pays: paysEnvoi, programme: 'authentification', international: false, horsUE: false, douane: false };
    const pays = codePays(f.finalDestinationAddress);
    const inter = pays ? pays !== paysVendeur : null;
    // eBay fait la douane : le vendeur n'a rien à remplir (`douane:false`).
    return { pays, paysEnvoi, programme: 'international', international: inter, horsUE: pays ? !PAYS_UE.has(pays) : null, douane: false };
  }
  const pays = paysEnvoi;
  if (!pays) return { pays: null, programme: null, international: null, horsUE: null, douane: null };
  const inter = pays !== paysVendeur, horsUE = !PAYS_UE.has(pays);
  return { pays, programme: null, international: inter, horsUE, douane: inter && horsUE };
}

const ANNULATION_CLOSE = ['', 'NONE_REQUESTED', 'CANCEL_REJECTED', 'CANCELED'];
const expediee = (o) => ['FULFILLED', 'SHIPPED'].includes(String((o && o.orderFulfillmentStatus) || '').toUpperCase());

// `orders` : les commandes de TOUS les comptes actifs, marquées `_compte`
// (app) — ou non marquées (serveur). Rend `null` ou
//   { aPoster, nePasPoster, horsEnvoi, aVerifier }
// chaque entrée : { orderId, compte, pseudo, titre, sku, itemId, creationDate,
//   articles, limite (ms|null), jours (int|null), authentification }
// (24 déc., lot ebay-lancement) LE POINT RELAIS : eBay range le service choisi par l'acheteur dans
// `fulfillmentStartInstructions[].shippingStep.shippingServiceCode` (Fulfillment API, getOrder). Un code de service
// de retrait (relais, point, consigne, casier) ⇒ { relais: true, service } ; un code lu qui n'en est pas un ⇒ false ;
// aucun code lu ⇒ null (« pas su », rien n'est dit). Jamais le nom ni l'adresse : le CODE du service seulement.
const RELAIS_CODE = /relay|relais|pick ?up|pickup|parcel ?shop|shop2shop|point|locker|consigne|packstation|inpost|mondial|chronopost.?relais|colissimo.?(?:point|relais)|dpd.?pickup|ups.?access/i;
export function relaisEbay(o) {
  const f = o && Array.isArray(o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions : [];
  const codes = f.map((x) => String((x && x.shippingStep && x.shippingStep.shippingServiceCode) || '').trim()).filter(Boolean);
  if (!codes.length) return { relais: null, service: null };
  const c = codes.find((x) => RELAIS_CODE.test(x));
  return c ? { relais: true, service: c.slice(0, 60) } : { relais: false, service: codes[0].slice(0, 60) };
}
// (1er janv. 2027, v24) QUI FOURNIT L'ÉTIQUETTE, LU ET NON SUPPOSÉ : `lineItems[].program.ebayShipping.shippingLabelProvidedBy`
// (Fulfillment API : « If EBAY, this order is managed by eBay shipping and a free shipping label created by eBay is downloadable
// by the seller via the eBay website » — le PDF n'est donné par AUCUNE route publique). 'ebay' ou null (pas dit, ou une valeur
// que la documentation ne nomme pas : rien n'est affirmé).
export function etiquetteDe(o) {
  const v = (Array.isArray(o && o.lineItems) ? o.lineItems : []).map((l) => String((l && l.program && l.program.ebayShipping && l.program.ebayShipping.shippingLabelProvidedBy) || '').toUpperCase()).filter(Boolean);
  if (!v.length) return null;
  return v.every((x) => x === 'EBAY') ? 'ebay' : null;
}
export function colisEbay(orders, maintenant = Date.now()) {
  if (!Array.isArray(orders)) return null;
  const aPoster = [], nePasPoster = [], horsEnvoi = [], aVerifier = [], vus = new Set();
  for (const o of orders) {
    if (!o || typeof o !== 'object' || !o.orderId) continue;
    const cle = (o._compte || 'principal') + ':' + o.orderId;
    if (vus.has(cle)) continue; vus.add(cle);
    const li = (Array.isArray(o.lineItems) ? o.lineItems : []);
    const l0 = li[0] || {};
    const limite = limiteEnvoiEbay(o);
    const e = {
      orderId: String(o.orderId), compte: o._compte || 'principal', pseudo: o._pseudo || '',
      titre: typeof l0.title === 'string' ? l0.title.slice(0, 160) : '',
      sku: typeof l0.sku === 'string' ? l0.sku : '', itemId: String(l0.legacyItemId || l0.itemId || ''),
      creationDate: o.creationDate || null, articles: li.length,
      limite, jours: joursAvant(limite, maintenant),
      authentification: li.some((l) => !!(l && l.program && l.program.authenticityVerification)),
      destination: destinationEbay(o),
      envoi: envoiHorsUE(destinationEbay(o), o),
      relais: relaisEbay(o),
      etiquette: etiquetteDe(o),
      ordre: o,                                       // la commande rangée (l'app y lit le N° par le SKU)
    };
    const cancel = String((o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase();
    // « NE POSTE PAS » : l'acheteur a demandé l'annulation et le colis n'est pas
    // parti. Une annulation inconnue (ni refusée ni close) vaut « demandée ».
    if (!ANNULATION_CLOSE.includes(cancel) && !expediee(o)) { nePasPoster.push(e); continue; }
    const etat = etatCommandeEbay(o);
    if (!etat.peutExpedier) {
      // (19 octobre, revue « argent ») Une commande qui n'est ni annulée, ni
      // remboursée EN ENTIER, ni partie — mais dont VRM ne sait pas dire qu'elle
      // est à poster (remboursée EN PARTIE, paiement pas encore confirmé, état
      // d'expédition inconnu) disparaissait de Colis sans un mot. Un colis caché
      // est un colis perdu : elle est « à vérifier dans eBay ».
      if (etat.kind !== 'cancelled' && !(etat.kind === 'refunded' && String(o.orderPaymentStatus || '').toUpperCase() === 'FULLY_REFUNDED') && !etat.expedie && !expediee(o)) aVerifier.push({ ...e, etat: etat.label });
      continue;
    }
    const types = (Array.isArray(o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions : [])
      .map((f) => String((f && f.fulfillmentInstructionsType) || '').toUpperCase()).filter(Boolean);
    // Un type LU qui n'est pas un envoi (retrait en magasin, expédié par eBay,
    // numérique) : rien à poster. Aucun type lu : on garde (jamais un colis caché).
    if (types.length && !types.includes('SHIP_TO')) { horsEnvoi.push({ ...e, type: types[0] }); continue; }
    aPoster.push(e);
  }
  const tri = (a, b) => (a.limite == null) - (b.limite == null) || (a.limite || 0) - (b.limite || 0);
  aPoster.sort(tri); nePasPoster.sort(tri); aVerifier.sort(tri);
  return { aPoster, nePasPoster, horsEnvoi, aVerifier };
}

// (7 déc., lot serveur) LES SEULES COMMANDES QUI COMPTENT POUR « À POSTER » : celles que `colisEbay` range en
// à poster, ne-poste-pas ou à vérifier (le classement ne dépend pas de l'heure ; seul l'écart en jours en dépend,
// recalculé à la lecture). Rangées à CHAQUE écriture de `ebay_orders*` (`modifierDonnee`, api/_lib/ebay.js) sous
// `data.aPoster = { rev, orders }`, avec la version de la ligne : le widget lit ce résumé au lieu de l'historique
// entier (jusqu'à 3 ans de commandes, plusieurs Mo à chaque rafraîchissement, §4.4).
export function commandesAPoster(orders) {
  const c = colisEbay(orders, 0);
  return c ? [...c.aPoster, ...c.nePasPoster, ...(c.aVerifier || [])].map((e) => e.ordre) : null;
}

// Les nombres du widget et du rappel du matin : total · en retard · aujourd'hui
// · demain (sur la date limite d'eBay). `null` reste `null`.
export function resumeColisEbay(c) {
  if (!c) return null;
  let overdue = 0, today = 0, tomorrow = 0;
  for (const x of c.aPoster) { if (x.jours == null) continue; if (x.jours < 0) overdue++; else if (x.jours === 0) today++; else if (x.jours === 1) tomorrow++; }
  const international = c.aPoster.filter((x) => x.destination && x.destination.international === true).length;
  return { total: c.aPoster.length, overdue, today, tomorrow, nePasPoster: c.nePasPoster.length, aVerifier: (c.aVerifier || []).length, international };
}

// La page de la commande dans le Seller Hub d'eBay.fr (c'est là que s'achète
// l'étiquette prépayée). ⚠️ ADRESSE NON MESURÉE (eBay est bloqué d'ici).
export const lienCommandeEbay = (orderId) => 'https://www.ebay.fr/sh/ord/details?orderid=' + encodeURIComponent(String(orderId || ''));

// Lit les commandes eBay de TOUS les comptes actifs du vendeur courant, côté
// serveur. `lireLigne(id, cles)` rend objet · null (absente) · undefined (pas
// su) ; `lireToutes(path)` rend un tableau ou null. La MÊME règle que l'app
// (`commandesEbayTous`) : un compte illisible ⇒ `null`, jamais un total partiel.
// (7 déc.) `aPosterSeul` (le widget) : le résumé `data.aPoster` de chaque ligne, s'il porte la version de la ligne
// (`data->>rev`) ; un seul résumé absent ou d'une autre version ⇒ la lecture entière d'avant (jamais un résumé périmé).
export async function lireCommandesEbayServeur({ lireLigne, lireToutes, comptesActifs, normaliserRegistre, aPosterSeul = false }) {
  const resumes = aPosterSeul ? await lireToutes('app_data?id=like.ebay_orders%25&select=id,rev:data->>rev,ap:data->aPoster') : null;
  const resumesBons = Array.isArray(resumes) && resumes.every((r) => r && r.ap && typeof r.ap === 'object' && Array.isArray(r.ap.orders) && r.rev != null && String(r.ap.rev) === String(r.rev));
  const [reg, rows] = await Promise.all([
    lireLigne('ebay_comptes', ['comptes']),
    resumesBons ? resumes.map((r) => ({ id: r.id, orders: r.ap.orders })) : lireToutes('app_data?id=like.ebay_orders%25&select=id,orders:data->orders'),
  ]);
  if (reg === undefined || !Array.isArray(rows)) return null;
  const actifs = comptesActifs(normaliserRegistre(reg));
  const ids = new Set(actifs.map((c) => 'ebay_orders' + c.suffixe));
  // (3 nov.) Chaque commande porte son compte (`_compte`, la même référence que
  // l'app : 'principal' ou la clé) — un compte écarté des totaux par SON choix
  // (api/_lib/comptes-exclus.js) se reconnaît au bilan comme à l'écran.
  const refDe = new Map(actifs.map((c) => ['ebay_orders' + c.suffixe, c.principal ? 'principal' : String(c.cle || '')]));
  const out = [], vus = new Set(), lus = new Set();
  for (const r of rows) {
    if (!r || !ids.has(r.id)) continue;
    if (!Array.isArray(r.orders)) return null;
    lus.add(r.id);
    for (const o of r.orders) { const k = o && o.orderId; if (k && vus.has(k)) continue; if (k) vus.add(k); out.push(o && typeof o === 'object' && refDe.get(r.id) ? { ...o, _compte: refDe.get(r.id) } : o); }
  }
  if ([...ids].some((id) => !lus.has(id) && (id !== 'ebay_orders' || (Array.isArray(reg && reg.comptes) && reg.comptes.some((c) => c.principal && !c.deconnecteLe))))) return null;
  return out;
}
