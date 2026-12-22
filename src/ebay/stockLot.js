// ════════════════════════════════════════════════════════════════════════════
// eBAY · LE STOCK EN LOT (22 déc. 2026, chantier `dropshipping-22dec`, point 3 — pour TOUS les vendeurs eBay)
// ════════════════════════════════════════════════════════════════════════════
// « Jamais de vente sans stock : quantités, rupture ⇒ quantité 0 en gardant l'annonce et son historique ("out of stock
// control" d'eBay si disponible), stock importé par fichier. »
//
// L'IDENTITÉ (CLAUDE.md §5, « même avec 50 articles identiques, tu ne dois pas pouvoir te tromper ») : une ligne du
// fichier désigne une annonce par son SKU EXACT (celui de l'annonce, ou d'une de ses variantes) ou par son n° d'annonce
// eBay EXACT (annonce sans variantes). Jamais par le titre. Un SKU porté par deux annonces ⇒ « ambigu », rien n'est envoyé.
//
// LA RUPTURE : quantité 0 ⇒ l'annonce reste chez eBay (son historique, ses observateurs) SEULEMENT si l'option « en
// rupture de stock » du compte est LUE activée (GetUserPreferences, `lireRupture`, api/_lib/ebay-pause.js). Option
// éteinte ou pas sue ⇒ une quantité 0 TERMINERAIT l'annonce chez eBay : la ligne n'est PAS envoyée, et le geste est dit
// (« active "en rupture de stock" dans eBay »). « Pas su » ne vaut pas « oui ».
// La quantité envoyée est la quantité DISPONIBLE à la vente (Trading ReviseInventoryStatus). AUCUN plafond posé par VRM
// (ni par ligne, ni par fichier) : seule la limite d'eBay compte (4 annonces par appel, appels comptés par la route).
// PUR.
// ════════════════════════════════════════════════════════════════════════════
import { lireTableau, quantiteLue, montantLu } from './fichierLot.js';

export const COLONNES_STOCK = Object.freeze({
  sku: ['sku', 'reference', 'ref', 'custom label', 'etiquette personnalisee', 'artikelnummer', 'referencia', 'codice'],
  itemId: ['item id', 'itemid', 'n annonce', 'numero annonce', 'annonce', 'listing id', 'item number', 'artikel'],
  quantite: ['quantite', 'stock', 'qty', 'quantity', 'menge', 'bestand', 'cantidad', 'quantita', 'disponible', 'available'],
  cout: ['cout', 'prix achat', 'cost', 'prix fournisseur', 'einkaufspreis', 'coste', 'costo', 'prix d achat', 'achat'],
  port: ['port', 'frais de port', 'shipping', 'shipping cost', 'versand', 'envio', 'spedizione'],
});
const ID_ANNONCE = /^\d{9,19}$/;
export const VERDICTS_STOCK = Object.freeze(['changer', 'rupture', 'inchange', 'rupture-sans-option', 'ambigu', 'introuvable', 'quantite', 'vide']);
export const envoyableStock = (v) => v === 'changer' || v === 'rupture';

// Les annonces rangées (`ebay_listings` : { itemId, sku, qty, variantes:[{sku, dispo}] }) ⇒ l'index des identités.
export function indexAnnonces(annonces) {
  const parSku = new Map(), parItem = new Map();
  const ajouter = (sku, cible) => { if (!sku) return; const l = parSku.get(sku) || []; l.push(cible); parSku.set(sku, l); };
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || !ID_ANNONCE.test(String(a.itemId || ''))) continue;
    const itemId = String(a.itemId);
    const vs = Array.isArray(a.variantes) && a.variantes.length ? a.variantes : null;
    if (vs) {
      for (const v of vs) ajouter(String((v && v.sku) || '').trim(), { itemId, sku: String(v.sku).trim(), variante: true, dispo: Number.isInteger(v && v.dispo) ? v.dispo : null, titre: String(a.title || '') });
    } else {
      const q = Number(a.qty);
      const cible = { itemId, sku: String(a.sku || '').trim(), variante: false, dispo: a.qty != null && a.qty !== '' && Number.isInteger(q) && q >= 0 ? q : null, titre: String(a.title || '') };
      ajouter(cible.sku, cible);
      parItem.set(itemId, cible);
    }
  }
  return { parSku, parItem };
}

// `lignes` : [{ sku, itemId, quantite, _ligne }] ; `rupture` : l'option eBay lue (true · false · null) ; `index` : indexAnnonces.
// Rend { lignes: [{ …, cible, avant, apres, verdict }], aEnvoyer: [{ itemId, sku|null, quantite }], n: { verdict: nombre } }.
export function jugerStock(lignes, { index, rupture = null } = {}) {
  const out = [];
  const vu = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const sku = String((l && l.sku) || '').trim(), item = String((l && l.itemId) || '').trim();
    const base = { _ligne: l && l._ligne, sku, itemId: item };
    if (!sku && !item) { out.push({ ...base, verdict: 'vide' }); continue; }
    const q = quantiteLue(l && l.quantite);
    if (q == null) { out.push({ ...base, verdict: 'quantite' }); continue; }
    let cibles = [];
    if (sku && index && index.parSku.has(sku)) cibles = index.parSku.get(sku);
    else if (!sku && item && index && index.parItem.has(item)) cibles = [index.parItem.get(item)];
    else if (sku && item && index && index.parItem.has(item) && index.parItem.get(item).sku === sku) cibles = [index.parItem.get(item)];
    if (cibles.length > 1) { out.push({ ...base, apres: q, verdict: 'ambigu', n: cibles.length }); continue; }
    if (!cibles.length) { out.push({ ...base, apres: q, verdict: 'introuvable' }); continue; }
    const c = cibles[0];
    const cle = c.itemId + '|' + (c.variante ? c.sku : '');
    // Une même annonce deux fois dans le fichier : la DERNIÈRE ligne gagne (l'ordre du fichier), la première est dite.
    if (vu.has(cle)) out[vu.get(cle)] = { ...out[vu.get(cle)], verdict: 'inchange', remplacee: true };
    const r = { ...base, cible: c, avant: c.dispo, apres: q };
    if (c.dispo != null && c.dispo === q) r.verdict = 'inchange';
    else if (q === 0) r.verdict = rupture === true ? 'rupture' : 'rupture-sans-option';
    else r.verdict = 'changer';
    vu.set(cle, out.length);
    out.push(r);
  }
  const aEnvoyer = out.filter((x) => envoyableStock(x.verdict)).map((x) => ({ itemId: x.cible.itemId, sku: x.cible.variante ? x.cible.sku : null, quantite: x.apres }));
  const n = {}; for (const x of out) n[x.verdict] = (n[x.verdict] || 0) + 1;
  return { lignes: out, aEnvoyer, n };
}

// Le fichier ⇒ les lignes, et les COÛTS qu'il porte (pour le bénéfice : `coutsDuFichier`).
export function lireFichierStock(texte) {
  const t = lireTableau(texte, COLONNES_STOCK);
  const manque = [];
  if (t.colonnes.sku == null && t.colonnes.itemId == null) manque.push('sku');
  if (t.colonnes.quantite == null) manque.push('quantite');
  return { lignes: t.lignes, manque, aCout: t.colonnes.cout != null, aPort: t.colonnes.port != null };
}

// Les coûts et ports d'un fichier (colonnes « coût », « port ») ⇒ { [cle]: { cout, port } } — `cleArticle` d'abord le SKU.
// Une cellule vide ne remplace rien (elle n'efface pas un coût saisi) ; une cellule illisible est ignorée et comptée.
export function coutsDuFichier(lignes) {
  const out = {}; let illisibles = 0;
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const k = cleArticle(l && l.sku, l && l.itemId);
    if (!k) continue;
    const e = {};
    for (const champ of ['cout', 'port']) {
      const brut = l[champ];
      if (brut == null || String(brut).trim() === '') continue;
      const m = montantLu(brut);
      if (m == null) { illisibles++; continue; }
      e[champ] = m;
    }
    if (Object.keys(e).length) out[k] = { ...(out[k] || {}), ...e };
  }
  return { couts: out, illisibles };
}
// LA clé d'un article pour ses coûts : le SKU exact, sinon le n° d'annonce exact. Rien d'autre (jamais le titre).
export function cleArticle(sku, itemId) {
  const s = String(sku == null ? '' : sku).trim();
  if (s && s.length <= 80) return 's:' + s;
  const i = String(itemId == null ? '' : itemId).trim();
  return ID_ANNONCE.test(i) ? 'i:' + i : '';
}

// Les lots que la route envoie à eBay : 4 annonces par appel ReviseInventoryStatus (la limite d'eBay pour cet appel).
export const PAR_APPEL_EBAY = 4;
export function enLots(aEnvoyer, taille = PAR_APPEL_EBAY) {
  const L = Array.isArray(aEnvoyer) ? aEnvoyer : [];
  const out = [];
  for (let i = 0; i < L.length; i += taille) out.push(L.slice(i, i + taille));
  return out;
}
