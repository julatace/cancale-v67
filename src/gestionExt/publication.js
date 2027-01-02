// ════════════════════════════════════════════════════════════════════════════
//  LA LIGNE `vrm_gestion` : LE DÉTAIL QUE L'APP PUBLIE POUR LE PANNEAU (26 déc., ro-gestion) — module PUR
//  Propriétaire : l'écran Ventes (il a toutes les sources). Une ligne à elle (jamais `main`), lue PROJETÉE, mois par mois :
//    { v:1, at, pays, pc: { types, typesVinted }, fe: les frais eBay hors vente,
//      m: { m2026_12: { d: [lignes de `ventesDeclarables`], r: [lignes du relevé de Ventes] } },   ⇐ le détail d'UN mois
//      s: { … }  (statistiques, voir `statsPubliees`) }
//  Aucun calcul : les lignes mêmes des règles, resserrées. L'an dernier et cette année (comme le relevé).
// ════════════════════════════════════════════════════════════════════════════
export const LIGNE_GESTION = 'vrm_gestion';
export const cleMois = (ym) => 'm' + String(ym).replace('-', '_');
const SITES = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire', 'Ailleurs'];
export const siteDe = (i) => (typeof i === 'number' ? SITES[i] : String(i || ''));
const nb = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100) / 100);

// Une ligne de `ventesDeclarables` → [id, site, ts, reçu €, prix € | null, frais € | null, date de vente ms | null, drapeaux, mois du versement, compte]
const serrer = (l, compte) => [String(l.id), SITES.indexOf(l.plateforme) >= 0 ? SITES.indexOf(l.plateforme) : String(l.plateforme || ''), l.ts == null ? null : Number(l.ts), nb(l.eur), nb(l.ca), nb(l.frais), Date.parse(l.dateVente || '') || null, (l.declaree ? 'd' : '') + (l.apres ? 'a' : ''), l.ymVers || '', String(compte || ''), String(l.titre || '').slice(0, 80)];
const deplier = (t, ym) => ({ id: t[0], plateforme: typeof t[1] === 'number' ? SITES[t[1]] : t[1], ts: t[2], ym, eur: t[3], ...(t[4] == null ? {} : { ca: t[4] }), frais: t[5] == null ? undefined : t[5], dateVente: t[6] ? new Date(t[6]).toISOString() : '', declaree: String(t[7]).includes('d'), apres: String(t[7]).includes('a'), ymVers: t[8] || '', titre: t[10] || '' });

export function publicationMois({ lignes, releve, compteDe = () => '', depuis }) {
  if (!Array.isArray(lignes) || !Array.isArray(releve)) return null;
  const m = {}, ou = new Map(), de = (ym) => m[cleMois(ym)] || (m[cleMois(ym)] = { d: [], r: [] });
  for (const l of lignes) { if (!l || !l.id || !l.ym || String(l.ym) < depuis) continue; de(l.ym).d.push(serrer(l, compteDe(l))); ou.set(String(l.id), l.ym); }
  for (const r of releve) { const k = r[0] === 'Vinted' ? 'vinted:' + r[2] : String(r[2]), ym = ou.get(k); if (ym) de(ym).r.push(r); }
  return m;
}
// Le mois `ym` de la ligne lue : null = pas lu. Un mois absent d'une ligne lue ENTIÈRE est vide ; le lecteur pose `m[clé] = null` pour « pas lu ».
export function declDuMois(pub, ym) {
  if (!pub || !pub.m) return null;
  const x = pub.m[cleMois(ym)]; if (x === null) return null;
  const d = x && Array.isArray(x.d) ? x.d : [];
  return { lignes: d.map((t) => deplier(t, ym)), aDater: [], ecartees: [], comptes: Object.fromEntries(d.filter((t) => t[9]).map((t) => [t[0], t[9]])) };
}
export const relevesDuMois = (pub, ym) => { const x = pub && pub.m ? pub.m[cleMois(ym)] : null; return x && Array.isArray(x.r) ? x.r : null; };

// ── LES STATISTIQUES (`s`) : une vente, une ligne serrée, avec ce qu'elle PORTE par identité ─────────────────────────────────
// { d: { site, cpt, mq, tl, cat, pays } les dictionnaires, v: [[seconde, centimes, site, compte, heure lue, marque, taille, catégorie, pays,
//   mise en ligne (s) | 0, achat (centimes) | null, frais (centimes) | null]], top: [[…]], pts: les points relais, stock }
// `L` : les lignes VENDU portant marque, taille, pays, mise en ligne (`articlesDuVendu`, src/graphes/calculs.js) et `cat`, `achat`, `frais`.
export const MAX_VENTES = 6000, MAX_TOP = 10;
// Une ligne de `top` : [ms, centimes, titre, N°, marge (centimes) | null, site, photo, compte].
// `recus` (2 janv. 2027) : { 'Site|compte': { 'AAAA-MM-JJ': [centimes, ventes] } } — le REÇU de chaque compte, au jour du versement (un mois seul : sa clé).
export const triMarge = (X) => X.filter((t) => t[4] != null).sort((a, b) => b[4] - a[4] || b[0] - a[0]).slice(0, MAX_TOP);
export const triTop = (X) => X.slice().sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, MAX_TOP);
export function statsPubliees({ L, top = [], points = null, stock = null, transp = null, envoi = null, offres = null, recus = null }) {
  if (!Array.isArray(L)) return null;
  const D = { site: [], cpt: [], mq: [], tl: [], cat: [], pays: [], ach: [] }, I = {}, idx = (k, v) => { const s = String(v || '').trim(); const m = I[k] || (I[k] = new Map()); if (!m.has(s)) { m.set(s, D[k].length); D[k].push(s); } return m.get(s); };
  const T = L.slice().sort((a, b) => b.ts - a.ts), c = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100));
  const v = T.slice(0, MAX_VENTES).map((l) => [Math.floor(l.ts / 1000), c(l.eur), idx('site', l.plateforme), idx('cpt', l.compte), l.heureLue === false ? 0 : 1, idx('mq', l.marque), idx('tl', l.taille), idx('cat', l.cat), idx('pays', l.pays), l.enLigne ? Math.floor(l.enLigne / 1000) : 0, c(l.achat), c(l.frais), l.favoris == null ? -1 : Number(l.favoris), l.vues == null ? -1 : Number(l.vues), l.acheteur ? idx('ach', l.acheteur) : -1]);
  // Les plus belles ventes de CHAQUE mois (10) : celles d'une année ou de toujours sont forcément parmi elles.
  const parMois = {}; for (const t of top) { const d = new Date(t[0]), k = d.getFullYear() * 12 + d.getMonth(); (parMois[k] || (parMois[k] = [])).push(t); }
  delete D.ach;   // les acheteurs : un rang, jamais leur identifiant
  return { d: D, v, coupe: T.length > MAX_VENTES ? T.length - MAX_VENTES : 0, top: Object.values(parMois).flatMap((X) => [...new Set([...triTop(X), ...triMarge(X)])]), pts: points, stock, tr: transp, env: envoi, off: offres, ...(recus ? { rj: recus } : {}) };
}
// Le retour : les lignes telles que les calculs de l'app les attendent.
export function ventesDeStats(s) {
  if (!s || !Array.isArray(s.v) || !s.d) return null;
  const D = s.d, e = (x) => (x == null ? null : x / 100);
  return s.v.map((t) => ({ ts: t[0] * 1000, eur: t[1] / 100, plateforme: D.site[t[2]], compte: D.cpt[t[3]], heureLue: t[4] !== 0, marque: D.mq[t[5]] || '', taille: D.tl[t[6]] || '', cat: D.cat[t[7]] || '', pays: D.pays[t[8]] || '', enLigne: t[9] ? t[9] * 1000 : null, achat: e(t[10]), frais: e(t[11]), favoris: t[12] >= 0 ? t[12] : null, vues: t[13] >= 0 ? t[13] : null, acheteur: t[14] >= 0 ? t[14] : null }));
}
