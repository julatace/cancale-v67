// ═══════════════════════════════════════════════════════════════════════════
// « RÉSILIER » EN TROIS TOUCHERS (22 déc., audit légal — art. L215-1-1 du code de la consommation)
// ═══════════════════════════════════════════════════════════════════════════
// Depuis n'importe quel écran : Menu (téléphone) ou carte du compte (ordinateur) ⇒ « Résilier mon abonnement » ⇒ la
// confirmation (celle de Paramètres → Compte et abonnement → Abonnement, la même phrase, le même appel). Trois touchers, banc six-pieges R1.
// L'entrée ne se montre qu'à un abonnement VIVANT et non résilié (actif ou essai) : jamais à un compte gratuit.
// La demande passe par une marque datée (une minute) : Paramètres → Compte et abonnement → Abonnement la prend UNE fois, au montage, et ouvre
// la confirmation ; « Garder mon abonnement » ne change rien.
import { etatAbonnement } from './etatAbonnement.js';

const DUREE_DEMANDE_MS = 60 * 1000;
let _demande = 0;

export function resiliationDirecteVisible(abo) {
  const et = etatAbonnement(abo);
  return et.etat === 'actif' || et.etat === 'essai';
}
// (29 déc., revue compte) + un signal : Paramètres → Abonnement DÉJÀ ouvert ne se remonte pas, il prend la demande à ce signal.
export const EVT_RESILIER_DEMANDE = 'vrm:resilier-demande';
export function demanderResiliation(maintenant = Date.now()) {
  _demande = maintenant;
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVT_RESILIER_DEMANDE)); } catch (_) {}
}
export function prendreDemandeResiliation(maintenant = Date.now()) {
  const ok = _demande > 0 && maintenant - _demande >= 0 && maintenant - _demande < DUREE_DEMANDE_MS;
  _demande = 0;
  return ok;
}
