// ══════════════════════════════════════════════════════════════════════════════
//  LA SAISON DE SES VENTES — UNE RÈGLE MESURÉE (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) LÈVE son refus du 11 oct. « saisonnalité », pour le robot seulement : un CONSEIL tiré de SES ventes,
//  jamais un lieu commun (« c'est l'hiver »). `saisonDe(ventes, maintenant)` compte, par catégorie et par mois de
//  calendrier, le nombre de ventes et (quand la date de mise en ligne est connue) la vitesse de vente. Elle ne rend un
//  conseil que si l'écart est NET et MESURÉ :
//    · au moins SAISON_MIN_VENTES ventes de la catégorie sur l'historique ;
//    · au moins SAISON_MIN_JOURS jours de données (une année entière) ;
//    · le mois en cours compte au moins SAISON_MIN_MOIS ventes de la catégorie (toutes années) ;
//    · son rythme mensuel dépasse celui des autres mois d'au moins SAISON_ECART (+60 %, soit 1,6×).
//  Sinon : null. La catégorie vient de la règle des Statistiques (src/statsCategories.js : la catégorie LUE sur Vinted ou
//  posée par lui, jamais le titre) — l'appelant la passe (`famille`). Rien n'est lu ici. PUR.
//  ventes : [{ ts (ms, date de la vente), famille ('vetements'…), jours (jours en ligne avant la vente | null) }]
// ══════════════════════════════════════════════════════════════════════════════
export const SAISON_MIN_VENTES = 15;
export const SAISON_MIN_JOURS = 365;
export const SAISON_MIN_MOIS = 4;
export const SAISON_ECART = 0.6;
const J = 86400e3;

// Le mois (0–11) de Paris d'un instant (même bascule d'heure que src/robot/guide.js `heureParis`, à ±1 h près : le mois
// d'une vente faite à minuit pile du 1er peut tomber la veille, sans effet sur un rythme mensuel mesuré sur un an).
const moisParis = (t) => new Date(Number(t) + 3600e3).getUTCMonth();
const mediane = (s) => { if (!s.length) return null; const x = s.slice().sort((a, b) => a - b); const m = x.length >> 1; return x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2; };

// Le tableau par catégorie et par mois : { [famille]: { n, mois: [{ n, jours: [..] } ×12] } } et l'étendue en jours.
export function tableSaison(ventes) {
  const par = {};
  let t0 = Infinity, t1 = -Infinity;
  for (const v of Array.isArray(ventes) ? ventes : []) {
    if (!v || !Number.isFinite(Number(v.ts)) || typeof v.famille !== 'string' || !v.famille || v.famille === 'autre') continue;
    const t = Number(v.ts);
    t0 = Math.min(t0, t); t1 = Math.max(t1, t);
    const g = par[v.famille] || (par[v.famille] = { n: 0, mois: Array.from({ length: 12 }, () => ({ n: 0, jours: [] })) });
    g.n += 1;
    const m = g.mois[moisParis(t)];
    m.n += 1;
    if (v.jours != null && Number.isFinite(Number(v.jours)) && Number(v.jours) >= 0) m.jours.push(Number(v.jours));
  }
  return { par, etendue: Number.isFinite(t0) ? Math.floor((t1 - t0) / J) : 0, t0: Number.isFinite(t0) ? t0 : null };
}

// Le nombre de fois que chaque mois de calendrier est COUVERT par les données [t0, maintenant] (pour un rythme juste :
// un mois vu deux années compte double).
function couverture(t0, maintenant) {
  const c = Array(12).fill(0);
  if (t0 == null) return c;
  const d = new Date(t0); let an = d.getUTCFullYear(), m = d.getUTCMonth();
  const f = new Date(maintenant); const anF = f.getUTCFullYear(), mF = f.getUTCMonth();
  for (let i = 0; i < 240 && (an < anF || (an === anF && m <= mF)); i++) { c[m] += 1; m += 1; if (m > 11) { m = 0; an += 1; } }
  return c;
}

// → null, ou { famille, mois (0–11), ratio (×, une décimale), n (ventes de ce mois), nTotal, vitesse: { ce, autres } | null }.
export function saisonDe(ventes, maintenant = Date.now()) {
  const T = tableSaison(ventes);
  if (T.etendue < SAISON_MIN_JOURS) return null;
  const mois = moisParis(maintenant);
  const cov = couverture(T.t0, maintenant);
  let meilleur = null;
  for (const [famille, g] of Object.entries(T.par)) {
    if (g.n < SAISON_MIN_VENTES) continue;
    const ce = g.mois[mois];
    if (ce.n < SAISON_MIN_MOIS || !cov[mois]) continue;
    const autresMois = cov.reduce((s, c, i) => s + (i === mois ? 0 : c), 0);
    if (!autresMois) continue;
    const rythmeCe = ce.n / cov[mois];
    const rythmeAutres = (g.n - ce.n) / autresMois;
    if (!(rythmeAutres > 0)) continue;
    const ratio = rythmeCe / rythmeAutres;
    if (ratio < 1 + SAISON_ECART) continue;
    const autresJours = g.mois.flatMap((x, i) => (i === mois ? [] : x.jours));
    const vCe = mediane(ce.jours), vAutres = mediane(autresJours);
    const vitesse = vCe != null && vAutres != null && ce.jours.length >= 3 && autresJours.length >= 3 ? { ce: Math.round(vCe), autres: Math.round(vAutres) } : null;
    const r = { famille, mois, ratio: Math.floor(ratio * 10) / 10, n: ce.n, nTotal: g.n, vitesse };
    if (!meilleur || r.ratio > meilleur.ratio) meilleur = r;
  }
  return meilleur;
}
