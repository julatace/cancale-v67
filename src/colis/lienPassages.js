// ════════════════════════════════════════════════════════════════════════════
//  LE MÊME COLIS SOUS DEUX N° DE SUIVI, PROUVÉ PAR SES PASSAGES (27 déc. 2026) — module PUR (scripts/audit-v18-achats-iphone.cjs).
//  Julien : « tu es OBLIGÉ de faire le lien entre le numéro de suivi de l'achat et celui du colis qui est arrivé, pour avoir la photo ».
//  MESURÉ (lecture seule) : un achat venu de l'étranger porte chez Vinted le n° du transporteur de DÉPART (BRT en Italie, poste irlandaise…) ;
//  le colis arrive en France sous le n° de Chronopost, DPD ou Mondial Relay. L'e-mail, le code et le suivi portent ce 2e n° ; Vinted ne le donne
//  jamais : aucun de ces achats ne rejoignait son colis (ni photo, ni nom, ni « retiré »).
//  L'IDENTITÉ : Vinted recopie le journal du transporteur. Les PASSAGES (centre de tri, hub, tournée, dépôt au point) y sont écrits à la
//  minute même où le transporteur les a scannés, sur plusieurs jours : c'est l'empreinte de CE carton, pas une ressemblance.
//  LA RÈGLE — toutes ces conditions, sinon rien :
//    1. le n° du colis n'est celui d'aucun achat ;
//    2. au moins 5 passages à la MÊME minute, sur au moins 3 jours ;
//    3. dès leur premier passage commun, au moins 7 étapes sur 10 de Vinted sont dans le journal du transporteur ;
//    4. un seul candidat des DEUX côtés : le suivant a moins de la moitié des passages (deux cartons du même camion n'ont que 1 à 4 minutes
//       en commun, mesuré sur 78 colis dont le n° est connu ; le même colis : 5 à 10).
//  Jamais le titre, le prix, le lieu ni la date seule. Le n° trouvé est une identité de plus de l'achat (`suivisP`), le reste des règles suit.
// ════════════════════════════════════════════════════════════════════════════
export const PASSAGES_MIN = 5, JOURS_MIN = 3, PART_MIN = 0.7;

const minutes = (l) => { const s = new Set(); for (const e of Array.isArray(l) ? l : []) { const t = Date.parse((e && e.at) || e || ''); if (Number.isFinite(t)) s.add(Math.floor(t / 60000)); } return s; };

// Les passages communs de deux journaux (ensembles de minutes) : { n, jours, part }.
export function passagesCommuns(a, b) {
  const communs = [...a].filter((m) => b.has(m)).sort((x, y) => x - y);
  if (!communs.length) return { n: 0, jours: 0, part: 0 };
  const suite = [...a].filter((m) => m >= communs[0]).length;
  return { n: communs.length, jours: new Set(communs.map((m) => Math.floor(m / 1440))).size, part: communs.length / suite };
}

// achats : [{ cle, suivis: [n°], etapes: [{ at }] }] · colis : [{ suivi, evenements: [{ at }] }] — n° déjà normalisés.
// Rend une Map cle → { suivi, n } : les liens prouvés seulement.
export function liensParPassages({ achats = [], colis = [] } = {}) {
  const duColis = new Set(); for (const a of achats || []) for (const k of (a && a.suivis) || []) duColis.add(k);
  const A = (achats || []).filter((a) => a && a.cle).map((a) => ({ cle: a.cle, m: minutes(a.etapes) })).filter((a) => a.m.size >= PASSAGES_MIN);
  const C = (colis || []).filter((c) => c && c.suivi && !duColis.has(c.suivi)).map((c) => ({ suivi: c.suivi, m: minutes(c.evenements) })).filter((c) => c.m.size >= PASSAGES_MIN);
  const paires = [];
  for (const a of A) for (const c of C) { const r = passagesCommuns(a.m, c.m); if (r.n) paires.push({ a: a.cle, c: c.suivi, ...r }); }
  const out = new Map();
  for (const p of paires) {
    if (p.n < PASSAGES_MIN || p.jours < JOURS_MIN || p.part < PART_MIN) continue;
    if (paires.some((q) => q !== p && (q.a === p.a || q.c === p.c) && q.n * 2 > p.n)) continue;
    out.set(p.a, { suivi: p.c, n: p.n });
  }
  return out;
}

// Ce qu'il faut LIRE (deux petites listes, jamais toute la base) : les achats au point qui ont un n°, et les colis RÉCENTS (`ms`, l'instant
// de leur dernier état) qu'aucun achat ne porte. `duColis` : les n° de TOUS les achats. L'un des deux vide ⇒ rien à lire.
export const RECENT_MS = 21 * 86400000;
export function aComparer({ achats = [], colis = [], duColis = new Set(), maintenant = Date.now() } = {}) {
  const vus = new Set();
  const libres = (colis || []).filter((c) => c && c.suivi && c.id && !duColis.has(c.suivi) && !vus.has(c.suivi) && Number.isFinite(c.ms) && maintenant - c.ms < RECENT_MS && vus.add(c.suivi));
  const seuls = (achats || []).filter((a) => a && a.cle && (a.suivis || []).length);
  return seuls.length && libres.length ? { achats: seuls, colis: libres } : { achats: [], colis: [] };
}
