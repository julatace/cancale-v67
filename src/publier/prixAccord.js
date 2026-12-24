// ════════════════════════════════════════════════════════════════════════
//  « TU ES D'ACCORD AVEC CE PRIX ? » (23 déc. 2026, lot article-pilote — décisions de Julien)
//   · « l'IA demandera : Est-ce que tu es bien d'accord avec ces prix-là ? Et donc tu dis oui ou non » : le prix proposé n'est
//     JAMAIS posé seul tant que « Valider le prix » est allumé (le défaut) — rien ne part sans SON « Oui » sur CE prix.
//   · « au bout de 10-15 publications, demander au vendeur que VRM enlève cette question » : après SEUIL_ACCORDS prix acceptés
//     D'AFFILÉE sans changement, VRM propose UNE fois « Ne plus te demander ? ». Oui ⇒ `validerPrix` éteint (réversible dans
//     Réglages) ; « Continuer à demander » ⇒ le compteur repart de zéro (pas de nouvelle proposition avant 12 nouveaux accords).
//   · Éteint, le prix proposé est posé seul SEULEMENT s'il est SÛR (SES ventes ou SA marge, pas « à vérifier ») et jamais sous
//     SON plancher (SON prix minimum, sinon SA règle générale — jamais l'achat) ; dessous, la question revient. Chaque prix posé seul est noté (journal, fiche).
//  ⚠️ (24 déc., ia-prix-propose) La QUESTION a changé de place et de forme : plus à l'étape du prix, mais la feuille « Prix : 68 € —
//     Publier à ce prix ? » JUSTE AVANT de publier (src/publier/prixIA.js `confirmationPrix`, src/enAttente/QuestionPrix.jsx
//     `ConfirmerPrix`) ; l'IA y CHOISIT le prix (décision de Julien du 24 déc., qui remplace « l'IA ne choisit jamais le prix »).
//     Une estimation de l'IA n'est JAMAIS posée seule (`prixPoseSeulPermis` la refuse) : son « Publier » est toujours demandé.
//  Pur : aucune lecture, aucune écriture (la ligne est `vrm_publier_reglages`, src/publier/reglagesPublier.js).
//  Exécuté par scripts/audit-prix-accord.cjs.
// ════════════════════════════════════════════════════════════════════════
import { SOURCES_AUTONOMES } from './prixDepart.js';

export const SEUIL_ACCORDS = 12;

const n = (x) => { const v = Number(String(x == null ? '' : x).replace(',', '.')); return Number.isFinite(v) && String(x == null ? '' : x).trim() !== '' ? v : null; };
const memePrix = (a, b) => { const x = n(a), y = n(b); return x != null && y != null && Math.abs(x - y) < 0.005; };

// SA réponse à la question du prix : `propose` (le prix que VRM a proposé), `final` (le prix qu'il valide). Rend le nouveau
// compteur : le même prix ⇒ +1 ; un prix changé ⇒ 0.
export function noterAccordPrix(accords, { propose = null, final = null } = {}) {
  const a = Number.isInteger(accords) && accords >= 0 ? accords : 0;
  return memePrix(propose, final) ? Math.min(a + 1, 1000) : 0;
}

// Proposer « Ne plus te demander ? » : seulement si la question est encore posée et que le compteur atteint le seuil.
export function proposerNePlusDemander({ validerPrix = true, accords = 0 } = {}) {
  return validerPrix !== false && Number.isInteger(accords) && accords >= SEUIL_ACCORDS;
}

// Le prix proposé peut-il être posé SANS lui ? `prix` : la sortie de prixDepart ({ prix, source, aVerifier, plancher }).
// (23 déc., décision de Julien relayée par le lot sans-achat-10) Le plancher n'est JAMAIS l'achat + 10 % : c'est SON prix minimum,
// sinon SA règle générale (un % du prix AFFICHÉ, src/gardePrix.js : le prix proposé lui-même la tient toujours) — passé par
// `plancher` (SON prix minimum de cet article). Sous ce plancher ⇒ la question revient. Aucun prix minimum : seul le critère « sûr »
// décide (ses ventes ou sa marge), jamais l'achat + 10 %.
export function prixPoseSeulPermis({ validerPrix = true, prix = null, plancher = null } = {}) {
  if (validerPrix !== false) return false;
  if (!prix || n(prix.prix) == null || !SOURCES_AUTONOMES.includes(prix.source) || prix.aVerifier === true) return false;
  const pl = n(plancher);
  if (pl != null && n(prix.prix) < pl) return false;
  return true;
}

// SON « Oui » vaut pour CE prix seulement : un prix changé après le oui redemande.
export function ouiVautPour(oui, prixActuel) { return oui != null && memePrix(oui, prixActuel); }
