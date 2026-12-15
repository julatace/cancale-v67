// ── src/republierCompteur.js — (15 déc., repub-main-photos) LE COMPTEUR DE LA SÉRIE « Republier à la main » ──────────────
// Julien : « un compteur toujours visible en haut, “2 sur 5 republiés · environ 3 min” ». Le nombre de republiés vient de la
// PREUVE (l'état de chaque suivi, `fait`) ; le temps est MESURÉ sur SES articles déjà REPUBLIÉS dans CETTE série (de l'ouverture de
// l'article à « Article suivant »), jamais deviné : avant le premier, aucun temps. Gardé dans ce navigateur (un rechargement le
// retrouve), par la file (identités `compte:id`), jamais par un titre. Rien ne part.
export const CLE_TEMPS = 'vrm_rgm_temps';
const MAX_FILES = 20;
const lire = (st) => { try { const v = JSON.parse(st.getItem(CLE_TEMPS) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
const ecrire = (st, v) => {
  try {
    const k = Object.keys(v); if (k.length > MAX_FILES) for (const x of k.sort((a, b) => (v[a].vu || 0) - (v[b].vu || 0)).slice(0, k.length - MAX_FILES)) delete v[x];
    st.setItem(CLE_TEMPS, JSON.stringify(v));
  } catch (_) {}
};
const stock = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } };
export function tempsDeLaFile(file, st = stock()) { if (!st || !file) return { t0: {}, d: {} }; const x = lire(st)[file]; return { t0: (x && x.t0) || {}, d: (x && x.d) || {} }; }
// L'article `cle` devient l'article en cours : son début est noté une fois (un retour ou un rechargement ne le remet pas à zéro).
export function noterDebut(file, cle, now = Date.now(), st = stock()) {
  if (!st || !file || !cle) return; const v = lire(st); const x = v[file] || { t0: {}, d: {} };
  if (!x.t0[cle]) x.t0[cle] = now; x.vu = now; v[file] = x; ecrire(st, v);
}
// « Article suivant » depuis `cle` : sa durée est mesurée (une fois), de SON début à maintenant.
export function noterFin(file, cle, now = Date.now(), st = stock()) {
  if (!st || !file || !cle) return; const v = lire(st); const x = v[file] || { t0: {}, d: {} };
  const t = Number(x.t0[cle]); if (!x.d[cle] && t > 0 && now > t) x.d[cle] = now - t; x.vu = now; v[file] = x; ecrire(st, v);
}
// { f, n, passes, min } : `f` prouvés republiés ; `passes` ceux qu'il a PASSÉS sans les republier (« Passer », « Article
// suivant » sans preuve) — dits à part, jamais comptés comme republiés (15 déc., revue) ; `min` le temps qui reste, mesuré sur
// les seuls articles REPUBLIÉS de la série (null = rien de mesuré, ou plus rien à faire) — un article passé ne donne pas de temps.
export function compteurSerie({ cles = [], faits = [], d = {} } = {}) {
  const n = cles.length; const fait = new Set(faits);
  const f = cles.filter((c) => fait.has(c)).length;
  const passes = cles.filter((c) => !fait.has(c) && Number(d[c]) > 0).length;
  const mesures = cles.filter((c) => fait.has(c)).map((c) => Number(d[c])).filter((x) => x > 0);
  const restants = n - f - passes;
  const min = mesures.length && restants > 0 ? Math.max(1, Math.ceil((mesures.reduce((a, b) => a + b, 0) / mesures.length) * restants / 60000)) : null;
  return { f, n, passes, min };
}
