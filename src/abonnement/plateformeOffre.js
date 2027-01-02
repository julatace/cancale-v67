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
// ⚠️⚠️ (24 déc., Julien : « pour les personnes qui n'ont que Vinted, il y aura que Vinted en bas ; tu mettras eBay pour ceux qui ont
// eBay ») LES SITES DE SON OFFRE, LUS : la barre du bas ne porte qu'eux (src/navigation/espaces.js `sitesBarreOffre`).
// Rend null quand l'offre ne borne rien ou n'est pas sue (réponse pas lue, illisible, propriétaire, plan null) — la barre garde
// alors la règle d'avant (les sites prouvés) ; sinon la liste, dans l'ordre des espaces, des sites que l'offre contient
// (`plateformeDansOffre`, la règle du serveur ; plateforme de 9,99 / 19,99 € lue sur l'abonnement, absente ⇒ Vinted).
export const SITES_OFFRE_ORDRE = Object.freeze(['vinted', 'ebay', 'leboncoin', 'vestiaire']);
export function sitesDeLOffreIci(abo = undefined) {
  const a = abo === undefined ? (() => { try { return abonnementPublie(); } catch (_) { return null; } })() : abo;
  if (!a || typeof a !== 'object' || a.ok === false || a.proprietaire === true) return null;
  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;
  if (plan == null) return null;
  const ps = a.plateformeSolo;
  const pf = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : null);
  return SITES_OFFRE_ORDRE.filter((s) => plateformeDansOffre({ plan, plateforme: pf }, s) === true);
}

// (2 janv. 2027, v25) CE QU'ON DIT D'UN SITE HORS DE SON OFFRE. « Inclus dans Elite » était faux pour une offre à UN site (Starter, Pro :
// Vinted OU eBay, `PLATEFORMES_EXTENSION_CHOIX`) : eBay y est, au choix. Une seule règle, quatre réponses (la phrase : `phraseSiteHors`) :
//   null        le site est dans l'offre, ou l'offre n'est pas sue : rien à dire, rien de promis ;
//   'choix'     une offre à un site, aucun site rangé par le serveur : « Un site au choix : Vinted ou eBay » ;
//   'ensemble'  son site est l'autre : « Vinted et eBay ensemble : Elite » (`avec` : le sien) ;
//   'des'       le Gratuit : la première offre vendue qui le contient (Starter, son site au choix) ;
//   'inclus'    le reste (Leboncoin, Vestiaire) : l'offre qui l'ouvre, comme avant. Ni droit ni prix ne change ici.
import { PLANS_UNE_PLATEFORME, PLATEFORMES_EXTENSION } from '../../api/_lib/plan-regle.js';
export function motSiteHors(site, abo = undefined) {
  const a = abo === undefined ? (() => { try { return abonnementPublie(); } catch (_) { return null; } })() : abo;
  if (!siteFermeIci(site, a)) return null;
  if (!PLATEFORMES_EXTENSION.includes(site)) return { cle: 'inclus' };
  if (a.plan === 'gratuit') return { cle: 'des', offre: 'extension' };
  if (!PLANS_UNE_PLATEFORME.includes(a.plan) && a.plan !== 'solo') return { cle: 'inclus' };
  const ps = a.plateformeSolo, sien = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : '');
  return sien && sien !== site ? { cle: 'ensemble', avec: sien } : { cle: 'choix' };
}
