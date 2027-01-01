// LA FAMILLE DE CHAQUE ANNONCE — LES LECTURES (31 déc. 2026). La règle est src/famillesTaille.js ; ici, d'où vient la catégorie d'une annonce :
// celle que l'annonce porte (dressing), sinon celle de SA page (`vinted_item_details`, src/categoriesLecture.js). Le nom de la catégorie
// vient du catalogue de Vinted (lu une fois par version) ; tant qu'il n'est pas là, les catégories déjà publiées dans src/correspondances.js.
// Gardé sur l'appareil : une catégorie lue ne change pas ; « pas lue » est retentée après 24 h. Lecture ratée ⇒ pas su, jamais une famille.
import React from 'react';
import { TABLE_VINTED } from './correspondances.js';
import { familleTailleDeChemin, SANS_TAILLE, rangerTailles } from './famillesTaille.js';
import { nomFamille, nomValeur } from './famillesTailleNoms.js';
import { lireCategoriesFiches, lireTableTailles } from './categoriesLecture.js';

let _fixe = null;
export const tableFixe = () => { if (_fixe) return _fixe; const o = {}; for (const [id, x] of Object.entries(TABLE_VINTED)) { const f = familleTailleDeChemin(x.chemin); if (f) o[id] = SANS_TAILLE.includes(f) || f === 'accessoires' ? [f, x.chemin.split('>').pop().trim()] : [f]; } _fixe = o; return o; };
export const familleDeCategorie = (catalogId, table) => { const k = String(catalogId == null ? '' : catalogId).trim(); return k ? (table && table[k]) || tableFixe()[k] || null : null; };

const CLE_CATS = 'vrm_cat_annonces', RETENTE_MS = 24 * 3600e3, MAX = 4000;
const lireCache = () => { try { const o = JSON.parse(localStorage.getItem(CLE_CATS) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } };
const ecrireCache = (o) => { try { const l = Object.entries(o); localStorage.setItem(CLE_CATS, JSON.stringify(l.length > MAX ? Object.fromEntries(l.slice(-MAX)) : o)); } catch (_) { /* une commodité */ } };

// `annonces` : [{ id, catalogId }] (Vinted). Rend { de(id) → [famille, nom] | null, sig } ; `sig` change quand une lecture arrive.
export function useFamillesTaille(annonces) {
  const ids = React.useMemo(() => (Array.isArray(annonces) ? annonces : []).map((x) => String(x.id)).filter((x) => /^\d+$/.test(x)).sort(), [annonces]);
  const direct = React.useMemo(() => { const m = {}; for (const x of Array.isArray(annonces) ? annonces : []) if (x.catalogId) m[String(x.id)] = String(x.catalogId); return m; }, [annonces]);
  const [cats, setCats] = React.useState(lireCache), [table, setTable] = React.useState(null);
  const cle = ids.length + ':' + (ids[0] || '') + ':' + (ids[ids.length - 1] || '');
  React.useEffect(() => {
    if (!ids.length) return undefined;
    let vivant = true; const t0 = Date.now(), c0 = lireCache();
    const manquent = ids.filter((id) => !direct[id] && !(id in c0 && (typeof c0[id] === 'string' || t0 - c0[id] < RETENTE_MS)));
    const go = async () => {
      let c = c0;
      if (manquent.length) {
        const r = await lireCategoriesFiches(manquent).catch(() => null);
        if (r) { c = { ...lireCache() }; for (const id of manquent) c[id] = r[id] || t0; ecrireCache(c); if (vivant) setCats(c); }
      }
      // Le catalogue (lourd, une fois par version) seulement si une catégorie lue n'est pas déjà connue par son nom.
      const inconnue = ids.some((id) => { const k = direct[id] || (typeof c[id] === 'string' ? c[id] : ''); return k && !tableFixe()[k]; });
      if (inconnue) { const t = await lireTableTailles().catch(() => null); if (vivant && t) setTable(t); }
    };
    const h = setTimeout(go, 600);   // après la liste : jamais devant elle
    return () => { vivant = false; clearTimeout(h); };
  }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  return React.useMemo(() => ({ de: (id, dit = '') => { const k = String(id == null ? '' : id), v = dit || direct[k] || cats[k]; return typeof v === 'string' && v ? familleDeCategorie(v, table) : null; } }), [direct, cats, table]);
}
// La famille d'un ARTICLE : ses annonces dans l'ordre des sites (Vinted d'abord) ; ailleurs, la rubrique écrite par le site.
export const familleArticleTaille = (a, F) => {
  const l = (a && Array.isArray(a.annonces) ? a.annonces : []);
  for (const x of l) if (x && x.site === 'vinted') { const f = F.de(x.id, x.catalogId); if (f) return f; }
  for (const x of l) if (x && x.site !== 'vinted' && x.rubrique) { const f = familleTailleDeChemin(x.rubrique); if (f) return [f, String(x.rubrique).split('>').pop().trim()]; }
  return null;
};

// ── LES VENTES (Statistiques, Argent) ── chaque ligne porte `cat`, la catégorie LUE sur SA commande (sinon sur son annonce).
// Le catalogue n'est demandé que si une de ces catégories n'a pas encore de nom connu.
export function useTableTailles(lignes, utile = true) {
  const [table, setTable] = React.useState(null);
  const inconnue = React.useMemo(() => utile && Array.isArray(lignes) && lignes.some((l) => l && l.cat && !tableFixe()[String(l.cat)]), [lignes, utile]);
  React.useEffect(() => { if (!inconnue) return undefined; let vivant = true; lireTableTailles().then((t) => { if (vivant && t) setTable(t); }, () => {}); return () => { vivant = false; }; }, [inconnue]);
  return table;
}
export const rangerVentes = (lignes, table) => rangerTailles((lignes || []).map((l, i) => ({ cle: i, taille: l && l.taille, famille: l ? familleDeCategorie(l.cat, table) : null })));
// Les mêmes lignes, `taille` disant sa famille quand le vendeur en a plusieurs (« 38 · Vêtements » n'est jamais additionné à « 38 · Chaussures ») ;
// une seule famille ⇒ rien ne change ; un livre ⇒ sa catégorie. `tailleRang` : { sec, libelle, categorie } pour l'ordre.
export function nommerTailles(lignes, table) {
  if (!Array.isArray(lignes) || !lignes.length) return lignes;
  const R = rangerVentes(lignes, table);
  if (!R.sections.length || (!R.multi && R.sections[0] === 'autres')) return lignes;
  return lignes.map((l, i) => { const r = R.de.get(i); if (!r || r.non) return l; const v = nomValeur(r), f = nomFamille(r.sec);
    return { ...l, taille: R.multi && v !== f ? v + ' · ' + f : v, tailleNue: l.taille, tailleRang: { sec: r.sec, libelle: r.libelle, categorie: r.categorie } }; });
}
