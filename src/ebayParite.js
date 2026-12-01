// ══════════════════════════════════════════════════════════════════════════
//  eBAY COMME VINTED — LES PETITES RÈGLES DE PARITÉ (1er déc. 2026)
//
//  Julien (1er déc.) : « pour eBay je veux un truc parfait, irréprochable. Par exemple les annonces :
//  je dois pouvoir voir celles d'eBay dans l'onglet Annonces aussi. Je veux vraiment que tout soit comme
//  Vinted pour eBay. » Récit et liste des écarts : docs/passation/2026-12-01-ebay-parite.md.
//
//  Fonctions PURES, exécutées par scripts/audit-ebay-parite.cjs (avec ses mutations). Aucune règle
//  d'argent ni d'identité neuve : elles reçoivent celles de l'app (`montantRecuEbay`, `etatCommandeEbay`,
//  `commandeEbayEngagee`, `relanceProposable`) et les appliquent aux écrans qui ne les appliquaient pas.
//  Identité d'une annonce eBay : SON n° d'objet (`itemId` / `legacyItemId`) et son SKU `VRM-{n°}` — jamais le titre.
// ══════════════════════════════════════════════════════════════════════════

const str = (v) => (v == null ? '' : String(v));

// ── L'HEURE D'UNE CAPTURE eBAY ────────────────────────────────────────────
// Le serveur (api/ebay.js) écrit `capturedAt: Date.now()` : un NOMBRE de millisecondes. Projeté par
// `data->>capturedAt`, il arrive en TEXTE (« 1796137010635 ») — et `Date.parse` de ce texte rend NaN.
// Mesuré le 1er déc. : Annonces lisait l'heure par `Date.parse` ⇒ chaque annonce eBay « à confirmer »
// (hors des totaux), même lue il y a une minute. Une heure ISO (ancienne forme) reste lue.
// → millisecondes, ou NaN (pas su).
export function tsCapture(v) {
  if (v == null || v === '' || typeof v === 'boolean') return NaN;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : NaN;
  const s = String(v).trim();
  if (/^\d{9,}$/.test(s)) { const n = Number(s); return n > 0 ? n : NaN; }
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : NaN;
}

// ── LES ANNONCES eBAY TERMINÉES SANS VENTE ⇒ « Retirée » dans Annonces ─────
// `ebay_inactives.items` (api/ebay.js, 60 jours) : comme une annonce Vinted retirée, elle reste visible
// sous « Retirées ». Une annonce encore dans les annonces EN LIGNE lues (même n° d'objet, même compte)
// n'est pas redite. Rend la forme brute des annonces eBay (celle d'`ebay_listings`), état posé (`_etat`).
export function inactivesEnAnnonces(inactives, enLigne) {
  const vus = new Set((Array.isArray(enLigne) ? enLigne : []).filter((x) => x && x.itemId != null).map((x) => str(x._compte) + '#' + str(x.itemId)));
  const out = [];
  for (const x of (Array.isArray(inactives) ? inactives : [])) {
    if (!x || typeof x !== 'object' || x.itemId == null || str(x.itemId) === '') continue;
    const k = str(x._compte) + '#' + str(x.itemId);
    if (vus.has(k)) continue;
    vus.add(k);
    out.push({ ...x, _etat: 'retiree', _inactive: true });
  }
  return out;
}

// ── LES ANNONCES eBAY VENDUES ⇒ « Vendue » dans Annonces ───────────────────
// Une annonce eBay vendue QUITTE la liste des annonces en ligne d'eBay : sans ceci, une vente eBay
// n'apparaissait nulle part dans Annonces (Vinted : « Vendue », prouvée). Ici, la PREUVE est la commande
// (`ebay_orders`) ENGAGÉE (`commandeEbayEngagee`, la règle de Ventes : ni annulée, ni remboursée, ni
// paiement échoué) — jamais une absence. Une ligne de commande = une annonce (son `legacyItemId`, son SKU).
// Le prix : celui de la LIGNE, en euros seulement (une autre devise : « — », jamais convertie).
// Une annonce encore EN LIGNE (vente partielle d'un lot à quantité) reste en ligne : pas redite.
export function venduesEnAnnonces(commandes, { engagee, enLigne = [] } = {}) {
  const vus = new Set((Array.isArray(enLigne) ? enLigne : []).filter((x) => x && x.itemId != null).map((x) => str(x._compte) + '#' + str(x.itemId)));
  const out = [];
  for (const c of (Array.isArray(commandes) ? commandes : [])) {
    if (!c || typeof c !== 'object' || !c.orderId) continue;
    if (typeof engagee !== 'function' || !engagee(c)) continue;
    for (const li of (Array.isArray(c.lineItems) ? c.lineItems : [])) {
      if (!li || li.legacyItemId == null || str(li.legacyItemId) === '') continue;
      const k = str(c._compte) + '#' + str(li.legacyItemId);
      if (vus.has(k)) continue;
      vus.add(k);
      const cout = li.lineItemCost && typeof li.lineItemCost === 'object' ? li.lineItemCost : (li.total && typeof li.total === 'object' ? li.total : null);
      const eur = cout && str(cout.currency || 'EUR').toUpperCase() === 'EUR' && cout.value != null && Number.isFinite(Number(cout.value)) ? str(cout.value) : null;
      out.push({ itemId: str(li.legacyItemId), title: str(li.title), sku: str(li.sku), price: eur, currency: 'EUR',
        photo: li.image && li.image.imageUrl ? li.image.imageUrl : (li.photo || null), depuis: null, vendueLe: str(c.creationDate) || null,
        commande: str(c.orderId), _compte: c._compte, _pseudo: c._pseudo, _etat: 'vendue' });
    }
  }
  return out;
}

// ── L'ÉTAT D'UNE VENTE eBAY DANS VENTES (le vocabulaire de Vinted) ──────────
// Avant : toute commande engagée s'écrivait « Payée » — une commande À EXPÉDIER ne portait pas le geste
// (« À envoyer », `motEtatVente`) qu'une vente Vinted ou Vestiaire porte, et une commande expédiée
// disait encore « Payée ». La règle d'état reste `etatCommandeEbay` (api/_lib/ebay-etat-commande.js).
export function etatVenteEbayLigne(c, { etat, engagee } = {}) {
  const e = typeof etat === 'function' ? (etat(c) || {}) : {};
  const ok = typeof engagee === 'function' ? !!engagee(c) : false;
  if (ok && e.peutExpedier) return 'À expédier';   // ⇒ « À envoyer » (src/ventesEcran.js), comme Vinted
  if (ok && e.expedie) return 'Expédiée';
  if (ok) return 'Payée';
  return e.label || 'Annulée ou remboursée';
}

// ── L'ARGENT D'UNE VENTE eBAY DANS VENTES (§5 « L'argent sur eBay ») ─────────
// Le montant de la rangée = ce que la vente RAPPORTE (`montantRecuEbay` : dû au vendeur − frais eBay, le
// port payé par l'acheteur retiré, §2.8) — la règle du CA, du vendu et du bénéfice. Frais inconnus ou
// autre devise ⇒ `null` (« — ») et la raison DITE sur la rangée, jamais le prix brut présenté comme reçu.
// `vendu` : le prix des articles (`priceSubtotal`), montré à part dans la fiche (« Vendu »).
export function argentVenteEbayLigne(c, { recu } = {}) {
  let r = null;
  try { r = typeof recu === 'function' ? recu(c) : null; } catch (_) { r = null; }
  const st = c && c.pricingSummary && c.pricingSummary.priceSubtotal;
  const vendu = st && st.value != null && Number.isFinite(Number(st.value)) ? Number(st.value) : null;
  const deviseVendu = (st && st.currency) || 'EUR';
  if (r && Number.isFinite(r.eur)) return { prix: r.eur, devise: 'EUR', vendu, deviseVendu, raison: '' };
  // La raison en CLÉ de texte (traduite par l'écran, `ebpar.raison.*`) : frais · devise · montant.
  const brut = str(r && r.raison);
  const dv = /^devise\s+(.+)$/i.exec(brut);
  return { prix: null, devise: 'EUR', vendu, deviseVendu, raison: dv ? 'devise' : /frais/i.test(brut) ? 'frais' : 'montant', autreDevise: dv ? dv[1] : '' };
}

// ── LES GESTES eBAY DANS ANNONCES ───────────────────────────────────────────
// Les MÊMES chemins que l'onglet eBay (src/ecrans/Ebay.jsx) — aucun nouveau : « Terminer sur eBay »
// (`terminerannonce`, confirmé, sans retour côté eBay) et « Remettre en vente » (`relanceverif` à blanc,
// frais dits, SA confirmation, puis `relancer` ; règle serveur api/_lib/ebay-relance.js). Une annonce
// à la fois. Rien ne part sans SON « Oui ». (§3 : pas de suppression Vinted ici ; aucune étiquette, §2.8.)
export const annoncesEbayDe = (a, etat) => (a && Array.isArray(a.annonces) ? a.annonces.filter((x) => x && x.site === 'ebay' && (!etat || x.etat === etat)) : []);
// L'annonce eBay terminée qu'on peut remettre en vente — la règle de l'écran eBay (`relanceProposable`),
// avec ce que la liste sait : identité (N° du SKU), vendue nulle part dans CET article, pas déjà en ligne
// sur eBay, toujours chez lui (`sortie`), pas déjà remise (`relanceeEn`), prix lu, capture fraîche.
export function relanceDansAnnonces(a, { relanceProposable, sortie = false, ancienne = false } = {}) {
  const r = annoncesEbayDe(a, 'retiree').find((x) => x.inactive);
  if (!r) return { propose: false, pourquoi: 'aucune' };
  const vendue = a.annonces.some((x) => x && x.etat === 'vendue');
  const deja = annoncesEbayDe(a, 'enligne').length > 0 || annoncesEbayDe(a, 'aconfirmer').length > 0;
  const v = typeof relanceProposable === 'function'
    ? relanceProposable({ n: a.numero || '', ancienne, vendue, retraitAuto: null, verifManque: false, sortie, memeEnLigne: false, relancee: !!r.relancee, deja, prix: r.prix })
    : { propose: false, pourquoi: 'regle' };
  return v.propose ? { propose: true, annonce: r } : { propose: false, pourquoi: v.pourquoi };
}

export async function terminerSurEbay(x, { appel, confirmer, corps, t }) {
  if (!x || x.site !== 'ebay' || !x.id) return { etat: 'rien' };
  const oui = await confirmer({ title: t('ebpar.terminer.titre'), desc: t('ebpar.terminer.desc', { titre: x.titre || x.id }), ok: t('ebpar.terminer.oui'), danger: true, irreversible: true });
  if (!oui) return { etat: 'annule' };
  const r = await appel({ action: 'terminerannonce', itemId: String(x.id), ...corps(x.compte), confirme: true });
  if (r && r.j && r.j.ok) return { etat: 'ok', texte: t('ebpar.terminer.ok') };
  if (!r || r.code === 0 || !r.j || r.code === 504 || (r.j && r.j.reason === 'incertain')) return { etat: 'incertain', texte: t('ebpar.incertain') };
  return { etat: 'ko', texte: (r.j && r.j.error) || t('ebpar.refus') };
}

export async function remettreSurEbay(x, numero, { appel, confirmer, corps, t, euros }) {
  if (!x || x.site !== 'ebay' || !x.id || !numero) return { etat: 'rien' };
  const base = { itemId: String(x.id), numero: String(numero), prixVu: String(x.prix), ...corps(x.compte) };
  const v = await appel({ action: 'relanceverif', ...base });
  if (!v || !v.j || v.j.ok !== true) return { etat: 'ko', texte: (v && v.j && v.j.error) || t('ebpar.pasRepondu') };
  const frais = v.j.frais && v.j.frais.total != null && Number.isFinite(Number(v.j.frais.total)) ? euros(Number(v.j.frais.total)) : '—';
  const prix = Number.isFinite(Number(v.j.prix)) ? euros(Number(v.j.prix)) : '—';
  const oui = await confirmer({ title: t('ebpar.remettre.titre', { n: numero }), desc: t('ebpar.remettre.desc', { titre: x.titre || x.id, prix, frais }), ok: t('ebpar.remettre.oui') });
  if (!oui) return { etat: 'annule' };
  const r = await appel({ action: 'relancer', ...base, confirme: true });
  if (r && r.j && r.j.ok) return { etat: 'ok', texte: r.j.verifie === false ? t('ebpar.remettre.aRelire') : t('ebpar.remettre.ok') };
  if (!r || r.code === 0 || !r.j || r.code === 504 || (r.j && r.j.reason === 'incertain')) return { etat: 'incertain', texte: t('ebpar.incertain') };
  return { etat: 'ko', texte: (r.j && r.j.error) || t('ebpar.refus') };
}
