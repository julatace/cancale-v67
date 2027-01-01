// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// TOUTES LES CATÉGORIES DE VINTED, ET LEURS TAILLES (15 déc., publier-prepare-robot — Julien : « les photos qu'on a prises,
// que VRM attribue en numéro, que l'on transforme en annonce. On doit avoir toutes les catégories, absolument tout »).
//
//  · Les catégories : les FEUILLES du catalogue servi par Vinted (`vinted_catalogue`, capté par l'extension : Femmes,
//    Hommes, Enfants, Maison, Électronique, Livres et médias, Loisirs, Sport…), avec leur chemin exact « A > B > C » — le
//    chemin que le dépôt relit pour trouver l'identifiant de Vinted. Lu seulement si sa version (`data->>at`) a changé ;
//    gardé sur l'appareil. Illisible ⇒ null (« pas su »), jamais une liste inventée.
//  · Les tailles : la GRILLE servie par Vinted pour la catégorie (`vinted_tailles_{id}`, apprise par l'extension sur la
//    page « Vendre ») : { options: [{ id, t }], sansTaille }. Pas encore lue ⇒ null (la règle la DEMANDE : `tailleOk`).
//  La même lecture que le panneau de l'extension (background.js `prGrillePour`) : même chemin ⇒ même identifiant.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { estLivre } from './annonceVinted.js';
import React from 'react';
// L'app à la demande (comme les autres modules de l'atelier : jamais d'import circulaire au chargement).
const app = () => import('../App.jsx');

const CLE = 'vrm_cat_feuilles_vinted';
// Casse, accents, blancs, apostrophes et « › » mis à part — rien d'autre (la même que `libFiche` du fond, « › » = « > »).
export const normCategorie = (s) => String(s == null ? '' : s).replace(/›/g, '>').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ').trim();

// Les feuilles d'un catalogue de Vinted (la forme servie : `catalogs` imbriqués), triées par chemin.
export function feuillesCatalogue(catalogue) {
  if (!catalogue || !Array.isArray(catalogue.catalogs)) return [];
  const out = []; const pile = catalogue.catalogs.map((c) => [c, '']); const vus = new Set();
  let n = 0;
  while (pile.length && n++ < 30000) {
    const [c, chemin] = pile.pop();
    if (!c || typeof c !== 'object') continue;
    const t = String(c.title || '').replace(/\s+/g, ' ').trim();
    const ici = chemin ? `${chemin} > ${t}` : t;
    const enfants = Array.isArray(c.catalogs) ? c.catalogs : [];
    if (enfants.length) { for (const s of enfants) pile.push([s, ici]); continue; }
    const id = Number(c.id);
    if (Number.isSafeInteger(id) && id > 0 && t && !vus.has(id)) { vus.add(id); out.push({ id: String(id), chemin: ici }); }
  }
  return out.sort((a, b) => a.chemin.localeCompare(b.chemin, 'fr'));
}
// La feuille d'un chemin (exact, à la casse et aux accents près), ou null.
export const feuilleDe = (feuilles, chemin) => { const c = normCategorie(chemin); return c ? (feuilles || []).find((f) => normCategorie(f.chemin) === c) || null : null; };
// La recherche : chaque mot dans le chemin (« robe ete » ⇒ « Femmes > Vêtements > Robes > Robes d'été »).
export function chercherCategories(feuilles, q, max = 30) {
  const mots = normCategorie(q).split(' ').filter((w) => w && w !== '>');
  if (!mots.length) return [];
  return (feuilles || []).filter((f) => { const c = normCategorie(f.chemin); return mots.every((w) => c.includes(w)); }).slice(0, max);
}

let _feuilles = null, _enVol = null;
export function lireFeuillesVinted() {
  if (_feuilles) return Promise.resolve(_feuilles);
  if (_enVol) return _enVol;
  _enVol = (async () => {
    let garde = null;
    let SUPABASE_URL = '', sbAuth = () => ({});
    try { ({ SUPABASE_URL, sbAuth } = await app()); } catch (_) {}
    try { const g = JSON.parse(localStorage.getItem(CLE) || 'null'); if (g && Array.isArray(g.feuilles)) garde = g; } catch (_) {}
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_catalogue&select=at:data->>at`, { headers: sbAuth() });
      const j = r.ok ? await r.json() : null;
      if (!Array.isArray(j)) return garde ? garde.feuilles : null;
      const at = j[0] && j[0].at ? String(j[0].at) : '';
      if (!at) return garde ? garde.feuilles : null;
      if (garde && garde.at === at) return (_feuilles = garde.feuilles);
      const r2 = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_catalogue&select=c:data->>corps`, { headers: sbAuth() });
      const j2 = r2.ok ? await r2.json() : null;
      const c = Array.isArray(j2) && j2[0] && j2[0].c;
      let f = null; try { f = c ? feuillesCatalogue(JSON.parse(c)) : null; } catch (_) { f = null; }
      if (!f || !f.length) return garde ? garde.feuilles : null;
      try { localStorage.setItem(CLE, JSON.stringify({ at, feuilles: f })); } catch (_) {}
      return (_feuilles = f);
    } catch (_) { return garde ? garde.feuilles : null; }
    // (19 déc., train) Une lecture « pas su » (aucun catalogue rangé, base injoignable) est gardée 60 s comme celle de
    // src/categoriesLecture.js : deux écrans montés à plus d'une seconde d'écart ne relisent plus la même version (budget-vitesse).
    finally { setTimeout(() => { _enVol = null; }, 60000); }
  })();
  return _enVol;
}

// Les grilles de tailles servies par Vinted pour ces catégories (identifiants) : { id: { options, sansTaille } } ;
// une catégorie pas encore lue n'y est pas ; une lecture ratée ⇒ null (« pas su »).
export async function lireGrilles(ids) {
  const l = [...new Set((ids || []).map(String).filter((x) => /^\d{1,9}$/.test(x)))].slice(0, 80);
  if (!l.length) return {};
  try {
    const { SUPABASE_URL, sbAuth } = await app();
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=in.(${l.map((c) => 'vinted_tailles_' + c).join(',')})&select=id,o:data->options,s:data->sansTaille`, { headers: sbAuth() });
    if (!r.ok) return null;
    const j = await r.json();
    const out = {};
    for (const x of Array.isArray(j) ? j : []) {
      const c = String(x.id || '').replace('vinted_tailles_', '');
      const options = (Array.isArray(x.o) ? x.o : []).filter((o) => o && typeof o.t === 'string').map((o) => ({ id: Number(o.id), t: o.t }));
      if (x.s === true || options.length) out[c] = { options, sansTaille: x.s === true };
    }
    return out;
  } catch (_) { return null; }
}

const LIVRE_SANS_TAILLE = Object.freeze({ options: [], sansTaille: true });
// Le crochet des écrans : les feuilles du catalogue, et la grille de chaque catégorie demandée.
//   `grilleDe(chemin)` : undefined (en lecture) · null (pas encore lue, ou catégorie hors catalogue) · { options, sansTaille }.
//   `feuilleDe(chemin)` : la catégorie finale de Vinted (son identifiant), ou null.
export function useCategoriesVinted(chemins) {
  const [feuilles, setFeuilles] = React.useState(_feuilles || undefined);
  const [grilles, setGrilles] = React.useState({});
  React.useEffect(() => { let vivant = true; lireFeuillesVinted().then((f) => { if (vivant) setFeuilles(f || null); }); return () => { vivant = false; }; }, []);
  const cle = (chemins || []).map(normCategorie).filter(Boolean).sort().join('|');
  React.useEffect(() => {
    if (!feuilles) return undefined;
    let vivant = true;
    const ids = (chemins || []).map((c) => feuilleDe(feuilles, c)).filter(Boolean).map((f) => f.id).filter((id) => !(id in grilles));
    if (!ids.length) return undefined;
    lireGrilles(ids).then((g) => { if (!vivant || g === null) return; setGrilles((o) => { const n = { ...o }; for (const id of ids) n[id] = g[id] || null; return n; }); });
    return () => { vivant = false; };
  }, [feuilles, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const feuilleIci = React.useCallback((chemin) => (feuilles ? feuilleDe(feuilles, chemin) : null), [feuilles]);
  const grilleDe = React.useCallback((chemin) => {
    if (feuilles === undefined) return undefined;
    const f = feuilles ? feuilleDe(feuilles, chemin) : null;
    if (!f) return null;
    // (1er janv. 2027) Un livre n'a pas de taille, même quand sa grille n'a pas encore été lue chez Vinted.
    return f.id in grilles ? grilles[f.id] || (estLivre(chemin) ? LIVRE_SANS_TAILLE : null) : undefined;
  }, [feuilles, grilles]);
  return { feuilles, feuilleDe: feuilleIci, grilleDe };
}
