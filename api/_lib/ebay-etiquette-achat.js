// api/_lib/ebay-etiquette-achat.js
// ════════════════════════════════════════════════════════════════════════════
//  ACHETER UNE ÉTIQUETTE eBAY DEPUIS VRM — SI LE VENDEUR L'A CHOISI (22 déc. 2026, lot ebay-poli)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.), qui ASSOUPLIT §2.8 : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter ».
//   · Réglage PAR VENDEUR « Acheter mes étiquettes depuis VRM » (`ebay_etiquette_achat.actif`), ÉTEINT par défaut.
//     Éteint, pas lu ou illisible ⇒ AUCUN appel d'achat ne part : le seul `fetch` du serveur refuse toujours l'API
//     Logistics sans le PERMIS posé ici, après les gardes (api/_lib/fetch-delai.js `estAchatEtiquette` + `brancherPermisAchat`).
//   · Route OFFICIELLE d'eBay seulement (Logistics API : `shipping_quote` → `shipment/create_from_shipping_quote` →
//     `download_label_file`), débitée sur le compte eBay du vendeur. VRM ne touche jamais l'argent ; aucun agrégateur.
//   · Avant chaque achat : le transporteur et le PRIX EXACT du devis d'eBay, relu ici (`prixVuC` de l'écran = prix du
//     tarif rangé ; écart ⇒ rien n'est acheté) ; « Acheter et imprimer » sur SON toucher (`confirme: true`).
//     Plusieurs étiquettes : le TOTAL vu est confirmé une fois (`totalVuC` = somme des tarifs rangés) ; une ligne qui ne
//     passe pas les gardes ⇒ le lot n'achète RIEN.
//   · JAMAIS deux achats pour une même commande (identité : le n° de commande eBay, §5). Le registre
//     `ebay_etiquettes{suffixe}.parCommande[n°]` passe à « achat » en comparer-et-échanger AVANT l'appel (pas posé ⇒
//     rien ne part) ; un achat fait se RÉIMPRIME (PDF relu chez eBay), jamais racheté ; un achat INCERTAIN (eBay muet,
//     5xx) bloque tout rachat jusqu'à ce que Julien ait vérifié chez eBay (`verifie`).
//   · Compta : le coût est rangé TEL QU'eBAY LE REND sur l'envoi acheté (montant, devise) ; absent ⇒ `null`, jamais le
//     devis à sa place. Le port payé par l'acheteur reste celui de la commande (`portAcheteurEbay`).
//   · Le site eBay est celui du COMPTE (`X-EBAY-C-MARKETPLACE-ID`, `marche()`), jamais écrit en dur.
//   · Livraison gérée par eBay : rien ne change. Jamais « livraison gratuite » : ce module ne touche à aucune annonce.
// (22 déc. soir, lot ebay-fini) RELU SUR LA DOC OFFICIELLE (https://developer.ebay.com/develop/api/sell/logistics_api,
// v1_beta.0.0, base `/sell/logistics/v1_beta`, lue le 22 déc. 2026) :
//   · « This is a restricted (Limited Release) API available only to select developers approved by business units » :
//     l'accès est sur INVITATION d'eBay ; une application non approuvée n'obtient pas le droit `sell.logistics`
//     (https://developer.ebay.com/develop/guides-v2/using-ebay-restful-apis#Limited) ;
//   · droit exigé : `https://api.ebay.com/oauth/api_scope/sell.logistics` (Authorization Code Grant) ;
//   · « Sellers must set up a payment method via their eBay account » avant de créer un envoi ;
//   · la doc ne publie AUCUNE liste de marchés : `X-EBAY-C-MARKETPLACE-ID` est exigé, sans dire lesquels sont servis ;
//     `orderSource` : « Currently, only EBAY is supported » ; `labelSize` : seulement 4"x6".
//   ⇒ Pour FR, DE, IT, ES, UK : PAS OUVERT publiquement (approbation d'eBay nécessaire). Tant que VRM n'a pas le droit,
//     le réglage reste éteint et l'écran dit pourquoi, avec le toucher qui ouvre la page d'expédition de la commande.
// ⚠️ NON MESURÉ : aucun appel réel (application non approuvée). Une forme inconnue ⇒ « pas su », rien n'est acheté ; un
// refus 401/403 / « insufficient scope » est dit en une phrase (`droit-logistics`).
// Tenu par scripts/audit-ebay-etiquette-achat.cjs (exécuté, faux eBay, mutations).
// ════════════════════════════════════════════════════════════════════════════
import { AsyncLocalStorage } from 'node:async_hooks';
import { brancherPermisAchat } from './fetch-delai.js';

export const LIGNE_REGLAGE = 'ebay_etiquette_achat';
export const LIGNE_REGISTRE = 'ebay_etiquettes';
export const PREFIXE_PDF_ACHAT = 'ebay_achat_label_';
export const ORDRE = /^\d{2}-\d{5}-\d{5}$/;
export const SCOPE_LOGISTICS = 'https://api.ebay.com/oauth/api_scope/sell.logistics';
const BASE = '/sell/logistics/v1_beta';
export const DEVIS_VALIDE_MS = 20 * 60 * 1000;
export const idPdfAchat = (orderId) => PREFIXE_PDF_ACHAT + String(orderId || '').replace(/[^0-9-]/g, '');

// ── LE PERMIS : sans lui, fetch-delai.js refuse toute adresse Logistics ─────────────────────────────────
const _permis = new AsyncLocalStorage();
const ETAPES = {
  devis: /^\/sell\/logistics\/v1_beta\/shipping_quote$/,
  achat: /^\/sell\/logistics\/v1_beta\/shipment\/create_from_shipping_quote$/,
  pdf: /^\/sell\/logistics\/v1_beta\/shipment\/[A-Za-z0-9_-]+\/download_label_file$/,
  annuler: /^\/sell\/logistics\/v1_beta\/shipment\/[A-Za-z0-9_-]+\/cancel$/,
};
export function permisPour(url) {
  const p = _permis.getStore();
  if (!p || p.reste <= 0 || !ETAPES[p.etape]) return false;
  let chemin = '';
  try { const u = new URL(String((url && url.url) || url)); if (!/^(api|apiz)(\.sandbox)?\.ebay\.com$/i.test(u.hostname)) return false; chemin = u.pathname; } catch (_) { return false; }
  if (!ETAPES[p.etape].test(chemin)) return false;
  p.reste--;
  return true;
}
brancherPermisAchat(permisPour);
const avecPermis = (etape, fn) => _permis.run({ etape, reste: 1 }, fn);

// ── RÈGLES PURES ────────────────────────────────────────────────────────────
const str = (v) => String(v == null ? '' : v).trim();
const centimes = (m) => { const n = Number(m && m.value); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
export function reglageNormal(d) {
  const x = d && typeof d === 'object' ? d : {};
  const a = x.depart && typeof x.depart === 'object' ? x.depart : {};
  const c = x.colis && typeof x.colis === 'object' ? x.colis : {};
  const pos = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1000 ? n : null; };
  const pays = str(a.pays).toUpperCase();
  return { actif: x.actif === true, at: Number(x.at) || null,
    depart: { nom: str(a.nom).slice(0, 80), ligne1: str(a.ligne1).slice(0, 120), ligne2: str(a.ligne2).slice(0, 120), codePostal: str(a.codePostal).slice(0, 12), ville: str(a.ville).slice(0, 80), pays: /^[A-Z]{2}$/.test(pays) ? pays : '', tel: str(a.tel).slice(0, 30) },
    colis: { kg: pos(c.kg), longueur: pos(c.longueur), largeur: pos(c.largeur), hauteur: pos(c.hauteur) } };
}
// Ce qui manque pour demander un devis (dit en clair, jamais rempli à sa place).
export function manquesReglage(r) {
  const m = [];
  if (!r.depart.nom || !r.depart.ligne1 || !r.depart.codePostal || !r.depart.ville || !r.depart.pays) m.push('adresse');
  if (!r.colis.kg || !r.colis.longueur || !r.colis.largeur || !r.colis.hauteur) m.push('colis');
  return m;
}
// Le destinataire (Fulfillment `fulfillmentStartInstructions[].shippingStep.shipTo`) — côté serveur seul, jamais rendu à l'écran.
export function destinataire(o) {
  const fs = Array.isArray(o && o.fulfillmentStartInstructions) ? o.fulfillmentStartInstructions : [];
  if (fs.some((x) => x && x.ebaySupportedFulfillment === true)) return { gere: true };
  const f = fs.find((x) => x && x.shippingStep && x.shippingStep.shipTo) || null;
  if (!f) return null;
  const t = f.shippingStep.shipTo, a = t.contactAddress || {};
  if (!str(t.fullName) || !str(a.addressLine1) || !str(a.postalCode) || !str(a.city) || !/^[A-Z]{2}$/.test(str(a.countryCode))) return null;
  return { fullName: str(t.fullName),
    contactAddress: { addressLine1: str(a.addressLine1), ...(str(a.addressLine2) ? { addressLine2: str(a.addressLine2) } : {}), city: str(a.city), postalCode: str(a.postalCode), ...(str(a.stateOrProvince) ? { stateOrProvince: str(a.stateOrProvince) } : {}), countryCode: str(a.countryCode) },
    ...(t.primaryPhone && t.primaryPhone.phoneNumber ? { primaryPhone: { phoneNumber: str(t.primaryPhone.phoneNumber) } } : {}), ...(str(t.email) ? { email: str(t.email) } : {}) };
}
// Les tarifs d'un devis, lus (jamais inventés). Forme inconnue ⇒ null.
export function tarifsDuDevis(j) {
  if (!j || typeof j !== 'object' || !str(j.shippingQuoteId) || !Array.isArray(j.rates)) return null;
  const tarifs = j.rates.map((r) => ({ rateId: str(r && r.rateId), transporteur: str(r && (r.shippingCarrierName || r.shippingCarrierCode)).slice(0, 60), service: str(r && (r.shippingServiceName || r.shippingServiceCode)).slice(0, 80),
    prixC: centimes(r && r.baseShippingCost), devise: str(r && r.baseShippingCost && r.baseShippingCost.currency).toUpperCase() })).filter((t) => t.rateId && t.prixC != null && t.devise);
  return { quoteId: str(j.shippingQuoteId), expire: Date.parse(str(j.expirationDate)) || null, tarifs };
}
export const etatRegistre = (reg, orderId) => (reg && typeof reg === 'object' && reg.parCommande && reg.parCommande[orderId]) || null;
// (31 déc.) Une réservation « achat » dont la réponse n'est jamais revenue (fonction coupée par l'hébergeur : 60 s au plus)
// n'est plus « en cours » : on ne sait pas si l'achat est passé ⇒ « incertain » (à vérifier chez eBay), jamais bloquée
// pour toujours sur « attends sa réponse », jamais rachetable seule.
export const ACHAT_COUPE_MS = 10 * 60 * 1000;
export const etatVu = (e, now = Date.now()) => (e && e.etat === 'achat' && !(now - Number(e.depuis) < ACHAT_COUPE_MS) ? { ...e, etat: 'incertain', verifie: false } : e);
// (1er janv.) Une étiquette que le vendeur a VUE chez eBay après un achat incertain : VRM n'a pas son n° d'envoi, donc pas son PDF.
export const dejaAchete = (e) => (e && e.ailleurs === true ? 'deja-ailleurs' : 'deja-achete');
// La garde du double achat, pure.
export function peutAcheter(e0, now = Date.now()) {
  const e = etatVu(e0, now);
  if (!e) return { ok: false, raison: 'devis-absent' };
  if (e.etat === 'achete') return { ok: false, raison: dejaAchete(e) };
  if (e.etat === 'achat') return { ok: false, raison: 'achat-en-cours' };
  if (e.etat === 'incertain' && e.verifie !== true) return { ok: false, raison: 'incertain' };
  if (!e.devis || !Array.isArray(e.devis.tarifs)) return { ok: false, raison: 'devis-absent' };
  return { ok: true };
}

export const PHRASES = {
  'reglage-eteint': "L'achat d'étiquettes est éteint. Allume-le dans Paramètres → Colis et bordereaux → Étiquettes.",
  'reglage-pas-su': "Je n'ai pas pu relire ton réglage : rien n'a été acheté. Réessaie.",
  adresse: "Ajoute ton adresse d'expédition dans Paramètres → Colis et bordereaux → Étiquettes.",
  colis: 'Indique le poids et la taille de ton colis dans Paramètres → Colis et bordereaux → Étiquettes.',
  commande: "Cette commande n'est pas lisible chez eBay. Rouvre-la puis réessaie.",
  'destinataire-absent': "eBay ne donne pas l'adresse de l'acheteur pour cette commande : rien n'a été acheté.",
  gere: "eBay expédie lui-même cette commande : il n'y a pas d'étiquette à acheter.",
  'droit-logistics': "eBay réserve l'achat d'étiquettes par VRM aux applications qu'il a approuvées : rien n'a été acheté. Achète-la sur la page d'expédition de la commande.",
  'devis-absent': "Demande d'abord le prix de l'étiquette.",
  'devis-perime': "Le prix a expiré. Redemande-le : rien n'a été acheté.",
  'prix-change': "Le prix n'est plus celui affiché. Vérifie le nouveau prix : rien n'a été acheté.",
  'tarif-inconnu': "Ce transporteur n'est plus proposé. Choisis-en un autre : rien n'a été acheté.",
  'total-change': "Le total n'est plus celui affiché. Vérifie-le : rien n'a été acheté.",
  confirmer: "Confirme l'achat d'abord : rien n'a été acheté.",
  'deja-achete': 'Étiquette déjà achetée : elle se réimprime sans être rachetée.',
  'deja-ailleurs': "Étiquette déjà achetée sur eBay : imprime-la depuis la page de la commande.",
  'achat-en-cours': 'Un achat est déjà en cours pour cette commande : attends sa réponse.',
  incertain: "eBay n'a pas répondu au dernier achat. Vérifie dans eBay s'il est passé avant d'en refaire un.",
  'refus-ebay': "eBay a refusé l'achat. Rien n'a été débité.",
  'ebay-muet': "eBay n'a pas répondu. Réessaie dans un instant.",
  base: "Je n'ai pas pu noter l'achat : rien n'a été acheté. Réessaie.",
  'pdf-absent': "eBay n'a pas encore rendu l'étiquette. Réessaie dans un instant.",
  'annulation-impossible': "eBay n'a pas annulé l'étiquette. Annule-la dans eBay.",
};
const refus = (raison, status = 409, plus = {}) => ({ status, body: { ok: false, reason: raison, error: PHRASES[raison] || "eBay n'a pas répondu.", ...plus } });

// ── LA FABRIQUE (dépendances injectées : le banc sert un faux eBay et une fausse base) ──────────────────
// d = { lireDonnee(id, owner) → donnée | null | undefined, modifierDonnee(id, owner, fn) → true | false | null,
//       storeData(id, data, owner) → bool, accessToken(owner, suffixe) → { ok, token }, fetcher,
//       lireCommande(ctx, orderId, token) → commande | null, marche() → { marketplace }, origine, maintenant() }
export function creerAchatEtiquette(d) {
  const origine = d.origine || 'https://api.ebay.com';
  const maint = d.maintenant || (() => Date.now());
  const marketplace = () => { try { const m = d.marche && d.marche(); return (m && m.marketplace) || ''; } catch (_) { return ''; } };
  const reg = (ctx) => LIGNE_REGISTRE + ((ctx.compte && ctx.compte.suffixe) || '');
  async function reglageDe(owner) { const x = await d.lireDonnee(LIGNE_REGLAGE, owner); return x === undefined ? undefined : reglageNormal(x); }
  async function jeton(ctx) { const at = await d.accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''); return at && at.ok && at.token ? at.token : null; }
  async function appel(token, chemin, { method = 'POST', corps, pdf = false } = {}) {
    try {
      const mp = marketplace();
      const r = await d.fetcher(origine + BASE + chemin, { method, headers: { Authorization: `Bearer ${token}`, Accept: pdf ? 'application/pdf' : 'application/json', ...(mp ? { 'X-EBAY-C-MARKETPLACE-ID': mp } : {}), ...(corps ? { 'Content-Type': 'application/json' } : {}) }, ...(corps ? { body: JSON.stringify(corps) } : {}) });
      if (pdf) { const b = r.ok ? Buffer.from(await r.arrayBuffer()) : null; return { status: r.status, ok: r.ok, pdf: b }; }
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (_) {}
      return { status: r.status, ok: r.ok, data: j, texte: t.slice(0, 400) };
    } catch (e) { return { status: 0, ok: false, muet: true, nom: e && e.name }; }
  }
  const droitRefuse = (r) => r.status === 401 || r.status === 403 || /insufficient|scope|not authorized|access denied/i.test(String(r.texte || ''));
  const majRegistre = (ctx, orderId, f) => d.modifierDonnee(reg(ctx), ctx.owner, (g0) => {
    const g = g0 && typeof g0 === 'object' ? g0 : {}; const pc = { ...(g.parCommande || {}) };
    const n = f(pc[orderId] || null); if (n === undefined) return undefined;
    pc[orderId] = n; return { ...g, parCommande: pc };
  });

  async function lire(ctx) {
    const r = await reglageDe(ctx.owner);
    if (r === undefined) return refus('reglage-pas-su', 503);
    const g = await d.lireDonnee(reg(ctx), ctx.owner);
    return { status: 200, body: { ok: true, reglage: r, manques: manquesReglage(r), registre: g === undefined ? null : ((g && g.parCommande) || {}) } };
  }
  async function regler(b, ctx) {
    const w = await d.modifierDonnee(LIGNE_REGLAGE, ctx.owner, (x) => {
      const a = reglageNormal(x);
      const n = reglageNormal({ ...a, ...(b && b.depart ? { depart: { ...a.depart, ...b.depart } } : {}), ...(b && b.colis ? { colis: { ...a.colis, ...b.colis } } : {}), actif: b && typeof b.actif === 'boolean' ? b.actif : a.actif });
      return { ...n, at: maint() };
    });
    return w === true ? lire(ctx) : refus('base', 503);
  }

  // DEVIS : le prix exact chez eBay, rangé pour CETTE commande (rien n'est acheté).
  async function devis(b, ctx) {
    const orderId = str(b && b.orderId);
    if (!ORDRE.test(orderId)) return refus('commande', 400);
    const r = await reglageDe(ctx.owner);
    if (r === undefined) return refus('reglage-pas-su', 503);
    if (!r.actif) return refus('reglage-eteint', 403);
    const m = manquesReglage(r); if (m.length) return refus(m[0], 400, { manques: m });
    const registre = await d.lireDonnee(reg(ctx), ctx.owner);
    if (registre === undefined) return refus('base', 503);
    const e = etatVu(etatRegistre(registre, orderId), maint());
    if (e && (e.etat === 'achete' || e.etat === 'achat' || (e.etat === 'incertain' && e.verifie !== true))) return refus(e.etat === 'achete' ? dejaAchete(e) : e.etat === 'achat' ? 'achat-en-cours' : 'incertain');
    const token = await jeton(ctx); if (!token) return refus('droit-logistics', 401, { reconnecter: true });
    const o = await d.lireCommande(ctx, orderId, token);
    if (!o) return refus('commande', 502);
    const dest = destinataire(o);
    if (!dest) return refus('destinataire-absent', 409);
    if (dest.gere) return refus('gere', 409);
    const corps = { orders: [{ channel: 'EBAY', orderId }],
      packageSpecification: { dimensions: { length: r.colis.longueur, width: r.colis.largeur, height: r.colis.hauteur, unit: 'CENTIMETER' }, weight: { value: r.colis.kg, unit: 'KILOGRAM' } },
      shipFrom: { fullName: r.depart.nom, contactAddress: { addressLine1: r.depart.ligne1, ...(r.depart.ligne2 ? { addressLine2: r.depart.ligne2 } : {}), city: r.depart.ville, postalCode: r.depart.codePostal, countryCode: r.depart.pays }, ...(r.depart.tel ? { primaryPhone: { phoneNumber: r.depart.tel } } : {}) },
      shipTo: dest };
    const rep = await avecPermis('devis', () => appel(token, '/shipping_quote', { corps }));
    if (rep.muet) return refus('ebay-muet', 502);
    if (!rep.ok) return refus(droitRefuse(rep) ? 'droit-logistics' : 'refus-ebay', rep.status === 403 ? 403 : 502);
    const t = tarifsDuDevis(rep.data);
    if (!t || !t.tarifs.length) return refus('refus-ebay', 502);
    const at = maint();
    const w = await majRegistre(ctx, orderId, (av) => (av && (av.etat === 'achete' || av.etat === 'achat') ? undefined : { ...(av || {}), etat: 'devis', devis: { ...t, at }, verifie: !!(av && av.verifie === true) }));
    if (w !== true) return refus('base', 503);
    return { status: 200, body: { ok: true, orderId, tarifs: t.tarifs, expire: t.expire } };   // aucune adresse rendue à l'écran
  }

  // ACHETER : une ou plusieurs commandes ; chacune SON tarif et SON prix vu ; plusieurs ⇒ le total vu, une fois.
  async function acheter(b, ctx) {
    const lots = (Array.isArray(b && b.lots) ? b.lots : [b || {}]).map((x) => ({ orderId: str(x && x.orderId), rateId: str(x && x.rateId), prixVuC: Number(x && x.prixVuC) }));
    if (!lots.length || lots.some((x) => !ORDRE.test(x.orderId) || !x.rateId || !Number.isInteger(x.prixVuC))) return refus('tarif-inconnu', 400);
    if (new Set(lots.map((x) => x.orderId)).size !== lots.length) return refus('deja-achete', 400);
    if (!b || b.confirme !== true) return refus('confirmer', 400);
    if (lots.length > 1 && !Number.isInteger(Number(b.totalVuC))) return refus('total-change', 400);
    const r = await reglageDe(ctx.owner);
    if (r === undefined) return refus('reglage-pas-su', 503);
    if (!r.actif) return refus('reglage-eteint', 403);
    const registre = await d.lireDonnee(reg(ctx), ctx.owner);
    if (registre === undefined) return refus('base', 503);
    const now = maint();
    const choix = [];
    for (const x of lots) {
      const e = etatRegistre(registre, x.orderId);
      const p = peutAcheter(e, now); if (!p.ok) return refus(p.raison, 409, { orderId: x.orderId });
      if (!(e.devis.at > 0) || now - e.devis.at > DEVIS_VALIDE_MS || (e.devis.expire && e.devis.expire <= now)) return refus('devis-perime', 409, { orderId: x.orderId });
      const t = e.devis.tarifs.find((y) => y.rateId === x.rateId);
      if (!t) return refus('tarif-inconnu', 409, { orderId: x.orderId });
      if (t.prixC !== x.prixVuC) return refus('prix-change', 409, { orderId: x.orderId, prixC: t.prixC });
      choix.push({ ...x, tarif: t, quoteId: e.devis.quoteId });
    }
    if (lots.length > 1 && choix.reduce((s, x) => s + x.tarif.prixC, 0) !== Number(b.totalVuC)) return refus('total-change', 409);
    const token = await jeton(ctx); if (!token) return refus('droit-logistics', 401, { reconnecter: true });
    const faits = [];
    for (const x of choix) {
      let pose = false;
      const w = await majRegistre(ctx, x.orderId, (e) => { pose = false; if (!peutAcheter(e, now).ok) return undefined; pose = true; return { ...e, etat: 'achat', depuis: now }; });
      if (w !== true || !pose) { const rs = w === true ? 'achat-en-cours' : 'base'; faits.push({ orderId: x.orderId, ok: false, reason: rs, error: PHRASES[rs] }); continue; }
      const rep = await avecPermis('achat', () => appel(token, '/shipment/create_from_shipping_quote', { corps: { shippingQuoteId: x.quoteId, rateId: x.rateId } }));
      const fin = (etat, plus) => majRegistre(ctx, x.orderId, (e) => ({ ...(e || {}), etat, verifie: false, at: maint(), ...plus }));
      if (rep.muet || rep.status >= 500) { await fin('incertain', {}); faits.push({ orderId: x.orderId, ok: false, incertain: true, reason: 'incertain', error: PHRASES.incertain }); continue; }
      const s = rep.data || {};
      // (31 déc.) eBay a dit OUI (2xx) mais la réponse est coupée ou sans n° d'envoi : l'étiquette est peut-être payée ⇒ incertain, jamais un refus.
      if (rep.ok && !str(s.shipmentId)) { await fin('incertain', {}); faits.push({ orderId: x.orderId, ok: false, incertain: true, reason: 'incertain', error: PHRASES.incertain }); continue; }
      if (!rep.ok) { const rs = droitRefuse(rep) ? 'droit-logistics' : 'refus-ebay'; await fin('echec', {}); faits.push({ orderId: x.orderId, ok: false, reason: rs, error: PHRASES[rs] }); continue; }
      const rate = s.rate || {};
      const coutC = centimes(rate.baseShippingCost);
      const cout = coutC != null && str(rate.baseShippingCost.currency) ? { c: coutC, devise: str(rate.baseShippingCost.currency).toUpperCase() } : null;
      await fin('achete', { shipmentId: str(s.shipmentId).slice(0, 80), suivi: str(s.shipmentTrackingNumber).slice(0, 40), transporteur: x.tarif.transporteur, service: x.tarif.service, cout, acheteLe: now });
      faits.push({ orderId: x.orderId, ok: true, shipmentId: str(s.shipmentId), cout });
    }
    for (const f of faits.filter((y) => y.ok)) { const p = await pdf({ orderId: f.orderId }, ctx); f.pdf = !!(p.body && p.body.ok === true); }
    const tous = faits.every((y) => y.ok);
    return { status: tous ? 200 : faits.some((y) => y.ok) ? 207 : 409, body: { ok: tous, ...(faits.some((y) => y.ok) ? {} : { reason: faits[0].reason, error: faits[0].error }), faits } };   // rien acheté ⇒ la raison, dite telle quelle
  }

  // PDF : l'étiquette ACHETÉE (jamais rachetée), relue chez eBay, rangée `ebay_achat_label_{n°}` (même forme que l'e-mail).
  async function pdf(b, ctx) {
    const orderId = str(b && b.orderId);
    if (!ORDRE.test(orderId)) return refus('commande', 400);
    const g = await d.lireDonnee(reg(ctx), ctx.owner);
    if (g === undefined) return refus('base', 503);
    const e = etatRegistre(g, orderId);
    if (!e || e.etat !== 'achete' || !e.shipmentId) return refus('pdf-absent', 409);
    const token = await jeton(ctx); if (!token) return refus('droit-logistics', 401, { reconnecter: true });
    const rep = await avecPermis('pdf', () => appel(token, `/shipment/${encodeURIComponent(e.shipmentId)}/download_label_file`, { method: 'GET', pdf: true }));
    if (!rep.ok || !rep.pdf || rep.pdf.slice(0, 5).toString('latin1') !== '%PDF-') return refus('pdf-absent', 502);
    const ok = await d.storeData(idPdfAchat(orderId), { type: 'etiquette-ebay', source: 'achat', orderId, pdfB64: rep.pdf.toString('base64'), filename: `Etiquette-eBay-${orderId}.pdf`, suiviPdf: e.suivi || '', transporteurPdf: e.transporteur || '', receivedAt: new Date(maint()).toISOString() }, ctx.owner);
    return ok ? { status: 200, body: { ok: true, orderId, id: idPdfAchat(orderId) } } : refus('base', 503);
  }

  // VÉRIFIÉ : après un achat incertain, le vendeur a regardé chez eBay. Il n'est PAS passé ⇒ un nouveau prix redevient possible.
  // `existe: true` : il est passé ⇒ rangée « achetée » (elle s'imprime chez eBay), plus jamais rachetable ici.
  async function verifie(b, ctx) {
    const orderId = str(b && b.orderId);
    if (!ORDRE.test(orderId) || !b || b.confirme !== true) return refus('confirmer', 400);
    const existe = b.existe === true;
    let vu;
    const w = await majRegistre(ctx, orderId, (e0) => {
      const e = vu = etatVu(e0, maint());
      if (!e || e.etat !== 'incertain') return undefined;
      return existe ? { ...e, etat: 'achete', ailleurs: true, verifie: true, devis: null, at: maint() } : { ...e, verifie: true, devis: null };
    });
    if (vu && vu.etat === 'incertain') return w === true ? { status: 200, body: { ok: true, existe } } : refus('base', 503);
    if (w === null || vu === undefined) return refus('base', 503);
    // Le registre en sait plus que l'écran : la réponse perdue était arrivée au serveur, ou l'achat court encore.
    if (vu && vu.etat === 'achete') return existe ? { status: 200, body: { ok: true, existe } } : refus(dejaAchete(vu));
    if (vu && vu.etat === 'achat') return refus('achat-en-cours');
    return existe ? refus('base') : { status: 200, body: { ok: true, existe } };
  }

  // ANNULER une étiquette achetée (vente annulée) : la route d'eBay ; rien n'est racheté. Refus ⇒ dit, l'étiquette reste « achetée ».
  async function annuler(b, ctx) {
    const orderId = str(b && b.orderId);
    if (!ORDRE.test(orderId) || !b || b.confirme !== true) return refus('confirmer', 400);
    const g = await d.lireDonnee(reg(ctx), ctx.owner);
    if (g === undefined) return refus('base', 503);
    const e = etatRegistre(g, orderId);
    if (!e || e.etat !== 'achete' || !e.shipmentId) return refus('pdf-absent', 409);
    const token = await jeton(ctx); if (!token) return refus('droit-logistics', 401, { reconnecter: true });
    const rep = await avecPermis('annuler', () => appel(token, `/shipment/${encodeURIComponent(e.shipmentId)}/cancel`, {}));
    if (!rep.ok) return refus('annulation-impossible', 502);
    const w = await majRegistre(ctx, orderId, (x) => ({ ...(x || {}), etat: 'annulee', annuleeLe: maint() }));
    return w === true ? { status: 200, body: { ok: true } } : refus('base', 503);
  }
  return { lire, regler, devis, acheter, pdf, verifie, annuler };
}
