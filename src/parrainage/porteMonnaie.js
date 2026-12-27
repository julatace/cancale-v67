// ── LE PORTE-MONNAIE DU PARRAIN (26 déc.) — Julien : « on voit le porte-monnaie ; retrait tous les 50 € » ──────────
// Aucun calcul d'argent ici : les nombres sont ceux rendus par le serveur (`cagnotte`, api/_lib/parrainage-stats.js ;
// `chiffres.virementPret`, le même seuil que la liste « à verser » de Julien). Seule la BARRE se déduit : disponible / seuil.
// Pas su ⇒ null (« — », barre vide), jamais 0.
const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : null);
export function porteMonnaie(gains, regle) {
  const k = gains && gains.installe ? gains.cagnotte : null;
  const c = gains && gains.installe ? gains.chiffres : null;
  const seuil = nb(regle && regle.seuilCentimes);
  const dispo = k ? nb(k.disponibleCentimes) : c && nb(c.aVerserCentimes) !== null && nb(c.aCrediterCentimes) !== null ? c.aVerserCentimes + c.aCrediterCentimes : null;
  const part = dispo === null || !seuil ? null : Math.min(1, dispo / seuil);
  return {
    dispo, seuil,
    // Arrondi vers le BAS : 49,99 € n'est jamais « 100 % ».
    pct: part === null ? null : Math.floor(part * 100),
    atteint: dispo !== null && seuil !== null && dispo >= seuil,
    reste: dispo === null || seuil === null ? null : Math.max(0, seuil - dispo),
    attente: k ? nb(k.attenteCentimes) : c ? nb(c.attenteCentimes) : null,
    deduit: k ? nb(k.deduitCentimes) : c ? nb(c.crediteCentimes) : null,
    verse: k ? nb(k.verseCentimes) : c ? nb(c.verseCentimes) : null,
    total: k ? nb(k.totalCentimes) : c ? nb(c.totalCentimes) : null,
    // Le bouton de retrait : la règle du serveur, et elle seule (mode virement ET seuil atteint).
    retirable: !!(gains && gains.mode === 'virement' && c && c.virementPret === true),
    aRetirer: c ? nb(c.aVerserCentimes) : null,
  };
}
