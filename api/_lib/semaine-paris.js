// api/_lib/semaine-paris.js
// ────────────────────────────────────────────────────────────────────────────
// (17 déc., budget-ventes) LES JOURS ET LA SEMAINE, À PARIS — sortis tels quels d'api/_lib/bilan-semaine.js, qui les réexporte
// (même règle, un seul propriétaire). src/App.jsx ne lit que `semainePassee` (le journal de « Ma semaine ») : l'importer du
// bilan emportait tout le bilan de la semaine dans le morceau App de chaque ouverture. Pur : aucune lecture, aucune écriture.
// ────────────────────────────────────────────────────────────────────────────

const PARIS = 'Europe/Paris';

// L'heure qu'il est À PARIS à l'instant `t`, comme si c'était de l'UTC.
// (9 nov., vitesse) Le format créé UNE fois (même texte) : le refaire à chaque appel coûtait
// ~70 ms au démarrage de l'app au téléphone (Ma journée l'appelle pour chaque jour).
let _fmtParis = null;
function murParis(t) {
  if (!_fmtParis) _fmtParis = new Intl.DateTimeFormat('en-US', { timeZone: PARIS, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = _fmtParis.formatToParts(new Date(t));
  const g = (k) => Number((p.find((x) => x.type === k) || {}).value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
}
// 'YYYY-MM-DD' (date de Paris) → l'instant UTC de minuit À PARIS ce jour-là.
// Deux passes : l'écart avec UTC change au passage heure d'été / heure d'hiver.
export function minuitParis(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const mur = Date.UTC(y, m - 1, d);
  let t = mur;
  for (let i = 0; i < 2; i++) t = mur - (murParis(t) - Math.floor(t / 1000) * 1000);
  return t;
}
let _fmtDateParis = null;
export const dateParis = (t) => (_fmtDateParis || (_fmtDateParis = new Intl.DateTimeFormat('en-CA', { timeZone: PARIS }))).format(new Date(t));
export const plusJours = (ymd, k) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };

// La semaine TERMINÉE la plus récente (lundi 00:00 → lundi suivant 00:00, à
// Paris), et le jour d'aujourd'hui (1 = lundi … 7 = dimanche).
export function semainePassee(maintenant = Date.now()) {
  const auj = dateParis(maintenant);
  const [y, m, d] = auj.split('-').map(Number);
  const jour = ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
  const lundiCourant = plusJours(auj, -(jour - 1));
  const lundi = plusJours(lundiCourant, -7);
  return { lundi, dimanche: plusJours(lundiCourant, -1), debut: minuitParis(lundi), fin: minuitParis(lundiCourant), jour };
}
