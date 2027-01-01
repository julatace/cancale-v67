// (29 déc., coutures — banc coutures-vinted-ventes) LE NOMBRE DE LITIGES EN COURS DE CHAQUE SITE, publié par l'écran qui les calcule
// (src/ecrans/Comptabilite.jsx, à côté de la ligne « litiges-en-cours » d'à trancher, par `nombreLitigesSite` de src/litigesEcran.js)
// et lu par la coque : dans l'espace d'un site, l'entrée « Litiges et retours en cours » de Ventes dit le nombre de CE site (jamais
// celui de tous les sites). Un module minuscule, sans dépendance : la coque ne charge pas la règle des litiges pour le lire.
// `n` : { vinted, ebay } (nombre, ou null = pas su) ; null tant que rien n'est calculé.
export const LITIGES_PAR_SITE = { n: null };
export const litigesDeCeSite = (site) => {
  const n = LITIGES_PAR_SITE.n && site ? LITIGES_PAR_SITE.n[site] : null;
  return Number.isInteger(n) ? n : null;
};
