// ══════════════════════════════════════════════════════════════════════════════
// LES INCIDENTS DE FRAÎCHEUR, CÔTÉ APP (1er déc., lot garde-fraicheur)
// ══════════════════════════════════════════════════════════════════════════════
// Le serveur (api/_lib/garde-fraicheur.js, cron du matin et du soir) est le SEUL
// propriétaire de la ligne `vrm_fraicheur` : les incidents EN COURS (un flux cassé —
// ventes, achats… — ou l'extension fermée). L'app la consomme (§11) :
//   · « Tout va bien ? » : une rangée par site et par cause (« Ventes et Achats en retard ») ;
//   · Ventes, Achats : une date neutre « données du 23 nov. » à côté des chiffres —
//     jamais un faux 0, jamais une couleur.
// Trois états : `undefined` pas encore lu · `[]` rien en cours (ou ligne absente) ·
// la liste. Une lecture ratée rend `null` : l'écran se tait (« pas su » ≠ « tout va bien »,
// mais la date n'est posée que sur un incident LU).
// JS pur : scripts/audit-garde-fraicheur.cjs l'exécute (mutations comprises).
// ══════════════════════════════════════════════════════════════════════════════
export const LIGNE_FRAICHEUR = 'vrm_fraicheur';
// L'extension fermée arrête tout ce qu'elle lit sur Vinted.
export const FLUX_EXTENSION = Object.freeze(['ventes', 'achats', 'annonces', 'messages', 'avis']);
const SITES = new Set(['vinted', 'vestiaire', 'ebay', 'emails', 'suivi']);
const CAUSES = new Set(['site', 'compte', 'serveur', 'extension', 'enligne']);

export function incidentsDeLaLigne(d) {
  if (d === undefined) return undefined;
  if (!d || typeof d !== 'object') return [];
  const out = [];
  for (const inc of Object.values(d.incidents && typeof d.incidents === 'object' ? d.incidents : {})) {
    if (!inc || typeof inc !== 'object' || !inc.cle) continue;
    const depuis = Number(inc.depuis);
    if (!Number.isFinite(depuis) || depuis <= 0 || !SITES.has(inc.site) || !CAUSES.has(inc.cause)) continue;
    out.push({ cle: String(inc.cle), type: inc.type === 'extension' ? 'extension' : 'casse', site: inc.site, cause: inc.cause,
      flux: Array.isArray(inc.flux) ? inc.flux.map(String) : [], depuis, comptes: Number(inc.comptes) || 0, nom: inc.nom ? String(inc.nom) : '' });
  }
  return out.sort((a, b) => (a.type === 'extension' ? -1 : 0) - (b.type === 'extension' ? -1 : 0) || a.depuis - b.depuis);
}
const ORDRE_FLUX = ['ventes', 'achats', 'annonces', 'messages', 'avis', 'commandes', 'emails', 'suivi'];
const fluxDe = (i) => (i.type === 'extension' ? FLUX_EXTENSION : i.flux);

// « Tout va bien ? » : les flux d'un même site et d'une même cause en UNE rangée (comme la notification).
export function groupesIncidents(l) {
  const out = [];
  for (const i of Array.isArray(l) ? l : []) {
    const k = `${i.type}:${i.site}:${i.cause}:${i.nom}`;
    let g = out.find((x) => x.k === k);
    if (!g) out.push((g = { k, cle: 'fraicheur:' + k, type: i.type, site: i.site, cause: i.cause, nom: i.nom, flux: [], depuis: 0, comptes: 0 }));
    for (const f of i.flux) if (!g.flux.includes(f)) g.flux.push(f);
    g.depuis = Math.max(g.depuis, i.depuis); g.comptes = Math.max(g.comptes, i.comptes);
  }
  for (const g of out) g.flux.sort((a, b) => ORDRE_FLUX.indexOf(a) - ORDRE_FLUX.indexOf(b));
  return out;
}

// La date « données du … » d'un écran qui montre `flux` (ex. ['ventes']) : la plus récente
// lecture réussie d'un flux cassé qu'il montre ; `null` = rien à dire (ou pas encore lu).
export function dateDonneesDu(l, flux) {
  if (!Array.isArray(l) || !l.length) return null;
  const voulus = new Set(Array.isArray(flux) ? flux : [flux]);
  let t = null;
  for (const i of l) {
    if (!fluxDe(i).some((f) => voulus.has(f))) continue;
    if (t == null || i.depuis > t) t = i.depuis;
  }
  return t;
}
