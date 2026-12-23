// ═══════════════════════════════════════════════════════════════════════════
// LA PORTE DE L'IA DANS L'APP (22 déc.) — Julien : « l'offre à 10 € n'a AUCUNE IA, ni en ligne ni celle de Chrome ;
// l'IA est réservée à partir de 20 € ». La règle est `iaPermise` (api/_lib/plan-regle.js, la même que le serveur et
// l'extension) ; ici, seulement le plan COURANT de l'app (src/abonnement/planVentes.js, tiré de la réponse du serveur).
// `src/iaNavigateur.js` (`apiModele`) la lit : sans elle, aucune session d'IA ne s'ouvre et chaque écran retombe sur ses
// règles (catalogue, champs), comme sur un navigateur sans IA. « Pas su » (plan pas encore lu) ⇒ FERMÉE (23 déc.) : l'écran attend, jamais une IA ouverte par défaut.
// ═══════════════════════════════════════════════════════════════════════════
import { iaPermise, planIaDe } from '../../api/_lib/plan-regle.js';
import { reglePlanCourante } from './planVentes.js';
import { abonnementPublie } from './etatAbonnement.js';
import { poserPorteIA } from '../iaNavigateur.js';

export function iaOuverte() {
  try {
    const r = reglePlanCourante();
    if (iaPermise(r && r.plan)) return true;
    // (23 déc., intégration IA) L'abonné d'avant, laissé SANS plan par le serveur pour n'être jamais bridé (`planRaison`
    // « cgv-anterieures ») : la même règle, par `planIaDe` (plan-regle.js) — jamais un champ écrit par le navigateur.
    const x = abonnementPublie();
    return !!x && typeof x === 'object' && x.ok !== false && x.plan == null && x.proprietaire !== true && iaPermise(planIaDe(x));
  } catch (_) { return false; }
}
// (23 déc.) La porte posée dans src/iaNavigateur.js dès le chargement (importé par l'entrée de l'app).
poserPorteIA(iaOuverte);
