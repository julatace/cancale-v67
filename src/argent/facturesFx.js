// ── LES FACTURES FACTUR-X DÉJÀ NUMÉROTÉES (27 déc. 2026, audit « chiffres ») ──────────────────────────────────────────
// « Aucune facture émise » s'affichait alors qu'une FX-2026-0001 existait : son numéro vit dans `vrm_compta.facturx.parVente` (posé à SON
// clic, src/ecrans/Compta.jsx), la page Factures ne lisait que les factures Pro du serveur. Module PUR : rien n'est numéroté ni recalculé.
// compta : `vrm_compta` ; releve : `vrm_stats_ventes` ({ l: [[site, compte, id, ts, eur, …]] }) — le montant de LA vente, par identité ;
// pas trouvée ⇒ null (« — »), jamais 0.
export function facturesFx(compta, releve) {
  const P = compta && compta.facturx && compta.facturx.parVente;
  if (!P || typeof P !== 'object' || Array.isArray(P)) return [];
  const eur = new Map();
  for (const l of ((releve && Array.isArray(releve.l)) ? releve.l : [])) if (Array.isArray(l)) eur.set(l[0] === 'Vinted' ? 'vinted:' + l[2] : String(l[2]), Number(l[4]));
  return Object.entries(P).filter(([, x]) => x && String(x.numero || '').trim()).map(([id, x]) => {
    const v = eur.get(id), t = Number(x.emiseLe);
    return { id: 'fx:' + id, vente: id, numero: String(x.numero).trim(), emiseLe: Number.isFinite(t) && t > 0 ? t : null, ttc: Number.isFinite(v) ? Math.round(v * 100) : null };
  }).sort((a, b) => (b.emiseLe || 0) - (a.emiseLe || 0) || (a.numero < b.numero ? 1 : -1));
}
