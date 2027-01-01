// ════════════════════════════════════════════════════════════════════════════
//  (29 déc. 2026, revue de l'écran Abonnement) UN PRIX DE STRIPE, DIT DANS LA LANGUE DE VRM
// ════════════════════════════════════════════════════════════════════════════
// Le serveur écrit `texte` en FRANÇAIS (« 9,99 € / mois », api/compte.js `prixTexte`) : en français, il est montré tel quel
// (la forme des CGV, comparée à l'octet près par audit-abonnement). Dans une autre langue, le prix se refait de ses CHAMPS
// (montant, devise, rythme) avec les formats de la langue (`monnaie`, `popups.abo.par.*` / `tous.*`) ; un champ illisible ⇒ ''
// (jamais la phrase française dans une page anglaise, jamais un prix deviné).
// `prixOffreLangue` : le prix d'une offre OUVERTE est celui de la grille (le serveur n'ouvre une offre que si Stripe porte ce
// prix : `prixProConforme`…), la même source que les cartes (PRIX_OFFRES_CENTIMES, PRIX_ANNUEL_CENTIMES).
import { tr, monnaie, langueCourante } from '../i18n/index.js';
import { PRIX_OFFRES_CENTIMES } from './offresInclus.js';
import { PRIX_ANNUEL_CENTIMES } from '../../api/_lib/plan-regle.js';

const RYTHMES = ['day', 'week', 'month', 'year'];
export function prixChampsLangue(p, langue = langueCourante()) {
  if (!p || typeof p !== 'object') return '';
  if (langue === 'fr' && typeof p.texte === 'string' && p.texte.trim()) return p.texte.trim();
  const m = Number(p.montant), d = typeof p.devise === 'string' && /^[a-z]{3}$/i.test(p.devise) ? p.devise.toUpperCase() : '';
  if (p.montant == null || !Number.isFinite(m) || !d || !RYTHMES.includes(p.intervalle)) return '';
  const n = Number.isInteger(p.nIntervalles) && p.nIntervalles > 1 ? p.nIntervalles : 1;
  const prix = monnaie(m, d);
  return n > 1 ? tr('popups.abo.tous.' + p.intervalle, { prix, n }) : tr('popups.abo.par.' + p.intervalle, { prix });
}
export function prixOffreLangue(texteFr, cle, annuel = false, langue = langueCourante()) {
  if (langue === 'fr') return texteFr || '';
  const c = annuel ? PRIX_ANNUEL_CENTIMES[cle] : PRIX_OFFRES_CENTIMES[cle];
  if (!texteFr || !Number.isInteger(c) || c <= 0) return '';
  return tr('popups.abo.par.' + (annuel ? 'year' : 'month'), { prix: monnaie(c / 100, 'EUR') });
}
