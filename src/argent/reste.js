// « Ce qu'il te reste », de l'app (Déclarer) et de l'extension (Comptabilité) : une seule règle. Module PUR (scripts/audit-v18-chiffres.cjs).
// CE QU'IL RESTE (27 déc., Julien : « aucune rigueur dans les calculs ») : UNE base, celle du « Reçu » de la page (`base` : { ca, n,
// cotis }, l'année de `caAnnee` ou le mois publié). Un prix d'achat manquant n'est PAS une dépense : tant qu'il en manque, `reste` est
// null (« pas encore calculable ») et `sur` dit le bénéfice des seules ventes au prix connu (leur nombre à côté) — la règle existante
// `beneficePeriode` (vente − achat − frais − cotisations de CES ventes, moins les dépenses). Tout connu ⇒ reste = reçu − achats − frais
// − dépenses − cotisations, au centime.
export function cascadeDe(B, base = null) {
  if (!B || !(B.n > 0 || B.charges > 0 || (base && base.n > 0))) return null;
  const c = (x) => Math.round(Number(x) * 100);
  // (29 déc., revue argent-declarer) Le reçu vient de `base` (la ligne URSSAF), les coûts de `B` (la publication du bénéfice) : « complet »
  // exige que ce soient les MÊMES ventes (B.n = n) et qu'aucun prix d'achat ne manque DANS B (B.nCout = B.n). Sinon le manque est le plus
  // grand des deux et `memes` le nomme — jamais un reste au centime sur deux populations différentes (§5 : un total partiel n'est pas complet).
  const recu = base && base.ca != null ? base.ca : B.ca, n = base && base.n != null ? base.n : B.n, memes = Number(B.n) === Number(n);
  const manque = Math.max(0, n - B.nCout, (Number(B.n) || 0) - B.nCout);
  const frais = B.net == null || B.nCout === 0 ? null : (c(B.caCouvert) - c(B.cout) - c(B.net)) / 100;
  const cotis = B.sansCotis ? null : base ? (base.cotis == null ? null : base.cotis) : B.cotis;
  const complet = manque === 0 && memes && B.nCout > 0 && B.net != null && (B.sansCotis || cotis != null);
  const reste = complet ? (c(recu) - c(B.cout) - c(frais || 0) - c(B.charges) - c(cotis || 0)) / 100 : null;
  return { recu, n, manque, achats: B.nCout ? B.cout : null, frais, charges: B.charges, cotisations: cotis, sansCotis: !!B.sansCotis, reste, complet, connus: B.nCout, nBenef: Number(B.n) || 0,
    sur: B.netConnu == null ? null : { n: B.nCout, v: B.netConnu }, raison: complet ? '' : manque ? 'achats' : !memes ? 'ventes' : B.net == null ? 'frais' : 'cotisations', memes, fraisInconnus: Number(B.fraisInconnus) || 0 };
}

