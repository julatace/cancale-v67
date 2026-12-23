// (21 déc. 2026, nuit) Leboncoin, Vestiaire, eBay : Tout VRM seul — CÔTÉ ÉCRAN. La règle est `plateformeDansOffre` (api/_lib/
// plan-regle.js) ; le serveur, la route eBay et l'extension refusent le geste d'eux-mêmes. Ici, seulement : faut-il montrer le
// site FERMÉ (rangée au cadenas, `RangeeVerrou` raison « sites ») ? Oui quand l'offre LUE l'exclut ; « pas su » ne ferme rien
// à l'écran (le geste, lui, est refusé ailleurs et le dit), le propriétaire de l'installation jamais.
import { plateformeDansOffre } from '../../api/_lib/plan-regle.js';
import { abonnementPublie } from './etatAbonnement.js';

export function siteFermeIci(site, abo = undefined) {
  const a = abo === undefined ? (() => { try { return abonnementPublie(); } catch (_) { return null; } })() : abo;
  if (!a || typeof a !== 'object' || a.ok === false || a.proprietaire === true) return false;
  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;
  if (plan == null) return false;
  // (22 déc., grille 10 / 20 / 25 €) 10 € et 20 € : SA plateforme, lue dans la réponse du serveur (`plateformeSolo`) ;
  // absente ⇒ Vinted (la règle du serveur sans choix).
  const ps = a.plateformeSolo;
  const pf = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : null);
  return plateformeDansOffre({ plan, plateforme: pf }, site) === false;
}
// Une fonction de Tout VRM (Kops, CRM, numéros VRM, compta) : même règle d'écran, par le droit du plan LU.
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';
export function fonctionFermeeIci(cle, abo = undefined) {
  const a = abo === undefined ? (() => { try { return abonnementPublie(); } catch (_) { return null; } })() : abo;
  if (!a || typeof a !== 'object' || a.ok === false || a.proprietaire === true) return false;
  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;
  if (plan == null) return false;
  const d = droitsDuPlan(plan) || {};
  return d[cle] === false;
}
// (22 déc. soir) « Mettre les articles d'un compte Vinted sur eBay » : l'offre avec Vinted ET eBay (`deuxPlateformesDansOffre`).
// Même règle d'écran : fermé quand l'offre LUE ne les a pas toutes les deux ; « pas su » et le propriétaire, jamais.
import { deuxPlateformesDansOffre } from '../../api/_lib/plan-regle.js';
export function sourcesFermeesIci(abo = undefined) {
  const a = abo === undefined ? (() => { try { return abonnementPublie(); } catch (_) { return null; } })() : abo;
  if (!a || typeof a !== 'object' || a.ok === false || a.proprietaire === true) return false;
  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;
  if (plan == null) return false;
  return deuxPlateformesDansOffre(plan, 'vinted', 'ebay') === false;
}
