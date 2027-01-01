// (29 déc. 2026, bordereaux pareils) SANS ABONNEMENT, LECTURE SEULE : la règle de l'app (src/abonnement/etatAbonnement.js,
// `etatAbonnement`), sortie ici pour être la MÊME dans l'extension (empaquetée par scripts/recopier-gardes-extension.cjs) :
// l'impression d'un bordereau s'arrête là où l'app arrête chaque clic (CLAUDE.md §3 « Sans abonnement »).
// `x` : la réponse brute du serveur (/api/compte?mode=abonnement). Pas de réponse ⇒ false : « pas su » ne ferme rien
// (l'app non plus : `etatAbonnement(undefined)` n'est pas en lecture seule). Le propriétaire n'est jamais en lecture seule.
export const lectureSeuleDe = (x) => !!x && typeof x === 'object' && !x.proprietaire && x.acces === false && x.lecture === true;

// (1er janv. 2027) L'IMPRESSION D'UN BORDEREAU s'arrête quand un abonnement est FINI (expiré, impayé, en pause, essai terminé) — jamais
// au plan Gratuit de quelqu'un qui n'a jamais eu d'abonnement : la base lui rend aussi `acces: false, lecture: true` (« rien de payé »),
// et pourtant ses bordereaux sont nets et imprimables (CLAUDE.md §3 « Offres » ; `ECRANS_DETAIL_GRATUIT`, src/abonnement/offresApp.js,
// la même distinction : plan gratuit SANS `finAncien`).
export const abonnementFiniDe = (x) => lectureSeuleDe(x) && !(x.plan === 'gratuit' && !x.finAncien);
