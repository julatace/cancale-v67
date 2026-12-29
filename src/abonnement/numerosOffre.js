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
//    ⚠️ (28 déc., lot tampon2) SAUF le tampon du bordereau : offre PAS LUE (`offreLuePourTampon` faux) ⇒ le titre seul, dit —
//    comme l'extension. Un N° de VRM écrit sur un carton par un « pas su » est un N° promis sans droit.
// ════════════════════════════════════════════════════════════════════════════
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';

export const numerosVrmPermis = (plan) => plan == null || droitsDuPlan(plan).numerosVrm === true;

// (28 déc., lot tampon2) L'OFFRE EST-ELLE LUE, pour le tampon ? La règle de l'extension (background.js `offreDeReponse`,
// `etiquetteContexte`) : un plan connu (la réponse du serveur, ou la dernière règle sûre gardée sur l'appareil), le
// propriétaire, ou « abonnement pas obligatoire » (libre) — rien d'autre. `reponse` : la dernière réponse du serveur
// (`abonnementPublie()`). Pas de réponse, réponse illisible ⇒ pas lue. Pur (audit-tampon-sites l'exécute).
export const offreLuePourTampon = (plan, reponse) => plan != null
  || (!!reponse && typeof reponse === 'object' && reponse.ok !== false && (reponse.proprietaire === true || reponse.obligatoire === false));

// VRM peut-il donner un N° tout seul ? `moi` : le vendeur numérote lui-même (son N° écrit devient celui de l'article).
export const attributionPermise = (plan, { moi = false } = {}) => numerosVrmPermis(plan) || moi === true;

// Ce que le tampon d'UN bordereau porte. `numero` : le N° que VRM a pour cet article ; `moi` : méthode « je numérote
// moi-même » ; `numeroEcrit` : le N° lu dans SON annonce (titre / description), '' si rien.
// Rend { numero, sansNumVrm } : `sansNumVrm` vrai ⇒ le cartouche n'écrit pas « N° ? » (le titre seul, s'il n'a pas de N°).
// (28 déc., lot tampon2) `offreLue` faux ⇒ L'OFFRE N'EST PAS LUE : le titre seul, aucun N° (ni de VRM, ni le sien), et c'est dit
// (`offrePasLue`) — la règle de l'extension (`texteEtiquette`, repli `offre-pas-lue`) : « pas su » ne vaut pas « oui ».
export function numeroDuTampon({ plan, numero = '', moi = false, numeroEcrit = '', offreLue = true } = {}) {
  const n = String(numero == null ? '' : numero).trim();
  if (offreLue === false && plan == null) return { numero: '', sansNumVrm: true, offrePasLue: true };
  if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };
  const sien = String(numeroEcrit == null ? '' : numeroEcrit).trim() || (moi === true ? n : '');
  return { numero: sien, sansNumVrm: true };
}

// ── (23 déc., lot essentiel-leger) LA DESCRIPTION LUE, PAR IDENTITÉ D'ANNONCE ────────────────────────────────────────
// Julien : à 9,99 €, le tampon lit aussi SA description. L'extension range la LECTURE de la description (`numEcrit`, jamais le
// texte) dans le dressing ; l'app la retient ici par l'identifiant d'annonce Vinted (`mapWardrobeItem`) ; le bordereau d'une
// vente la retrouve par SON item_id — jamais par le titre (CLAUDE.md §5).
const _lecturesParAnnonce = new Map();
const idAnnonce = (v) => { const s = String(v == null ? '' : v).trim(); return /^\d{1,15}$/.test(s) ? s : ''; };
export function noterLectureNumero(itemId, lecture) {
  const id = idAnnonce(itemId);
  if (!id || !lecture || typeof lecture !== 'object') return;
  _lecturesParAnnonce.set(id, lecture);
}
export const lectureNumeroDe = (itemId) => { const id = idAnnonce(itemId); return id ? (_lecturesParAnnonce.get(id) || null) : null; };
export const oublierLecturesNumero = () => _lecturesParAnnonce.clear();
