// ─────────────────────────────────────────────────────────────────────────────
// LA LIVRAISON eBAY DANS VRM (28 nov. 2026, lot `ebay-livraison`) — règles PURES
// partagées par l'app et le serveur (§11). Julien : « oui, fais tout » aux cinq
// points : colis eBay dans À envoyer, étiquette depuis VRM, suivi automatique,
// livraison préréglée à la mise en ligne, port de l'acheteur pour info.
//
// ⚠️⚠️ §2.8 — SUR eBAY C'EST L'ACHETEUR QUI PAIE LE BORDEREAU. Son compte est en
// livraison GÉRÉE par eBay : l'acheteur paie le port à eBay, eBay fournit
// l'étiquette prépayée. VRM n'achète JAMAIS une étiquette :
//   · aucun appel à l'API Logistics d'eBay (`/sell/logistics/…` :
//     `shipping_quote`, `create_from_shipping_quote` — qui ACHÈTE l'étiquette —,
//     `download_label_file`, qui ne sert qu'une étiquette achetée par l'API) ;
//     `fetchAvecDelai` refuse ces adresses (`estAchatEtiquette`), et
//     scripts/audit-ebay-livraison.cjs le prouve en l'exécutant ;
//   · l'étiquette déjà payée par l'acheteur se prend DANS eBay
//     (`lienEtiquette`, la page « expédier » de CETTE commande) ou arrive par
//     e-mail (`lireEtiquetteEbay`, rangée `email_bordebay_{n° de commande}`) ;
//   · le port payé par l'acheteur (`portAcheteurEbay`) se DIT, pour info : il
//     n'est ni une recette ni une charge (`montantRecuEbay` ne le lit pas).
//
// Identité (§5) : le N° DE COMMANDE eBay (forme `12-34567-89012`), le n° de
// suivi. Jamais le titre : 50 commandes au même titre ne se confondent pas.
// Rien n'a été mesuré sur une vraie commande (0 commande eBay en base au
// 28 nov., 0 e-mail d'étiquette eBay) : les noms viennent de la documentation
// de l'API Fulfillment (`shippingStep`, `shipByDate`, `shipping_fulfillment`).
// ─────────────────────────────────────────────────────────────────────────────
import { limiteDepuisInstant } from './limite-envoi.js';
import { limiteEnvoiEbay } from './ebay-a-expedier.js';

// ── 1. AUCUN ACHAT D'ÉTIQUETTE ─────────────────────────────────────────────
// La liste et la garde vivent dans `fetch-delai.js` (le seul `fetch` du serveur, sans autre import : les audits qui
// copient une partie d'api/_lib/ le chargent seul) ; elles sont redonnées ici.
export { ACHAT_ETIQUETTE_INTERDIT, estAchatEtiquette } from './fetch-delai.js';

// ── 2. LA DATE LIMITE D'ENVOI LUE (handling time ⇒ `shipByDate`) ───────────
// La plus proche des lignes de la commande (`limiteEnvoiEbay`), en jour et heure
// de PARIS, forme de api/_lib/limite-envoi.js (`limite: 'ebay'`, une limite LUE).
export function limiteEbay(o, maintenant = Date.now()) {
  const ms = limiteEnvoiEbay(o);
  return ms == null ? null : limiteDepuisInstant(ms, maintenant);
}

// ── 3. LE TRANSPORTEUR ─────────────────────────────────────────────────────
// Le texte LU chez eBay (jamais deviné) : le transporteur d'une expédition
// (`shippingCarrierCode`), sinon celui que l'acheteur a choisi
// (`fulfillmentStartInstructions[].shippingStep.shippingCarrierCode`, puis
// `shippingServiceCode`). « MONDIAL_RELAY » ⇒ « mondial relay » : l'app le
// range avec SA table (`transporteurDuColis`). Rien lu ⇒ ''.
const texteCode = (v) => String(v == null ? '' : v).replace(/[_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim().slice(0, 60);
export function transporteurEbay(o, suivis = null) {
  const s = (Array.isArray(suivis) ? suivis : []).find((x) => x && x.transporteur);
  if (s) return texteCode(s.transporteur);
  for (const f of (Array.isArray(o && o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions : [])) {
    const st = (f && f.shippingStep) || {};
    if (st.shippingCarrierCode) return texteCode(st.shippingCarrierCode);
    if (st.shippingServiceCode) return texteCode(st.shippingServiceCode);
  }
  return '';
}

// ── 4. LES N° DE SUIVI (getShippingFulfillments) ───────────────────────────
// `GET /sell/fulfillment/v1/order/{orderId}/shipping_fulfillment` ⇒
// `{ fulfillments: [{ fulfillmentId, shipmentTrackingNumber, shippingCarrierCode,
//   shippedDate }] }`. Des SCALAIRES seulement (aucune adresse). Réponse
// illisible ⇒ null (« pas su »), jamais [].
const SUIVI_FORME = /^[A-Za-z0-9][A-Za-z0-9 -]{3,99}$/;
export function suivisDeFulfillments(json) {
  if (!json || typeof json !== 'object' || !Array.isArray(json.fulfillments)) return null;
  const out = [], vus = new Set();
  for (const f of json.fulfillments) {
    if (!f || typeof f !== 'object') continue;
    const n = String(f.shipmentTrackingNumber || '').trim();
    if (!SUIVI_FORME.test(n)) continue;
    const k = n.toUpperCase().replace(/[\s-]+/g, '');
    if (vus.has(k)) continue; vus.add(k);
    const t = Date.parse(String(f.shippedDate || ''));
    out.push({ numero: n.slice(0, 100), transporteur: String(f.shippingCarrierCode || '').slice(0, 50), expedieLe: Number.isFinite(t) ? new Date(t).toISOString() : null });
  }
  return out;
}

// Les commandes dont il faut (re)lire les suivis, les plus récentes d'abord :
// parties ou en cours d'envoi (`orderFulfillmentStatus` IN_PROGRESS/FULFILLED),
// vendues il y a 45 jours au plus, et dont l'expédition n'est pas déjà rangée
// (même nombre d'expéditions qu'eBay annonce, `fulfillmentHrefs`) — ou rangée
// SANS n° il y a plus d'une heure. Au plus `max` par relecture (quota eBay).
export const SUIVIS_FENETRE_J = 45;
export function commandesASuivre(orders, deja = {}, maintenant = Date.now(), max = 6) {
  const d = deja && typeof deja === 'object' ? deja : {};
  return (Array.isArray(orders) ? orders : [])
    .filter((o) => o && o.orderId && ['IN_PROGRESS', 'FULFILLED'].includes(String(o.orderFulfillmentStatus || '').toUpperCase()))
    .filter((o) => { const t = Date.parse(o.creationDate || ''); return !Number.isFinite(t) || maintenant - t <= SUIVIS_FENETRE_J * 86400000; })
    .filter((o) => {
      const x = d[o.orderId];
      if (!x) return true;
      const n = Array.isArray(o.fulfillmentHrefs) ? o.fulfillmentHrefs.length : 0;
      if (n > (Number(x.n) || 0)) return true;
      const lu = Date.parse(x.lusAt || '');
      return !(Array.isArray(x.suivis) && x.suivis.length) && (!Number.isFinite(lu) || maintenant - lu > 3600000);
    })
    .sort((a, b) => (Date.parse(b.creationDate || '') || 0) - (Date.parse(a.creationDate || '') || 0))
    .slice(0, max);
}
// La fusion dans la ligne `ebay_suivis{suffixe}` : `{ parCommande: { [orderId]:
// { suivis, n, lusAt } } }`. Une lecture ratée (`suivis === null`) ne remplace
// RIEN (la ligne garde ce qu'on savait). Rien de neuf ⇒ undefined (pas d'écriture).
export function fusionSuivis(d, lus, maintenant = Date.now()) {
  const avant = d && typeof d === 'object' && d.parCommande && typeof d.parCommande === 'object' ? d.parCommande : {};
  const p = { ...avant };
  let change = false;
  for (const { orderId, suivis, n } of (Array.isArray(lus) ? lus : [])) {
    if (!orderId || !Array.isArray(suivis)) continue;
    p[orderId] = { suivis, n: Number(n) || 0, lusAt: new Date(maintenant).toISOString() };
    change = true;
  }
  if (!change) return undefined;
  // Au plus 400 commandes gardées (les plus récemment lues).
  const cles = Object.keys(p).sort((a, b) => (Date.parse(p[b].lusAt) || 0) - (Date.parse(p[a].lusAt) || 0)).slice(0, 400);
  return { ...(d && typeof d === 'object' ? d : {}), parCommande: Object.fromEntries(cles.map((k) => [k, p[k]])), capturedAt: maintenant };
}

// ── 5. OÙ EN EST UN COLIS eBAY PARTI ───────────────────────────────────────
// « En route » : eBay dit la commande expédiée ET un n° de suivi est lu chez
// eBay. « Livrée » : le TRANSPORTEUR le dit, par CE n° (un e-mail de suivi
// `delivered`, ou sa ligne `transp_` finie) — `finSuivi(n°)` est fourni par
// l'appelant (la règle de l'app, `finDeLigne` / `finDeLigneTransporteur`).
// Sans n° lu : « expédiée » seulement (jamais « en route » deviné).
export function etatEnvoiEbay(o, suivis, finSuivi = () => null) {
  const st = String((o && o.orderFulfillmentStatus) || '').toUpperCase();
  const parti = st === 'FULFILLED' || st === 'IN_PROGRESS';
  if (!parti) return null;
  const L = Array.isArray(suivis) ? suivis : [];
  if (!L.length) return { etat: 'expediee', suivi: '', livree: false };
  const fins = L.map((s) => { try { return finSuivi(s.numero); } catch (_) { return null; } });
  const livree = L.length > 0 && fins.every((f) => f === 'delivered' || f === 'retire');
  return { etat: livree ? 'livree' : 'route', suivi: L[0].numero, livree, retour: fins.some((f) => f === 'retour') };
}

// ── 6. LE PORT PAYÉ PAR L'ACHETEUR — POUR INFO, HORS COMPTA ────────────────
// `pricingSummary.deliveryCost` (moins `deliveryDiscount`). Une somme que
// l'acheteur a payée à eBay pour l'étiquette : ni recette ni charge (§2.8).
// Illisible ⇒ null.
export function portAcheteurEbay(o) {
  const ps = o && o.pricingSummary;
  const c = ps && ps.deliveryCost;
  const v = c && c.value != null ? Number(c.value) : NaN;
  if (!Number.isFinite(v) || v < 0) return null;
  const rem = ps.deliveryDiscount && ps.deliveryDiscount.value != null ? Number(ps.deliveryDiscount.value) : 0;
  const net = Math.round((v - (Number.isFinite(rem) ? Math.abs(rem) : 0)) * 100) / 100;
  return { montant: Math.max(0, net), devise: String(c.currency || '').toUpperCase() || null };
}

// ── 7. L'ÉTIQUETTE REÇUE PAR E-MAIL ────────────────────────────────────────
// Un e-mail d'eBay (domaine d'expéditeur eBay — il CLASSE l'e-mail ; le vendeur,
// lui, reste celui de l'adresse de RÉCEPTION, §5) qui porte UN PDF et dont le
// sujet parle d'étiquette. Le n° de commande eBay est lu dans le sujet puis le
// corps : exactement UN n° distinct, sinon rien n'est rangé (gardé « à
// vérifier », jamais jeté ni deviné). ⚠️ NON MESURÉ : aucun e-mail d'étiquette
// eBay dans sa base au 28 nov. (seulement de la publicité, « mis en vente »).
export const EXPEDITEUR_EBAY = /@(?:[a-z0-9-]+\.)*ebay\.(?:fr|com|co\.uk|de|it|es)\b/i;
export const SUJET_ETIQUETTE = /(?:[ée]tiquette|bordereau|shipping label|postage label|versandetikett|etichetta|etiqueta)/i;
export const NUMERO_COMMANDE_EBAY = /\b(\d{2}-\d{5}-\d{5})\b/g;
export function estEtiquetteEbay({ from = '', subject = '', attachments = [] } = {}) {
  if (!EXPEDITEUR_EBAY.test(String(from || ''))) return false;
  if (!SUJET_ETIQUETTE.test(String(subject || ''))) return false;
  return (Array.isArray(attachments) ? attachments : []).some(estPdf);
}
const estPdf = (a) => !!a && (/application\/pdf/i.test(a.contentType || '') || /\.pdf$/i.test(a.filename || ''));
// (4 déc., bordereau-ebay) Le N° DE SUIVI est une identité aussi (§5) : un e-mail sans n° de commande dont UN n° de
// suivi correspond à UNE commande lue chez eBay (`ebay_suivis{suffixe}`, `parCommande[orderId].suivis[].numero`) est
// rangé sous CETTE commande. `suivisConnus` : Map « n° normalisé » → Set(orderId) (`indexSuivisEbay`), ou null (pas lu
// ⇒ on ne cherche pas). Un n° de commande ET un n° de suivi qui désignent deux commandes différentes ⇒ rien (désaccord).
export const normSuiviEbay = (n) => String(n == null ? '' : n).toUpperCase().replace(/[\s-]+/g, '');
// Les candidats : un mot de 10 à 34 lettres et chiffres (tirets permis), ou des groupes de chiffres séparés d'UNE espace
// (« 6A 1234 5678 901 » ne se recolle pas avec les mots voisins). Au moins 8 chiffres ; le n° de commande eBay écarté.
const SUIVI_MOT = /(?:^|[^A-Za-z0-9-])([A-Za-z0-9][A-Za-z0-9-]{8,38}[A-Za-z0-9])(?![A-Za-z0-9-])/g;
const SUIVI_GROUPES = /(?:^|[^A-Za-z0-9])([A-Za-z0-9]{1,6}(?: [0-9]{2,6}){2,8})(?![A-Za-z0-9])/g;
export function suivisDuTexte(t) {
  const out = new Set(), s = String(t || '');
  for (const re of [SUIVI_MOT, SUIVI_GROUPES]) for (const m of s.matchAll(re)) {
    const brut = String(m[1]);
    if (/^\d{2}-\d{5}-\d{5}$/.test(brut)) continue;          // le n° de commande lui-même
    const k = normSuiviEbay(brut);
    if (k.length < 10 || k.length > 34) continue;
    if ((k.match(/\d/g) || []).length < 8) continue;          // un n° de suivi porte des chiffres
    out.add(k);
  }
  return [...out];
}
export function indexSuivisEbay(lignes) {
  if (!Array.isArray(lignes)) return null;
  const idx = new Map();
  for (const l of lignes) {
    const pc = l && l.p && typeof l.p === 'object' ? l.p : null;
    if (!pc) continue;
    for (const [orderId, v] of Object.entries(pc)) {
      if (!/^\d{2}-\d{5}-\d{5}$/.test(orderId) || !v || !Array.isArray(v.suivis)) continue;
      for (const s of v.suivis) { const k = normSuiviEbay(s && s.numero); if (k.length >= 10) { if (!idx.has(k)) idx.set(k, new Set()); idx.get(k).add(orderId); } }
    }
  }
  return idx;
}
export function lireEtiquetteEbay({ subject = '', text = '', attachments = [], suivisConnus = null } = {}) {
  const pdfs = (Array.isArray(attachments) ? attachments : []).filter(estPdf);
  if (!pdfs.length) return { ok: false, raison: 'sans PDF' };
  if (pdfs.length > 1) return { ok: false, raison: 'plusieurs PDF' };
  const trouve = (t) => [...new Set([...String(t || '').matchAll(NUMERO_COMMANDE_EBAY)].map((m) => m[1]))];
  let ns = trouve(subject);
  if (!ns.length) ns = trouve(text);
  if (ns.length > 1) return { ok: false, raison: 'plusieurs n° de commande' };
  // Le n° de suivi : les commandes qu'il désigne (par l'index lu), jamais une ressemblance.
  const parSuivi = new Set();
  if (suivisConnus instanceof Map) for (const k of suivisDuTexte(subject + '\n' + text)) for (const o of (suivisConnus.get(k) || [])) parSuivi.add(o);
  if (ns.length === 1 && parSuivi.size && !(parSuivi.size === 1 && parSuivi.has(ns[0]))) return { ok: false, raison: 'n° de commande et n° de suivi en désaccord' };
  let orderId = ns[0] || null, par = 'commande';
  if (!orderId) {
    if (parSuivi.size > 1) return { ok: false, raison: 'n° de suivi de plusieurs commandes' };
    if (parSuivi.size === 1) { orderId = [...parSuivi][0]; par = 'suivi'; }
  }
  if (!orderId) return { ok: false, raison: 'aucun n° de commande' };
  const pdf = pdfs[0];
  if (!pdf.contentB64) return { ok: false, raison: 'PDF vide' };
  return { ok: true, orderId, par, pdf };
}

// ── 7 bis. LE LECTEUR DE FORME DES E-MAILS D'eBAY (4 déc., bordereau-ebay) ───
// La forme réelle d'un e-mail d'étiquette eBay n'a JAMAIS été vue. Chaque e-mail d'eBay qui porte un PDF ou parle
// d'étiquette laisse sa FORME (jamais son contenu) dans `ebay_email_formes` : les clés et types de l'e-mail, les pièces
// (type, extension, taille arrondie), les MOTS d'étiquette du sujet pris dans une liste fixe, combien de n° de commande
// et de n° de suivi sont lus dans le sujet et le corps, et ce que la branche en a fait (`issue`). Aucun nom, adresse,
// titre, montant, n° : rien d'une personne. Le lecteur se TAIT : il ne notifie rien, ne range rien, ne change aucun
// classement — il sert à connaître la forme le jour où eBay en envoie une (`connue` dès qu'un PDF a été rangé par
// identité sous cette forme).
const MOTS_FORME = ['etiquette', 'bordereau', 'expedition', 'expedier', 'envoi', 'commande', 'imprimer', 'imprimez', 'label', 'shipping', 'postage', 'print', 'order', 'versandetikett', 'etichetta', 'etiqueta', 'pret', 'prete', 'livraison'];
const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tailleArrondie = (b64) => { const o = Math.floor(String(b64 || '').length * 3 / 4); return o <= 0 ? 0 : o < 10240 ? 1 : o < 102400 ? 10 : o < 1048576 ? 100 : 1000; };   // en Ko : 1, 10, 100, 1000
export function estEmailEbayAApprendre({ from = '', subject = '', attachments = [] } = {}) {
  if (!EXPEDITEUR_EBAY.test(String(from || ''))) return false;
  return SUJET_ETIQUETTE.test(String(subject || '')) || (Array.isArray(attachments) ? attachments : []).some(estPdf);
}
export function formeEmailEbay(mail = {}, { subject = '', text = '' } = {}) {
  const m = mail && typeof mail === 'object' ? mail : {};
  const typeDe = (v) => (Array.isArray(v) ? 'tableau' : v === null ? 'null' : typeof v);
  const cles = Object.keys(m).filter((k) => /^[A-Za-z][\w-]{0,30}$/.test(k)).sort().slice(0, 30).map((k) => k + ':' + typeDe(m[k]));
  const pj = (Array.isArray(m.attachments) ? m.attachments : []).slice(0, 6).map((a) => ({
    type: String((a && a.contentType) || '').toLowerCase().replace(/[^a-z0-9/.+-]/g, '').slice(0, 40),
    ext: (/\.([a-z0-9]{1,5})$/i.exec(String((a && a.filename) || '')) || [])[1] ? (/\.([a-z0-9]{1,5})$/i.exec(String(a.filename))[1]).toLowerCase() : '',
    ko: tailleArrondie(a && a.contentB64),
  }));
  const mots = [...new Set((sansAccents(subject).match(/[a-z]+/g) || []).filter((w) => MOTS_FORME.includes(w)))].sort();
  const domaine = ((/@((?:[a-z0-9-]+\.)*ebay\.[a-z.]+)/i.exec(String(m.from || '')) || [])[1] || '').toLowerCase();
  const compte = (t) => new Set([...String(t || '').matchAll(NUMERO_COMMANDE_EBAY)].map((x) => x[1])).size;
  return {
    domaine, cles, pj, nPdf: pj.filter((p) => p.type === 'application/pdf' || p.ext === 'pdf').length,
    sujetMots: mots, sujetCommandes: compte(subject), corpsCommandes: compte(text), corpsSuivis: suivisDuTexte(text).length,
    html: typeof m.html === 'string' && m.html.length > 0, corps: !text ? 0 : text.length < 500 ? 1 : text.length < 5000 ? 2 : 3,
  };
}
// L'empreinte d'une forme (texte stable, sans hachage cryptographique : la forme ne porte aucun secret).
export const cleFormeEbay = (f) => JSON.stringify([f.domaine, f.cles, f.pj.map((p) => p.type + '.' + p.ext), f.nPdf, f.sujetMots, Math.min(f.sujetCommandes, 2), Math.min(f.corpsCommandes, 2), Math.min(f.corpsSuivis, 2), f.html]);
// La fusion dans la ligne `ebay_email_formes` : `{ formes: [{ cle, forme, n, issues: {…}, premier, dernier, connue }] }`.
// `issue` : 'rangee' (PDF rangé par identité) · un motif de garde (« aucun n° de commande »…) · 'autre' (pas pour la
// branche des étiquettes). Au plus 24 formes (les plus récentes). Ligne illisible (`d === undefined`) ⇒ rien (null).
export const ID_FORMES_EMAIL_EBAY = 'ebay_email_formes';
export function fusionFormesEbay(d, forme, issue, maintenant = Date.now()) {
  if (d === undefined || !forme) return null;
  const base = d && typeof d === 'object' && Array.isArray(d.formes) ? d.formes : [];
  const cle = cleFormeEbay(forme), at = new Date(maintenant).toISOString();
  const i = String(issue || 'autre').slice(0, 60);
  const l = base.filter((x) => x && x.cle !== cle);
  const avant = base.find((x) => x && x.cle === cle) || null;
  const issues = Object.assign({}, (avant && avant.issues) || {}); issues[i] = (Number(issues[i]) || 0) + 1;
  l.unshift({ cle, forme, n: ((avant && Number(avant.n)) || 0) + 1, issues, premier: (avant && avant.premier) || at, dernier: at, connue: !!((avant && avant.connue) || i === 'rangee') });
  return { ...(d && typeof d === 'object' ? d : {}), formes: l.slice(0, 24), capturedAt: maintenant };
}
export const PREFIXE_ETIQUETTE_EBAY = 'email_bordebay_';
export const idEtiquetteEbay = (orderId) => PREFIXE_ETIQUETTE_EBAY + String(orderId || '').replace(/[^0-9-]/g, '');
// (4 déc., bordereau-ebay, ext. 5.538) L'étiquette DÉJÀ PAYÉE par l'acheteur, récupérée par l'extension sur SON clic
// « Bordereau » depuis la page d'expédition de CETTE commande (`ebay_label_{n° de commande}`, écrite par l'extension
// seulement). L'app lit les deux sources, l'e-mail d'abord ; l'impression est la même (« Imprimer N bordereaux »).
export const PREFIXE_ETIQUETTE_EBAY_EXT = 'ebay_label_';
export const idEtiquetteEbayExt = (orderId) => PREFIXE_ETIQUETTE_EBAY_EXT + String(orderId || '').replace(/[^0-9-]/g, '');
export const idsEtiquetteEbay = (orderId) => [idEtiquetteEbay(orderId), idEtiquetteEbayExt(orderId)];
export const ORDRE_EBAY = /^\d{2}-\d{5}-\d{5}$/;

// ── 9. CE QUE L'ANNONCE DIT DE LA LIVRAISON, À LA PUBLICATION (30 nov., `ebay-publication-complete`) ──
// Julien : « on doit mettre un montant de livraison et après la personne paye et c'est à nous de commander le
// bordereau, si j'ai bien compris ». §2.8 : son compte est en livraison GÉRÉE par eBay — eBay calcule le port d'après
// le colis, l'ACHETEUR le paie à eBay, eBay fournit le bordereau PRÉPAYÉ. VRM ne pose donc aucun montant, jamais
// « gratuite », et n'achète rien. Ce qui se dit avant de publier : qui paie (l'acheteur), d'après quoi (le colis
// envoyé, ou « le colis réglé dans eBay » s'il est éteint), et le geste après la vente (« Bordereau eBay »).
// `colis` : { poids, longueur, largeur, hauteur } (ce qui partira, `parametresServeur(…).colis`) ou null.
// Rend { cle, vars } — jamais un montant inventé : le port exact n'est connu qu'une fois la commande payée
// (`portAcheteurEbay`, « pour info »). ⚠️ eBay ne donne pas, par l'API, le tarif géré AVANT la vente (non mesuré :
// aucune route publique documentée ne le rend pour une annonce pas encore vendue).
export function livraisonPublication({ ebayGere = true, colis = null } = {}) {
  if (ebayGere === false) return { cle: 'ebpub.liv.pasGeree', vars: {} };   // compte NON géré : jamais chez lui (itemDeBrouillon pose `ebayGere`)
  const c = colis && typeof colis === 'object' ? colis : null;
  const ok = c && [c.poids, c.longueur, c.largeur, c.hauteur].every((x) => Number.isInteger(Number(x)) && Number(x) > 0);
  if (!ok) return { cle: 'ebpub.liv.gereeSansColis', vars: {} };
  return { cle: 'ebpub.liv.geree', vars: { poids: String(Number(c.poids)), l: String(Number(c.longueur)), la: String(Number(c.largeur)), h: String(Number(c.hauteur)) } };
}
