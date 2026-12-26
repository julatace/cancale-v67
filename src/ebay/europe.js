// ════════════════════════════════════════════════════════════════════════════
// « VENDRE EN EUROPE » — LA RÈGLE (9 déc. 2026, lot ebay-europe). Pure : lue par l'app (src/ebay/VendreEurope.jsx)
// ET par la route (api/_lib/ebay-europe.js). Julien : « fais des trucs de ouf pour eBay ».
//
// Une annonce eBay.fr de SON compte peut AUSSI partir sur eBay.de, eBay.it, eBay.es :
//   · ⚠️ (23 déc., ebay-innov) la zone euro ET eBay.co.uk : un prix en LIVRES saisi par lui, jamais converti ; eBay.com
//     (USD) reste refusé ; la compta garde sa règle (une vente dans une autre devise est écartée et dite) ;
//   · le prix d'origine en euros relu chez eBay, puis SA règle par pays (src/ebay/europePrix.js), recalculée au serveur ;
//   · le titre et la description TRADUITS SANS CLÉ (§2.9, 28 nov.) : le traducteur intégré du navigateur
//     (src/ebay/traduireAnnonce.js), sinon l'écran dit que ce n'est pas possible ici — puis RELUS par lui ;
//   · le port PAYÉ PAR L'ACHETEUR (§2.8) : la politique d'expédition du site doit le faire payer ; une politique qui
//     offre le port est écartée ; aucun <ShippingDetails> à port nul, jamais d'étiquette achetée ;
//   · UNE copie par site, le MÊME SKU `VRM-{n°}` (l'identité de la paire, §5) ; une vente sur un site RETIRE les
//     autres (api/_lib/ebay-europe.js `retirerFreresEurope`, par identité : l'ItemID de la commande).
// ════════════════════════════════════════════════════════════════════════════
import { MARCHES } from '../../api/_lib/ebay-marches-table.js';

// (23 déc., ebay-innov chantier 7) eBay.co.uk REJOINT la liste : son prix est en LIVRES, SAISI par lui pour l'annonce
// (src/ebay/europePrix.js `prixSurSite`) — jamais converti, aucun taux dans VRM. eBay.com (dollars) reste hors liste.
// (24 déc., ebay-finitions2, point 45) eBay.fr REJOINT la liste : un compte d'origine sur eBay.de, .it ou .es peut copier vers la
// France (la route saute toujours le site d'origine : un compte eBay.fr ne se voit jamais proposer eBay.fr).
// (24 déc., ebay-finitions3, point 35) + eBay.be, .nl, .at, .ie : la zone euro, SA règle de prix en euros comme .de/.it/.es.
export const SITES_EUROPE = Object.freeze(['FR', 'DE', 'IT', 'ES', 'BE', 'NL', 'AT', 'IE', 'GB']);
export const DEVISES_EUROPE = Object.freeze({ FR: 'EUR', DE: 'EUR', IT: 'EUR', ES: 'EUR', BE: 'EUR', NL: 'EUR', AT: 'EUR', IE: 'EUR', GB: 'GBP' });
export const LIGNE_EUROPE = 'ebay_europe';                   // + suffixe du compte eBay (une ligne par compte)
export const TITRE_MAX = 80;
export const DESCRIPTION_MAX = 8000;
export const ASPECTS_MAX = 30;
const ID = /^\d{9,19}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// Un site d'arrivée permis : dans la liste ET dans SA devise attendue (euros, livres pour eBay.co.uk). Rend le marché
// ou null (US, FR, inconnu ⇒ null).
export function siteEurope(code) {
  const s = String(code || '').toUpperCase();
  const m = MARCHES[s];
  return SITES_EUROPE.includes(s) && m && m.devise === DEVISES_EUROPE[s] ? m : null;
}
// Le site d'origine permis : un compte en euros (eBay.fr, .de, .it, .es). GB/US ⇒ null (rien ne part).
export function siteOrigineOk(marche) { return !!(marche && marche.devise === 'EUR' && MARCHES[marche.site]); }

// ── LE PORT PAYÉ PAR L'ACHETEUR (§2.8) ─────────────────────────────────────
// Une politique d'expédition (Account API `fulfillmentPolicies[]`) est acceptable si AUCUN de ses services n'offre le
// port : `freeShipping` vrai, ou un coût fixe à 0. Rend { ok, raison } ; `raison` : 'port-offert' | 'forme'.
export function politiqueAcheteurPaie(p) {
  const x = obj(p);
  if (!x || !/^\d{1,19}$/.test(String(x.fulfillmentPolicyId || ''))) return { ok: false, raison: 'forme' };
  const opts = Array.isArray(x.shippingOptions) ? x.shippingOptions : [];
  if (x.freeShipping === true) return { ok: false, raison: 'port-offert' };
  for (const o of opts) {
    for (const s of (o && Array.isArray(o.shippingServices) ? o.shippingServices : [])) {
      if (!s) continue;
      if (s.freeShipping === true) return { ok: false, raison: 'port-offert' };
      const v = s.shippingCost && s.shippingCost.value != null ? Number(s.shippingCost.value) : null;
      if (o.costType === 'FLAT_RATE' && v != null && !(v > 0)) return { ok: false, raison: 'port-offert' };
    }
  }
  return { ok: true };
}
// La politique à prendre sur un site : la PREMIÈRE acceptable (l'ordre d'eBay), sinon pourquoi.
// `data` : la réponse de `GET /sell/account/v1/fulfillment_policy?marketplace_id=…` ; undefined ⇒ pas su.
export function choisirPolitique(data) {
  if (data === undefined) return { etat: 'pas-su' };
  const l = obj(data) && Array.isArray(data.fulfillmentPolicies) ? data.fulfillmentPolicies : null;
  if (!l) return { etat: 'pas-su' };
  if (!l.length) return { etat: 'politique-absente' };
  const bonnes = l.filter((p) => politiqueAcheteurPaie(p).ok);
  if (!bonnes.length) return { etat: 'port-offert', n: l.length };
  return { etat: 'ok', id: String(bonnes[0].fulfillmentPolicyId), nom: String(bonnes[0].name || '').slice(0, 64) };
}

// ── LA DESCRIPTION : du HTML d'eBay au texte à traduire, et retour ──────────
export function texteDeDescription(html) {
  return String(html == null ? '' : html)
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\s*\/\s*(p|div|li|h\d|tr)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, DESCRIPTION_MAX);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Le texte relu par lui ⇒ du HTML sûr (rien de ce qu'il a tapé n'est interprété comme balise).
export function htmlDeTexte(t) {
  return String(t == null ? '' : t).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('');
}

// ── LES CARACTÉRISTIQUES : le NOM change de langue d'un site à l'autre ─────
// Une table des noms courants des baskets (eBay les nomme dans la langue du site). ⚠️ NON MESURÉE sur ses catégories :
// c'est la liste d'eBay du site d'arrivée (Taxonomy `get_item_aspects_for_category`) qui fait foi ; la table ne sert
// qu'à PRÉ-REMPLIR une valeur qu'il relit. Une valeur n'est jamais traduite ici (le navigateur le propose).
export const NOMS_ASPECTS = Object.freeze([
  Object.freeze({ FR: 'Marque', DE: 'Marke', IT: 'Marca', ES: 'Marca' }),
  Object.freeze({ FR: 'Modèle', DE: 'Modell', IT: 'Modello', ES: 'Modelo' }),
  Object.freeze({ FR: 'Pointure EU', DE: 'EU-Schuhgröße', IT: 'Numero di scarpa EU', ES: 'Talla de calzado EU' }),
  Object.freeze({ FR: 'Couleur', DE: 'Farbe', IT: 'Colore', ES: 'Color' }),
  Object.freeze({ FR: 'Type', DE: 'Produktart', IT: 'Tipo', ES: 'Tipo' }),
  Object.freeze({ FR: 'Ligne de produit', DE: 'Produktlinie', IT: 'Linea', ES: 'Línea de producto' }),
  Object.freeze({ FR: 'Style', DE: 'Stil', IT: 'Stile', ES: 'Estilo' }),
  Object.freeze({ FR: 'Département', DE: 'Abteilung', IT: 'Reparto', ES: 'Departamento' }),
  Object.freeze({ FR: 'Numéro de produit', DE: 'Herstellernummer', IT: 'Codice prodotto', ES: 'Número de pieza fabricante' }),
]);
// (24 déc., point 35) eBay.at nomme ses caractéristiques comme eBay.de, eBay.be (version française) comme eBay.fr ; .nl et .ie : le même
// nom seulement (aucune table inventée).
const LANGUE_ASPECTS = Object.freeze({ AT: 'DE', BE: 'FR' });
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
// Pré-remplit les caractéristiques du site d'arrivée. `source` : { nom: valeur } (site d'origine `de`) ; `cible` :
// [{ nom, requis }] lues chez eBay (ou null : pas su). Rend [{ nom, requis, valeur, depuis }] — `depuis` : le nom
// d'origine repris (rien ⇒ '', il le remplit).
export function preremplirAspects(source, cible, de = 'FR', vers = 'DE') {
  const src = obj(source) || {};
  const parNorm = new Map(Object.entries(src).map(([k, v]) => [norm(k), [k, v]]));
  if (!Array.isArray(cible)) return null;
  return cible.slice(0, ASPECTS_MAX).map((a) => {
    const nom = String((a && a.nom) || '').slice(0, 65);
    let pris = parNorm.get(norm(nom));                                        // le même nom (« Marca » IT ⇄ ES)
    if (!pris) { const ligne = NOMS_ASPECTS.find((l) => norm(l[LANGUE_ASPECTS[vers] || vers]) === norm(nom)); if (ligne) pris = parNorm.get(norm(ligne[LANGUE_ASPECTS[de] || de])); }
    const v = pris ? (Array.isArray(pris[1]) ? pris[1][0] : pris[1]) : '';
    return { nom, requis: !!(a && a.requis), valeur: String(v == null ? '' : v).slice(0, 65), depuis: pris ? pris[0] : '' };
  }).filter((a) => a.nom);
}

// ── LA DEMANDE DU NAVIGATEUR, RELUE (pure) ─────────────────────────────────
// Rien de ce qui ENGAGE (prix, SKU, catégorie, photos, port) ne vient du navigateur : seulement le site, l'annonce
// d'origine, le titre et la description RELUS par lui, les caractéristiques, et le prix qu'il a VU (centimes).
const propre = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, n);
export function demandeEurope(b) {
  const x = obj(b) || {};
  const site = String(x.site || '').toUpperCase();
  if (!siteEurope(site)) return { err: 'site', raison: site === 'US' ? 'hors-euro' : 'site' };
  const itemId = String(x.itemId || '');
  if (!ID.test(itemId)) return { err: 'annonce', raison: 'annonce' };
  const titre = propre(x.titre, 200).replace(/\s+/g, ' ');
  if (!titre) return { err: 'titre', raison: 'titre' };
  if (titre.length > TITRE_MAX) return { err: 'titre', raison: 'titre-long' };
  const description = propre(x.description, DESCRIPTION_MAX + 1);
  if (!description) return { err: 'description', raison: 'description' };
  if (description.length > DESCRIPTION_MAX) return { err: 'description', raison: 'description-longue' };
  const aspects = {};
  for (const [k, v] of Object.entries(obj(x.aspects) || {}).slice(0, ASPECTS_MAX)) {
    const n = propre(k, 65), w = propre(v, 65);
    if (n && w) aspects[n] = w;
  }
  const prixVuC = Number(x.prixVuC);
  if (!(Number.isInteger(prixVuC) && prixVuC >= 100)) return { err: 'prix', raison: 'prix-vu' };
  // (23 déc.) SA règle de prix pour ce pays (euros) ou SON prix en livres (eBay.co.uk), et la politique d'expédition
  // qu'il a choisie : relus par la route (src/ebay/europePrix.js), jamais crus tels quels.
  const regle = obj(x.regle) ? { mode: String(x.regle.mode || '').slice(0, 10), valeur: x.regle.valeur } : null;
  const prixSaisiC = Number.isInteger(x.prixSaisiC) ? x.prixSaisiC : null;
  const politiqueId = /^\d{1,19}$/.test(String(x.politiqueId || '')) ? String(x.politiqueId) : '';
  return { site, itemId, titre, description, aspects, prixVuC, regle, prixSaisiC, politiqueId };
}

// ── L'ANNONCE D'ORIGINE, LUE CHEZ eBAY (GetItem, XML) ───────────────────────
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };
const dex = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
export function lireSource(xml) {
  const x = String(xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  if (/<Variations>/.test(String(xml || ''))) return { variantes: true };
  const itemId = balise(x, 'ItemID');
  if (!ID.test(itemId)) return null;
  const prixTxt = balise(balise(x, 'SellingStatus'), 'CurrentPrice') || balise(x, 'StartPrice');
  const devise = (/<(?:CurrentPrice|StartPrice)[^>]*currencyID="([A-Z]{3})"/.exec(x) || [])[1] || '';
  const p = Number(prixTxt);
  const photos = []; const pre = /<PictureURL[^>]*>([\s\S]*?)<\/PictureURL>/g; let m;
  while ((m = pre.exec(x)) && photos.length < 24) { const u = dex(m[1]).trim(); if (/^https:\/\//.test(u)) photos.push(u); }
  const aspects = {}; const sre = /<NameValueList>([\s\S]*?)<\/NameValueList>/g; let s;
  while ((s = sre.exec(x)) && Object.keys(aspects).length < ASPECTS_MAX) { const n = dex(balise(s[1], 'Name')); const v = dex(balise(s[1], 'Value')); if (n) aspects[n.slice(0, 65)] = v.slice(0, 65); }
  const cat = balise(x, 'PrimaryCategory');
  return {
    itemId, titre: dex(balise(x, 'Title')).slice(0, TITRE_MAX), sku: dex(balise(x, 'SKU')),
    prixC: Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null, devise,
    statut: balise(balise(x, 'SellingStatus'), 'ListingStatus') || balise(x, 'ListingStatus'),
    site: balise(x, 'Site'), debut: balise(x, 'StartTime'), categorieId: balise(cat, 'CategoryID'), categorieNom: dex(balise(cat, 'CategoryName')),
    etatId: balise(x, 'ConditionID'), description: texteDeDescription(dex(balise(x, 'Description'))), photos, aspects,
    quantite: Number(balise(x, 'Quantity')) || 1,
  };
}

// ── LE CORPS <Item> DE LA COPIE (pur) ──────────────────────────────────────
// Le pays et le lieu de l'article restent la FRANCE (là où est la paire) ; la devise est l'euro (siteEurope l'exige) ;
// le SITE est porté par l'en-tête X-EBAY-API-SITEID de l'appel. AUCUN <ShippingDetails> (jamais de port à 0, jamais de
// « livraison gratuite ») : la politique d'expédition du site (`SellerProfiles`), choisie par `choisirPolitique`, fait
// payer l'acheteur. Retour : la politique du site s'il y en a une, sinon 14 jours port à la charge de l'acheteur.
// (23 déc.) `prixC` : le prix de CE site, en centimes de SA devise (src/ebay/europePrix.js `prixSurSite`) ; absent ⇒ le
// prix d'origine (euros seulement : un site en livres sans prix calculé ne produit RIEN).
export function itemXmlEurope({ source, d, politiqueId, retourId = '', paiementId = '', uuid = '', pays = 'FR', lieu = 'France', prixC }) {
  const m = siteEurope(d && d.site);
  if (prixC == null && m && m.devise === 'EUR' && source) prixC = source.prixC;
  if (!m || !source || !Number.isInteger(prixC) || prixC < 100 || !politiqueId) return '';
  const pics = (source.photos || []).slice(0, 24).map((u) => `<PictureURL>${esc(u)}</PictureURL>`).join('');
  const specs = Object.entries(d.aspects || {}).map(([n, v]) => `<NameValueList><Name>${esc(n)}</Name><Value>${esc(v)}</Value></NameValueList>`).join('');
  const cdata = (s) => String(s).split(']]>').join(']]]]><![CDATA[>');
  return '<Item>'
    + `<Title>${esc(d.titre)}</Title>`
    + `<SKU>${esc(source.sku)}</SKU>`
    + `<Description><![CDATA[${cdata(htmlDeTexte(d.description))}]]></Description>`
    + `<PrimaryCategory><CategoryID>${esc(source.categorieId)}</CategoryID></PrimaryCategory>`
    + `<StartPrice>${(prixC / 100).toFixed(2)}</StartPrice>`
    + '<Quantity>1</Quantity><ListingType>FixedPriceItem</ListingType><ListingDuration>GTC</ListingDuration>'
    + `<Currency>${m.devise}</Currency><Country>${esc(pays)}</Country><Location>${esc(lieu)}</Location>`
    + `<ConditionID>${esc(source.etatId || '3000')}</ConditionID>`
    + (pics ? `<PictureDetails>${pics}</PictureDetails>` : '')
    + (specs ? `<ItemSpecifics>${specs}</ItemSpecifics>` : '')
    + '<DispatchTimeMax>3</DispatchTimeMax>'
    + `<SellerProfiles><SellerShippingProfile><ShippingProfileID>${esc(politiqueId)}</ShippingProfileID></SellerShippingProfile>`
    + (retourId ? `<SellerReturnProfile><ReturnProfileID>${esc(retourId)}</ReturnProfileID></SellerReturnProfile>` : '')
    + (paiementId ? `<SellerPaymentProfile><PaymentProfileID>${esc(paiementId)}</PaymentProfileID></SellerPaymentProfile>` : '')
    + '</SellerProfiles>'
    + (retourId ? '' : '<ReturnPolicy><ReturnsAcceptedOption>ReturnsAccepted</ReturnsAcceptedOption><ReturnsWithinOption>Days_14</ReturnsWithinOption><ShippingCostPaidByOption>Buyer</ShippingCostPaidByOption></ReturnPolicy>')
    + (uuid ? `<UUID>${esc(uuid)}</UUID>` : '')
    + '</Item>';
}

// ── LA FAMILLE D'UNE PAIRE (le registre `ebay_europe{suffixe}`) ─────────────
// { v: 1, familles: { [N°]: { source: { itemId, site }, copies: { DE: { itemId, at, titre, fin? } } } } }
export function familles(reg) { return obj(reg) && reg.v === 1 && obj(reg.familles) ? reg.familles : {}; }
export function familleDe(reg, num) { const f = familles(reg)[String(num || '')]; return obj(f) && obj(f.source) ? f : null; }
// Les ItemID d'une famille (l'origine + chaque copie qui n'est pas dite terminée).
export function idsFamille(f) {
  if (!obj(f) || !obj(f.source)) return [];
  const out = [String(f.source.itemId)];
  for (const c of Object.values(obj(f.copies) || {})) if (c && ID.test(String(c.itemId)) && !c.fin) out.push(String(c.itemId));
  return [...new Set(out.filter((x) => ID.test(x)))];
}
// La copie déjà rangée pour CE site (non terminée), ou null.
export function copieSurSite(reg, num, site) { const f = familleDe(reg, num); const c = f && obj(f.copies) ? f.copies[site] : null; return c && ID.test(String(c.itemId)) && !c.fin ? c : null; }
// Ajouter une copie (pure) : rend le nouveau registre.
export function ajouterCopie(reg, num, source, site, copie) {
  const r = { ...(obj(reg) || {}), v: 1, familles: { ...familles(reg) } };
  const f = familleDe(reg, num) || { source: { itemId: String(source.itemId), site: String(source.site || 'FR') }, copies: {} };
  r.familles[num] = { ...f, copies: { ...(obj(f.copies) || {}), [site]: { itemId: String(copie.itemId), at: Number(copie.at) || Date.now(), titre: String(copie.titre || '').slice(0, TITRE_MAX),
    ...(Number.isInteger(copie.prixC) ? { prixC: copie.prixC, devise: String(copie.devise || '').slice(0, 3) } : {}) } } };
  return r;
}
// (23 déc.) SES règles de prix et SES politiques par pays, rangées à côté des familles (rien d'autre n'est touché).
export function poserReglesEurope(reg, site, { regle, politiqueId } = {}) {
  const r = { ...(obj(reg) || {}), v: 1, familles: { ...familles(reg) } };
  const s = String(site || '').toUpperCase();
  if (!SITES_EUROPE.includes(s)) return r;
  r.regles = { ...(obj(r.regles) || {}) };
  if (regle) r.regles[s] = regle;
  r.politiques = { ...(obj(r.politiques) || {}) };
  if (politiqueId) r.politiques[s] = String(politiqueId);
  return r;
}
// Toutes les familles de tous ses comptes ⇒ Map N° → Set(ItemID) (le retrait serveur s'en sert).
export function famillesParNumero(registres) {
  const m = new Map();
  for (const reg of registres || []) for (const [num, f] of Object.entries(familles(reg))) { const ids = idsFamille(f); if (ids.length > 1) m.set(num, new Set([...(m.get(num) || []), ...ids])); }
  return m;
}

// ── UNE VENTE SUR UN SITE ⇒ LES AUTRES À RETIRER (pur) ─────────────────────
// `orders` : les commandes de l'API Fulfillment (forme d'eBay). Une vente se PROUVE (§5) : payée (`orderPaymentStatus`
// PAID ou partiellement remboursée) et pas annulée (`cancelStatus.cancelState` ni CANCELED ni IN_PROGRESS). L'identité :
// `lineItems[].legacyItemId`, un des ItemID d'une famille — jamais un titre. Rend [{ num, vendu, freres: [ItemID] }].
const PAYEE = new Set(['PAID', 'PARTIALLY_REFUNDED']);
export function venteProuveeEbay(o) {
  if (!obj(o) || !PAYEE.has(String(o.orderPaymentStatus || ''))) return false;
  const cs = obj(o.cancelStatus) ? String(o.cancelStatus.cancelState || '') : '';
  return !(cs === 'CANCELED' || cs === 'IN_PROGRESS');
}
export function freresARetirer({ orders, reg }) {
  const out = [];
  const fam = familles(reg);
  const vus = new Set();
  for (const o of Array.isArray(orders) ? orders : []) {
    if (!venteProuveeEbay(o)) continue;
    for (const l of Array.isArray(o.lineItems) ? o.lineItems : []) {
      const id = String((l && (l.legacyItemId || l.itemId)) || '');
      if (!ID.test(id)) continue;
      for (const [num, f] of Object.entries(fam)) {
        const ids = idsFamille(f);
        if (!ids.includes(id) || vus.has(num)) continue;
        vus.add(num);
        const freres = ids.filter((x) => x !== id && !(obj(f.retires) && f.retires[x]));
        if (freres.length) out.push({ num, vendu: id, freres });
      }
    }
  }
  return out;
}
