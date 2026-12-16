// ═══════════════════════════════════════════════════════════════════════════
// LES GESTES DE LA SEMAINE — « BILAN DU DIMANCHE » (15 déc., choix de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Chaque dimanche soir, la notification du bilan (api/ship-reminders.js →
// api/_lib/bilan-semaine.js) et l'écran qu'elle ouvre (« Ma semaine »,
// src/MaSemaine.jsx) disent : vendu, bénéfice brut, ce qui dort, et AU PLUS
// TROIS gestes pour la semaine qui vient. Ce fichier est la SEULE règle des
// gestes ; le serveur et l'app l'importent tel quel (§5 « une règle par notion »).
//
// AUCUN CHIFFRE N'EST CALCULÉ ICI : chaque fait vient de son propriétaire.
//   · colis   { n, auMoins } — les colis « à expédier » : côté serveur la
//             composition du widget (`colisAExpedier`), côté app la publication
//             de Colis (`vrm_colis_aposter`, `aExpedierPourCarte`) ;
//   · prix    nombre — les ventes de la semaine que la publication du bénéfice
//             (`vrm_benefice_jours`) compte SANS prix d'achat (n − nCout) ;
//   · dorment { etat, n, auMoins } — `dormentDe` (api/_lib/bilan-semaine.js), la
//             publication de l'écran Annonces (`vrm_paires_dorment`).
// « Pas su » (null, absent, état ≠ 'su') ⇒ AUCUN geste tiré de ce fait : on ne
// demande jamais un geste sur une lecture ratée (§5 « rien lu ne vaut pas rien »).
//
// Les gestes sont des FAITS suivis d'une porte (l'écran où le faire), jamais un
// reproche (§2.10) : rien n'est dit quand il n'y a rien à faire, rien n'est
// répété d'un écran à l'autre. Aucun geste refusé en §3 (ni prix conseillé, ni
// « argent bloqué », ni « Préparer mes colis » / « Je dépose ») : la liste
// blanche ci-dessous est fermée et `audit-bilan-dimanche` la tient.
// L'ordre est celui de l'urgence : un colis en retard coûte (Vinted pénalise),
// un prix d'achat manquant fausse le bénéfice, un article qui dort attend.

export const GESTES_SEMAINE = Object.freeze(['colis', 'prix', 'dorment']);
// L'écran de l'app où chaque geste se fait (les `tab` d'App.jsx).
export const CIBLE_GESTE = Object.freeze({ colis: 'cat_bord', prix: 'cat_ventes', dorment: 'annonces' });
export const GESTES_MAX = 3;

const entier = (x) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Math.max(0, Math.round(Number(x))) : null);

export function gestesSemaine({ colis = null, prix = null, dorment = null } = {}) {
  const out = [];
  const nc = colis && typeof colis === 'object' ? entier(colis.n) : null;
  if (nc > 0) out.push({ id: 'colis', n: nc, auMoins: !!colis.auMoins, cible: CIBLE_GESTE.colis });
  const np = entier(prix);
  if (np > 0) out.push({ id: 'prix', n: np, auMoins: false, cible: CIBLE_GESTE.prix });
  const nd = dorment && typeof dorment === 'object' && dorment.etat === 'su' ? entier(dorment.n) : null;
  if (nd > 0) out.push({ id: 'dorment', n: nd, auMoins: !!dorment.auMoins, cible: CIBLE_GESTE.dorment });
  return out.slice(0, GESTES_MAX);
}
