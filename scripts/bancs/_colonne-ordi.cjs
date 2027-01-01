// ════════════════════════════════════════════════════════════════════════════
//  LA COLONNE DE L'ORDINATEUR — la règle des bancs (26 déc., maquette VALIDÉE par Julien :
//  « Vas-y applique tout c'est parfait », docs/design/maquette-2026-12-26 ; App.jsx `groupesRefonte`).
//  Général · un groupe par site (ses onglets, dépliable) · Outils · le reste. Remplace, à l'ordinateur
//  seul, « les sites en tête, en n1-<site> » (23 déc.) ; le téléphone garde sa barre à deux niveaux.
//   · Général = Ma journée · Stock · Argent · E-mails (« laisser email et stock ; tu enlèves messages
//     et favoris, c'est déjà dans chaque plateforme », 26 déc.) ;
//   · (31 déc., Julien) eBay n'a plus d'onglet « Retours et litiges » : ils sont dans Commandes, comme Ventes · Vinted ;
//   · chaque site porte SES onglets (CLAUDE.md §3 « Onglets de site », écrits ici, jamais relus du code) ;
//   · Leboncoin et Vestiaire hors de la colonne (« tu peux enlever […] Le Bon Coin et Vestiaire
//     Collectif. Sur l'ordi pour l'instant », 26 déc.) : leur chemin est le menu du compte.
//  `groupes` = [{ titre: bool, ids: [data-n-entree] }] ; rend { ok, pourquoi }.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const GENERAL = ['journee', 'garage', 'compta', 'emails'];
const ONGLETS = {
  vinted: ['annonces', 'ventes', 'achats', 'messages', 'favoris'],
  ebay: ['annonces', 'commandes', 'messages', 'offres', 'performances'].map((x) => 'esp-ebay-' + x),
};
const INTERDIT = /^(plat_|vinted$|leboncoin$|ebay$|vestiaire$|lbc$|vc$|n1-|espace-|espace_|esp-(leboncoin|vestiaire)-)/;
function jugerColonneOrdi(groupes, sites) {
  const g = Array.isArray(groupes) ? groupes : [], ids = (x) => (x && Array.isArray(x.ids) ? x.ids : []);
  const non = (pourquoi) => ({ ok: false, pourquoi });
  if (ids(g[0]).join('|') !== GENERAL.join('|')) return non('Général : ' + ids(g[0]).join('|'));
  for (let i = 0; i < sites.length; i++) if (ids(g[i + 1]).join('|') !== ONGLETS[sites[i]].join('|')) return non(`groupe ${sites[i]} : ` + ids(g[i + 1]).join('|'));
  const reste = g.slice(1 + sites.length), toutes = g.flatMap(ids);
  if (!reste.length) return non('aucun groupe d’outils');
  if (!g.every((x) => x.titre && ids(x).length)) return non('un groupe sans titre ou vide');
  const melange = reste.flatMap(ids).filter((x) => /^esp-/.test(x) || ['annonces', 'ventes', 'achats', 'messages', 'favoris', 'favoris-ext'].includes(x));
  if (melange.length) return non('un onglet de site hors de SON groupe : ' + melange.join('|'));
  const brutes = toutes.filter((x) => INTERDIT.test(x));
  if (brutes.length) return non('entrée par plateforme : ' + brutes.join('|'));
  if (new Set(toutes).size !== toutes.length) return non('une entrée deux fois');
  return { ok: true, pourquoi: '' };
}
module.exports = { jugerColonneOrdi, GENERAL, ONGLETS };
