// Les refus d'eBay que SEULE une reconnexion du compte répare (droit jamais donné, jeton fini) : « Réessayer » n'y peut rien.
export const GESTE_RECONNECTER = new Set(['scope', 'compte', 'compte-deconnecte', 'compte-inconnu', 'reconnecter', 'not-connected']);
