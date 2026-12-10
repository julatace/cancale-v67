// ── src/achats/caseAchats.js — LA CASE D'ACHATS (10 déc. 2026, trois états) ─────────────────────────────────────────────
// Les trois cases et SON dernier choix, à part de src/achats/troisEtats.js : la coque (src/App.jsx) et la peinture d'avant React
// (src/OuvertureInstantanee.jsx) les lisent au démarrage — rien de plus n'y est chargé (budget-vitesse).
// (10 déc. après-midi — Julien : « des achats annulés, en attente, en retour, des litiges aussi ; des onglets pour chaque cas ;
// retour va avec litige ») QUATRE cases : « retours » (Retours et litiges) sort des annulés.
import { caseDOnglet, lireCaseVentes } from '../ventes/caseVentes.js';
export const CASES_ACHATS = Object.freeze(['cours', 'finalises', 'annules', 'retours']);
export const CASE_DEFAUT = 'cours';
const CLE_CASE = 'vrm_achats_case';

// SON dernier choix (une commodité de CE navigateur : jamais une donnée) ; rien de lisible ⇒ « En cours ».
export function lireCaseAchats() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE_CASE) : null; return CASES_ACHATS.includes(v) ? v : CASE_DEFAUT; } catch (_) { return CASE_DEFAUT; }
}
export function ecrireCaseAchats(v) {
  try { if (CASES_ACHATS.includes(v) && typeof localStorage !== 'undefined') localStorage.setItem(CLE_CASE, v); } catch (_) { /* rien : le choix vaut pour cette visite */ }
}

// (10 déc.) Une COPIE d'Achats (src/copieEcran.js) prise sur une AUTRE case que SON dernier choix (choisi, puis page quittée
// avant la reprise de la copie) : jamais peinte — la case sauterait de la copie à l'écran vrai. Lue sur l'attribut que la
// section porte (`data-av3-page`) ; une copie sans lui (autre écran) n'est jamais refusée pour ça.
export function copieDAutreCase(copie, ecran) {
  // (10 déc. après-midi) Ventes aussi : la case de la copie (`data-vn-onglet`) contre SON dernier choix (src/ventes/caseVentes.js).
  if (ecran === 'ventes' && copie) { const v = /data-vn-onglet="(\w+)"/.exec(String(copie.html || '')); return !!v && caseDOnglet(v[1]) !== lireCaseVentes(); }
  if (ecran !== 'achats' || !copie) return false;
  const m = /data-av3-page="(\w+)"/.exec(String(copie.html || ''));
  return !!m && m[1] !== lireCaseAchats();
}
