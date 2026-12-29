// ══════════════════════════════════════════════════════════════════════════════
// UNE NOUVELLE VERSION DE VRM — LA RÈGLE (11 nov., lot app-installable)
// ══════════════════════════════════════════════════════════════════════════════
// Avant : dès qu'un déploiement était vu, la page se RECHARGEAIT toute seule, au
// milieu d'une saisie s'il le fallait. Et le service worker rechargeait aussi à
// chaque changement de sa propre version.
// Maintenant (src/main.jsx, `autoUpdate`) :
//   · rien n'est encore montré (écran de démarrage) et aucun champ n'est en
//     cours ⇒ on recharge : rien n'est perdu ;
//   · l'app revient au premier plan (5 déc. : quelle que soit la durée), sans champ en
//     cours ni feuille ouverte ⇒ on recharge (iOS l'a souvent déjà fermée : c'est une ouverture) ;
//   · sinon ⇒ « Mettre à jour » discret (src/MiseAJour.jsx), une fois par
//     version : fermé, il ne revient pas pour CETTE version.
// Jamais bloqué sur une vieille version : le service worker range la nouvelle
// coquille derrière (public/sw.js, `relireCoquille`), l'ouverture suivante l'a.
// Pur : aucune lecture du navigateur ici (audit-app-installable l'exécute).

export const CLE_MAJ_REFUSEE = 'vrm_maj_refusee';
export const CACHEE_LONGTEMPS_MS = 10 * 60 * 1000;

// 'rien' · 'recharger' · 'proposer'
// (5 déc., audit-site-3 — iPhone de Julien resté sur une version de la veille, l'app d'écran d'accueil gardée en mémoire par iOS :
// « une nouvelle version doit être prise au plus tard au retour au premier plan, sans geste de sa part ») L'app qui REVIENT au premier
// plan (`cacheeDepuisMs` connu, quelle que soit la durée) recharge sur la nouvelle version — sauf une saisie en cours ou une feuille
// ouverte (`feuilleOuverte`) : alors « Mettre à jour » discret, et le prochain retour réessaie. Avant : seulement après 10 min cachée.
export function decisionMaj({ actuelle, serveur, demarrageVisible = false, saisieEnCours = false, cacheeDepuisMs = null, refusee = null, feuilleOuverte = false } = {}) {
  if (!serveur || !actuelle || serveur === actuelle) return 'rien';
  if (!saisieEnCours && demarrageVisible) return 'recharger';
  if (!saisieEnCours && !feuilleOuverte && typeof cacheeDepuisMs === 'number' && cacheeDepuisMs >= 0) return 'recharger';
  if (refusee && refusee === serveur) return 'rien';
  return 'proposer';
}

// (28 déc., vitesse-ouverture) LA NOUVELLE VERSION RANGÉE AVANT D'ÊTRE OUVERTE. Vue sans recharger (« Mettre à jour » proposé, ou
// refusé pour cette version), la page demande au service worker de ranger ses fichiers d'ouverture (public/sw.js,
// `VRM_PRECHAUFFER_VERSION`) : le rechargement suivant (retour au premier plan, « Mettre à jour ») les trouve sur l'appareil.
// Jamais quand la page recharge tout de suite (`recharger`) : la navigation les télécharge elle-même, une fois.
export function doitPrechauffer({ actuelle, serveur, decision } = {}) {
  return !!(serveur && actuelle && serveur !== actuelle && decision !== 'recharger');
}
// Un champ en cours de saisie : un texte touché, jamais une case à cocher.
export function estSaisie(el) {
  if (!el || typeof el !== 'object') return false;
  if (el.isContentEditable) return true;
  const t = String(el.tagName || '').toUpperCase();
  if (t === 'TEXTAREA' || t === 'SELECT') return true;
  if (t !== 'INPUT') return false;
  const ty = String(el.type || 'text').toLowerCase();
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'hidden', 'image'].includes(ty);
}
