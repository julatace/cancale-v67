// (31 déc.) L'écart avec la place du dessus (pur, scripts/audit-menu-offres.cjs) : deux nombres déjà montrés, soustraits.
export const lu = (v) => v !== null && v !== undefined && Number.isFinite(Number(v));
// Ce qu'il manque pour rejoindre la place juste au-dessus : { pseudo, ecart } ou null (premier, pas classé, une valeur partielle ou pas lue).
export function versLaPlaceDuDessus(lignes, moi) {
  if (!moi || !Number.isFinite(moi.rang) || moi.rang <= 1 || !lu(moi.valeur) || moi.manque > 0) return null;
  const devant = (lignes || []).filter((l) => !l.moi && Number.isFinite(l.rang) && l.rang < moi.rang && lu(l.valeur)).sort((a, b) => b.rang - a.rang)[0];
  if (!devant || devant.manque > 0) return null;
  const ecart = Math.round((Number(devant.valeur) - Number(moi.valeur)) * 100) / 100;
  return ecart > 0 ? { pseudo: devant.pseudo, ecart } : null;
}
