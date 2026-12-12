// ═══════════════════════════════════════════════════════════════════════════
// LES GESTES EN SÉRIE DU STOCK (11 déc., recherche-historique)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « cocher plusieurs articles, puis un geste ». La règle PURE de chaque geste : sur quelle ligne il a un
// sens (`peut(l)` rend `true` ou la CLÉ de sa raison, dite à côté du bouton et dans le bilan, src/selectionSerie.js). Aucun
// geste n'écrit ici ; chacun passe par un chemin qui existe déjà :
//   · ranger / déplacer — la séance du Stock (`lancer(cles, deplacer)`) : une case TOUCHÉE par article, `s.poser` (la case
//     prise demande, lire-fusionner-réécrire). Aucun N° n'est écrit ni changé (§5) ;
//   · étiquettes — `s.imprimerEtiquettes` (le réglage d'étiquetage) ;
//   · prix, modifier, publier ailleurs — la feuille d'Annonces sur CES annonces (`demanderActionAnnonces` → `lancerActionSel`),
//     par leur IDENTIFIANT d'annonce lu (jamais un titre) : la porte (`peutAgir`), les plafonds de l'extension, la garde du
//     prix et les confirmations y sont, et l'issue y est dite article par article.
// Une ligne : { cle, numero, ids: [id d'annonce Vinted], ou (place lue) | null, statut: 'enligne'|'aposter'|'vendue' }.
// ⚠️ Aucune suppression en série (§3) : elle n'est pas dans cette liste et ne doit jamais y entrer
//    (`scripts/audit-recherche-historique.cjs`).
const annonceVivante = (l) => (l && l.statut === 'vendue' ? 'vendue' : l && Array.isArray(l.ids) && l.ids.length ? true : 'sansAnnonce');
export function gestesStock({ etiquettes = false } = {}) {
  return [
    { k: 'deplacer', icone: 'box', peut: (l) => (l && l.ou ? true : 'pasRange') },
    { k: 'ranger', icone: 'box', peut: (l) => (l && !l.ou && l.statut !== 'vendue' ? true : l && l.statut === 'vendue' ? 'vendue' : 'dejaRange') },
    { k: 'etiquettes', icone: 'printer', peut: (l) => (!etiquettes ? 'etiquettesReglage' : l && l.numero != null && String(l.numero).trim() ? true : 'sansNumero') },
    { k: 'prix', icone: 'euro', action: 'baisser', peut: annonceVivante },
    { k: 'modifier', icone: 'pencil', action: 'modifier', peut: annonceVivante },
    { k: 'ailleurs', icone: 'shop', action: 'partout', peut: annonceVivante },
  ];
}
