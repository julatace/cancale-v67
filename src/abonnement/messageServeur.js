// ════════════════════════════════════════════════════════════════════════════
//  (29 déc. 2026, revue de l'écran Abonnement) LE MESSAGE D'UNE ROUTE D'ABONNEMENT, DANS SA LANGUE
// ════════════════════════════════════════════════════════════════════════════
// Les routes de paiement (api/compte.js : checkout, portail, essai sans carte, changer d'offre, pause, résilier) écrivent leur
// `message` en FRANÇAIS. Il n'est montré tel quel qu'en français ; dans une autre langue, l'écran le dit par SON CODE
// (`erreur`, ou `raison`) traduit (`ab29.err.<code>`), sinon par le repli de l'écran — jamais une phrase française à un
// client anglophone. Aucun code n'est deviné d'après le texte.
import { tr, langueCourante } from '../i18n/index.js';

export const CODES_TRADUITS = Object.freeze(['session', 'stripe', 'base-injoignable', 'voir-comme', 'proprietaire', 'deja', 'cgv', 'risques',
  'plateforme', 'mentions-legales', 'prix-cgv', 'non-configure', 'pro-ferme', 'extension-ferme', 'illimite-ferme', 'annuel-ferme', 'bientot', 'ferme']);

export function messageServeur(j, repliCle, langue = langueCourante()) {
  const m = j && typeof j.message === 'string' && j.message.trim() ? j.message.trim() : '';
  if (m && langue === 'fr') return m;
  const code = j && typeof j.erreur === 'string' ? j.erreur : j && typeof j.raison === 'string' ? j.raison : '';
  if (code && CODES_TRADUITS.includes(code)) return tr('ab29.err.' + code);
  return repliCle ? tr(repliCle) : '';
}
