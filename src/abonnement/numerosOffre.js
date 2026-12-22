// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, soir) LES NUMÉROS DE VRM : TOUT VRM (20 €) SEUL — l'Extension (10 €) imprime à SON numéro ou au titre
// ════════════════════════════════════════════════════════════════════════════
//  Julien : « On peut imprimer les bordereaux pour les colis avec numéro d'étiquetage que la personne a mis, si on veut
//  avec le titre de l'annonce sur le colis, mais pas l'étiquetage de VRM. L'étiquetage de VRM se débloque à partir de
//  l'abonnement à 20 €, avec tout le reste : la comptabilité, les achats reliés, le montant du chiffre d'affaires à
//  déclarer, etc. »
//  · `numerosVrm` (api/_lib/plan-offres.js `LIMITES_OFFRES`, `droitsDuPlan`) : le pool de N°, le N° donné tout seul,
//    le N° de VRM tamponné. Faux pour Gratuit et Extension.
//  · Sans eux, VRM ne donne AUCUN N° tout seul (App.jsx `numerotationPermise`), sauf si le vendeur numérote lui-même
//    (Paramètres → Numéros, « je numérote moi-même » : le N° est celui qu'IL a écrit dans son annonce, pas un N° de VRM).
//  · Le tampon du bordereau (src/ecrans/Impression.js `poserBordereau`) : SON numéro (méthode « moi », ou le N° écrit dans
//    le titre de la vente) ; sans numéro à lui, le TITRE de l'annonce seul — jamais « N° ? », jamais un N° du pool.
//  · Plan `null` (pas su, paiements pas encore ouverts, abonné d'avant) : tout, comme avant (« pas su » ne bride pas l'app ;
//    les gestes, eux, sont décidés par le serveur). Pur : aucune lecture (scripts/audit-offres-finales.cjs l'EXÉCUTE).
// ════════════════════════════════════════════════════════════════════════════
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';

export const numerosVrmPermis = (plan) => plan == null || droitsDuPlan(plan).numerosVrm === true;

// VRM peut-il donner un N° tout seul ? `moi` : le vendeur numérote lui-même (son N° écrit devient celui de l'article).
export const attributionPermise = (plan, { moi = false } = {}) => numerosVrmPermis(plan) || moi === true;

// Ce que le tampon d'UN bordereau porte. `numero` : le N° que VRM a pour cet article ; `moi` : méthode « je numérote
// moi-même » ; `numeroEcrit` : le N° lu dans SON annonce (titre / description), '' si rien.
// Rend { numero, sansNumVrm } : `sansNumVrm` vrai ⇒ le cartouche n'écrit pas « N° ? » (le titre seul, s'il n'a pas de N°).
export function numeroDuTampon({ plan, numero = '', moi = false, numeroEcrit = '' } = {}) {
  const n = String(numero == null ? '' : numero).trim();
  if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };
  const sien = String(numeroEcrit == null ? '' : numeroEcrit).trim() || (moi === true ? n : '');
  return { numero: sien, sansNumVrm: true };
}
