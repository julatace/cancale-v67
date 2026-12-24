// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, nuit) OUVRIR L'ÉCRAN DES OFFRES SUR UNE OFFRE — le geste de chaque proposition de l'app
// ════════════════════════════════════════════════════════════════════════════
//  Une proposition (`ProposerOffre`) ouvre Paramètres → Compte et abonnement → Abonnement avec SON offre déjà choisie (tuile, carte au centre).
//  L'offre demandée se pose ici (mémoire de la page, puis sessionStorage pour un rechargement), l'écran des offres la prend
//  au montage (`prendreOffreDemandee`) ou à l'évènement `vrm:offre-demandee` s'il est déjà ouvert. Jamais un paiement :
//  seulement la carte de l'offre au centre ; payer reste SON toucher sur l'écran des offres.
// ════════════════════════════════════════════════════════════════════════════
// (24 déc., barre-sites) + 'illimite' : la feuille de montée d'un site hors offre ouvre l'offre Vinted et eBay (l'écran la sait : `offreDe`).
export const OFFRES_DEMANDABLES = Object.freeze(['gratuit', 'extension', 'pro', 'illimite']);
const CLE = 'vrm_offre_demandee';
let demandee = null;

export function poserOffreDemandee(cle) {
  const c = OFFRES_DEMANDABLES.includes(cle) ? cle : 'pro';
  demandee = c;
  try { sessionStorage.setItem(CLE, c); } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('vrm:offre-demandee', { detail: c })); } catch (_) {}
  return c;
}
// Lue UNE fois : l'écran des offres la prend, puis elle s'efface (une visite suivante repart de l'offre recommandée).
export function prendreOffreDemandee() {
  let c = demandee;
  if (!c) { try { c = sessionStorage.getItem(CLE); } catch (_) { c = null; } }
  demandee = null;
  try { sessionStorage.removeItem(CLE); } catch (_) {}
  return OFFRES_DEMANDABLES.includes(c) ? c : null;
}
export const LIEN_OFFRES = '?tab=settings&reglage=abonnement';
export function ouvrirOffres(cle = 'pro') {
  const c = poserOffreDemandee(cle);
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: LIEN_OFFRES })); } catch (_) {}
  return c;
}
