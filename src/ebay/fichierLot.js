// ════════════════════════════════════════════════════════════════════════════
// eBAY · LIRE UN FICHIER EN LOT (22 déc. 2026, chantier `dropshipping-22dec`) — CSV, TSV ou point-virgule
// ════════════════════════════════════════════════════════════════════════════
// Un fichier exporté d'un tableur, d'un fournisseur ou d'un transporteur : séparateur deviné sur la 1re ligne (`;` `,`
// tabulation), guillemets doubles (« "" » = un guillemet), fins de ligne Windows ou Unix, BOM retiré. AUCUN plafond de
// lignes posé par VRM (la seule limite est la mémoire du navigateur) : un gros vendeur importe ses 50 000 lignes.
// Les colonnes sont reconnues par leur NOM (sans accent, sans casse), jamais par leur place : une colonne absente
// rend null, jamais une colonne voisine. PUR.
// ════════════════════════════════════════════════════════════════════════════

const sansAccent = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function separateurDe(ligne) {
  const l = String(ligne || '');
  const n = (c) => l.split(c).length - 1;
  const t = n('\t'), p = n(';'), v = n(',');
  if (t > 0 && t >= p && t >= v) return '\t';
  if (p > 0 && p >= v) return ';';
  return ',';
}

// Le texte ⇒ un tableau de lignes (chacune un tableau de cellules), lignes vides retirées.
export function lireCsv(texte) {
  const s = String(texte == null ? '' : texte).replace(/^\uFEFF/, '');
  if (!s.trim()) return [];
  const sep = separateurDe(s.slice(0, s.search(/\r?\n|$/)));
  const lignes = [];
  let cel = '', ligne = [], q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cel += '"'; i++; } else q = false; }
      else cel += c;
      continue;
    }
    if (c === '"' && cel === '') { q = true; continue; }
    if (c === sep) { ligne.push(cel.trim()); cel = ''; continue; }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      ligne.push(cel.trim()); cel = '';
      if (ligne.some((x) => x !== '')) lignes.push(ligne);
      ligne = [];
      continue;
    }
    cel += c;
  }
  ligne.push(cel.trim());
  if (ligne.some((x) => x !== '')) lignes.push(ligne);
  return lignes;
}

// `noms` : { champ: [noms acceptés, sans accent] }. Rend { colonnes: { champ: index|null }, lignes: [{ champ: valeur }], n }.
export function lireTableau(texte, noms) {
  const t = lireCsv(texte);
  if (!t.length) return { colonnes: {}, lignes: [], n: 0 };
  const entete = t[0].map(sansAccent);
  const colonnes = {};
  for (const [champ, acceptes] of Object.entries(noms)) {
    const i = entete.findIndex((h) => acceptes.includes(h));
    colonnes[champ] = i >= 0 ? i : null;
  }
  const lignes = t.slice(1).map((l, k) => {
    const o = { _ligne: k + 2 };
    for (const [champ, i] of Object.entries(colonnes)) o[champ] = i == null ? null : (l[i] == null ? '' : String(l[i]));
    return o;
  });
  return { colonnes, lignes, n: lignes.length };
}

// Un nombre écrit à la française ou à l'anglaise (« 12,50 », « 1 234.5 », « 12 € ») ⇒ nombre, ou null (illisible / vide).
export function nombreLu(v) {
  const s = String(v == null ? '' : v).replace(/[\s\u00a0\u202f€$£]/g, '');
  if (!s) return null;
  const norm = /,\d{1,2}$/.test(s) && !/\.\d{3},/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(norm)) return null;
  const n = Number(norm);
  return Number.isFinite(n) ? n : null;
}
// Une quantité : entier ≥ 0, ou null. Aucun plafond posé par VRM.
export function quantiteLue(v) {
  const n = nombreLu(v);
  return n != null && Number.isInteger(n) && n >= 0 ? n : null;
}
// Un montant en euros : ≥ 0, arrondi au centime, ou null.
export function montantLu(v) {
  const n = nombreLu(v);
  return n != null && n >= 0 ? Math.round(n * 100) / 100 : null;
}
