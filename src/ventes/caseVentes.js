// ── src/ventes/caseVentes.js — LA CASE DE VENTES (10 déc. 2026) ────────────────────────────────────────────────────────────
// Julien : « Pareil pour les ventes : ventes annulées, en cours, litige, retour. Du coup, retour va avec litige. »
// CINQ cases depuis le 27 déc. au soir (Julien : « pareil pour les ventes, je veux les litiges, les annulés ») : En cours (À expédier · En route) ·
// Terminées · Litiges · Retours · Annulées — les mêmes noms que l'extension.
// Léger exprès : la coque (src/App.jsx) le lit au démarrage pour ouvrir SON dernier choix (budget-vitesse) ; la règle qui range
// une vente dans sa case vit dans src/ventes/quatreCases.js (chargée avec l'écran).
export const CASES_VENTES = Object.freeze(['cours', 'terminees', 'litiges', 'retours', 'annulees']);
export const CASE_VENTES_DEFAUT = 'cours';
const CLE = 'vrm_ventes_case';

// L'onglet de l'écran (`ongletColis`, src/App.jsx) ↔ la case : « En cours » porte deux listes (À envoyer, En route) ; « Toutes »
// n'est pas une case (c'est la somme des quatre).
const LISTES = ['terminees', 'litiges', 'retours', 'annulees'];   // (27 déc. soir) + Litiges, à part des retours
export const caseDOnglet = (o) => (LISTES.includes(o) ? o : o === 'toutes' ? '' : 'cours');
export const ongletDeCase = (c) => (LISTES.includes(c) ? c : 'envoyer');
// Les onglets dont la liste est celle de « Toutes » (src/ecrans/VentesToutes.jsx), réduite à SA case.
export const estListeVentes = (o) => o === 'toutes' || LISTES.includes(o);
export const caseDeListe = (o) => (LISTES.includes(o) ? o : '');

// SON dernier choix (une commodité de CE navigateur : jamais une donnée) ; rien de lisible ⇒ « En cours ».
export function lireCaseVentes() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE) : null; return CASES_VENTES.includes(v) ? v : CASE_VENTES_DEFAUT; } catch (_) { return CASE_VENTES_DEFAUT; }
}
export function ecrireCaseVentes(v) {
  try { if (CASES_VENTES.includes(v) && typeof localStorage !== 'undefined') localStorage.setItem(CLE, v); } catch (_) { /* rien : le choix vaut pour cette visite */ }
}
// L'onglet d'ouverture de Ventes : null (« En cours », l'écran choisit À envoyer) ou la liste de SON dernier choix.
export function ongletVentesDepart() { const c = lireCaseVentes(); return c === CASE_VENTES_DEFAUT ? null : c; }
