// src/ebay/ordrePhotos.js
// ─────────────────────────────────────────────────────────────────────────────
// (9 déc., lot ebay-photos-sante) L'ORDRE DES PHOTOS d'une annonce eBay en ligne. PUR : partagé par
// la fiche (src/ebay/PhotosAnnonce.jsx) et la route (`photosannonce` avec `ordreSeul`,
// api/_lib/ebay-gestes.js). La première photo est la couverture, comme eBay la montre.
//   · `deplacerVers(l, de, vers)` : le glisser-déposer (la photo prise est posée à la place visée) ;
//   · `memeEnsemble(a, b)` : les MÊMES photos (aucune ajoutée, aucune retirée, aucun doublon) ;
//   · `ordreSeulChange(vues, voulues)` : même ensemble ET un autre ordre — le seul cas où
//     « Appliquer sur eBay » envoie « l'ordre seul ».
// ─────────────────────────────────────────────────────────────────────────────

export function deplacerVers(l, de, vers) {
  const a = Array.isArray(l) ? l.slice() : [];
  if (!Number.isInteger(de) || !Number.isInteger(vers) || de < 0 || vers < 0 || de >= a.length || vers >= a.length || de === vers) return a;
  const [x] = a.splice(de, 1);
  a.splice(vers, 0, x);
  return a;
}

export function memeEnsemble(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return false;
  const sa = new Set(a.map(String)), sb = new Set(b.map(String));
  if (sa.size !== a.length || sb.size !== b.length) return false;
  for (const u of sa) if (!sb.has(u)) return false;
  return true;
}

export const ordreSeulChange = (vues, voulues) => memeEnsemble(vues, voulues) && vues.some((u, i) => String(u) !== String(voulues[i]));
