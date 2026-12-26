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
// (24 déc., nouveau-client D3) L'offre choisie sur /tarifs est PERDUE à l'inscription : chaque geste menait à `/?inscription`
// sans l'offre. Elle est maintenant portée par le lien (`?offre=<cle>`), captée UNE fois au premier démarrage, posée (l'écran
// des offres s'ouvre alors sur SON offre), et le paramètre est effacé de l'adresse. 'gratuit' ne pose rien (aucune offre à ouvrir).
export function capterOffreDeLAdresse() {
  let cle = '';
  try {
    const u = new URL(window.location.href);
    cle = String(u.searchParams.get('offre') || '').toLowerCase();
    if (u.searchParams.has('offre')) { u.searchParams.delete('offre'); window.history.replaceState(window.history.state, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash); }
  } catch (_) { cle = ''; }
  if (!OFFRES_DEMANDABLES.includes(cle) || cle === 'gratuit') return null;
  return poserOffreDemandee(cle);
}
// L'offre demandée SANS l'effacer (pour un libellé « Commencer l'essai de <offre> » ou un geste qui la rejoue).
export function offreDemandeeCourante() {
  let c = demandee;
  if (!c) { try { c = sessionStorage.getItem(CLE); } catch (_) { c = null; } }
  return OFFRES_DEMANDABLES.includes(c) ? c : null;
}
