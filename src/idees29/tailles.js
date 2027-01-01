// ════════════════════════════════════════════════════════════════════════════
//  LE STOCK PAR POINTURE (29 nov. 2026, lot idees-29 — demande acceptée par Julien)
// ════════════════════════════════════════════════════════════════════════════
// « J'ai quoi en 42 ? » : dans Stock (vue Articles), une rangée de puces « Toutes · 38 · 42 · … · Inconnue »,
// chacune avec son nombre ; un toucher filtre la liste.
// La pointure est LUE d'un CHAMP des données (la taille de l'annonce Vinted, `size`, sinon celle de la fiche du
// N° — `size` / `taille`) ; JAMAIS devinée du titre. Sans champ ⇒ « Pointure inconnue », groupée et dite.
// Affichage et filtre seulement : jamais une identité (§5), aucun calcul existant ne change.
// Module PUR, exécuté par scripts/audit-idees29.cjs (avec ses mutations).
// ════════════════════════════════════════════════════════════════════════════
import { rangerTailles, comparerRangees } from '../famillesTaille.js';

export const INCONNUE = '?';
export const TOUTES = '';

// Un champ taille tel que Vinted le donne (chaîne « 42 », « EU 42 », « 42,5 », objet { title }) ⇒ « 42 » / « 42,5 » ; vide ⇒ ''.
export function pointureLue(v) {
  const brut = v && typeof v === 'object' ? (v.title != null ? v.title : v.label) : v;
  if (brut == null) return '';
  let t = String(brut).replace(/\s+/g, ' ').trim();
  if (!t) return '';
  t = t.replace(/^(?:eu|fr|taille(?!\s+unique)|pointure|size)\s*[:.]?\s*/i, '').trim();
  t = t.replace(/^(\d{1,2})\.(\d)$/, '$1,$2');
  return t.slice(0, 16);
}
// (31 déc., Julien : « adapte s'il y a des livres ou des vêtements ») La règle est src/famillesTaille.js : une section par famille (la catégorie
// LUE, `fam` de la ligne), chacune dans son ordre. Une ligne sans `fam` ⇒ catégorie pas lue.
const ranger = (L, de) => rangerTailles(L.map((l, i) => ({ cle: i, taille: pointureLue(de(l)), famille: (l && l.fam) || null })));
const cleR = (r) => (r.non ? INCONNUE : r.cle);
// Les groupes : [{ cle, libelle, n, sec, categorie }] — par famille, chacune dans son ordre, puis « inconnue ».
export function groupesPointures(lignes, de = (l) => l && l.pointure) {
  const L = Array.isArray(lignes) ? lignes : [], R = ranger(L, de), m = new Map();
  for (const r of R.de.values()) { const k = cleR(r), g = m.get(k) || { cle: k, libelle: r.libelle, n: 0, sec: r.sec, categorie: r.categorie, non: r.non, multi: R.multi }; g.n += 1; m.set(k, g); }
  return [...m.values()].sort(comparerRangees);
}
// Les lignes d'une pointure ('' = toutes).
export function filtrerPointure(lignes, cle, de = (l) => l && l.pointure) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!cle) return L;
  const R = ranger(L, de);
  return L.filter((l, i) => cleR(R.de.get(i)) === cle);
}
// La pointure d'un article du Stock : le champ de ses annonces, sinon celui d'une fiche de SON N° (identité par N°).
export function pointureArticle(article, fichesDuNum = []) {
  const a = article || {};
  const lu = pointureLue(a.taille);
  if (lu) return lu;
  for (const f of Array.isArray(fichesDuNum) ? fichesDuNum : []) { const t = pointureLue(f && (f.size != null && f.size !== '' ? f.size : f.taille)); if (t) return t; }
  return '';
}
