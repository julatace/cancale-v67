// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « TU PUBLIES BEAUCOUP : PASSE SUR CHROME » (22 déc., annonce-complete — Julien, pour TOUS les clients : « on voit qu'il publie
// pas mal d'annonces. On lui dit, bah attends, si tu veux, tu peux aller sur Chrome, sur ton ordinateur, comme ça tu auras accès à
// l'intelligence artificielle de VRM »). Règle PURE (aucun rendu, aucune lecture) : scripts/audit-suggestion-chrome.cjs l'EXÉCUTE.
//   · Montrée seulement SANS l'IA ici (téléphone, navigateur sans l'API — on DÉTECTE l'API, jamais le nom du navigateur) ;
//   · à quelqu'un qui publie BEAUCOUP : au moins SEUIL_ANNONCES articles créés sur les FENETRE_JOURS derniers jours ;
//   · « pratique, pas chiant » (§2.10) : au plus MAX_VUES fois en tout, au plus tôt REVENIR_JOURS après la précédente ; la croix la
//     ferme pour toujours ; jamais à quelqu'un qui a déjà utilisé l'IA (sur un autre appareil : `iaVue`, ou une fiche `parIA`).
//   · La mémoire : la clé synchronisée `vrm_suggestion_chrome` (SON compte, tous ses appareils) — { vues: [iso], croix: iso?, iaVue: iso? }.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const CLE_SUGGESTION_CHROME = 'vrm_suggestion_chrome';
export const SEUIL_ANNONCES = 5;
export const FENETRE_JOURS = 7;
export const REVENIR_JOURS = 30;
export const MAX_VUES = 2;
export const LIEN_ORDINATEUR = 'https://vrm.center';
const JOUR = 86400000;
const iso = (x) => (typeof x === 'string' && Number.isFinite(Date.parse(x)) ? x : null);

export function lireMemo(brut) {
  const o = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {};
  return { vues: (Array.isArray(o.vues) ? o.vues : []).map(iso).filter(Boolean).slice(-10), croix: iso(o.croix), iaVue: iso(o.iaVue) };
}
// Les articles créés sur les `jours` derniers jours (date de création lisible seulement).
export function creesRecemment(fiches, maintenant = Date.now(), jours = FENETRE_JOURS) {
  const l = Array.isArray(fiches) ? fiches : Object.values(fiches || {});
  return l.filter((f) => { const t = Date.parse((f && (f.creeAt || f.cree)) || ''); return Number.isFinite(t) && t <= maintenant + 60000 && maintenant - t <= jours * JOUR; }).length;
}
// { montrer, raison } — raison : 'ia-ici' · 'croix' · 'ia-ailleurs' · 'max' · 'attente' · 'peu' · 'ok'.
export function suggestionChrome({ fiches = [], memo = null, iaIci = false, maintenant = Date.now() } = {}) {
  const m = lireMemo(memo);
  if (iaIci) return { montrer: false, raison: 'ia-ici' };
  if (m.croix) return { montrer: false, raison: 'croix' };
  const l = Array.isArray(fiches) ? fiches : Object.values(fiches || {});
  if (m.iaVue || l.some((f) => f && f.parIA === true)) return { montrer: false, raison: 'ia-ailleurs' };
  if (m.vues.length >= MAX_VUES) return { montrer: false, raison: 'max' };
  const der = m.vues.length ? Math.max(...m.vues.map((x) => Date.parse(x))) : null;
  if (der != null && maintenant - der < REVENIR_JOURS * JOUR) return { montrer: false, raison: 'attente' };
  if (creesRecemment(l, maintenant) < SEUIL_ANNONCES) return { montrer: false, raison: 'peu' };
  return { montrer: true, raison: 'ok' };
}
// Les écritures : chacune rend la NOUVELLE valeur (jamais une mutation).
export const noterVue = (memo, at = new Date().toISOString()) => { const m = lireMemo(memo); return { ...m, vues: [...m.vues, at] }; };
export const fermerPourToujours = (memo, at = new Date().toISOString()) => ({ ...lireMemo(memo), croix: at });
export const noterIA = (memo, at = new Date().toISOString()) => { const m = lireMemo(memo); return m.iaVue ? m : { ...m, iaVue: at }; };
