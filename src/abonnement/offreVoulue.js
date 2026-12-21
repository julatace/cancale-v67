// (21 déc., premier lancement) L'offre qu'il vient de choisir dans « Bien démarrer », passée à l'écran Abonnement qui
// s'ouvre juste après (le paiement, les CGV et la renonciation au droit de rétractation se font LÀ, jamais dans le
// parcours). Une variable de module, prise une seule fois : rien n'est rangé, rien ne survit à un rechargement.
const OFFRES_PAYANTES = ['extension', 'pro'];
let voulue = null;
export function poserOffreVoulue(plan) { voulue = OFFRES_PAYANTES.includes(plan) ? plan : null; }
export function prendreOffreVoulue() { const v = voulue; voulue = null; return v; }
