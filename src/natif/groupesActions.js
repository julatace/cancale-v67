// ════════════════════════════════════════════════════════════════════════════
//  LES MENUS D'ACTIONS D'ANNONCES, EN GROUPES (20 déc. 2026, lot autre-site) — RÈGLE PURE, sans rendu
//  Julien : « dans la liste qu'on propose, il y a beaucoup de choses : nouvel article, publié ailleurs, modifier en masse,
//  sélectionner, toutes les actions […] tu pourrais le diviser, mieux le trier ». Deux menus, la même idée :
//    Créer              — nouvel article, une annonce déjà en ligne mise sur un autre site ;
//    Plusieurs annonces — sélectionner, modifier en masse, republier, brouillon, remise en ligne, masquer ;
//    Prix               — baisser, le prix sur tous ses sites, le prix mini (ordinateur) ;
//    À régler           — ce qui manque (téléphone, seulement s'il y a quelque chose) ;
//    Plus               — tout le reste, dans l'ordre reçu.
//  AUCUNE entrée retirée ni renommée : chaque objet garde SON `cle`, donc SON chemin. Une clé inconnue va dans « Plus ».
//  Exécuté par scripts/bancs/menu-actions-groupes.cjs (--prouve).
// ════════════════════════════════════════════════════════════════════════════

export const GROUPES_ACTIONS = Object.freeze(['creer', 'plusieurs', 'prix', 'regler', 'plus']);
export const LIB_GROUPE = Object.freeze({ creer: 'v4a.g.creer', plusieurs: 'v4a.g.plusieurs', prix: 'v4a.g.prix', regler: 'egalite.aRegler', plus: 'v4a.g.plus' });

// Feuille « ⋯ » du téléphone : les clés de `plusHaut` (Annonces.jsx).
const PLACE_PLUS = Object.freeze({ photos: 'creer', partout: 'creer', groupe: 'plusieurs', modifier: 'plusieurs', republier: 'plusieurs', selectionner: 'plus' });
// Ordre DANS un groupe (le plus fréquent d'abord) ; une clé absente garde l'ordre reçu, après.
const ORDRE_PLUS = Object.freeze(['photos', 'partout', 'groupe', 'modifier', 'republier', 'selectionner']);

const rang = (ordre, cle) => { const i = ordre.indexOf(cle); return i < 0 ? ordre.length : i; };
const trier = (l, ordre) => l.map((x, i) => [x, i]).sort((a, b) => (rang(ordre, a[0].cle) - rang(ordre, b[0].cle)) || (a[1] - b[1])).map((p) => p[0]);

export function groupesFeuillePlus({ haut = [], bas = [], outils = [] } = {}, trad = null) {
  const lib = (g) => (trad ? trad(LIB_GROUPE[g]) : LIB_GROUPE[g]);
  const g = { creer: [], plusieurs: [], regler: [], plus: [] };
  for (const x of (haut || []).filter(Boolean)) (g[PLACE_PLUS[x.cle]] || g.plus).push(x);
  g.regler = (bas || []).filter(Boolean);
  g.creer = trier(g.creer, ORDRE_PLUS); g.plusieurs = trier(g.plusieurs, ORDRE_PLUS);
  g.plus = [...trier(g.plus, ORDRE_PLUS), ...(outils || []).filter(Boolean)];
  return ['creer', 'plusieurs', 'regler', 'plus'].filter((k) => g[k].length).map((k) => ({ cle: k, lab: lib(k), items: g[k] }));
}

// Menu « Choisir une action » de l'ordinateur (TableauTravail) : les clés des actions d'Annonces (AnnoncesEgalite.jsx).
const PLACE_TABLEAU = Object.freeze({
  partout: 'creer', publierSur: 'creer', partoutFiche: 'creer',
  recreer: 'plusieurs', modifier: 'plusieurs', masse: 'plusieurs', versBrouillon: 'plusieurs', enLigne: 'plusieurs', masquer: 'plusieurs',
  baisser: 'prix', prixSites: 'prix',
});
const ORDRE_TABLEAU = Object.freeze(['partout', 'publierSur', 'partoutFiche', 'masse', 'modifier', 'recreer', 'versBrouillon', 'enLigne', 'masquer', 'baisser', 'prixSites']);

export function groupeActionTableau(cle) { return PLACE_TABLEAU[cle] || 'plus'; }

// Rend [{ cle, items }] dans l'ordre Créer · Plusieurs annonces · Prix · Plus ; `prixEnPlus` : le groupe Prix existe même vide
// (le prix mini de l'écran s'y pose).
export function groupesActionsTableau(actions, { prixEnPlus = false } = {}) {
  const g = { creer: [], plusieurs: [], prix: [], plus: [] };
  for (const x of (Array.isArray(actions) ? actions : []).filter((a) => a && a.cle)) g[groupeActionTableau(x.cle)].push(x);
  for (const k of ['creer', 'plusieurs', 'prix']) g[k] = trier(g[k], ORDRE_TABLEAU);
  return ['creer', 'plusieurs', 'prix', 'plus'].filter((k) => g[k].length || (k === 'prix' && prixEnPlus)).map((k) => ({ cle: k, items: g[k] }));
}
