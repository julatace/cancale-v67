// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES EN UN COUP D'ŒIL — « PANORAMA » (1er déc. 2026)
//  Julien : « améliore l'onglet stat, fais de meilleures stats, je veux que tout soit plus visuel ».
//  Aucune notion neuve : ce module ASSEMBLE les règles qui ont déjà leur propriétaire (§5, §11).
//    · vendu par jour / semaine / mois : `barresGrain` (src/statsVentes.js) — la même somme que la
//      tuile « Vendu » (`ventesFaites`, date de vente) ;
//    · reçu de chaque barre : `venduEtRecu` (src/statsPlus.js) sur `recuPublieEntre` (la ligne
//      `vinted_urssaf_mois` publiée par Ventes, date de VERSEMENT) — vendu ≠ reçu, jamais mêlés ;
//    · bénéfice brut de chaque barre : `chiffreBrut` (src/beneficeNoms.js) sur `beneficeDesJours`
//      (la publication `vrm_benefice_jours`) — « — » sans prix d'achat, la couverture à côté ;
//    · répartition par site : `ventesPar` (les MÊMES lignes que la tuile : la somme = la tuile) ;
//    · écart : `ecartPct` (la règle des tuiles).
//  « Pas su » reste `null` (jamais 0) ; `undefined` = en cours de lecture.
//  Banc : scripts/bancs/stats-visuelles.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { barresGrain, ventesPar, ecartPct, GRAINS } from './statsVentes.js';
import { venduEtRecu } from './statsPlus.js';
import { chiffreBrut } from './beneficeNoms.js';

export { GRAINS };
// L'ordre FIXE des sites (la teinte suit le site, jamais son rang).
export const ORDRE_SITES = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'];

// La série « Évolution » : une barre par jour / semaine / mois, vendu + reçu + bénéfice brut.
//   lignes     : `liveStats.venduLignes` (undefined en cours · null pas su · tableau) ;
//   recuEntre  : (de, aInclus) → `recuPublieEntre(...)` ;
//   brutEntre  : (de, aExclu) → `beneficeDesJours(...)` ou null (pas publié).
export const serieEvolution = ({ lignes, grain, recuEntre, brutEntre, maintenant = Date.now() }) => {
  if (lignes === undefined) return undefined;
  const barres = barresGrain(lignes, grain, maintenant);
  if (!barres) return null;
  const VR = venduEtRecu(barres, recuEntre);
  const out = VR.barres.map((x) => {
    const R = typeof brutEntre === 'function' ? brutEntre(x.debut, x.fin) : null;
    const C = chiffreBrut(R);
    return { ...x, brut: C.valeur, brutPartiel: !!C.partiel, brutN: C.n, brutNCout: C.nCout };
  });
  return {
    grain: GRAINS[grain] ? grain : 'semaine', barres: out,
    recuLu: VR.recuLu, recuComplet: VR.recuComplet, raison: VR.raison,
    brutLu: out.some((x) => x.brut != null),
    total: out.reduce((t, x) => t + Math.round(x.vendu * 100), 0) / 100,
    nVentes: out.reduce((t, x) => t + x.n, 0),
  };
};

// La répartition du VENDU de la période par site : les lignes de la tuile, filtrées par la
// tuile (`dansP`). Un site NOMMÉ dans `manque` (pas lu) a sa ligne « — », jamais 0.
// `nonComptees` : les ventes de la période dont l'argent ne se lit pas (`venduNonComptees`) ⇒ le site
// concerné est un minimum (« au moins »), comme la tuile.
export const repartitionSites = (lignesPeriode, manque = [], nonComptees = []) => {
  if (lignesPeriode === undefined) return undefined;
  if (!Array.isArray(lignesPeriode)) return null;
  const P = ventesPar(lignesPeriode, (l) => l.plateforme);
  const total = P.groupes.reduce((t, g) => t + Math.round(g.eur * 100), 0) / 100;
  const rang = (k) => { const i = ORDRE_SITES.indexOf(k); return i < 0 ? ORDRE_SITES.length : i; };
  const mini = new Set((nonComptees || []).map((x) => x && x.plateforme).filter(Boolean));
  const sites = P.groupes.map((g) => ({ k: g.k, n: g.n, eur: g.eur, part: total > 0 ? Math.round(g.eur / total * 1000) / 10 : null, lu: true, auMoins: mini.has(g.k) }));
  for (const k of mini) if (!sites.some((s) => s.k === k)) sites.push({ k, n: 0, eur: 0, part: null, lu: true, auMoins: true });
  for (const m of manque || []) {
    const k = ORDRE_SITES.find((s) => String(m).toLowerCase().startsWith(s.toLowerCase()));
    if (k && !sites.some((s) => s.k === k)) sites.push({ k, n: null, eur: null, part: null, lu: false });
  }
  sites.sort((a, b) => rang(a.k) - rang(b.k) || (a.k < b.k ? -1 : 1));
  return { total, n: P.groupes.reduce((t, g) => t + g.n, 0), sites, partiel: sites.some((s) => !s.lu || s.auMoins) };
};

// (19 déc., clic-partout) LE MONTANT CONNU d'une ligne de site : `null` quand il ne se dit pas — site pas lu, ou site dont
// AUCUNE vente de la période n'a d'argent lu (`auMoins` à 0 : « au moins 0 € » ne se dit jamais, §5) ; sinon le montant.
// Statistiques au téléphone (StatsQuestions) écrivait « 0,00 € » pour eBay et Vestiaire alors qu'Argent disait « sans eBay ».
export const eurSiteConnu = (s) => (!s || s.lu === false || s.eur == null || !Number.isFinite(Number(s.eur)) || (s.auMoins && !(s.eur > 0)) ? null : s.eur);

// L'écart de deux valeurs de la MÊME règle ; rien si l'une manque ou est un minimum.
export const ecartSur = (cur, prec, { partiel = false } = {}) => {
  if (partiel || cur == null || prec == null) return null;
  const e = ecartPct(cur, prec);
  return e == null ? null : { pct: e, sens: e > 0 ? 'hausse' : e < 0 ? 'baisse' : 'egal' };
};

// L'échelle « ronde » d'un axe (0 → max, ou min → max s'il y a une perte) : 1, 2, 2,5 ou 5 × 10^k.
export const echelleRonde = (min, max) => {
  const hi = Math.max(0, max), lo = Math.min(0, min);
  const etendue = hi - lo;
  if (!(etendue > 0)) return { lo: 0, hi: 1, pas: 1 };
  const brut = etendue / 2, p = Math.pow(10, Math.floor(Math.log10(brut)));
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= brut) || 10 * p;
  return { lo: Math.floor(lo / pas) * pas, hi: Math.ceil(hi / pas) * pas, pas };
};

// (17 déc., stats-tous-sites — Julien : « recopie les dashboards professionnels ») LA PETITE COURBE D'UNE TUILE : le vendu
// de la période, pas à pas — par jour jusqu'à 31 jours, par semaine jusqu'à 120, sinon par mois du calendrier. Les MÊMES
// lignes et la MÊME somme que la tuile « Vendu » (`liveStats.venduLignes`, date de vente, tous les sites lus) : la somme
// des pas = la tuile. Rien après aujourd'hui (un mois en cours ne finit pas par des zéros inventés). Moins de trois pas,
// ou des lignes pas lues ⇒ null (pas de courbe, jamais une courbe plate inventée). La tuile la cache quand le total est
// partiel (un site pas lu dessinerait une fausse forme).
export const serieTuile = (lignes, b, maintenant = Date.now()) => {
  if (!Array.isArray(lignes) || !b || !(b.a > b.de)) return null;
  const fin = Math.min(b.a, maintenant + 1);
  if (!(fin > b.de)) return null;
  const jours = (fin - b.de) / 86400000;
  const grain = jours <= 31 ? 'jour' : jours <= 120 ? 'semaine' : 'mois';
  const pas = [];
  let d = new Date(b.de);
  while (d.getTime() < fin && pas.length < 400) {
    const s = grain === 'jour' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
      : grain === 'semaine' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)
        : new Date(d.getFullYear(), d.getMonth() + 1, 1);
    pas.push({ de: d.getTime(), a: Math.min(s.getTime(), b.a) });
    d = s;
  }
  if (pas.length < 3) return null;
  const c = pas.map(() => 0);
  for (const l of lignes) {
    const ts = Number(l && l.ts), eur = Number(l && l.eur);
    if (!l || !Number.isFinite(ts) || !(ts > 0) || !Number.isFinite(eur)) continue;   // le filtre de `venduPeriode` (src/statsVentes.js `valide`)
    const k = pas.findIndex((p) => ts >= p.de && ts < p.a);
    if (k >= 0) c[k] += Math.round(eur * 100);
  }
  return { grain, valeurs: c.map((x) => x / 100), pas };
};
