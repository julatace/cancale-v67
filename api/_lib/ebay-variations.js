// ════════════════════════════════════════════════════════════════════════════
//  eBAY — UNE ANNONCE, PLUSIEURS VARIANTES · UNE ANNONCE, PLUSIEURS EXEMPLAIRES
//  (9 déc. 2026, lot `ebay-variations-quantite`, docs/passation/2026-12-09-ebay-variations.md)
//
//  1. VARIANTES (Trading AddFixedPriceItem + <Variations>, le chemin de publication existant) :
//     des brouillons qu'IL coche (même modèle, une valeur différente — taille, couleur…)
//     partent en UNE annonce. Chaque variante porte le SKU `VRM-{n°}` de SON brouillon :
//     l'identité, jamais une ressemblance (CLAUDE.md §5). Quantité 1 par variante.
//     Une variante vendue sur eBay : eBay la met à 0 lui-même, la vente arrive par la
//     commande (`lineItems[].sku` = le SKU de la variante) et marque SON N° par les
//     chemins existants. Vendue AILLEURS : le serveur met CETTE variante à 0
//     (`ReviseInventoryStatus` ItemID + SKU), jamais l'annonce entière terminée.
//  2. EXEMPLAIRES (quantité N) : UN N° portant un COMPTE, la règle du « stock auto »
//     existant (`vinted_bleam.comptes[uid].stockAuto.stock[n°]`) — un N° désigne un
//     emplacement réel ; donner un N° à chaque exemplaire ferait N cartons pour une
//     annonce à un SKU, et un N° ne se réattribue jamais. La quantité baisse à chaque
//     vente (eBay la baisse lui-même) ; vendu ailleurs : − 1, relu chez eBay, une fois
//     par vente (clé de vente au journal).
//  JAMAIS DE SURVENTE : une lecture ratée ne change rien ; une écriture est relue.
//  Module PUR (aucun appel) : scripts/audit-ebay-variations.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { cleNum } from './numerotation.js';

export const VARIANTES_MIN = 2;
export const VARIANTES_MAX = 250;       // (22 déc., lot ebay-complet) la limite d'eBay (250 variantes par annonce), plus celle de VRM
// (22 déc., Julien : « 50 000 c'était un exemple ») AUCUN plafond de quantité chez VRM : seule la limite d'eBay compte (SES
// limites de vente, action `limites`, et le refus d'eBay rendu tel quel). null = pas de plafond VRM.
export const QUANTITE_MAX = null;
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? dexml(m[1]).trim() : ''; };
const entier = (s) => (/^\d{1,7}$/.test(String(s == null ? '' : s).trim()) ? Number(String(s).trim()) : null);

export const skuDeNumero = (numero) => { const c = cleNum(numero); return c && NUM_OK.test(c) ? 'VRM-' + c : ''; };
// STRICT, la même lecture que `numDeSku` (api/ebay.js, double-vente.js) et `numDeSkuEbay` (app).
export const numeroDeSku = (sku) => { const m = /^\s*VRM[-\s]?((?:[A-Z]{1,3})?\d{1,6})\s*$/i.exec(String(sku == null ? '' : sku)); const c = m ? cleNum(m[1]) : ''; return c && NUM_OK.test(c) ? c : ''; };

// Un prix lu STRICTEMENT (la règle `prixLu` de la route) : « 74 », « 74,5 », « 74.50 ».
export function prixVariante(v) {
  const s = typeof v === 'number' ? String(v) : String(v == null ? '' : v).trim();
  if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

// ── LES VARIANTES À PUBLIER, VALIDÉES (la route ET l'écran) ───────────────────
// `nom` : le nom de la caractéristique qui change (« Taille », « Couleur »…) ;
// `liste` : [{ numero, valeur, prix }] — une ligne par brouillon coché.
// Rend { ok:true, nom, variantes:[{ sku, numero, valeur, prix }] } ou { ok:false, raison }.
export function preparerVariations({ nom, liste } = {}) {
  const n = String(nom == null ? '' : nom).trim();
  if (!n || n.length > 65) return { ok: false, raison: 'nom' };
  const L = Array.isArray(liste) ? liste : [];
  if (L.length < VARIANTES_MIN) return { ok: false, raison: 'trop-peu' };
  if (L.length > VARIANTES_MAX) return { ok: false, raison: 'trop' };
  const numeros = new Set(), valeurs = new Set(), out = [];
  for (const x of L) {
    const sku = skuDeNumero(x && x.numero);
    if (!sku) return { ok: false, raison: 'numero' };                       // sans N°, pas d'identité : rien ne part
    const num = numeroDeSku(sku);
    if (numeros.has(num)) return { ok: false, raison: 'numero-double' };     // un N°, une variante
    numeros.add(num);
    const valeur = String((x && x.valeur) == null ? '' : x.valeur).trim();
    if (!valeur || valeur.length > 65) return { ok: false, raison: 'valeur' };
    const cv = valeur.toLowerCase();
    if (valeurs.has(cv)) return { ok: false, raison: 'valeur-double' };      // eBay refuse deux variantes identiques
    valeurs.add(cv);
    const prix = prixVariante(x && x.prix);
    if (prix == null) return { ok: false, raison: 'prix' };
    out.push({ sku, numero: num, valeur, prix: prix.toFixed(2) });
  }
  return { ok: true, nom: n, variantes: out };
}

// Le bloc <Variations> de l'annonce (quantité 1 par variante : un N° = un article).
export function variationsXml(p) {
  if (!p || !Array.isArray(p.variantes) || !p.variantes.length) return '';
  const nom = esc(p.nom);
  return '<Variations>'
    + `<VariationSpecificsSet><NameValueList><Name>${nom}</Name>${p.variantes.map((v) => `<Value>${esc(v.valeur)}</Value>`).join('')}</NameValueList></VariationSpecificsSet>`
    + p.variantes.map((v) => '<Variation>'
      + `<SKU>${esc(v.sku)}</SKU><StartPrice>${esc(v.prix)}</StartPrice><Quantity>1</Quantity>`
      + `<VariationSpecifics><NameValueList><Name>${nom}</Name><Value>${esc(v.valeur)}</Value></NameValueList></VariationSpecifics>`
      + '</Variation>').join('')
    + '</Variations>';
}
// La caractéristique qui varie ne reste pas dans les caractéristiques de l'annonce (eBay le refuse).
export function aspectsSansVariante(aspects, nom) {
  const a = aspects && typeof aspects === 'object' ? aspects : {};
  const k = String(nom || '').trim().toLowerCase();
  return Object.fromEntries(Object.entries(a).filter(([n]) => String(n).trim().toLowerCase() !== k));
}

// ── LES VARIANTES LUES CHEZ eBAY (GetItem, GetMyeBaySelling) ──────────────────
// null : pas de bloc <Variations> (annonce simple) ; sinon [{ sku, numero, valeur, quantite, vendus, dispo }]
// `dispo` = quantite − vendus quand les DEUX sont lus, sinon null (« pas su », jamais 0).
export function lireVariations(xml) {
  const bloc = (/<Variations>([\s\S]*?)<\/Variations>/.exec(String(xml || '')) || [])[1];
  if (bloc == null) return null;
  const out = []; const re = /<Variation>([\s\S]*?)<\/Variation>/g; let m;
  while ((m = re.exec(bloc)) && out.length < 250) {
    const v = m[1];
    const sku = balise(v, 'SKU');
    const quantite = entier(balise(v, 'Quantity'));
    const ss = (/<SellingStatus>([\s\S]*?)<\/SellingStatus>/.exec(v) || [])[1];
    const vendus = ss == null ? null : entier(balise(ss, 'QuantitySold'));
    const valeur = balise((/<VariationSpecifics>([\s\S]*?)<\/VariationSpecifics>/.exec(v) || [])[1] || '', 'Value');
    out.push({ sku, numero: numeroDeSku(sku), valeur, quantite, vendus, dispo: quantite != null && vendus != null ? Math.max(0, quantite - vendus) : null });
  }
  return out;
}
// La quantité d'une annonce SIMPLE lue dans GetItem (sans les variantes) : { quantite, vendus, dispo } — null = pas su.
export function lireQuantite(xml) {
  const s = String(xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  const quantite = entier(balise(s, 'Quantity'));
  const ss = (/<SellingStatus>([\s\S]*?)<\/SellingStatus>/.exec(s) || [])[1];
  const vendus = ss == null ? null : entier(balise(ss, 'QuantitySold'));
  return { quantite, vendus, dispo: quantite != null && vendus != null ? Math.max(0, quantite - vendus) : null };
}

// ── VENDU AILLEURS, DANS UNE ANNONCE À VARIANTES : QUE FAIRE ? ────────────────
// `numeroDe(sku)` : le N° que désigne le SKU (la route y passe la remise à zéro 013).
// Rend { faire:'zero', sku } · { rien:'deja-zero' } · { raison } (rien ne part).
export function decisionVariante({ variantes, numero, numeroDe = numeroDeSku } = {}) {
  if (!Array.isArray(variantes)) return { raison: 'sku-pas-su' };
  const n = cleNum(numero);
  const hits = variantes.filter((v) => v && n && numeroDe(v.sku) === n);
  if (!hits.length) return { raison: 'sku-change' };
  if (hits.length > 1) return { raison: 'plusieurs-annonces' };
  const v = hits[0];
  if (v.dispo == null) return { raison: 'sku-pas-su' };
  if (v.dispo === 0) return { rien: 'deja-zero' };
  return { faire: 'zero', sku: v.sku };
}
// ── VENDU AILLEURS, DANS UNE ANNONCE À PLUSIEURS EXEMPLAIRES ──────────────────
// `lue` : lireQuantite ; `cleVente` : l'identité de la vente (sans elle, on ne sait pas si
// elle a déjà été comptée ⇒ rien) ; `dejaComptee` : la clé est déjà au journal.
// Rend { faire:'baisser', vers } · { faire:'terminer' } (dernier exemplaire : le retrait existant) ·
// { rien:'deja-comptee' } · { raison }.
export function decisionQuantite({ lue, cleVente, dejaComptee } = {}) {
  if (!lue || lue.dispo == null) return { raison: 'sku-pas-su' };
  if (lue.dispo <= 1) return { faire: 'terminer' };
  if (!String(cleVente || '').trim()) return { raison: 'lot-pas-su' };
  if (dejaComptee === true) return { rien: 'deja-comptee' };
  if (dejaComptee !== false) return { raison: 'lot-pas-su' };              // journal pas lu : pas su ⇒ rien
  return { faire: 'baisser', vers: lue.dispo - 1 };
}

// ── LA QUANTITÉ D'UNE PUBLICATION ─────────────────────────────────────────────
// Un entier ≥ 1 (aucun plafond VRM) ; `stock` : le compte qu'IL a posé sur ce N° (null = aucun posé).
// Rend { ok:true, quantite } ou { ok:false, raison: 'quantite' | 'plus-que-stock' }.
export function quantitePublication(q, stock = null) {
  const s = String(q == null ? '1' : q).trim();
  if (!/^\d{1,15}$/.test(s)) return { ok: false, raison: 'quantite' };
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < 1 || (QUANTITE_MAX != null && n > QUANTITE_MAX)) return { ok: false, raison: 'quantite' };
  if (stock != null && Number.isInteger(Number(stock)) && n > Number(stock)) return { ok: false, raison: 'plus-que-stock' };
  return { ok: true, quantite: n };
}

// Les SKU de variantes d'une annonce LUE (pour « déjà en vente sur eBay ») : [{ sku }].
export const skusDeVariantes = (a) => (a && Array.isArray(a.variantes) ? a.variantes.map((v) => String((v && v.sku) || '')).filter(Boolean) : []);
