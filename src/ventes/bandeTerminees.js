// ── src/ventes/bandeTerminees.js — LES CHIFFRES DE « TERMINÉES » (31 déc. 2026, lot v19-ventes) ───────────────────────────────
// Julien : « dans ventes terminées, peut-être un chiffre d'affaires, des statistiques, quelque chose qui représenterait mieux ».
// La bande additionne LES RANGÉES MONTRÉES (la période filtre aussi la liste) : on peut vérifier chaque nombre en la lisant.
// AUCUNE règle neuve (§5, un seul propriétaire par notion) :
//   · quelles ventes : la case « Terminées » (src/ventes/quatreCases.js), sites et comptes choisis ;
//   · « Vendu » : le montant de la rangée, à la date de VENTE — ni l'argent reçu, ni le chiffre à déclarer (Argent) ;
//   · « Bénéfice » : le net de chaque vente tel que la colonne « Net » le dit (`NET_VENTES.de`, src/coutReel.js), seulement les
//     ventes où il est su, la couverture à côté ; un frais pas confirmé ⇒ « au plus ».
//   · autre devise : à part, dans sa devise, jamais convertie ; montant pas lu : nommé, jamais 0.
// Module PUR (scripts/audit-ventes-coherentes.cjs, avec mutations).
export const PERIODES_TERMINEES = Object.freeze(['tout', 'j7', 'j30', 'mois', 'annee']);
export const periodeTerminees = (v) => (PERIODES_TERMINEES.includes(v) ? v : 'tout');

// Le début de la période (ms), null = tout. Mois et année : le calendrier de l'appareil, comme les dates écrites sur les rangées.
export function debutPeriode(p, maintenant = Date.now()) {
  if (p === 'j7') return maintenant - 7 * 864e5;
  if (p === 'j30') return maintenant - 30 * 864e5;
  const d = new Date(maintenant);
  if (p === 'mois') return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  if (p === 'annee') return new Date(d.getFullYear(), 0, 1).getTime();
  return null;
}
// Une vente sans date lue n'est dans aucune période (jamais datée au hasard) ; elle reste sous « Tout ».
export const dansPeriode = (l, depuis) => depuis == null || !!(l && Number.isFinite(l.t) && l.t >= depuis);

const cents = (v) => (v == null || !Number.isFinite(Number(v)) || Number(v) <= 0 ? null : Math.round(Number(v) * 100));

// `lignes` : les rangées montrées ({ cle, prix, devise }) ; `netDe(l)` : { c (centimes), etat } | null.
// Rend null si la liste n'est pas lue ; sinon { n, vendu, connus, inconnus, moyen, autres: [{ devise, c }], benefice, nBenefice, auPlus }.
export function calculerBande(lignes, netDe = null) {
  if (!Array.isArray(lignes)) return null;
  let vendu = 0, connus = 0, inconnus = 0, benefice = 0, nBenefice = 0, auPlus = false; const parDevise = {};
  for (const l of lignes) {
    const v = cents(l && l.prix), dev = String((l && l.devise) || 'EUR').toUpperCase();
    if (v == null) inconnus++;
    else if (dev !== 'EUR') parDevise[dev] = (parDevise[dev] || 0) + v;
    else { vendu += v; connus++; }
    const x = netDe ? netDe(l) : null;
    if (x && x.etat !== 'annulee' && Number.isFinite(x.c)) { benefice += x.c; nBenefice++; if (x.etat === 'partiel') auPlus = true; }
  }
  return { n: lignes.length, vendu: connus ? vendu : null, connus, inconnus, moyen: connus ? Math.round(vendu / connus) : null,
    autres: Object.entries(parDevise).map(([devise, c]) => ({ devise, c })), benefice: nBenefice ? benefice : null, nBenefice, auPlus };
}

// (1er janv. 2027) Une période vide (« Ce mois », le 1er du mois) : la plus proche, plus longue, qui a des ventes — { p, n }, ou null.
export function periodeVoisine(lignes, p, maintenant = Date.now()) {
  if (!Array.isArray(lignes)) return null;
  const depuis = debutPeriode(p, maintenant); if (depuis == null) return null;
  const plus = PERIODES_TERMINEES.map((k) => ({ p: k, d: debutPeriode(k, maintenant) ?? -Infinity })).filter((x) => x.d < depuis).sort((a, b) => b.d - a.d);
  for (const x of plus) { const n = lignes.filter((l) => dansPeriode(l, x.d === -Infinity ? null : x.d)).length; if (n) return { p: x.p, n }; }
  return null;
}
