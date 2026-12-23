// ════════════════════════════════════════════════════════════════════════════
//  RELIER : D'ABORD LES ARTICLES EN VENTE (15 déc. 2026, lot relier-en-vente)
// ════════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « quand je relie un article, une annonce en ligne à une autre annonce, en règle générale, elle
// n'est pas vendue. Donc, essaye de me proposer que des articles qui sont en vente. Ou alors, tu me fais un vendu et en
// vente. Et si c'est vendu, ça te dit qu'il faudrait le supprimer. » — « ce genre de choses ne doit pas être prise à la
// légère… fonctionnalité qui ne doit pas gêner l'utilisateur… absolument parfait. »
//
// UNE règle, partout où une annonce se relie à un article (le parcours « Relier mes annonces », la proposition d'une
// rangée, le lot « Relier les N sûres », la fiche d'un article « Relier à Leboncoin / Vestiaire », le « Relier » d'un
// bordereau) — tout passe par src/liaisonSites.js, qui lit CE module :
//   · 'enVente'    EN LIGNE par la règle prouvée (<enligne-regle> : la lecture COMPLÈTE la plus récente, moins de
//                  24 h) — ou, pour l'annonce d'un autre site devenue article, `enVente === true` lu sur son site ;
//                  LA SEULE liste montrée par défaut, la seule qui puisse être mise en avant ou proposée sur une rangée ;
//   · 'aConfirmer' lue il y a plus de 24 h (ou « pas su ») : montrée sous SON titre, jamais mêlée aux « en vente » ;
//   · 'pasEnLigne' chez lui mais pas en vente (masquée par Vinted, « toujours chez moi ») : repliée ;
//   · 'vendu'      VENTE PROUVÉE (<preuve-vente-regle> : transaction à un état qui ne la fait pas revenir, ou bordereau
//                  d'une vente vivante) : repliée, chaque ligne dit « Vendu sur Vinted — supprime l'annonce Leboncoin » ;
//                  relier à un article vendu DEMANDE (une question qui dit qu'il est vendu) ; supprimer reste SON geste
//                  (Leboncoin « Supprimer » confirmé, eBay fin confirmée, Vestiaire sur Vestiaire) — jamais seul.
// « Pas su ne vaut pas oui » : un statut absent ou inconnu vaut 'aConfirmer', jamais 'enVente'.
// L'ORDRE dans chaque groupe est celui de la règle des candidates (`candidatesPour` : N° tapé, même photo sûre, même
// photo à vérifier, publiée par VRM, puis la ressemblance) — gardé tel quel : l'identité d'abord, la ressemblance ensuite.
// Rien ici ne relie ni n'écrit : c'est toujours SON toucher (§5).
// Module PUR, exécuté par scripts/audit-relier-en-vente.cjs (avec mutations).

export const STATUTS_RELIER = Object.freeze(['enVente', 'aConfirmer', 'pasEnLigne', 'vendu']);
// Les groupes repliés tant qu'il ne les ouvre pas (sauf un N° tapé qui y désigne exactement un article).
export const GROUPES_REPLIES = Object.freeze(['pasEnLigne', 'vendu']);

// Le statut d'un article candidat. Absent / inconnu ⇒ 'aConfirmer' (pas su ≠ en vente).
export function statutRelier(article) {
  const s = article && article.statut;
  return STATUTS_RELIER.includes(s) ? s : 'aConfirmer';
}
export const estEnVente = (article) => statutRelier(article) === 'enVente';
export const estVendu = (article) => statutRelier(article) === 'vendu';

// Le statut d'une annonce Vinted (par son IDENTIFIANT, jamais un titre) : la vente prouvée gagne (l'état le plus frais :
// une vente prouvée ferme l'annonce) ; puis en ligne (lecture complète < 24 h) ; puis « à confirmer » (lue il y a plus de
// 24 h) ; puis « chez moi » (masquée, gardée). Ensembles : Set d'identifiants ; `vendus: null` = preuves pas lues (aucune
// ne vaut alors « vendu » — la liste le dit). Rend un statut ou null (aucun : pas proposable).
export function statutVinted(id, { enLigne = null, aConfirmer = null, chezMoi = null, vendus = null } = {}) {
  const k = String(id == null ? '' : id);
  if (!k) return null;
  const a = (s) => !!(s && typeof s.has === 'function' && s.has(k));
  if (a(vendus)) return 'vendu';
  if (a(enLigne)) return 'enVente';
  if (a(aConfirmer)) return 'aConfirmer';
  if (a(chezMoi)) return 'pasEnLigne';
  return null;
}
// L'annonce d'un AUTRE site devenue article (un vendeur sans Vinted) : en vente seulement si son site le dit.
export function statutAutreSite(a) {
  if (!a) return null;
  if (a.enVente === true) return 'enVente';
  if (a.enVente === false) return null;
  return 'aConfirmer';
}

// Les candidates rangées par statut, l'ordre de chaque groupe GARDÉ. `liste` : la sortie de `candidatesPour`
// ([{ paire, … }]). Rend { enVente, aConfirmer, pasEnLigne, vendu } (chacun une liste).
export function grouperCandidates(liste) {
  const g = { enVente: [], aConfirmer: [], pasEnLigne: [], vendu: [] };
  for (const c of Array.isArray(liste) ? liste : []) if (c && c.paire) g[statutRelier(c.paire)].push(c);
  return g;
}
// Un groupe replié est-il ouvert ? SON toucher (`ouverts`), ou un N° tapé qui y désigne EXACTEMENT un article.
export function groupeOuvert(statut, groupe, { ouverts = null, q = '' } = {}) {
  if (!GROUPES_REPLIES.includes(statut)) return true;
  if (ouverts && typeof ouverts.has === 'function' && ouverts.has(statut)) return true;
  return !!String(q || '').trim() && (Array.isArray(groupe) ? groupe : []).some((c) => c && c.exact);
}

// La ligne d'un article VENDU : où il est vendu et QUELLE annonce supprimer (celle qu'il relie). Rend
// { cle, vars } (l'écran traduit) ou null (pas vendu).
export function ligneVendu(article, annonce) {
  if (!estVendu(article)) return null;
  const sur = String((article && (article.venduSur || article.origine)) || 'Vinted');
  return { cle: 'lia.vendu.supprime', vars: { sur, site: String((annonce && annonce.plateforme) || '') } };
}
// Relier à cet article demande-t-il SA confirmation « il est vendu » ? (`accepte.vendu` : il a dit oui, en voyant la phrase.)
export const confirmerVendu = (article, accepte = {}) => estVendu(article) && !(accepte && accepte.vendu);

// Le geste qui reste après un lien vers un article vendu : supprimer l'annonce de CE site, par SON geste existant.
// 'lbc' (Leboncoin « Supprimer », confirmé) · 'ebay' (fin de l'annonce, confirmée) · 'vc' (à faire sur Vestiaire).
export const GESTE_SUPPRIMER = Object.freeze({ Leboncoin: 'lbc', eBay: 'ebay', Vestiaire: 'vc' });
export const gesteSupprimer = (annonce) => GESTE_SUPPRIMER[annonce && annonce.plateforme] || '';
