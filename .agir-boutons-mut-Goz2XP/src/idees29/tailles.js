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
export const INCONNUE = '?';
export const TOUTES = '';

// Un champ taille tel que Vinted le donne (chaîne « 42 », « EU 42 », « 42,5 », objet { title }) ⇒ « 42 » / « 42,5 » ; vide ⇒ ''.
export function pointureLue(v) {
  const brut = v && typeof v === 'object' ? (v.title != null ? v.title : v.label) : v;
  if (brut == null) return '';
  let t = String(brut).replace(/\s+/g, ' ').trim();
  if (!t) return '';
  t = t.replace(/^(?:eu|fr|taille|pointure|size)\s*[:.]?\s*/i, '').trim();
  t = t.replace(/^(\d{1,2})\.(\d)$/, '$1,$2');
  return t.slice(0, 16);
}
export const clePointure = (p) => { const t = pointureLue(p); return t ? t.toLowerCase().replace(/\s+/g, '') : INCONNUE; };
const nombreDe = (cle) => { const m = /^(\d{1,2})(?:,(\d))?/.exec(cle); return m ? Number(m[1]) + (m[2] ? Number(m[2]) / 10 : 0) : null; };

// Les groupes : [{ cle, libelle, n }] — les pointures chiffrées dans l'ordre, puis les autres (lettres), puis « inconnue ».
export function groupesPointures(lignes, de = (l) => l && l.pointure) {
  const m = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const lu = pointureLue(de(l));
    const cle = lu ? lu.toLowerCase().replace(/\s+/g, '') : INCONNUE;
    const g = m.get(cle) || { cle, libelle: lu, n: 0 };
    g.n += 1; m.set(cle, g);
  }
  const tous = [...m.values()];
  const connus = tous.filter((g) => g.cle !== INCONNUE);
  connus.sort((a, b) => {
    const x = nombreDe(a.cle), y = nombreDe(b.cle);
    if (x != null && y != null) return x - y || a.cle.localeCompare(b.cle);
    if (x != null) return -1; if (y != null) return 1;
    return a.cle.localeCompare(b.cle, 'fr', { numeric: true });
  });
  const inc = m.get(INCONNUE);
  return inc ? [...connus, inc] : connus;
}
// Les lignes d'une pointure ('' = toutes).
export function filtrerPointure(lignes, cle, de = (l) => l && l.pointure) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!cle) return L;
  return L.filter((l) => clePointure(de(l)) === cle);
}
// La pointure d'un article du Stock : le champ de ses annonces, sinon celui d'une fiche de SON N° (identité par N°).
export function pointureArticle(article, fichesDuNum = []) {
  const a = article || {};
  const lu = pointureLue(a.taille);
  if (lu) return lu;
  for (const f of Array.isArray(fichesDuNum) ? fichesDuNum : []) { const t = pointureLue(f && (f.size != null && f.size !== '' ? f.size : f.taille)); if (t) return t; }
  return '';
}
