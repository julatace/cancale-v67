// ════════════════════════════════════════════════════════════════════════════
//  RELIER UN ARTICLE PAS ENCORE EN LIGNE (2 déc. 2026, lot relier-attente)
// ════════════════════════════════════════════════════════════════════════════
// Julien (iPhone, depuis « Article en attente » → « Relier à un achat ») : « Je veux que ça ouvre le panneau où on peut
// tout relier, et avec le filtre on sélectionne les articles pas encore en ligne ».
// ⇒ « Relier à un achat » d'un article pas encore publié ouvre « Relier achats et ventes » (src/RelierGlisser.jsx) :
//   · CET article déjà choisi (sa clé `ea:{id de SA fiche}` — l'identité de la fiche, jamais un titre) ;
//   · à droite, le filtre « Pas encore en ligne » posé (Afficher = ce type seul), visible, retiré d'un toucher ;
//   · relier reste SON toucher sur un achat, puis « Oui » (l'écriture de « Relier », `relierGlisseAttente`).
// LA RÈGLE « PAS ENCORE EN LIGNE » N'EST PAS RÉÉCRITE : c'est celle de l'étagère (src/etagereStatut.js `fichesAPoster` —
// fiche préparée ouverte « En attente » ou « Rangé à l'arrivée », N° porté par aucune annonce actuelle ni vente). On n'y
// ajoute que la condition de toute cible de Relier : aucun achat déjà relié à la fiche.
// Module PUR : src/ecrans/Comptabilite.jsx, src/enAttente/EnAttente.jsx et scripts/audit-relier-attente.cjs l'EXÉCUTENT.
import { fichesAPoster } from './etagereStatut.js';

export const TYPE_PAS_EN_LIGNE = 'attente';           // le type de src/relierFiltres.js (TYPES_CIBLE)
export const FILTRE_PAS_EN_LIGNE = 'pas-en-ligne';    // le nom de l'ouverture (demande d'un autre écran)
export const cleCibleFiche = (id) => (id == null || String(id) === '' ? '' : 'ea:' + String(id));

const aUnAchat = (f) => !!(f && f.buyFromId != null && String(f.buyFromId) !== '');

// Les fiches « pas encore en ligne » qu'on peut relier : la règle de l'étagère, sans achat relié, avec un identifiant.
// `portes` : Set des clés de N° portés par une annonce ou une vente (par identité) ; `cle` : cleNum de l'app.
export function fichesPasEnLigne(neuves, { portes = new Set(), vendus = new Set(), cle } = {}) {
  const ap = fichesAPoster(neuves, { actuelles: portes, vendus, ...(cle ? { cle } : {}) });
  return Object.values(ap).filter((f) => f && f.id != null && String(f.id) !== '' && !aUnAchat(f));
}

// Le choix posé à l'ouverture, côté droit : seulement les articles pas encore en ligne. Un autre nom ⇒ rien de posé.
export function choixOuverture(filtre) {
  return filtre === FILTRE_PAS_EN_LIGNE ? { type: [TYPE_PAS_EN_LIGNE] } : null;
}

// La demande « ouvre Relier sur CET article » (lue par Achats, `window.__vrmRelierCible`, 15 s) : la fiche doit être une
// cible (sinon aucune cible n'est choisie : l'écran s'ouvre filtré, rien de deviné). `retour` : l'onglet où revenir.
export function demandeRelierFiche(f, { retour = 'annonces', maintenant = Date.now() } = {}) {
  const id = f && f.id != null ? String(f.id) : '';
  return { cible: aUnAchat(f) ? '' : cleCibleFiche(id), filtre: FILTRE_PAS_EN_LIGNE, retour, rouvrirFiche: id, at: maintenant };
}

