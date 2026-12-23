// ═══════════════════════════════════════════════════════════════════════════
// « À DISTANCE » DANS L'OFFRE ? (23 déc. 2026, décision de Julien par le coordinateur : « À distance est inclus à 9,99 €,
// pas au Gratuit »)
// ═══════════════════════════════════════════════════════════════════════════
// La MÊME liste que le serveur (api/_lib/gratuits-legers.js `FAMILLES_PLAN`, famille 'commande') : une offre qui passe par
// les lignes de geste (Gratuit, 9,99 €) n'a « À distance » que si la famille y est ; les offres complètes écrivent elles-mêmes.
// Trois états : 'oui' · 'non' (avec la raison : 'offre' ou 'fin') · 'pas-su' — « pas su » ne bride jamais (aucune carte d'offre
// à un abonné sur un doute ; le serveur tranche de toute façon : 403 « offre »).
// ═══════════════════════════════════════════════════════════════════════════
import { planValide } from '../../api/_lib/plan-regle.js';
import { FAMILLES_PLAN } from '../../api/_lib/gratuits-legers.js';
import { etatAbonnement } from './etatAbonnement.js';

export const FAMILLE_DISTANCE = 'commande';
export const distanceDansPlan = (plan) => (planValide(plan) ? (FAMILLES_PLAN[plan] ? FAMILLES_PLAN[plan].includes(FAMILLE_DISTANCE) : true) : null);
export function distanceDansOffreApp(x) {
  if (x === undefined) return { etat: 'pas-su', raison: 'chargement' };
  if (!x || typeof x !== 'object') return { etat: 'pas-su', raison: 'pas-lu' };
  const e = etatAbonnement(x);
  if (e.etat === 'proprietaire') return { etat: 'oui', raison: null };
  if (e.lectureSeule) return { etat: 'non', raison: 'fin' };
  const plan = typeof x.plan === 'string' ? x.plan : '';
  const d = distanceDansPlan(plan);
  if (d === null) return { etat: 'pas-su', raison: 'pas-lu' };
  return d ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
}
