// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// UNE CATÉGORIE PROPOSÉE (IA du navigateur, ou SES habitudes) ⇒ UN VRAI NŒUD DE L'ARBRE DE VINTED, OU RIEN
// (21 déc., publier-refonte — Julien : « il n'y a pas les catégories comme sur Vinted », « c'est pas fait par l'IA »).
// Module PUR (aucune lecture, aucun rendu) : src/atelier/iaFiche.js, src/enAttente/remplirFiche.js et l'écran « Publier »
// (src/atelier/PublierGuide.jsx) l'appellent ; scripts/bancs/publier-refonte.cjs l'EXÉCUTE.
//  · L'arbre : celui que Vinted sert (`vinted_catalogue`, capté par l'extension) — sous la forme des feuilles
//    `[{ id, chemin: 'A > B > C' }]` (src/publier/categoriesVinted.js) ou de l'arbre (`{ racines }`, src/publier/arbres.js).
//  · EXACT : le chemin proposé est, à la casse et aux accents près, celui d'une FEUILLE ⇒ ce nœud, « Rempli par VRM ».
//  · PROCHE : le dernier nom proposé est celui d'UNE SEULE feuille qui contient aussi chaque autre mot proposé ⇒ ce nœud,
//    TOUJOURS « À vérifier » (jamais sûr).
//  · Sinon : REJETÉE (null) — jamais un identifiant inventé, jamais « la plus ressemblante » parmi plusieurs.
//  · Arbre pas lu ⇒ null aussi : l'écran dit le geste (« Ouvre vinted.fr une fois »), rien n'est proposé.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const norm = (s) => String(s == null ? '' : s).replace(/›/g, '>').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’`]/g, "'").replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ').trim();

// Les feuilles, quelle que soit la forme reçue : [{ id, noms }].
export function feuillesDe(source) {
  if (!source) return [];
  if (Array.isArray(source)) {
    return source.filter((f) => f && /^\d{1,9}$/.test(String(f.id || '')) && String(f.chemin || '').trim())
      .map((f) => ({ id: String(f.id), noms: String(f.chemin).split(/\s*[>›]\s*/).map((x) => x.trim()).filter(Boolean) }));
  }
  if (Array.isArray(source.racines)) {
    const out = [];
    const marcher = (l, ids, noms) => { for (const nd of l || []) { const n2 = [...noms, nd.t]; if (nd.e) marcher(nd.e, [...ids, nd.id], n2); else if (!nd.vide) out.push({ id: String(nd.id), ids: [...ids, nd.id], noms: n2 }); } };
    marcher(source.racines, [], []);
    return out;
  }
  return [];
}

// La proposition ⇒ { id, chemin, noms, exact } ou null (rejetée).
export function categorieVersArbre(source, proposition) {
  const p = norm(proposition);
  if (!p) return null;
  const feuilles = feuillesDe(source);
  if (!feuilles.length) return null;
  const exacte = feuilles.find((f) => norm(f.noms.join(' > ')) === p);
  if (exacte) return { id: exacte.id, chemin: exacte.noms.join(' > '), noms: exacte.noms, exact: true };
  const crans = p.split(' > ').filter(Boolean);
  const dernier = crans[crans.length - 1];
  if (!dernier) return null;
  const mots = crans.slice(0, -1).join(' ').split(' ').filter((w) => w.length > 1);
  const l = feuilles.filter((f) => norm(f.noms[f.noms.length - 1]) === dernier && mots.every((w) => norm(f.noms.join(' ')).includes(w)));
  if (l.length !== 1) return null;   // aucune, ou plusieurs : jamais « la plus ressemblante »
  return { id: l[0].id, chemin: l[0].noms.join(' > '), noms: l[0].noms, exact: false };
}

// L'identifiant est-il celui d'une FEUILLE de l'arbre lu ? true · false · null (arbre pas lu).
export function idDansArbre(source, id) {
  const f = feuillesDe(source);
  if (!f.length) return null;
  return f.some((x) => x.id === String(id == null ? '' : id));
}
