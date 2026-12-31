// ── UNE VENTE EN LOT, DÉPLIÉE EN SES ARTICLES (29 déc., Julien : « décomposer le lot … relier à 2 numéros … bien faire la compta ») ──
// La ligne « Lot 2 articles » de Ventes se déplie en UNE sous-ligne par article : photo, titre, N° (par IDENTITÉ,
// `resumeVenteLot` de src/venteLot.js — l'identifiant d'annonce de `order.items`, jamais le titre), prix affiché,
// et SA part du prix reçu.
//   · La part s'affiche SEULEMENT au prorata des prix affichés (tous lus, une devise) : « part du lot · au prorata
//     des prix affichés ». Un prix affiché inconnu ⇒ la part de CHAQUE article est « — » (une part égale serait un
//     chiffre inventé pour la compta par article ; la facture garde sa règle dans src/venteLot.js).
//   · Le CA ne change pas : c'est le montant du LOT, une fois (rien n'est ajouté ici).
//   · Le bénéfice du lot : les parts moins les prix d'achat des articles reliés PAR IDENTITÉ. Tous connus ⇒ exact ;
//     sinon « sur k/N » (la couverture nommée), jamais un total qui se dit complet.
// Fonction PURE (scripts/audit-vente-lot.cjs l'exécute).
/* eslint-disable */

// `lot` = le résumé `resumeVenteLot(...)` (lu). → null si ce n'est pas un lot lu.
export const lignesLotAffichees = (lot) => {
  if (!lot || !lot.lu || !Array.isArray(lot.articles) || lot.articles.length < 2) return null;
  const prorata = lot.mode === 'prorata';
  const articles = lot.articles.map((a) => {
    const part = prorata && Number.isSafeInteger(a.part) ? a.part : null;
    const achat = Number.isSafeInteger(a.achat) ? a.achat : null;
    return { item: a.item || null, titre: a.titre || '', photo: a.photo || null, taille: a.taille || null,
      num: a.num || null, par: a.par || null, conflit: !!a.conflit, prixAffiche: Number.isSafeInteger(a.prix) ? a.prix : null,
      part, achat, benefice: part != null && achat != null ? part - achat : null };
  });
  const n = articles.length;
  const connus = articles.filter((a) => a.benefice != null);
  const benefice = connus.length ? connus.reduce((s, a) => s + a.benefice, 0) : null;
  return {
    n, prorata, articles,
    sommeParts: prorata ? articles.reduce((s, a) => s + (a.part || 0), 0) : null,
    benefice: { centimes: benefice, connus: connus.length, n, complet: connus.length === n },
    nums: articles.filter((a) => a.num).map((a) => a.num),
    nonRelies: articles.filter((a) => !a.num).length,
  };
};

// Les photos de la PILE (vignette de la ligne) : deux au plus, plus « +N ». Une photo inconnue garde sa place (null).
export const pileLot = (lot) => {
  const l = lot && Array.isArray(lot.articles) ? lot.articles : [];
  if (l.length < 2) return null;
  return { photos: l.slice(0, 2).map((a) => (a && a.photo) || null), plus: Math.max(0, l.length - 2) };
};
