// ══════════════════════════════════════════════════════════════════════════════
//  LES TOTAUX DU MOIS QUE CHAQUE ÉCRAN AFFICHE (11 déc., lot coherence-donnees)
//  Ma journée (la coque), Argent et Ventes calculent chacun VENDU avec LA règle
//  (`ventesFaites`) mais sur LEURS lectures : s'ils ne disent pas le même nombre
//  pour le même mois et les mêmes comptes, l'un des deux affiche faux. Chaque écran
//  DÉPOSE ici ce qu'il affiche (seulement quand toutes ses sources sont lues) ; la
//  garde de la coque les compare (`totauxRecoupes`). Mémoire de la page seulement.
// ══════════════════════════════════════════════════════════════════════════════
const DEPOTS = new Map();
export const FRAIS_MS = 10 * 60e3;
const ecoute = new Set();

export const debutMoisLocal = (maintenant = Date.now()) => { const d = new Date(maintenant); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };
export const ymLocal = (maintenant = Date.now()) => { const d = new Date(maintenant); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

// `lignes` : les lignes VENDU (`ventesFaites().lignes`) ; `complet` : toutes les sources lues.
export function deposerTotal(source, { lignes, complet, maintenant = Date.now() } = {}) {
  if (!source || !Array.isArray(lignes)) return;
  const de = debutMoisLocal(maintenant);
  let n = 0, eur = 0;
  for (const l of lignes) if (l && Number(l.ts) >= de) { n += 1; eur += Number(l.eur) || 0; }
  const v = { n, eur: Math.round(eur * 100) / 100, ym: ymLocal(maintenant), at: maintenant, complet: complet === true };
  const a = DEPOTS.get(source);
  if (a && a.n === v.n && a.eur === v.eur && a.ym === v.ym && a.complet === v.complet) { a.at = maintenant; return; }
  DEPOTS.set(source, v);
  for (const f of ecoute) { try { f(); } catch (_) {} }
}

// Les totaux comparables : même mois, complets, déposés il y a moins de 10 min.
export function totauxComparables(maintenant = Date.now()) {
  const ym = ymLocal(maintenant), out = {};
  for (const [k, v] of DEPOTS) if (v.complet && v.ym === ym && maintenant - v.at <= FRAIS_MS) out[k] = { n: v.n, eur: v.eur };
  return out;
}

export function suivreTotaux(f) { ecoute.add(f); return () => ecoute.delete(f); }
export function viderTotaux() { DEPOTS.clear(); }
