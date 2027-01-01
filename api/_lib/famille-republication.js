// api/_lib/famille-republication.js — UNE CHAÎNE DE REPUBLICATIONS = UN SEUL ARTICLE (31 déc. 2026, v19-ebay). Module PUR.
// « Republier » garde le N° de l'ancienne annonce sur la nouvelle (src/repriseNumero.js) et l'ancienne fiche reste rangée : le même
// N° est alors porté par deux fiches ou plus. Les gardes du retrait croisé (« un N° porté par une seule fiche ») se taisaient donc
// dès qu'un article avait été republié. Ici, seulement par IDENTITÉ : la fiche dit elle-même de quelle annonce elle vient
// (`recreeDe`, `repriseDe`) — jamais le titre, jamais la photo. Deux articles sous le même N° restent deux articles.
const CHAINE_MAX = 40;
const parent = (f) => { const x = f && typeof f === 'object' ? (f.recreeDe != null && String(f.recreeDe) !== '' ? f.recreeDe : f.repriseDe) : null; return x != null && String(x) !== '' ? String(x) : ''; };

// La racine d'une annonce dans sa chaîne ; une boucle ⇒ '' (on ne sait pas).
export function racineRepublication(id, fiches) {
  const vus = new Set(); let p = String(id);
  for (;;) {
    if (vus.has(p) || vus.size > CHAINE_MAX) return '';
    vus.add(p);
    const q = parent(fiches && fiches[p]);
    if (!q || q === p) return p;
    p = q;
  }
}
// Ces annonces sont-elles UN seul article ? Une seule ⇒ oui ; plusieurs ⇒ seulement si toutes ont la même racine connue.
export function unSeulArticle(ids, fiches) {
  const L = [...new Set((ids || []).map(String))];
  if (L.length <= 1) return L.length === 1;
  const r = new Set(L.map((id) => racineRepublication(id, fiches)));
  return r.size === 1 && !r.has('');
}
