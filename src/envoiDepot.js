// ════════════════════════════════════════════════════════════════════════════
//  src/envoiDepot.js — COMMENT CE COLIS SE DÉPOSE : PDF, QR OU PAS SU (9 déc., Julien :
//  « Ok pour les envois sans impression, notamment avec Vinted Go et Leboncoin. »)
//
//  UNE règle (§11), pure, pour TOUT lecteur (lot « Imprimer N », Colis, Aujourd'hui, feuille du dépôt, hors ligne) :
//    · `imprimer` — un bordereau PDF existe pour CE colis ;
//    · `qr`       — un QR DE DÉPÔT reçu pour CE colis, prouvé par SON identité (ci-dessous), à présenter au point ;
//    · `pas_su`   — ni l'un ni l'autre : le colis RESTE dans le lot (« attend son bordereau »), jamais « au QR ».
//  « Pas su » ne vaut jamais `qr` (§5).
//
//  CE QUI A ÉTÉ MESURÉ (vraie base, lecture seule, 9 déc. — formes et comptes seulement, récit
//  docs/passation/2026-12-09-envois-qr.md) :
//    · Leboncoin : `lbc_ventes.data.ventes[*].label` porte `qrUrl` =
//      `https://api.leboncoin.fr/api/shippingproxy/v1/parcels/{uuid}/qrcode.png` sur 2 ventes (Mondial Relay), avec
//      `voucherUrl` = `…/parcels/{le MÊME uuid}/label` (le PDF) — 2 sur 2 au même uuid. C'est la SEULE forme de QR de
//      dépôt présente dans la base. Le QR est montré à la vente qui le porte (son `txId`), jamais à une autre.
//    · Vinted (Vinted Go compris) : 176 bordereaux captés, tous avec leur PDF ; 271 e-mails de bordereau, tous PDF ;
//      aucun e-mail ni capture ne parle d'un QR de dépôt. Les points de dépôt lus (`supported_label_types`) acceptent
//      parfois `DIGITAL`, mais AUCUNE commande n'a été vue avec une étiquette numérique choisie (`label_type` vu 9 fois,
//      toujours `null`). ⇒ AUCUNE règle « QR » pour Vinted : un colis Vinted est `imprimer` (PDF) ou `pas_su`.
//      Les QR Vinted Go de la base (e-mails « Scanne ce QR code pour récupérer ton colis ») sont des RETRAITS d'achats :
//      ils ne désignent jamais un dépôt et n'entrent pas ici.
//    · Vestiaire, eBay : aucune forme de QR de dépôt ⇒ `imprimer` ou `pas_su` (eBay : l'étiquette se prend dans eBay).
// ════════════════════════════════════════════════════════════════════════════

export const MODES_ENVOI = Object.freeze(['imprimer', 'qr', 'pas_su']);

// L'adresse EXACTE mesurée : aucun autre hôte, aucun autre chemin, aucun paramètre. Une adresse qui s'en écarte n'est
// pas un QR de dépôt (une bannière, un mouchard, un autre service) : la vente reste à imprimer ou « pas su ».
const QR_LBC = /^https:\/\/api\.leboncoin\.fr\/api\/shippingproxy\/v1\/parcels\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/qrcode\.png$/i;
const PDF_LBC = /^https:\/\/api\.leboncoin\.fr\/api\/shippingproxy\/v1\/parcels\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/label$/i;
const txt = (v) => (v == null ? '' : String(v).trim());

// Le QR de dépôt d'UNE vente Leboncoin (`o` = une entrée de `lbc_ventes.data.ventes`), ou `null`.
// Identité : la vente (son `txId`) et SON colis (l'uuid de l'adresse). Si le PDF de la même vente désigne un AUTRE
// colis, les deux identités se contredisent : aucun QR (mieux vaut un blanc qu'un faux, §5).
export function qrDepotLeboncoin(o) {
  if (!o || typeof o !== 'object') return null;
  const tx = txt(o.txId);
  if (!tx) return null;
  const l = o.label && typeof o.label === 'object' ? o.label : null;
  if (!l) return null;
  const m = QR_LBC.exec(txt(l.qrUrl));
  if (!m) return null;
  const colis = m[1].toLowerCase();
  const v = txt(l.voucherUrl);
  if (v) { const p = PDF_LBC.exec(v); if (!p || p[1].toLowerCase() !== colis) return null; }
  return { site: 'leboncoin', txId: tx, colis, url: txt(l.qrUrl), source: 'lbc_label_qr', pdfAussi: !!v };
}

// Le classement d'un envoi. `x` : { site, pdf, o } — `pdf` = un bordereau PDF existe (true), n'existe pas (false) ou
// pas su (null/undefined) ; `o` = la vente du site (Leboncoin : son entrée `lbc_ventes`).
// Rend { mode, qr } — `qr` seulement quand mode === 'qr'.
export function classerEnvoi(x) {
  const site = x && x.site;
  if (site === 'leboncoin') {
    const q = qrDepotLeboncoin(x.o);
    if (q) return { mode: 'qr', qr: q };
  }
  // Vinted, Vestiaire, eBay : aucune forme de QR de dépôt mesurée — jamais `qr`, quoi que la ligne porte d'autre.
  return { mode: x && x.pdf === true ? 'imprimer' : 'pas_su', qr: null };
}

// Le QR d'UNE vente, cherché dans une liste de QR par SON identité (n° de transaction et site), jamais par le titre,
// le prix ou la photo. Deux QR pour la même vente qui désignent deux colis différents ⇒ aucun.
export function qrDeLaVente(vente, qrs) {
  if (!vente) return null;
  const tx = txt(vente.txId), site = txt(vente.site);
  if (!tx || !site) return null;
  const L = (Array.isArray(qrs) ? qrs : []).filter((q) => q && txt(q.txId) === tx && txt(q.site) === site);
  if (!L.length) return null;
  const colis = new Set(L.map((q) => txt(q.colis)));
  return colis.size === 1 ? L[0] : null;
}

// La liste publiée (`vrm_envois_qr`) : ce qu'il faut pour montrer le QR au comptoir, hors ligne compris —
// la vente (site, n° de transaction), le colis, l'adresse du QR, le N°, le titre, le transporteur. Aucun montant,
// aucun acheteur, aucune adresse postale.
export function entreeEnvoiQr(ligne) {
  const q = ligne && ligne.qrDepot;
  if (!q || !q.url || !q.txId) return null;
  return { cle: txt(ligne.cle) || `${q.site}:${q.txId}`, site: q.site, txId: q.txId, colis: q.colis, url: q.url,
    num: txt(ligne.num), titre: txt(ligne.titre).slice(0, 120), tr: txt(ligne.trNom), limite: txt(ligne.limite) || '' };
}

export const CLE_ENVOIS_QR = 'vrm_envois_qr';
