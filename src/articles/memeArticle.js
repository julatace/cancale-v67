// ── src/articles/memeArticle.js — COMBIEN D'ARTICLES DANS CES ANNONCES (1er janv. 2027) ──────────────────────────────────────
// Deux annonces au même fichier photo étaient 1 article au téléphone et dans Stock, 2 à l'ordinateur et dans Aujourd'hui, et leur prix
// d'achat comptait DEUX fois dans la valeur du stock et l'inventaire au 31 décembre. UNE règle, celle de CLAUDE.md §5 :
//   · même N° (clé) ⇒ le même article ; même FICHIER photo (jamais une ressemblance) ⇒ le même article ;
//   · SAUF s'il l'a dit : « Ce n'est pas un doublon » (`refus`, la carte { 'id,id': at }), ou un N° posé en plusieurs exemplaires
//     (`exemplaires`, stock auto ≥ 2 : plusieurs vrais articles sous une même photo). Le N°, lui, réunit toujours.
// Cela COMPTE, rien d'autre : aucune annonce n'est cachée, reliée ni renumérotée ; chaque rangée garde SON N°.
// Module PUR, sans import. `l` : [{ id (ou ids), numero, photos: [clé de fichier, …] }] → la clé de l'article de chaque élément, dans l'ordre.
const str = (v) => (v == null ? '' : String(v).trim());
export function clesMemeArticle(l, { cle = str, exemplaires = null, refus = null } = {}) {
  const A = Array.isArray(l) ? l : [];
  const parent = A.map((_, i) => i);
  const racine = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const lie = (i, j) => { const a = racine(i), b = racine(j); if (a !== b) parent[Math.max(a, b)] = Math.min(a, b); };
  const non = Object.keys(refus && typeof refus === 'object' ? refus : {}).filter((k) => refus[k]).map((k) => new Set(k.split(',')));
  const de = (x) => [x.id, ...(Array.isArray(x.ids) ? x.ids : [])].map(str).filter(Boolean);   // une annonce, ou un article qui en a plusieurs
  const refuse = (x, y) => non.some((s) => de(x).some((i) => s.has(i)) && de(y).some((i) => s.has(i)));
  const plusieurs = (x) => !!(exemplaires && typeof exemplaires.has === 'function' && str(x.numero) && exemplaires.has(cle(x.numero)));
  const parId = new Map(), parNum = new Map(), parPhoto = new Map();
  A.forEach((x, i) => {
    if (!x) return;
    if (str(x.id)) { if (parId.has(str(x.id))) lie(i, parId.get(str(x.id))); else parId.set(str(x.id), i); }   // la même annonce, lue deux fois
    const k = str(x.numero) ? cle(x.numero) : '';
    if (k) { if (parNum.has(k)) lie(i, parNum.get(k)); else parNum.set(k, i); }
    if (plusieurs(x)) return;
    for (const p of new Set((Array.isArray(x.photos) ? x.photos : []).map(str).filter(Boolean))) {
      const vus = parPhoto.get(p) || []; for (const j of vus) if (!refuse(x, A[j])) { lie(i, j); if (!non.length) break; }
      vus.push(i); parPhoto.set(p, vus);
    }
  });
  return A.map((_, i) => racine(i));
}
// Le nombre d'articles, et la liste avec UN élément par article : le premier, ou celui que `prefere` choisit (un prix d'achat connu).
export function unParMemeArticle(l, vue, opts = {}, prefere = null) {
  const A = Array.isArray(l) ? l : [], cles = clesMemeArticle(A.map(vue), opts), m = new Map();
  A.forEach((x, i) => { const k = cles[i]; if (!m.has(k) || (prefere && !prefere(m.get(k)) && prefere(x))) m.set(k, x); });
  return [...m.values()];
}
