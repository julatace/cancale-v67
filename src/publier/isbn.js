// ════════════════════════════════════════════════════════════════════════
//  L'ISBN D'UN LIVRE, LU SUR SA PHOTO (30 déc. 2026, lot creation-parfaite — Julien : « publier n'importe quel article,
//  peu importe la catégorie »). Sans IA, sans clé, sans serveur (§2.9) : le code-barres du dos (EAN-13 978/979) par
//  `BarcodeDetector` (l'API de détection de forme du navigateur, quand elle existe ici — sinon rien), ou le texte « ISBN … »
//  lu par `TextDetector` (src/publier/lecturesRegles.js). Un ISBN n'est pris que si sa CLÉ DE CONTRÔLE est juste ; deux ISBN
//  différents ⇒ rien (pas su, jamais un choix au hasard).
//  Le champ du formulaire n'est JAMAIS écrit ici en dur : `champIsbn(schema)` le trouve dans le schéma que Vinted a servi pour
//  CETTE catégorie (src/publier/catalogueVinted.js `formulaireCategorie`), par son code ou son nom ; Vinted ne le demande pas
//  ⇒ null, rien n'est posé.
// ════════════════════════════════════════════════════════════════════════
const chiffres = (s) => String(s == null ? '' : s).replace(/[^0-9Xx]/g, '').toUpperCase();

export function isbn13Valide(c) {
  if (!/^97[89]\d{10}$/.test(c)) return false;
  let t = 0; for (let i = 0; i < 12; i++) t += Number(c[i]) * (i % 2 ? 3 : 1);
  return (10 - (t % 10)) % 10 === Number(c[12]);
}
export function isbn10Valide(c) {
  if (!/^\d{9}[\dX]$/.test(c)) return false;
  let t = 0; for (let i = 0; i < 10; i++) t += (c[i] === 'X' ? 10 : Number(c[i])) * (10 - i);
  return t % 11 === 0;
}
// ISBN-10 ⇒ ISBN-13 (préfixe 978, nouvelle clé).
export function vers13(c10) {
  const b = '978' + c10.slice(0, 9); let t = 0; for (let i = 0; i < 12; i++) t += Number(b[i]) * (i % 2 ? 3 : 1);
  return b + String((10 - (t % 10)) % 10);
}
// `texte` : ce que l'appareil a lu ; `codes` : les valeurs des codes-barres lus. Rend l'ISBN-13 ou '' (aucun, ou deux différents).
export function isbnDe({ texte = '', codes = [] } = {}) {
  const vus = new Set();
  for (const v of Array.isArray(codes) ? codes : []) { const c = chiffres(v); if (isbn13Valide(c)) vus.add(c); }
  const t = String(texte || '');
  for (const m of t.matchAll(/(?:ISBN(?:-1[03])?\s*:?\s*)?((?:97[89][\s-]?)?(?:\d[\s-]?){9}[\dXx])(?![\dXx])/g)) {
    const c = chiffres(m[1]);
    if (c.length === 13 && isbn13Valide(c)) vus.add(c);
    else if (c.length === 10 && /ISBN/i.test(m[0]) && isbn10Valide(c)) vus.add(vers13(c));
  }
  return vus.size === 1 ? [...vus][0] : '';
}
// Le champ ISBN que Vinted demande pour CETTE catégorie (`champs` de `formulaireCategorie`), ou null.
export function champIsbn(form) {
  const l = form && Array.isArray(form.champs) ? form.champs : [];
  return l.find((c) => c && /(^|[^a-z])isbn([^a-z]|$)/i.test(String(c.code || '') + ' ' + String(c.nom || ''))) || null;
}
// Les codes-barres des photos, sur l'appareil (`BarcodeDetector`), ou [] (pas d'API ici).
export async function lireCodesBarresLocal(images, w = (typeof window !== 'undefined' ? window : null)) {
  try {
    if (!w || typeof w.BarcodeDetector !== 'function' || typeof w.createImageBitmap !== 'function') return [];
    const d = new w.BarcodeDetector({ formats: ['ean_13'] }); const out = [];
    for (const im of (Array.isArray(images) ? images : []).slice(0, 6)) {
      try { const bm = await w.createImageBitmap(im); for (const x of (await d.detect(bm)) || []) if (x && x.rawValue) out.push(String(x.rawValue)); } catch (_) {}
    }
    return out;
  } catch (_) { return []; }
}
