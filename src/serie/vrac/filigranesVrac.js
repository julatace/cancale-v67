// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — CE QUE LA MARQUE À CLÉ PROUVE (1er janv. 2027, v25-publier)
//  Julien : « il faut aussi que ça puisse reconnaître avec le filigrane ». Une marque lue est une IDENTITÉ (CLAUDE.md §5), plus forte que
//  l'heure ou la ressemblance :
//   · deux photos à la MÊME marque ⇒ le même article, même si l'heure les séparait ;
//   · la marque d'un article DÉJÀ dans VRM ⇒ ses photos sont mises à part (« Déjà dans VRM ») : jamais une seconde annonce du même
//     article, jamais une seconde marque par-dessus la première ;
//   · les photos sans marque qui étaient mêlées à elles restent, « à vérifier » (raison `marque-voisine`) : rien n'est deviné.
//  Module PUR. `regrouper.js` est recopié dans l'extension et ne bouge pas.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { deplacerPhoto } from './regrouper.js';

// `lues` : { [index de la photo]: id } ; `articleDe(id)` : { numero, titre } si VRM connaît cet article, sinon null.
export function appliquerMarques(groupes, lues, articleDe = () => null) {
  let out = (groupes || []).map((g) => ({ ...g }));
  const parId = new Map();
  for (const g of out) { if (g.deja) continue; for (const p of g.photos) { const id = Number(lues && lues[p]); if (id > 0) { if (!parId.has(id)) parId.set(id, []); parId.get(id).push(p); } } }
  for (const [id, photos] of parId) {
    const a = articleDe(id) || null;
    const touches = out.filter((g) => !g.deja && g.photos.some((p) => photos.includes(p)));
    const seul = touches.length === 1 && touches[0].photos.length === photos.length;
    if (seul && !a) { out = out.map((g) => (g === touches[0] ? { ...g, raisons: [], doute: false, parMarque: true } : g)); continue; }
    const place = out.indexOf(touches[0]);
    const neuf = { cle: 'm' + id, photos: photos.slice(), principale: photos.includes(touches[0].principale) ? touches[0].principale : photos[0], raisons: [], doute: photos.length > 20, ok: photos.length <= 20, parMarque: true, ...(photos.length > 20 ? { raisons: ['trop'] } : {}), ...(a ? { deja: { id, numero: String(a.numero || ''), titre: String(a.titre || '') } } : {}) };
    const suite = [];
    out.forEach((g, k) => {
      if (k === place) suite.push(neuf);
      if (!touches.includes(g)) { suite.push(g); return; }
      const reste = g.photos.filter((p) => !photos.includes(p));
      if (reste.length) suite.push({ ...g, photos: reste, principale: reste.includes(g.principale) ? g.principale : reste[0], ok: false, doute: true, raisons: ['marque-voisine'] });
    });
    out = suite;
  }
  return out;
}
// Ce que « Valider » prend : jamais un article que VRM a déjà.
export const aPublier = (groupes) => (groupes || []).filter((g) => !g.deja);

// ── PLUSIEURS PHOTOS À LA FOIS (fusionner deux articles = toutes les photos de l'un vers l'autre) ──
export function deplacerPhotos(groupes, photos, versCle, infos = null) {
  const l = [...new Set(photos || [])]; if (!l.length) return groupes;
  let g = groupes, cle = versCle;
  l.forEach((p, k) => {
    if (k === 0 && versCle === '+') { g = deplacerPhoto(g, p, '+', infos); const n = g.find((x) => x.photos.length === 1 && x.photos[0] === p); cle = n ? n.cle : '+'; return; }
    g = deplacerPhoto(g, p, cle, infos);
  });
  return g;
}
