// ── src/ebay/gpsr.js — LA SÉCURITÉ DES PRODUITS (GPSR), RETENUE PAR MARQUE (24 déc. 2026, lot ebay-europe-24dec, n° 69) ──
// Julien a validé le 24 déc. : « les champs sécurité des produits (GPSR) qu'eBay demande aux vendeurs pros de l'UE :
// fabricant, personne responsable, avertissements, dans la fiche eBay ».
//   · Le vendeur les tape UNE fois par marque (le récapitulatif avant « Publier », src/ebay/GpsrEbay.jsx) ; ils sont
//     gardés dans `vrm_ebay_gpsr` (synchronisé comme ses autres réglages) : { parMarque: { [marque]: { fabricant,
//     responsable, avertissements, majA } } } ;
//   · à la publication (`appelEbay`, App.jsx), le bloc de la MARQUE de l'annonce (sa caractéristique « Marque »,
//     « Brand », « Marke » ou « Marca » selon le site) part avec l'article (`item.gpsr`) ; la route le relit champ par
//     champ (api/_lib/ebay-gpsr.js `gpsrPropre`) ; rien de retenu pour cette marque ⇒ rien n'est ajouté (l'annonce part
//     comme avant). Rien n'est deviné : jamais le fabricant d'une autre marque, jamais un nom « probable ».
export const CLE_GPSR = 'vrm_ebay_gpsr';
const NOMS_MARQUE = ['Marque', 'Brand', 'Marke', 'Marca'];
let _stock = null;   // { load(k, d), save(k, v) } posés par App.jsx (pas d'import circulaire)
export const poserStockageGpsr = (s) => { _stock = s; };
const lire = () => { try { const v = _stock ? _stock.load(CLE_GPSR, {}) : JSON.parse(localStorage.getItem(CLE_GPSR) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };

export const cleMarque = (m) => String(m == null ? '' : m).replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80);
// La marque d'une annonce, lue dans SES caractéristiques (jamais dans le titre). '' = pas de marque.
export function marqueDesAspects(aspects) {
  if (!aspects || typeof aspects !== 'object') return '';
  for (const n of NOMS_MARQUE) {
    const v = aspects[n];
    const s = Array.isArray(v) ? v.find((x) => String(x || '').trim()) : v;
    if (s != null && String(s).trim()) return String(s).trim();
  }
  return '';
}
// La marque lue dans une ligne du récapitulatif (« Marque : Nike »).
export function marqueDesLignes(liste) {
  for (const l of (Array.isArray(liste) ? liste : [])) {
    const m = new RegExp('^(' + NOMS_MARQUE.join('|') + ') : (.+)$').exec(String(l || ''));
    if (m) return m[2].split(',')[0].trim();
  }
  return '';
}
const partieVide = (p) => !p || !Object.values(p).some((x) => String(x || '').trim());
export function gpsrDeMarque(marque, donnees = lire()) {
  const k = cleMarque(marque);
  const g = k && donnees && donnees.parMarque && typeof donnees.parMarque === 'object' ? donnees.parMarque[k] : null;
  if (!g || typeof g !== 'object') return null;
  const out = { fabricant: partieVide(g.fabricant) ? null : g.fabricant, responsable: partieVide(g.responsable) ? null : g.responsable, avertissements: String(g.avertissements || '').trim() };
  return out.fabricant || out.responsable || out.avertissements ? out : null;
}
export function enregistrerGpsr(marque, g) {
  const k = cleMarque(marque);
  if (!k || !_stock) return false;
  const d = lire();
  const parMarque = { ...(d.parMarque && typeof d.parMarque === 'object' ? d.parMarque : {}) };
  parMarque[k] = { fabricant: g.fabricant || null, responsable: g.responsable || null, avertissements: String(g.avertissements || '').slice(0, 120), majA: Date.now() };
  _stock.save(CLE_GPSR, { ...d, parMarque });
  try { window.dispatchEvent(new Event('vrm:gpsr')); } catch (_) { /* rien */ }
  return true;
}
const GESTES_PUBLIER = new Set(['publish', 'pubverify', 'programmer', 'variantespublier', 'variantesverif', 'europepublier', 'europeverif']);   // la vérification à blanc part avec le MÊME bloc
// Le corps envoyé à la route, avec le bloc GPSR de la marque de l'article (s'il y en a un et qu'aucun n'est déjà posé).
export function avecGpsrEbay(corps, donnees) {
  if (!corps || !GESTES_PUBLIER.has(corps.action) || !corps.item || typeof corps.item !== 'object' || corps.item.gpsr !== undefined) return corps;
  const g = gpsrDeMarque(marqueDesAspects(corps.item.aspects), donnees === undefined ? lire() : donnees);
  return g ? { ...corps, item: { ...corps.item, gpsr: g } } : corps;
}
