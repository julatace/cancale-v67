// La règle d'offre du banc scripts/bancs/publier-refonte.cjs (21 déc.) : `window.__plan` (undefined ⇒ null = tout permis, comme
// une règle pas encore lue côté serveur ; 'gratuit' / 'extension' / 'pro') et les comptes Vinted hors offre (`window.__horsPlan`).
// La RÈGLE elle-même (api/_lib/plan-regle.js `plateformeDansOffre`) est la vraie : seul l'état courant est posé ici.
export const reglePlanCourante = () => ({ plan: window.__plan === undefined ? null : window.__plan });
export const venteHorsPlanUid = (uid) => (Array.isArray(window.__horsPlan) ? window.__horsPlan.includes(String(uid)) : false);
export const signatureDe = () => '';
export const signaturePlan = () => '';
export function demarrerPlan() {}
export function suivrePlan() { return () => {}; }
