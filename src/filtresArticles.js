// ═══════════════════════════════════════════════════════════════════════════
// src/filtresArticles.js — FILTRER ET TRIER UNE LISTE D'ARTICLES (1er déc., lot achats-colis)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « pouvoir filtrer ET trier par marque, mots-clés, prix, couleur, taille, compte » (Achats ; l'écran
// « Relier achats et ventes » pourra le prendre ensuite). Module PUR : l'écran fabrique pour chaque ligne ses `champs`
// (mêmes sources qu'avant), ce module filtre, compte et trie. Il ne lit rien, il n'écrit rien (sauf la mémoire du choix,
// `lireChoixFiltres` / `ecrireChoixFiltres`, cet appareil seulement).
//
// LES RÈGLES :
//   · `champs` d'une ligne : { marque, taille, couleurs: [], couleurSource: 'champ' | 'titre' | '', prix (nombre | null),
//     vendeur, transporteur, point, compte } — un champ inconnu est '' ou null, JAMAIS deviné ici ;
//   · la couleur vient d'abord du champ réel ; lue dans le titre (`couleurSource: 'titre'`) elle ne sert QU'À FILTRER,
//     jamais à relier (ce module ne relie rien et ne rend aucune identité) ;
//   · LES COMPTEURS VIENNENT DU MÊME CALCUL QUE LA LISTE : le compteur d'une option = le nombre de lignes que la liste
//     montrerait si on la choisissait (les autres filtres appliqués, celui-ci remplacé) — `optionsFiltre` appelle
//     `filtrerArticles`, la fonction même de la liste ;
//   · « pas su » : une ligne sans la valeur n'entre dans aucune option, elle a la sienne (« Pas lu », `__vide`) ;
//   · le tri garde « pas su » EN BAS quel que soit le sens, et l'ordre reçu à égalité.
// ═══════════════════════════════════════════════════════════════════════════

export const VIDE = '__vide';
export const FILTRES_ARTICLES = ['marque', 'taille', 'couleur', 'prix', 'vendeur', 'transporteur', 'point'];
// Les tranches de prix (euros, bornes basses incluses) : une ligne sans prix lu n'est dans aucune.
export const TRANCHES_PRIX = [
  { cle: 'p0', min: 0, max: 20 }, { cle: 'p20', min: 20, max: 50 }, { cle: 'p50', min: 50, max: 100 }, { cle: 'p100', min: 100, max: Infinity },
];
const sansAccent = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const tranche = (p) => { if (p == null || !Number.isFinite(Number(p))) return ''; const n = Number(p); const t = TRANCHES_PRIX.find((x) => n >= x.min && n < x.max); return t ? t.cle : ''; };

// Les valeurs d'une ligne pour un filtre (une couleur peut en avoir plusieurs). Rend toujours un tableau ; [] = pas su.
export function valeursFiltre(ligne, cle) {
  const c = (ligne && ligne.champs) || {};
  if (cle === 'couleur') return (Array.isArray(c.couleurs) ? c.couleurs : []).map((x) => String(x || '').trim()).filter(Boolean);
  if (cle === 'prix') { const t = tranche(c.prix); return t ? [t] : []; }
  const v = String(c[cle] == null ? '' : c[cle]).trim();
  return v ? [v] : [];
}
const egal = (a, b) => sansAccent(a) === sansAccent(b);

// La liste filtrée. `choix` : { marque: 'Nike', taille: '42', … } — une valeur vide ou absente = pas de filtre ;
// `VIDE` = les lignes sans valeur lue. `sauf` : un filtre ignoré (pour compter ses options).
export function filtrerArticles(lignes, choix = {}, sauf = '') {
  const L = Array.isArray(lignes) ? lignes : [];
  const actifs = Object.keys(choix || {}).filter((k) => k !== sauf && FILTRES_ARTICLES.includes(k) && choix[k] != null && choix[k] !== '');
  if (!actifs.length) return L;
  return L.filter((l) => actifs.every((k) => {
    const vs = valeursFiltre(l, k);
    if (choix[k] === VIDE) return vs.length === 0;
    return vs.some((v) => egal(v, choix[k]));
  }));
}

// Les options d'un filtre, avec leur compteur (la liste qu'on obtiendrait), triées par nombre puis par nom ;
// l'option « pas lu » en dernier quand des lignes n'ont pas la valeur.
export function optionsFiltre(lignes, choix, cle) {
  const base = filtrerArticles(lignes, choix, cle);
  const n = new Map(); let vides = 0;
  for (const l of base) {
    const vs = valeursFiltre(l, cle);
    if (!vs.length) { vides += 1; continue; }
    const vus = new Set();
    for (const v of vs) { const k = sansAccent(v); if (vus.has(k)) continue; vus.add(k); const e = n.get(k); if (e) e.n += 1; else n.set(k, { valeur: v, n: 1 }); }
  }
  let opts = [...n.values()];
  if (cle === 'prix') opts.sort((a, b) => TRANCHES_PRIX.findIndex((t) => t.cle === a.valeur) - TRANCHES_PRIX.findIndex((t) => t.cle === b.valeur));
  else opts.sort((a, b) => b.n - a.n || String(a.valeur).localeCompare(String(b.valeur), 'fr', { numeric: true }));
  if (vides) opts = opts.concat([{ valeur: VIDE, n: vides }]);
  return opts;
}

// Combien de filtres sont choisis (le badge du bouton « Filtres »), sans compter ceux qu'on montre à part.
export function nombreChoisis(choix = {}, horsBadge = []) {
  return Object.keys(choix || {}).filter((k) => FILTRES_ARTICLES.includes(k) && !horsBadge.includes(k) && choix[k] != null && choix[k] !== '').length;
}

// Le tri : { cle, sens } sur une valeur de `champs` (ou une fonction `valeur(l)` donnée). « Pas su » toujours en bas.
export const TRIS_ARTICLES = ['date', 'prix', 'marque', 'taille', 'point', 'limite'];
export const valeurTriArticle = (l, cle) => {
  const c = (l && l.champs) || {};
  if (cle === 'date') return Number.isFinite(Number(c.date)) && c.date != null ? Number(c.date) : null;
  if (cle === 'prix') return c.prix != null && Number.isFinite(Number(c.prix)) ? Number(c.prix) : null;
  if (cle === 'limite') return c.limite && /^\d{4}-\d{2}-\d{2}/.test(String(c.limite)) ? String(c.limite).slice(0, 10) : null;
  if (cle === 'taille') { const t = String(c.taille || '').replace(',', '.'); const n = parseFloat(t); return t ? (Number.isFinite(n) ? n : t) : null; }
  const v = String(c[cle] == null ? '' : c[cle]).trim();
  return v || null;
};
export function trierArticles(lignes, tri) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!tri || !tri.cle || !TRIS_ARTICLES.includes(tri.cle)) return L;
  const s = tri.sens === 'asc' ? 1 : -1;
  return L.map((l, i) => ({ l, i, v: valeurTriArticle(l, tri.cle) })).sort((a, b) => {
    const an = a.v == null, bn = b.v == null;
    if (an || bn) return an && bn ? a.i - b.i : an ? 1 : -1;
    const r = typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v), 'fr', { numeric: true, sensitivity: 'base' });
    return r ? r * s : a.i - b.i;
  }).map((x) => x.l);
}

// La mémoire du choix, PAR APPAREIL (une commodité : navigation privée ⇒ rien gardé, la liste marche sans).
const MEMO = (id) => 'vrm_filtres_' + id;
export function lireChoixFiltres(id) {
  try { const v = JSON.parse(localStorage.getItem(MEMO(id)) || 'null'); if (!v || typeof v !== 'object') return { choix: {}, tri: null };
    const choix = {}; for (const k of FILTRES_ARTICLES) if (typeof (v.choix || {})[k] === 'string' && v.choix[k]) choix[k] = v.choix[k];
    const tri = v.tri && TRIS_ARTICLES.includes(v.tri.cle) ? { cle: v.tri.cle, sens: v.tri.sens === 'asc' ? 'asc' : 'desc' } : null;
    return { choix, tri };
  } catch (_) { return { choix: {}, tri: null }; }
}
export function ecrireChoixFiltres(id, etat) { try { localStorage.setItem(MEMO(id), JSON.stringify({ choix: (etat && etat.choix) || {}, tri: (etat && etat.tri) || null })); } catch (_) { /* rien gardé */ } }
