// ══════════════════════════════════════════════════════════════════════════════
//  « À RANGER » — UNE SEULE RÈGLE (19 déc. 2026, Julien)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « améliore le Stock, avec tous les articles à ranger, pour que tout soit parfait, que ça prenne en compte que les
// articles qui sont en ligne, ou qui sont en fiche de préparation avant d'être postés ».
//
// Est « à ranger » un article PRÉSENT chez lui, SANS case, qui est :
//   · 'enligne' — une annonce actuelle par la règle unique « en ligne » (`<enligne-regle>`, `annoncesActuelles`) ;
//   · 'masquee' — masquée par Vinted (`is_hidden`) : toujours chez lui, son annonce existe (§5 « En ligne ») ;
//   · 'aposter' — une fiche préparée OUVERTE (« En attente » / « Rangé à l'arrivée », `fichesAPoster`, src/etagereStatut.js),
//                 pas encore postée. Un filtre de site ou de compte l'écarte (elle n'a pas encore de site).
// N'EST JAMAIS à ranger : une vente PROUVÉE (`vrm_stock_vendus`), « à confirmer » (lecture de plus de 24 h : dite à part),
// une annonce sans N° (dite à part), l'autre N° d'une même paire (`doublure`), un article déjà dans une case (lui ou son autre N°
// par la PHOTO EXACTE — `unParArticle`, jamais le titre), un retour ou un article « remis » qui n'est ni en ligne ni préparé
// (avant le 19 déc. ils étaient comptés : Julien veut « que » ces deux états).
// « PAS SU » ne vaut pas 0 : sans lecture des annonces actuelles (`su` faux), `n` est null et la liste vide (l'écran dit « — »
// et sa raison) ; une lecture qui manque (`auMoins`) fait dire « au moins N ». Une lecture d'annonces qui MANQUE (`lectureManque` :
// un compte, un site pas lu) ⇒ une fiche « à poster » ne se juge pas (elle est peut-être déjà postée là) : elle n'est pas comptée.
// « Au moins 0 » ne se dit jamais : c'est « pas su ».
// Module PUR : src/ecrans/Stock.jsx (l'écran, le téléphone et l'ordinateur) l'appelle ; scripts/bancs/stock-a-ranger.cjs le juge
// sur le vrai rendu. Aucun N° n'est écrit, changé ni proposé ici (§5).
import { unParArticle } from './stockRegles.js';

export const GROUPES_A_RANGER = ['enligne', 'masquee', 'aposter'];

// Le groupe d'une fiche du Stock (forme de src/ecrans/Stock.jsx : `actuelle`, `etatAnnonce`, `aPoster`), ou null.
export function groupeARanger(f, { filtreActif = false } = {}) {
  if (!f || f.doublure) return null;
  if (f.actuelle) return f.etatAnnonce === 'enligne' ? 'enligne' : f.etatAnnonce === 'masquee' ? 'masquee' : null;
  if (f.aPoster && !filtreActif) return 'aposter';
  return null;
}

// fiches : les fiches du Stock ; su / auMoins : la lecture des annonces actuelles ; posee(f) : l'article a une case ;
// estVendu(f) : vente prouvée ; correspond(f) : le filtre sites/comptes ; cle : `cleNum` ; clePhoto : la clé de FICHIER exacte.
// Rend { su, n, auMoins, liste, groupes: { enligne, masquee, aposter } } — chaque élément de `liste` porte `groupeARanger`.
export function regleARanger({ fiches, su, auMoins = false, lectureManque = false, posee = () => false, estVendu = () => false, correspond = () => true, filtreActif = false, cle, clePhoto } = {}) {
  const vide = { enligne: [], masquee: [], aposter: [] };
  if (!su) return { su: false, n: null, auMoins: false, liste: [], groupes: vide };
  const candidates = (Array.isArray(fiches) ? fiches : [])
    .map((f) => [f, groupeARanger(f, { filtreActif })])
    .filter(([f, g]) => g && !(g === 'aposter' && lectureManque) && !estVendu(f) && correspond(f))
    .map(([f, g]) => ({ ...f, groupeARanger: g }));
  const liste = unParArticle(candidates, { cle, clePhoto, estRangee: posee });
  if (!liste.length && (auMoins || lectureManque)) return { su: false, n: null, auMoins: false, liste: [], groupes: vide };
  const groupes = { enligne: [], masquee: [], aposter: [] };
  for (const f of liste) groupes[f.groupeARanger].push(f);
  return { su: true, n: liste.length, auMoins: !!auMoins, liste, groupes };
}
