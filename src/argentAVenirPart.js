// ════════════════════════════════════════════════════════════════════════════
//  LA PART D'« ARGENT À VENIR » POUR UN PÉRIMÈTRE (sortie telle quelle de src/argentAVenir.js le 31 déc., stats-simples, qui la réexporte).
//  Module PUR, sans la langue : src/coupDoeil.js et la copie du panneau (vrm-gestion-regles.js) l'emportent sans les dictionnaires.
// ════════════════════════════════════════════════════════════════════════════
// La valeur pour un périmètre (la carte des chiffres : un site, un compte Vinted).
// → { valeur | null, partiel, manque, n, raison }. « Au moins 0 » ne se dit
// jamais (§5) : un partiel sans rien de lu ⇒ « — ».
export function aVenirPour(A, { plateforme = null, login = '' } = {}) {
  if (!A) return { valeur: null, partiel: false, manque: [], n: 0, raison: 'pasSu' };
  if (A.enCours) return { valeur: null, partiel: false, manque: [], n: 0, raison: 'encours' };
  const AUTRES = ['Leboncoin', 'eBay', 'Vestiaire'];
  const dans = (x) => (!plateforme || x.plateforme === plateforme) && (!login || (x.plateforme === 'Vinted' && String(x.compte || '') === login));
  // (29 déc., revue argent-resume n° 5) Une commande eBay aux frais pas encore lus (`estime`) n'entre pas dans le total : son montant
  // compte encore les frais eBay (§5 « frais inconnus ⇒ écartée et dite ») — elle est nommée (eBay), le total dit « au moins ».
  const lignesP = A.lignes.filter(dans);
  const lignes = lignesP.filter((l) => !l.estime);
  const estimes = lignesP.filter((l) => l.estime);
  const manque = A.manque.filter((m) => {
    if (login) return m === login || m === 'Vinted';
    if (!plateforme) return true;
    if (plateforme === 'Vinted') return !AUTRES.includes(m);
    return m === plateforme;
  });
  const nc = A.nonComptees.filter(dans);
  const tous = [...new Set([...manque, ...nc.map((x) => x.plateforme), ...estimes.map((x) => x.plateforme)])];
  const valeur = Math.round(lignes.reduce((t, l) => t + Math.round(l.eur * 100), 0)) / 100;
  const partiel = tous.length > 0;
  if (partiel && !(valeur > 0)) return { valeur: null, partiel: true, manque: tous, n: lignes.length, raison: 'partiel' };
  return { valeur, partiel, manque: tous, n: lignes.length, raison: '' };
}

