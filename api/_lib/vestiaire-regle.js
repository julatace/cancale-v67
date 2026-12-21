// ─────────────────────────────────────────────────────────────────────────────
// VESTIAIRE COLLECTIVE PARTOUT — UNE règle, UN propriétaire (1er novembre)
//
// Julien : « fais tout comme un pro, il ne doit y avoir aucune erreur
// possible ». L'audit des parcours (1er nov.) a mesuré que Vestiaire vivait à
// part : une vente Vestiaire ne disait « à retirer » nulle part ailleurs, ne
// sortait pas la paire du Stock, n'entrait dans aucun total (sans que les
// totaux « toutes plateformes » le disent), et ses colis à poster n'étaient
// comptés que dans Colis. Ce module porte, pour l'app (src/App.jsx l'importe),
// le widget (api/widget.js), les rappels (api/ship-reminders.js), le bilan de
// la semaine et l'anti double vente du serveur (api/_lib/double-vente.js),
// les MÊMES règles sur les lignes rangées par l'extension :
//   · `vc_ventes`   = { ventes: { [id]: { productId, ref, etat, date, montant,
//                       aExpedier, limite, suivi, transporteur, etiquette,
//                       compte, … } }, lectures } ;
//   · `vc_listings` = { items: { [id]: { ref, statut, vuAt, … } },
//                       liens: { [id Vestiaire]: N° }, capturedAt, complet }.
//
// ⚠️ L'IDENTITÉ D'UNE PAIRE (§5) : l'annonce créée par VRM (`liens`), sinon la
//    référence « VRM-{n°} » lue sur l'ARTICLE (`ref`). JAMAIS le titre, la
//    marque ou la taille. Pas d'identité ⇒ '' : rien n'est deviné, l'appelant
//    le DIT (« pas reliée à une paire »).
// ⚠️ L'ARGENT (§5 « Les chiffres ») : Vestiaire écrit un chiffre sur chaque
//    vente, mais VRM ne sait pas encore si c'est le prix payé par l'acheteur ou
//    ce que Vestiaire te verse. Un montant ne compte que si le NOM de sa clé
//    dit que c'est ce que le vendeur reçoit, en EUROS (`montantRecuVc`) ; une
//    date de versement que si une clé la porte (`verseLe`). Sinon la vente est
//    NOMMÉE comme manque dans chaque total — jamais comptée à 0, jamais
//    devinée.
// Fonctions PURES : `scripts/audit-vestiaire-partout.cjs` les exécute.
// ─────────────────────────────────────────────────────────────────────────────
import { cleNum } from './numerotation.js';
import { joursAvant } from './ebay-a-expedier.js';
import { departProuve, suivisAmbigus } from './depart-colis.js';
import { normaliserSuivi } from './etat-colis-email.js';

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// ── L'ÉTAPE D'UNE VENTE (le mot que Vestiaire écrit) ────────────────────────
// Rangée dans une étape seulement quand le mot la NOMME ; « paid » seul (payée
// par l'acheteur ? versée à toi ?) n'est PAS rangé. L'ordre compte : une vente
// annulée ou retournée l'est d'abord.
export const VC_VENTE_ETAPES = [
  ['annulee', /cancel|annul|refund|rembours|return|retour|litige|dispute/i, 'Annulée ou retournée'],
  ['versee', /payout|paid.?out|vers[ée]|virement|transferred|credited|cr[ée]dit/i, 'Argent versé'],
  ['terminee', /complet|finali|termin|closed|done|clotur/i, 'Terminée'],
  // (11 nov.) « Paiement reçu » (payée par l'acheteur) n'est PAS « livrée » ; « checkout » n'est pas un contrôle.
  ['livree', /deliver|livr[ée]|^(?!.*(?:paiement |payment |paid )(?:received|re[cç]u)\b)(?=.*\b(?:received|re[cç]u)\b(?!.*paiement))/i, 'Livrée à l’acheteur'],   // (12 nov.) sans lookbehind : Safari < 16.4 refusait tout le fichier (audit-safari)
  ['controle', /authenti|control|inspect|verif|expertis|quality|\bcheck(?!out)/i, 'Contrôle par Vestiaire'],
  ['en-route', /ship|sent|transit|exp[ée]di|envoy|on.?the.?way|in.?delivery|dispatch/i, 'Envoyée'],
];
// L'étape nommée par le mot, ou '' (aucun mot, ou un mot qu'aucune étape ne nomme).
export function etapeMotVc(v) {
  const brut = String((v && v.etat) || '').trim();
  if (!brut) return '';
  const f = VC_VENTE_ETAPES.find(([, re]) => re.test(brut));
  return f ? f[0] : '';
}
// Annulée, remboursée, retournée ou en litige : la paire n'est pas partie, la
// vente n'est pas de l'argent. Une vente encore « à expédier » n'est jamais
// annulée (la liste « articles à expédier » le prouve).
export const vcVenteAnnulee = (v) => !!v && !aExpedierVc(v) && etapeMotVc(v) === 'annulee';
// PARTIE : le colis a quitté le stock, PROUVÉ par le mot de Vestiaire (envoyée,
// en contrôle, livrée, terminée, versée) ou (15 nov.) par la frise du vendeur
// (`expeditionVc`). « Plus dans à expédier » seul ne prouve rien (envoyée OU
// annulée, Vestiaire ne dit pas laquelle).
export const vcVentePartie = (v) => !!v && !aExpedierVc(v) && (['en-route', 'controle', 'livree', 'terminee', 'versee'].includes(etapeMotVc(v)) || expeditionVc(v).prouvee);
// ── « VENDUE » SE PROUVE — VESTIAIRE (9 déc., §5) ────────────────────────────
// Une vente Vestiaire est PROUVÉE quand Vestiaire lui-même l'a écrite : sa liste de ventes du vendeur (`ventes`,
// `a-expedier`, lue par l'extension sur le compte de l'onglet) ou l'e-mail de vente dont la « Réf » du corps dit le
// n° du sujet (`email`, api/_lib/vestiaire-email.js). L'identité est l'identifiant de l'ARTICLE (`productId`, des
// chiffres) — jamais un titre. Une frise seule (rangée sans liste ni e-mail) n'est pas une vente ; une vente annulée,
// remboursée ou retournée n'est pas « vendue ». Lu par la feuille « Nouvelle vente » (src/venteArrivee.js).
export const SOURCES_PREUVE_VC = Object.freeze(['ventes', 'a-expedier', 'email']);
export function venteVcProuvee(v) {
  if (!objet(v) || !/^\d{3,15}$/.test(String(v.productId == null ? '' : v.productId))) return false;
  const src = Array.isArray(v.sources) ? v.sources : [];
  if (!src.some((s) => SOURCES_PREUVE_VC.includes(s))) return false;
  return !vcVenteAnnulee(v);
}

// ── « À EXPÉDIER » : L'ÉTAT LE PLUS FRAIS GAGNE (15 nov., §5) ──────────────
// Mesuré en production (15 nov.) : une vente Vestiaire EXPÉDIÉE le 7 nov. était
// encore « À envoyer · date limite passée » dans VRM. `aExpedier: true` venait de
// la liste « Articles à expédier » lue le 2 nov. (jamais relue EN ENTIER, donc
// jamais remise à faux) ; la frise lue le 15 nov. disait `sellerShipment: done`,
// `statutVc: deliveryInProgress`. Un fait plus ancien gagnait sur un plus frais.
//
// LA PREUVE D'EXPÉDITION (`expeditionVc`) : une étape de la frise du vendeur
// d'APRÈS l'envoi « done » (envoi, livraison, conformité, paiement — seul
// « done » prouve, `pending`/`ongoing`/`upcoming` ne prouvent rien), ou le statut
// de Vestiaire qui DIT la livraison en cours (`deliveryInProgress`, mesuré).
// « shipmentInProgress » est l'état MESURÉ d'une vente À ENVOYER : jamais une preuve.
// Datée par `etapesAt` (extension ≥ 5.383, l'heure où la frise a été lue).
//
// LA RÈGLE (`aExpedierVc`) — une seule, lue par Ventes, Colis, Ma journée, le Stock,
// le widget et les rappels (tous passent par ce module) :
//  · pas de `aExpedier: true` rangé ⇒ à expédier seulement si « Mes ventes » dit
//    `ACTION_NEEDED` et que rien ne prouve l'envoi (11 déc., `attendEnvoiLuVc` ci-dessous) ;
//  · `aExpedier: true` sans preuve d'expédition ⇒ à expédier (« pas su » reste
//    « pas su » : rien n'est déduit d'une absence, d'une date ou d'un délai) ;
//  · `aExpedier: true` ET une preuve d'expédition : les DEUX datées ⇒ la plus
//    fraîche gagne (une liste « à expédier » relue APRÈS la frise remet la vente
//    à expédier). Une des deux sans date (lignes rangées avant la 5.383) ⇒ la
//    preuve gagne : Vestiaire n'écrit « envoi fait » qu'APRÈS l'envoi, et ne
//    range dans « à expédier » qu'AVANT — une frise « envoi fait » a donc été lue
//    après toute liste où la vente attendait l'envoi.
// L'heure de la liste « à expédier » : `aExpedierAt` (extension ≥ 5.383, par
// vente), sinon la dernière lecture de cette liste (`lectures['a-expedier']`).
// Fonctions PURES : scripts/audit-vestiaire-a-expedier.cjs les exécute.
const ETAPES_APRES_ENVOI = ['sellerShipment', 'sellerDelivery', 'sellerConformity', 'sellerPayment'];
const STATUT_EN_LIVRAISON = /^deliveryInProgress$/i;
const msVc = (x) => { const t = Date.parse(x || ''); return Number.isFinite(t) && t > 0 ? t : 0; };
// (16 déc., vestiaire-suivi) + L'E-MAIL D'EXPÉDITION DE VESTIAIRE relié à CETTE vente par identité (sa réf, ou le n° de
// suivi EXACT rangé sur elle — api/_lib/vestiaire-expedition.js) : `expedieEmail = { at }` (l'heure de l'e-mail). Il
// prouve l'envoi comme la frise ; daté par lui. La frise lue gagne si elle prouve aussi (sa date est celle de sa lecture).
export function expeditionVc(v) {
  if (!objet(v)) return { prouvee: false, t: 0, preuve: '' };
  const e = objet(v.etapesVc);
  const etape = e ? ETAPES_APRES_ENVOI.find((k) => String(e[k] == null ? '' : e[k]).trim().toLowerCase() === 'done') : '';
  const statut = STATUT_EN_LIVRAISON.test(String(v.statutVc || '').trim());
  if (etape || statut) return { prouvee: true, t: msVc(v.etapesAt), preuve: etape || 'statut' };
  const em = objet(v.expedieEmail);
  const tEm = em ? msVc(em.at) : 0;
  if (tEm) return { prouvee: true, t: tEm, preuve: 'email' };
  return { prouvee: false, t: 0, preuve: '' };
}
export function heureAExpedierVc(v, lectures = null) {
  const propre = msVc(v && v.aExpedierAt);
  if (propre) return propre;
  const l = objet(lectures) && objet(lectures['a-expedier']);
  return l ? Math.max(msVc(l.at), msVc(l.partielleAt)) : 0;
}
// (11 déc., colis-deduits) LA VENTE DIT ELLE-MÊME QU'ELLE ATTEND L'ENVOI. Depuis la veille des ventes (extension
// 5.590), une vente Vestiaire arrive par « Mes ventes » et sa frise, plus par la liste « à expédier » (jamais relue
// depuis le 28 nov.) : `aExpedier: true` n'était plus jamais rangé, et un sac vendu le 7 déc., bordereau capté, frise
// « envoi en attente », n'était dans AUCUN « À expédier » (mesuré le 11 déc., lecture seule). La frise lue de CETTE
// vente fait foi : l'étape d'envoi du vendeur « pending », ou le statut MESURÉ « shipmentInProgress » (voir plus haut),
// sans aucune preuve d'expédition et sans mot de « Mes ventes » lu ⇒ à expédier. « Pas su » (frise pas lue) ⇒ rien de déduit.
const STATUT_ENVOI_ATTENDU = /^shipmentInProgress$/i;
export function envoiAttenduVc(v) {
  // (11 déc., fusion avec vestiaire-egalite) Le mot de « Mes ventes » (`etat`) gagne TOUJOURS : ACTION_NEEDED, c'est
  // `attendEnvoiLuVc` ; IN_PROGRESS, CANCELLED, COMPLETED… relu ⇒ rien. La frise ne parle que d'une vente SANS mot lu,
  // connue par une liste de ventes ou un e-mail (jamais une frise seule).
  if (!objet(v) || expeditionVc(v).prouvee || String(v.etat == null ? '' : v.etat).trim()) return false;
  if (!Array.isArray(v.sources) || !v.sources.some((x) => x === 'ventes' || x === 'email')) return false;
  const e = objet(v.etapesVc);
  // Annulée, remboursée, retournée ou en litige DITE ailleurs (statut ou une étape de la frise) : jamais à expédier.
  if ([v.statutVc, ...(e ? Object.values(e) : [])].some((x) => VC_VENTE_ETAPES[0][1].test(String(x == null ? '' : x)))) return false;
  const envoi = e && e.sellerShipment != null ? String(e.sellerShipment).trim().toLowerCase() : '';
  return envoi === 'pending' || STATUT_ENVOI_ATTENDU.test(String(v.statutVc || '').trim());
}
// ── « À ENVOYER » DIT PAR « MES VENTES » (11 déc., ext. 5.600.0) ─────────────
// Julien (11 déc.) : « l'extension capte pas bien le statut à expédier des ventes Vestiaire et les bordereaux ».
// Mesuré (lecture seule, formes seulement) : la page « Mes ventes » de Vestiaire ne demande plus la liste
// « articles à expédier » (`users/me/awaiting-shipping-items`, dernière lecture le 28 nov.) ; elle demande `/ots/sales`,
// sans onglet et sur l'onglet `status=ACTION_NEEDED`. Chaque vente y porte `status` (rangé dans `etat`). La vente à
// envoyer du 7 déc. y était lue `etat: 'ACTION_NEEDED'`, sa frise `sellerShipment: 'pending'`, `statutVc:
// 'shipmentInProgress'`, son bordereau RANGÉ (`vc_label_…`)… et `aExpedier: false` — seule la liste « à expédier »
// posait ce drapeau. Elle n'était donc ni dans « À envoyer », ni dans Colis, ni dans « Imprimer N bordereaux ».
// LA RÈGLE : le mot `ACTION_NEEDED` lu par l'extension dans une liste de ventes de Vestiaire (`sources` contient
// `ventes`) dit « une action du vendeur attend » ⇒ à envoyer, SAUF si une preuve d'expédition existe (`expeditionVc`,
// quelle que soit son heure : après l'envoi, ce mot nomme une AUTRE action — un retour, un contrôle). Le mot vient de
// Vestiaire, jamais déduit d'une absence ; une relecture qui écrit un autre mot (IN_PROGRESS, CANCELLED…) le remplace.
// `actionVc` (le `action.type` de la vente, extension ≥ 5.600) dit QUELLE action, sans rien changer au verdict :
// `gesteVc` en tire le geste à l'écran (« Confirme la vente sur Vestiaire » ou « envoyer »), '' = pas dit.
const VC_ETAT_ACTION = /^ACTION_NEEDED$/;
export function attendEnvoiLuVc(v) {
  if (!objet(v) || !Array.isArray(v.sources) || !v.sources.includes('ventes')) return false;
  return VC_ETAT_ACTION.test(String(v.etat == null ? '' : v.etat).trim());
}
export function gesteVc(v) {
  const a = String((objet(v) && v.actionVc) || '').trim();
  if (!a) return '';
  if (/confirm|accept|valid|approve/i.test(a)) return 'confirmer';
  if (/ship|send|label|print|dispatch|drop|deposit|envoi|exp[ée]di/i.test(a)) return 'envoyer';
  return '';
}
export function aExpedierVc(v, lectures = null) {
  if (!objet(v)) return false;
  const p = expeditionVc(v);
  // (11 déc.) les deux preuves sœurs : le mot ACTION_NEEDED de « Mes ventes » (vestiaire-egalite) OU la frise « envoi en attente » (colis-deduits).
  if (v.aExpedier !== true) return !p.prouvee && (attendEnvoiLuVc(v) || envoiAttenduVc(v));
  if (!p.prouvee) return true;
  const ae = heureAExpedierVc(v, lectures);
  return !!(p.t && ae && ae > p.t);
}
// La vente telle que les écrans la lisent : `aExpedier` = la règle ci-dessus (le mot
// rangé reste dans `aExpedierLu`), et l'heure de la liste « à expédier » posée sur la
// vente (`aExpedierAt`) pour qu'un appel SANS `lectures` rende le même verdict.
// Idempotente : `aExpedierVc(venteVcFraiche(v, l)) === aExpedierVc(v, l)`.
export function venteVcFraiche(v, lectures = null) {
  if (!objet(v)) return v;
  const ae = heureAExpedierVc(v, lectures);
  return { ...v, aExpedierLu: v.aExpedier === true, aExpedier: aExpedierVc(v, lectures), ...(ae ? { aExpedierAt: new Date(ae).toISOString() } : {}) };
}

// ── L'IDENTITÉ (§5) ─────────────────────────────────────────────────────────
// (2 nov., soir) `auto` = les numéros que VRM a DONNÉS aux annonces Vestiaire
// qui n'en portaient pas (`main.vrm_vc_numeros`, src/numerosVestiaire.js) : une
// identité par `productId`, après le lien posé par VRM et la référence lue.
// La vente hérite du N° de SON annonce (même produit). Absent ⇒ comme avant.
export const numAutoVc = (auto, id) => {
  const e = id != null && objet(auto) ? auto[String(id)] : null;
  return e == null ? '' : (typeof e === 'object' ? String(e.numero == null ? '' : e.numero) : String(e));
};
// (3 nov.) LA LIAISON POSÉE PAR SON CLIC (`main.vrm_vc_liens`, src/lienVestiaire.js) :
// { [productId]: { numero, item, de, at, ecrit } } — l'annonce Vestiaire est le
// MÊME article que l'annonce Vinted `item`, elle porte SON N° (`numero`). Elle
// prend la place du N° que VRM avait donné au produit (`auto`), qui n'est jamais
// effacé (il reste servi, jamais redonné) : défaire la liaison le rend.
// Une entrée illisible est ignorée (rien n'est deviné).
export function numerosVcAvecLiens(auto, liensMain) {
  const out = { ...(objet(auto) || {}) };
  for (const [id, e] of Object.entries(objet(liensMain) || {})) {
    if (!objet(e) || !/^[\w-]{1,40}$/.test(String(id))) continue;
    const n = cleNum(e.numero == null ? '' : String(e.numero));
    if (n) out[String(id)] = { numero: String(e.numero), lie: true };
  }
  return out;
}
export const numVcVente = (v, liens, auto) => cleNum((v && v.productId && objet(liens) && liens[v.productId]) || (v && v.ref) || (v && v.productId ? numAutoVc(auto, v.productId) : '') || '');
export const numVcAnnonce = (id, it, liens, auto) => cleNum((id != null && objet(liens) && liens[String(id)]) || (it && it.ref) || numAutoVc(auto, id) || '');

// ── L'ARGENT ────────────────────────────────────────────────────────────────
// Le NOM de la clé dit que c'est ce que le vendeur reçoit (versement, gain,
// net vendeur…). « price », « amount », « total » seuls ne le disent pas.
// (2 nov.) `vousGagnez` : « Vous gagnez » de l'email de vente Vestiaire
// (api/_lib/vestiaire-email.js) — la même valeur que `sellerEarning`, mesurée.
// (11 nov.) ni `sellerPrice` (le PRIX DE VENTE, avant commission — §8 vcprixvente) ni `sellerAmount` : ils ne disent pas « versé ».
export const CLE_RECU_VC = /payout|earning|vous.?gagnez|net.?(amount|price|seller|vendeur)|seller.?(net|payout|revenue|earning)|amount.?to.?(seller|receive|pay)|you.?(get|receive|earn)|to.?receive|versement|vers[ée]|gain/i;
export function montantRecuVc(v) {
  const m = v && objet(v.montant);
  if (!m || typeof m.valeur !== 'number' || !isFinite(m.valeur) || m.valeur < 0) return { eur: null, raison: 'montant pas lu' };
  if (!CLE_RECU_VC.test(String(m.cle || ''))) return { eur: null, raison: 'montant pas sûr' };
  if (String(m.devise || '').toUpperCase() !== 'EUR') return { eur: null, raison: m.devise ? 'autre devise' : 'devise non dite' };
  return { eur: Math.round(m.valeur * 100) / 100, raison: '' };
}
// (11 nov. soir, Julien : « sur Vestiaire Collective, je veux voir les frais que la plateforme
// prend ») LES FRAIS VESTIAIRE D'UNE VENTE, LUS, jamais devinés : prix de vente affiché
// (`prixVente`, clé `sellerPrice`, extension 5.340/5.364) − ce que Vestiaire te verse
// (`montant`, clé `sellerEarning`, `montantRecuVc`). Les DEUX lus en euros, sous ces clés-là,
// et prix ≥ versé ; sinon `{ lu:false, raison }` (« frais pas lus » à l'écran, jamais 0).
// Centimes entiers : aucun arrondi flottant. Exécuté par scripts/audit-frais-vestiaire.cjs.
export function fraisVc(v) {
  const pv = v && objet(v.prixVente);
  const m = v && objet(v.montant);
  if (!pv || typeof pv.valeur !== 'number' || !isFinite(pv.valeur) || pv.valeur <= 0) return { lu: false, raison: 'prix de vente pas lu' };
  if (String(pv.cle || '') !== 'sellerPrice' || String(pv.devise || '').toUpperCase() !== 'EUR') return { lu: false, raison: 'prix de vente pas sûr' };
  const recu = montantRecuVc(v);
  if (recu.eur == null) return { lu: false, raison: recu.raison };
  if (!/earning/i.test(String((m && m.cle) || ''))) return { lu: false, raison: 'montant reçu pas sûr' };
  const cPrix = Math.round(pv.valeur * 100), cVerse = Math.round(recu.eur * 100);
  if (cVerse > cPrix) return { lu: false, raison: 'versé plus haut que le prix' };
  const cFrais = cPrix - cVerse;
  return { lu: true, raison: '', cPrix, cVerse, cFrais, prix: cPrix / 100, verse: cVerse / 100, frais: cFrais / 100, pct: Math.round(cFrais * 1000 / cPrix) / 10 };
}
// (18 déc., décision de Julien — revue de lancement B1) LE CHIFFRE D'AFFAIRES D'UNE VENTE VESTIAIRE = SON PRIX DE VENTE
// (brut) : une micro-entreprise déclare le prix encaissé, la commission de Vestiaire est une CHARGE, pas une déduction.
// Lu, jamais déduit du versé : `prixVente` sous la clé `sellerPrice` (extension 5.340) ou « Votre prix de vente » de
// l'e-mail (sans clé, api/_lib/vestiaire-email.js), en euros, > 0, jamais sous le versé quand il est lu. Sinon
// `{ eur: null, raison }` : la vente est mise à part et NOMMÉE dans le CA déclaré — jamais le versé à sa place.
// Exécuté par scripts/audit-ca-brut.cjs.
export function caBrutVc(v) {
  const pv = v && objet(v.prixVente);
  if (!pv || typeof pv.valeur !== 'number' || !isFinite(pv.valeur) || pv.valeur <= 0) return { eur: null, raison: 'prix de vente pas lu' };
  const cle = String(pv.cle == null ? '' : pv.cle);
  if (cle && cle !== 'sellerPrice') return { eur: null, raison: 'prix de vente pas sûr' };
  if (String(pv.devise || '').toUpperCase() !== 'EUR') return { eur: null, raison: pv.devise ? 'autre devise' : 'devise non dite' };
  const c = Math.round(pv.valeur * 100), recu = montantRecuVc(v);
  if (recu.eur != null && Math.round(recu.eur * 100) > c) return { eur: null, raison: 'versé plus haut que le prix' };
  return { eur: c / 100, raison: '' };
}
// La date de versement : seulement une clé qui la PORTE (jamais la date de la
// vente, jamais l'heure de lecture). 0 = pas su.
// (1er déc., « Vestiaire nickel ») Vestiaire ÉCRIT ses dates de frise en toutes lettres (« 23 novembre 2026 », mesuré
// sur `contents/timeline/seller` : `header.date`, `steps.*.displayDate`) : `Date.parse` ne les lit pas. Une date de
// versement écrite ainsi (ou abrégée « 23 nov. 2026 », ou « 1er ») est lue au jour dit, à midi (heure de Paris approchée :
// seul le jour compte) ; ISO comme avant ; toute autre forme ⇒ 0 (« pas su »), jamais devinée.
const MOIS_VC = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
export function dateEcriteVc(texte) {
  const brut = String(texte == null ? '' : texte).trim();
  if (!brut) return 0;
  const m = /^(\d{1,2})(?:er)?\s+([a-zA-ZéûèêôîàçÉÛ]+)\.?\s+(\d{4})$/.exec(brut.replace(/\s+/g, ' '));
  if (m) {
    const mot = m[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const exact = MOIS_VC.indexOf(mot);
    const pref = mot.length < 3 ? [] : MOIS_VC.map((x, i) => (x.startsWith(mot) ? i : -1)).filter((i) => i >= 0);
    const k = exact >= 0 ? exact : (pref.length === 1 ? pref[0] : -1);   // « jui » : juin ou juillet ⇒ pas su
    const j = +m[1], a = +m[3];
    if (k < 0 || j < 1 || j > 31) return 0;
    const t = Date.UTC(a, k, j, 11);
    return Number.isFinite(t) && new Date(t).getUTCDate() === j ? t : 0;   // « 31 novembre » ⇒ pas su
  }
  if (!/^\d{4}-\d{2}-\d{2}/.test(brut)) return 0;   // « jui 2026 » : Date.parse rendrait le 1er janvier
  const t = Date.parse(brut);
  return Number.isFinite(t) && t > 0 ? t : 0;
}
export const dateVersementVc = (v) => dateEcriteVc(v && v.verseLe);
// (1er déc., « Vestiaire nickel ») L'ARGENT D'UNE VENTE VESTIAIRE EST VERSÉ quand Vestiaire le DIT, par l'une de ses deux
// lectures : le mot de la liste « Mes ventes » (`etat` : versée / terminée) OU l'étape « paiement » de la frise du vendeur
// (`etapesVc.sellerPayment === 'done'`), ou une date de versement lue. Avant, seul le mot comptait : une vente dont la
// frise disait « payée » mais dont la liste n'avait pas été relue sortait de « l'argent à venir » (qui lit la frise) SANS
// entrer dans le reçu ni dans « à dater » — de l'argent qui disparaissait de tous les totaux (§5). Annulée ⇒ jamais.
export const vcArgentVerse = (v) => !!v && !vcVenteAnnulee(v) && (['versee', 'terminee'].includes(etapeMotVc(v))
  || String((objet(v.etapesVc) || {}).sellerPayment || '').trim().toLowerCase() === 'done' || dateVersementVc(v) > 0);
// (13 nov., 5.374) Une date que Vestiaire écrit SANS fuseau (« 2026-11-02 14:17:41 », mesuré sur
// `/ots/sales`) est l'heure de PARIS : lue comme telle partout — le serveur (UTC) la lisait une heure
// trop tard (deux en été), Safari pouvait ne pas la lire du tout. Une date avec son fuseau, ou un jour
// seul, comme avant. Autre forme ⇒ 0 (« pas su »).
const decalageParisMin = (ms) => {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000);
  } catch (_) { return null; }
};
export function tempsVc(texte) {
  const s = String(texte == null ? '' : texte).trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d{1,6})?$/.exec(s);
  if (m) {
    const naif = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    let off = decalageParisMin(naif); if (off == null) return 0;
    off = decalageParisMin(naif - off * 60000); if (off == null) return 0;
    const t = naif - off * 60000;
    return Number.isFinite(t) && t > 0 ? t : 0;
  }
  const t = Date.parse(s);
  return Number.isFinite(t) && t > 0 ? t : 0;
}
export const dateVenteVc = (v) => tempsVc(v && v.date);

// Les ventes rangées, en liste, avec leur N° (identité seule). `null` = pas su.
export function ventesVcDe(d) {
  if (d === undefined) return undefined;
  if (!d) return null;
  const ventes = objet(d.ventes);
  if (!ventes) return d.ventes == null ? [] : null;
  const liens = objet(d.liens) || {};
  // (15 nov.) `aExpedier` = l'état le plus frais (`venteVcFraiche`) : tous les consommateurs de cette liste lisent la règle.
  return Object.entries(ventes).filter(([, v]) => objet(v)).map(([id, v]) => ({ ...venteVcFraiche(v, d.lectures), id: String(id), num: numVcVente(v, liens, d.auto) }));
}

// ── LES COLIS À ENVOYER ─────────────────────────────────────────────────────
// Lus dans la liste « articles à expédier » (`aExpedier`). La date limite est
// celle que Vestiaire écrit (`limite`) ; sans elle, à poster sans date — jamais
// « en retard ». Les jours se comptent à l'heure de PARIS (même règle qu'eBay).
export function colisVcAPoster(d, maintenant = Date.now()) {
  if (d === undefined) return undefined;
  if (!d) return null;
  const ventes = objet(d.ventes);
  if (!ventes) return d.ventes == null ? [] : null;
  const liens = objet(d.liens) || {};
  // (2 nov., soir) « Colis fait » posé par lui (`main.vrm_vc_colis_done`,
  // { [id de vente]: ts }) : le colis sort de « à poster », comme Vinted et
  // Leboncoin. Vestiaire le dira « envoyée » ensuite.
  const fait = objet(d.fait) || {};
  // (8 nov.) PARTI, PROUVÉ CHEZ LE TRANSPORTEUR (api/_lib/depart-colis.js) : une
  // vente encore « à expédier » chez Vestiaire (pas relu) dont le n° de suivi
  // EXACT a été pris en charge sort de « à poster » — un état DÉDUIT, recalculé,
  // jamais écrit. `d.departs` absent ou illisible ⇒ rien ne change (pas su).
  const parti = departsVc(d, ventes);
  return Object.entries(ventes).filter(([id, v]) => objet(v) && aExpedierVc(v, d.lectures) && !fait[String(id)] && !parti.has(String(id))).map(([id, v]) => {
    const t = Date.parse(v.limite || '');
    return {
      id: String(id), num: numVcVente(v, liens, d.auto), productId: v.productId == null ? '' : String(v.productId), limite: v.limite || '', suivi: v.suivi || '', transporteur: v.transporteur || '',
      etiquette: v.etiquette === true ? true : v.etiquette === false ? false : null, date: v.date || '',
      jours: Number.isFinite(t) ? joursAvant(t, maintenant) : null,
      // (2 nov., 5.316) pour l'affichage seulement — jamais une identité (§5).
      titre: typeof v.titre === 'string' ? v.titre : '', photo: typeof v.photo === 'string' ? v.photo : '',
      bordereau: v.bordereau && typeof v.bordereau === 'object' && typeof v.bordereau.id === 'string' ? v.bordereau : null,
      // (2 nov., soir) pour la ligne de Colis, comme celle de Vinted : ce que
      // Vestiaire verse (`montantRecuVc` le juge), le compte de l'onglet.
      montant: objet(v.montant) ? v.montant : null, compte: typeof v.compte === 'string' ? v.compte : '',
      // (11 déc.) le PRIX DE VENTE lu (`sellerPrice`, extension 5.340) pour la rangée « À envoyer » ; absent ⇒ null (jamais le versé).
      prixVente: objet(v.prixVente) ? v.prixVente : null, sources: Array.isArray(v.sources) ? v.sources.slice() : [],
      // (10 déc., ventes-email-plateformes) connue PAR E-MAIL seulement (aucune lecture de Vestiaire) : « Reçue par e-mail ».
      parEmail: Array.isArray(v.sources) && v.sources.length > 0 && v.sources.every((s) => s === 'email'),
      // (11 déc.) le geste que Vestiaire attend, s'il est dit (`gesteVc`) : 'confirmer' | 'envoyer' | ''.
      geste: gesteVc(v),
      // (11 déc., vestiaire-egalite) l'IDENTIFIANT de l'acheteur lu sur SA frise (extension 5.610) : la photo et le pseudo se
      // retrouvent par lui seul (src/vestiaire/acheteurVc.js) ; '' = pas su.
      acheteurId: typeof v.acheteurId === 'string' && /^\d{3,12}$/.test(v.acheteurId) ? v.acheteurId : '',
    };
  }).sort((a, z) => String(a.limite || '9999').localeCompare(String(z.limite || '9999')));
}
// (8 nov.) Les ventes Vestiaire « à expédier » PARTIES d'après le transporteur :
// Map id de vente → preuve ({ suivi, carrier, nom, at, phrase }). Identité : le
// n° de suivi exact ; un n° porté par deux ventes (ou par un achat Vestiaire,
// `d.achats`) est ambigu ⇒ rien.
// (4 déc.) `toutes` : aussi les ventes qui ne sont plus « à expédier » (le statut de la ligne, `etatVenteVc`, la même
// règle que le panneau) ; par défaut, celles « à expédier » seulement (Colis, Ma journée, le widget).
export function departsVc(d, ventesObj = null, { toutes = false } = {}) {
  const out = new Map();
  const ventes = ventesObj || objet(d && d.ventes);
  if (!ventes || !d || !d.departs) return out;
  const liste = Object.entries(ventes).filter(([, v]) => objet(v) && v.suivi).map(([id, v]) => ({ cle: id, suivi: v.suivi }));
  const entrants = new Set(Object.values(objet(d.achats) || {}).map((a) => normaliserSuivi(a && a.suivi)).filter(Boolean));
  const ambigus = suivisAmbigus(liste, entrants);
  for (const [id, v] of Object.entries(ventes)) {
    if (!objet(v) || (!toutes && !aExpedierVc(v, d.lectures)) || !v.suivi) continue;
    const p = departProuve(v.suivi, d.departs, { venteMs: Date.parse(v.date || '') || null, ambigus });
    if (p) out.set(String(id), p);
  }
  return out;
}
// Les ventes « parties d'après le transporteur », pour la ligne « Déjà postés »
// de Colis (la raison dite : « Chronopost l'a pris en charge le 7 nov. »).
export function colisVcPartisLus(d, maintenant = Date.now()) {
  if (!d || !objet(d.ventes) || !d.departs) return [];
  const parti = departsVc(d);
  if (!parti.size) return [];
  return (colisVcAPoster({ ...d, departs: null, fait: {} }, maintenant) || []).filter((v) => parti.has(v.id)).map((v) => ({ ...v, depart: parti.get(v.id) }));
}
// Les nombres du widget et des rappels : total · en retard · aujourd'hui ·
// demain · sans date limite. `null`/`undefined` restent ce qu'ils sont.
export function resumeColisVc(liste) {
  if (!Array.isArray(liste)) return liste;
  let overdue = 0, today = 0, tomorrow = 0, sansLimite = 0;
  for (const x of liste) { if (x.jours == null) { sansLimite++; continue; } if (x.jours < 0) overdue++; else if (x.jours === 0) today++; else if (x.jours === 1) tomorrow++; }
  return { total: liste.length, overdue, today, tomorrow, sansLimite };
}

// ── L'ÉTAT D'UNE ANNONCE ────────────────────────────────────────────────────
// Le mot que Vestiaire écrit, rangé dans une famille qu'on sait dire. Un mot
// qu'aucune famille ne reconnaît reste « autre » (jamais deviné) ; une VENTE
// lue (même identifiant d'article) prouve « vendue ». Une annonce plus vue
// depuis plus de 24 h dans une liste relue ⇒ « à confirmer » (rien retiré).
// (22 nov., Julien : « sur Vestiaire, voir quand une annonce est en attente de validation ») LA MODÉRATION.
// Mesuré en production le 22 nov. (noms de clés seulement) :
//   · `users/me/product-listings` : chaque annonce est une enveloppe `{ type, [type]: {…} }` ; le mot rangé
//     dans `statut` est ce `type`. Chez lui, les 3 annonces lues disent « published » : le mot d'une annonce
//     EN ATTENTE n'a JAMAIS été vu (aucune annonce en attente ce jour-là) ;
//   · `users/me/products/count` : les COMPTEURS de Vestiaire, sous ces noms — `productOnSale`,
//     `productWaitingPicture`, `productWaitingValidation`, `productSold`, `productRefused`, `productUnreceived`.
// Les familles ci-dessous suivent CE vocabulaire (waiting validation / waiting picture / refused) ; un mot
// qu'aucune ne reconnaît reste « autre » et s'écrit tel quel — jamais deviné. « Refusée » et « à corriger »
// ne sont PAS « retirée » : la paire est toujours chez lui (présente), seulement pas en ligne.
// ⚠️ L'ordre compte : « waiting picture » avant « waiting » ; « unpublished » avant « published ».
export const VC_ANNONCE_ETATS = [
  ['vendue', /sold|vendu/i, 'Vendue'],
  ['retiree', /withdraw|retir|delet|supprim|archiv|expir|inactiv|unpublish|deactiv|cancel|annul|unreceived/i, 'Retirée'],
  ['refusee', /invalid|reject|refus/i, 'Refusée par Vestiaire'],
  ['corriger', /waiting.?(picture|photo)|(picture|photo).?(waiting|missing|required)|to.?(fix|correct|complete)|action.?required|need.?(change|correction|edit)|incomplet|corriger/i, 'À corriger'],
  ['attente', /pending|review|moderat|curation|waiting|attente|submitted|soumis|draft|brouillon|to.?validate|validation/i, 'En attente de validation'],
  ['en-ligne', /on.?sale|online|en.?ligne|published|publi[ée]|active|live|en.?vente|for.?sale|selling|approved|valid/i, 'En ligne'],
];
// Les états de modération : l'annonce est PRÉSENTE (la paire est chez lui) mais PAS EN LIGNE.
export const VC_MODERATION = ['attente', 'corriger', 'refusee'];
// Le SEUL état de modération qui appelle un geste de sa part (ambre, §7) : « à corriger ».
export const vcModerationGeste = (etat) => etat === 'corriger';
// La modération d'une annonce : 'attente' | 'corriger' | 'refusee' | '' (en ligne, vendue, retirée, pas dit, autre).
export const moderationVc = (it, capturedAt) => { const e = etatAnnonceVcBrut(it, false, capturedAt); return VC_MODERATION.includes(e) ? e : ''; };
// LES COMPTEURS DE VESTIAIRE pour un compte (`vc_listings.compteurs[compte]`, écrits par l'extension depuis
// `users/me/products/count`) : `null` = jamais lus (« pas su », jamais 0). Chaque nombre est un entier ≥ 0 lu
// sous SON nom, ou `null`. `inconnues` : les annonces que Vestiaire compte en attente / à corriger / refusées
// SANS qu'aucune annonce lue ne porte cet état (Vestiaire donne le nombre, pas encore laquelle).
export function compteursVc(lst, compte, maintenant = Date.now()) {
  const d = objet(lst), tous = d && objet(d.compteurs);
  const c = tous && objet(tous[String(compte == null ? '' : compte)]);
  if (!c) return null;
  const n = (x) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : null);
  const at = Date.parse(c.at || '');
  const out = { enVente: n(c.enVente), attente: n(c.attenteValidation), photos: n(c.attentePhoto), refusees: n(c.refusees), vendues: n(c.vendues), at: Number.isFinite(at) ? at : null, vieux: !(Number.isFinite(at) && maintenant - at <= 24 * 3600e3) };
  const lus = { attente: 0, corriger: 0, refusee: 0 };
  for (const it of Object.values(objet(d.items) || {})) {
    if (!objet(it) || (it.compte && String(it.compte) !== String(compte))) continue;
    const m = moderationVc(it, d.capturedAt); if (m) lus[m] += 1;
  }
  out.lus = lus;
  out.inconnues = { attente: out.attente == null ? null : Math.max(0, out.attente - lus.attente), photos: out.photos == null ? null : Math.max(0, out.photos - lus.corriger), refusees: out.refusees == null ? null : Math.max(0, out.refusees - lus.refusee) };
  return out;
}
// Ce que Vestiaire a TRANCHÉ entre deux lectures de la MÊME annonce (son identifiant) : « validee » (elle
// attendait, elle est en ligne), « refusee », « corriger ». Jamais déduit d'une disparition : il faut le
// NOUVEAU mot. Même mot, mot vide, ou annonce jamais vue en attente ⇒ `''` (rien n'est annoncé).
export function transitionModerationVc(motAvant, motApres) {
  const fam = (m) => { const b = String(m || '').trim(); if (!b) return ''; const f = VC_ANNONCE_ETATS.find(([, re]) => re.test(b)); return f ? f[0] : 'autre'; };
  const a = fam(motAvant), b = fam(motApres);
  if (!a || !b || a === b) return '';
  if ((a === 'attente' || a === 'corriger') && b === 'en-ligne') return 'validee';
  if ((a === 'attente' || a === 'corriger') && b === 'refusee') return 'refusee';
  if (a === 'attente' && b === 'corriger') return 'corriger';
  return '';
}
export function etatAnnonceVcBrut(it, vendueParVente, capturedAt) {
  if (vendueParVente) return 'vendue';
  const brut = String((it && it.statut) || '').trim();
  const vu = Date.parse((it && it.vuAt) || ''), lu = Date.parse(capturedAt || '');
  if (isFinite(vu) && isFinite(lu) && lu - vu > 24 * 3600e3 && !(brut && VC_ANNONCE_ETATS.slice(0, 3).some(([, re]) => re.test(brut)))) return 'a-confirmer';
  if (!brut) return 'pas-dit';
  const f = VC_ANNONCE_ETATS.find(([, re]) => re.test(brut));
  return f ? f[0] : 'autre';
}
// Les annonces Vestiaire PROUVÉES en ligne, par N° (identité seule) : Map N° →
// [{ id, titre }]. Une lecture de plus de 24 h n'est pas une preuve (« à
// confirmer », §5 « En ligne ») : la carte est alors vide et `vieille` le dit.
export function annoncesVcEnLigne(lst, ventes, maintenant = Date.now()) {
  const out = new Map();
  const d = objet(lst);
  if (!d || !objet(d.items)) return { parNum: out, vieille: false, lue: false };
  const lu = Date.parse(d.capturedAt || '');
  const vieille = !(Number.isFinite(lu) && maintenant - lu <= 24 * 3600e3);
  const vendus = new Set();
  for (const v of Object.values(objet(ventes) || {})) if (v && v.productId && !vcVenteAnnulee(v)) vendus.add(String(v.productId));
  if (vieille) return { parNum: out, vieille: true, lue: true };
  for (const [id, it] of Object.entries(d.items)) {
    if (!objet(it)) continue;
    const num = numVcAnnonce(id, it, d.liens, d.auto);
    if (!num || etatAnnonceVcBrut(it, vendus.has(String(id)), d.capturedAt) !== 'en-ligne') continue;
    if (!out.has(num)) out.set(num, []);
    out.get(num).push({ id: String(id), titre: String(it.titre || '') });
  }
  return { parNum: out, vieille: false, lue: true };
}

// ── LE STOCK : CE QUI EST PARTI, CE QUI RESTE À POSTER ─────────────────────
// Par IDENTITÉ seulement (`num` de `ventesVcDe`). Partie = PROUVÉE par le mot
// de Vestiaire (`vcVentePartie`) ; « à expédier » = encore à poster (la paire
// reste) ; annulée, mot inconnu, sans identité ⇒ rien. `null` ⇒ rien (pas su).
export function stockVestiaire(liste) {
  const aPoster = new Set(), sorties = [];
  if (!Array.isArray(liste)) return { aPoster, sorties };
  for (const v of liste) {
    const cle = cleNum((v && v.num) || '');
    if (!cle || vcVenteAnnulee(v)) continue;
    if (aExpedierVc(v)) aPoster.add(cle);
    else if (vcVentePartie(v)) sorties.push({ v, num: v.num, cle });
  }
  return { aPoster, sorties };
}

// ── « VENDUS AILLEURS · ANNONCES À RETIRER », LA PART DE VESTIAIRE ──────────
// Les annonces Vestiaire (actives seulement si PROUVÉES en ligne par une lecture
// de moins de 24 h ; vendue/retirée ⇒ inactives ; le reste ⇒ `null`, « non
// confirmé », nommé) et les ventes Vestiaire engagées, par identité. Une vente
// sans identité n'est jamais rapprochée : elle est NOMMÉE dans `manques`.
// Entrées : `lst` = `vc_listings` ({ items, liens, capturedAt }) ou null ;
// `ventes` = `vc_ventes.ventes`. Rend { annonces, ventes, manques } dans la
// forme de `articlesVendusAilleurs` (src/bilanSynchronisation.js).
// (11 nov., lot vocabulaire-article) `mots` : « paire » / « article » du vendeur (l'app passe `motsVendeur()`) ; absent ⇒ le texte d'avant.
export function retraitsVestiaire({ lst, ventes, maintenant = Date.now(), mots = null } = {}) {
  const annonces = [], vs = [], manques = [];
  const vv = objet(ventes) || {};
  const liens = (objet(lst) && objet(lst.liens)) || {};
  const vendus = new Set(Object.values(vv).filter((v) => v && v.productId && !vcVenteAnnulee(v)).map((v) => String(v.productId)));
  const lu = Date.parse((lst && lst.capturedAt) || '');
  const vieille = !(Number.isFinite(lu) && maintenant - lu <= 24 * 3600e3);
  let inconnu = 0;
  for (const [id, it] of Object.entries((objet(lst) && objet(lst.items)) || {})) {
    if (!objet(it)) continue;
    const num = numVcAnnonce(id, it, liens, lst.auto);
    if (!num) continue;
    const etat = etatAnnonceVcBrut(it, vendus.has(String(id)), lst.capturedAt);
    const active = (etat === 'vendue' || etat === 'retiree') ? false : (etat === 'en-ligne' && !vieille) ? true : null;
    if (active === null) inconnu++;
    annonces.push({ id: String(id), numero: num, plateforme: 'Vestiaire', compte: String(it.compte || ''), compteNom: 'Vestiaire', titre: String(it.titre || ''), photo: it.photo || null,
      capture: lst.capturedAt || null, active, lien: null, onglet: 'plat_vestiaire' });
  }
  if (inconnu) manques.push(`état de ${inconnu} annonce${inconnu > 1 ? 's' : ''} Vestiaire non confirmé${vieille ? ' (lecture de plus de 24 h)' : ''}`);
  let sansIdentite = 0;
  for (const [id, v] of Object.entries(vv)) {
    if (!objet(v) || vcVenteAnnulee(v)) continue;
    const num = numVcVente(v, liens, lst && lst.auto);
    if (!num) { sansIdentite++; continue; }
    vs.push({ id: 'vc:' + String(id), numero: num, plateforme: 'Vestiaire', engagee: true });
  }
  if (sansIdentite) manques.push(`${sansIdentite} vente${sansIdentite > 1 ? 's' : ''} Vestiaire sans référence VRM-n° (VRM ne devine pas ${(mots && mots.le) || 'l’article'})`);
  return { annonces, ventes: vs, manques };
}
