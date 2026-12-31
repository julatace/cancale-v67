// ═══════════════════════════════════════════════════════════════════════════
// LES RÉGLAGES DE « REPUBLIER » DANS L'APP — LE PANNEAU COMPLET (20 déc., repub-photos, ext. 5.740 `repubreglages`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : le panneau Republier de l'app est COMPLET, comme celui de l'extension (l'atelier « comme Vintex »,
// 2026-12-07-republier-vintex.md) : SES photos retouchées une à une (src/republier/PhotosArticles.jsx), puis « Modifier le
// titre » (au début · à la fin · remplacer), « Modifier le prix » (− / + N %, jamais sous son plancher : l'extension le pose,
// comme l'atelier — prix mini, sinon ta règle générale), et le délai avant la mise en ligne (« brouillon puis en ligne »).
// Par défaut RIEN ne change : sans geste de sa part, aucune option ne voyage (titre, prix et délai de l'annonce, tels quels).
// Les bornes sont celles de l'extension (`optionsAtelier`) et de la règle des commandes (src/aDistance.js `adistOptionsRepub`) :
// titre 80 caractères, prix −50 à +50 %, délai 1 à 240 min. Module PUR : la feuille et scripts/audit-repub-panneau.cjs l'exécutent.

const str = (v) => String(v == null ? '' : v);
export const DELAI_DEFAUT_MIN = 2;                    // = DELAI_PUBLICATION_DEFAUT de l'extension
export const DELAIS_MIN = Object.freeze([2, 5, 15, 30, 60, 120]);   // 31 déc. : 2 min par défaut (Julien : « 13 minutes c’est énorme »)
export const PCTS = Object.freeze([-20, -15, -10, -5, 0, 5, 10]);
export const MODES_TITRE = Object.freeze(['', 'prefixe', 'suffixe', 'remplacer']);
export const REGLAGES_DEF = Object.freeze({ titre: Object.freeze({ mode: '', valeur: '', chercher: '' }), pct: 0, delai: DELAI_DEFAUT_MIN });

// Le réglage rangé (jamais une valeur hors bornes).
export function reglagesPropres(r) {
  const x = r && typeof r === 'object' ? r : {};
  const t = x.titre && typeof x.titre === 'object' ? x.titre : {};
  const mode = MODES_TITRE.includes(t.mode) ? t.mode : '';
  const pct = Number(x.pct), d = Number(x.delai);
  return {
    titre: { mode, valeur: str(t.valeur).slice(0, 80), chercher: str(t.chercher).slice(0, 80) },
    pct: Number.isFinite(pct) && pct >= -50 && pct <= 50 ? Math.round(pct * 10) / 10 : 0,
    delai: Number.isInteger(d) && d >= 1 && d <= 240 ? d : DELAI_DEFAUT_MIN,
  };
}

// Ce qui VOYAGE avec la commande de chaque article (null = rien n'a changé : tout part tel quel).
// `mode` : '' (brouillon puis en ligne, SON délai) · 'vite' · 'horsligne' · 'brouillon' — le délai ne vaut que pour ''.
// (20 déc., banc republier-reglages) « au début » / « à la fin » : le texte est SÉPARÉ du titre par une espace — la règle de
// l'extension (`titreAtelier`) colle tel quel (au panneau, il tapait l'espace lui-même) et resserre les doubles espaces.
// « Comme neuves » + « Nike Air Max » = « Comme neuves Nike Air Max », jamais « Comme neuvesNike ». 80 caractères au plus.
export function texteTitre(t) {
  const v = str(t && t.valeur);
  if (!v.trim() || (t.mode !== 'prefixe' && t.mode !== 'suffixe')) return v;
  return t.mode === 'prefixe' ? (/\s$/.test(v) ? v : v.slice(0, 79) + ' ') : (/^\s/.test(v) ? v : ' ' + v.slice(0, 79));
}
export function optionsDe(r, mode = '') {
  const p = reglagesPropres(r), o = {};
  const t = p.titre;
  if (t.mode === 'remplacer' ? t.chercher.trim() : t.mode && t.valeur.trim()) o.titre = { mode: t.mode, valeur: texteTitre(t), ...(t.mode === 'remplacer' ? { chercher: t.chercher } : {}) };
  if (p.pct !== 0) o.prix = { pct: p.pct };
  if (mode === '' && p.delai !== DELAI_DEFAUT_MIN) o.delai = p.delai;
  return Object.keys(o).length ? o : null;
}

// Le titre tel qu'il partira (la même règle que l'extension, `titreAtelier`) — l'aperçu sous le champ.
export function titreApres(base, op) {
  let t = str(base);
  if (!op || typeof op !== 'object') return t;
  const v = str(op.valeur);
  if (op.mode === 'prefixe') { if (v && !t.startsWith(v)) t = v + t; }
  else if (op.mode === 'suffixe') { if (v && !t.endsWith(v)) t = t + v; }
  else if (op.mode === 'remplacer') { const c = str(op.chercher); if (c) t = t.split(c).join(v); }
  return t.replace(/\s{2,}/g, ' ').trim();
}

// Le prix tel qu'il partira AVANT le plancher (l'extension l'arrête à son prix mini / ta règle générale sur une baisse).
export const prixApres = (prix, pct) => { const p = Number(prix), c = Number(pct); return Number.isFinite(p) && p > 0 ? Math.round(p * (1 + (Number.isFinite(c) ? c : 0) / 100) * 100) / 100 : null; };

// Ce qu'il a changé (la ligne courte de la feuille) : { titre, pct, delai } — chacun seulement s'il est changé.
export function changes(r, mode = '') {
  const o = optionsDe(r, mode);
  return { titre: !!(o && o.titre), pct: o && o.prix ? o.prix.pct : 0, delai: o && o.delai ? o.delai : null };
}
