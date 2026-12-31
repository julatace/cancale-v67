// L'abonnement du MODE EXEMPLE (1er janv. 2027) : la réponse de `/api/compte?mode=abonnement` pour une vendeuse inventée à l'offre
// complète, répondue sur place (src/modeExemple.js). Les droits et les sites ouverts viennent des règles du serveur, jamais recopiés.
import { droitsDuPlan, PLAN_ILLIMITE } from '../api/_lib/plan-regle.js';
import { plateformesOuvertes, plateformeOuverte } from '../api/_lib/plateformes-ouvertes.js';
export function abonnementExemple(now = Date.now()) {
  const pour = { proprietaire: false };
  return {
    ok: true, exemple: true, proprietaire: false, configure: true, actif: true, acces: true, lecture: true, lectureSeule: false,
    statut: 'active', plan: PLAN_ILLIMITE, annuleFinPeriode: false, peutGerer: false, finPeriode: new Date(now + 20 * 86400000).toISOString(),
    droits: droitsDuPlan(PLAN_ILLIMITE), quotas: null, comptesVinted: null, ouvertes: plateformesOuvertes(pour),
    plateformes: Object.fromEntries(['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => [s, plateformeOuverte(pour, s)])),
  };
}
