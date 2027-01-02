// ═════════════════════════════════════════════════════════════════════════════
//  eBay → VINTED EN UN TOUCHER (23 déc. 2026, lot idees-dix, chantier 9)
// ═════════════════════════════════════════════════════════════════════════════
// Le chemin « Publier ailleurs » à l'envers : une annonce eBay EN LIGNE, reliée à un article par son N° (SKU `VRM-{n°}`,
// §5 — une identité, jamais un titre), devient la fiche que « Créer sur Vinted » envoie déjà (brouillon Vinted par
// l'extension, sur SON toucher, compte choisi). Ce qui part est RECOPIÉ de l'annonce eBay relue : titre, prix, photos
// (https seulement), description en texte, marque / taille / état si eBay les porte. Rien n'est inventé : un champ
// absent reste absent (Vinted le demandera). Le N° voyage avec la fiche : la même annonce désigne le même article
// partout, donc « vendue sur un site ⇒ retirée des autres » marche aussi dans ce sens.
// ⚠️ (1er janv. 2027, v25-deux-sens) SANS N° VRM (annonce créée chez eBay, offre sans numérotation) : la fiche part quand même, sous
// l'identifiant de l'annonce eBay (`vxebay{itemId}`, ./liensEbayVinted.js) ; l'annonce Vinted créée lui est reliée par identifiants, et
// c'est ce lien qui la retire d'un site quand elle est vendue sur l'autre. Aucun N° n'est inventé.
// Refus DITS (rien ne part) : pas de photo https, pas de prix lisible, pas en euros, annonce pas en ligne.
// Module PUR : src/ecrans/Ebay.jsx et scripts/audit-ebay-vers-vinted.cjs exécutent CES fonctions.

import { ficheIdEbay } from './liensEbayVinted.js';
const s = (v) => (v == null ? '' : String(v)).trim();
export const TITRE_VINTED_MAX = 100;
export const PHOTOS_VINTED_MAX = 20;

// La description eBay (HTML) en texte simple : balises retirées, entités courantes, lignes gardées, le bloc
// « Questions fréquentes » posé par VRM retiré (il parle des envois eBay).
export function texteDepuisHtml(html) {
  let t = s(html);
  if (!t) return '';
  t = t.replace(/<div[^>]*data-vrm-faq[^>]*>[\s\S]*?<\/div>\s*(<!--\s*\/vrm-faq\s*-->)?/gi, '');
  t = t.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  t = t.replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n').replace(/<li[^>]*>/gi, '• ');
  t = t.replace(/<[^>]+>/g, ' ');
  t = t.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
  return t.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter((l, i, a) => l || (i > 0 && a[i - 1])).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const CLES_MARQUE = ['marque', 'brand', 'marca', 'marke'];
const CLES_TAILLE = ['taille', 'size', 'talla', 'taglia', 'größe', 'grosse', 'pointure', 'taille de chaussures', 'us shoe size', 'eu shoe size'];
function specifique(specs, cles) {
  if (!specs || typeof specs !== 'object') return '';
  for (const [k, v] of Object.entries(specs)) {
    const kk = s(k).toLowerCase();
    if (cles.includes(kk)) { const x = Array.isArray(v) ? v[0] : v; if (s(x)) return s(x); }
  }
  return '';
}
const photosHttps = (it) => {
  const d = it && it.detail && typeof it.detail === 'object' ? it.detail : {};
  const l = [].concat(Array.isArray(d.photos) ? d.photos : [], it && it.photo ? [it.photo] : []);
  const vus = new Set(); const out = [];
  for (const p of l) { const u = s(typeof p === 'string' ? p : p && (p.url || p.src)); if (/^https:\/\//i.test(u) && u.length <= 600 && !vus.has(u)) { vus.add(u); out.push(u); } }
  return out.slice(0, PHOTOS_VINTED_MAX);
};

// La fiche « Créer sur Vinted » d'une annonce eBay : { fiche } ou { manque } (code fermé).
export function ficheVintedDepuisEbay(it, numero) {
  if (!it || typeof it !== 'object' || !s(it.itemId)) return { manque: 'annonce' };
  const num = s(numero);
  const sansNumero = !num;
  if (sansNumero && !ficheIdEbay(s(it.itemId))) return { manque: 'annonce' };
  if (it.supprimee || (it.statut && !/^active$/i.test(s(it.statut)))) return { manque: 'pas-en-ligne' };
  const photos = photosHttps(it);
  if (!photos.length) return { manque: 'photos' };
  const prix = Number(String(it.price == null ? '' : it.price).replace(',', '.'));
  if (!Number.isFinite(prix) || prix < 1) return { manque: 'prix' };
  const d = it.detail && typeof it.detail === 'object' ? it.detail : {};
  const fiche = {
    id: sansNumero ? ficheIdEbay(s(it.itemId)) : 'ebay-' + s(it.itemId), ...(sansNumero ? { sansNumero: true } : { numero: num }), origine: 'ebay', ebayItemId: s(it.itemId),
    titre: s(it.title || d.titre).slice(0, TITRE_VINTED_MAX),
    prix: Math.round(prix * 100) / 100,
    photos,
  };
  const desc = texteDepuisHtml(d.description);
  if (desc) fiche.description = desc.slice(0, 3000);
  const marque = specifique(d.specifics, CLES_MARQUE); if (marque) fiche.marque = marque;
  const taille = specifique(d.specifics, CLES_TAILLE); if (taille) fiche.taille = taille;
  if (it.currency && s(it.currency).toUpperCase() !== 'EUR') return { manque: 'devise' };
  return { fiche };
}

// Ce N° est-il DÉJÀ en ligne sur Vinted ? 'oui' · 'non' · null (pas su : dressings pas lus). Par identité seulement :
// la fiche d'une annonce Vinted (`vinted_annonce_numeros`, id d'annonce → N°) ET cette annonce vue en ligne.
// « oui » ⇒ le bouton dit « Déjà sur Vinted » (jamais deux fois le même article) ; null ⇒ il demande d'abord.
export function surVintedDuNumero({ enLigne, fiches, numero, cleNum = (x) => s(x).toUpperCase() }) {
  const k = cleNum(s(numero));
  if (!k) return null;
  if (!enLigne || typeof enLigne.has !== 'function') return null;
  const f = fiches && typeof fiches === 'object' ? fiches : null;
  if (!f) return null;
  for (const id of Object.keys(f)) {
    const n = f[id] && f[id].numero != null ? s(f[id].numero) : '';
    if (n && cleNum(n) === k && enLigne.has(String(id))) return 'oui';
  }
  return 'non';
}

// (29 déc., revue) LA MÊME règle pour toute une liste : les N° en vente sur Vinted, rangés UNE fois (clé du N° → 'oui'), au lieu
// d'une copie des fiches et d'un tour de toutes les fiches par carte et par rendu. Rend une fonction numero → 'oui' | 'non' | null
// (null : pas su — annonces Vinted en ligne pas lues, fiches illisibles, ou pas de N°), le même verdict que `surVintedDuNumero`.
export function carteSurVinted({ enLigne, fiches, cleNum = (x) => s(x).toUpperCase() }) {
  const pasSu = !enLigne || typeof enLigne.has !== 'function' || !fiches || typeof fiches !== 'object';
  const oui = new Set();
  if (!pasSu) for (const id of Object.keys(fiches)) {
    const n = fiches[id] && fiches[id].numero != null ? s(fiches[id].numero) : '';
    if (n && enLigne.has(String(id))) oui.add(cleNum(n));
  }
  return (numero) => { const k = cleNum(s(numero)); if (!k || pasSu) return null; return oui.has(k) ? 'oui' : 'non'; };
}

// (1er janv. 2027) UNE annonce eBay est-elle déjà sur Vinted ? Son lien d'abord (identifiants), son N° ensuite. 'oui' · 'non' · null.
//   · créée depuis eBay par VRM (`deEbay`, brouillon compris) ⇒ 'oui', même si Vinted n'a pas encore été relu : jamais une deuxième ;
//   · reliée à une annonce Vinted en ligne (elle vient de Vinted) ⇒ 'oui' ;
//   · ni lien ni N° ⇒ 'non' : VRM n'a aucune trace d'elle sur Vinted (la feuille le dit avant d'envoyer).
export function surVintedDeAnnonce({ itemId, numero, liens, identite = null, enLigne, parNumero }) {
  const l = liens && typeof liens === 'object' ? liens[s(itemId)] : null, v = (identite && identite.vintedDe(s(itemId))) || (l && l.pairId ? String(l.pairId) : '');
  if (v && ((l && l.deEbay) || (identite && identite.brouillon && identite.brouillon(s(itemId))))) return 'oui';
  if (v) { if (!enLigne || typeof enLigne.has !== 'function') return null; if (enLigne.has(v)) return 'oui'; }
  if (s(numero)) return parNumero ? parNumero(numero) : null;
  return identite ? 'non' : null;   // liens pas encore lus : « pas su », jamais « non »
}
