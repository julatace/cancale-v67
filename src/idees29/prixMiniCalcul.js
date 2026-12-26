// ════════════════════════════════════════════════════════════════════════════
//  LA CALCULETTE DU PRIX MINI (29 nov. 2026, lot idees-29 — demande acceptée par Julien)
// ════════════════════════════════════════════════════════════════════════════
// Sur la fiche d'un article (ouverte aussi depuis un achat), quand AUCUN prix mini n'est posé :
//   prix payé (LU : le prix d'achat de la paire, §2.5 — jamais deviné) + frais connus (saisis sur la fiche)
//   + SA marge (son réglage `vrm_marge_mini`, son choix parmi 10/20/30 % ou +10/+20 €)
//   ⇒ un prix mini PROPOSÉ, arrondi à l'euro du dessus, posé comme « prix mini » sur SON toucher seulement.
// Ce n'est PAS un « prix conseillé à la mise en ligne » (refusé le 11 oct.) : uniquement son coût et sa marge.
// ⛔ Jamais posé tout seul ; jamais montré quand un prix mini existe (une saisie n'est jamais écrasée) ;
// ⛔ prix d'achat inconnu ⇒ AUCUN montant (raison « achat ») — jamais un 0 à la place.
// Module PUR, exécuté par scripts/audit-idees29.cjs (avec ses mutations).
// ════════════════════════════════════════════════════════════════════════════
import { CLE_MARGE } from '../clesDemarrage.js';   // (4 déc., audit-vitesse) la clé seule, hors du module
export { CLE_MARGE };
export const MARGES = [
  { cle: 'p10', sorte: 'pct', v: 10 }, { cle: 'p20', sorte: 'pct', v: 20 }, { cle: 'p30', sorte: 'pct', v: 30 },
  { cle: 'e10', sorte: 'eur', v: 10 }, { cle: 'e20', sorte: 'eur', v: 20 },
];
// Le même départ que la proposition de l'extension à la publication (ta règle générale, src/prixMiniPose.js).
export const MARGE_DEFAUT = 'p10';
const MAX_CENTS = 10000000;

const centsOk = (c) => Number.isSafeInteger(c) && c >= 0 && c <= MAX_CENTS;
// Le réglage lu (une valeur inconnue ⇒ le défaut).
export function margeDe(v) {
  const cle = v && typeof v === 'object' ? v.cle : v;
  return MARGES.find((m) => m.cle === cle) || MARGES.find((m) => m.cle === MARGE_DEFAUT);
}

// { achatCents, fraisCents, marge } ⇒
//   { ok: true, cents, coutCents, margeCents, fraisCents, fraisConnus } | { ok: false, raison: 'achat' | 'zero' }
// `fraisCents` null ⇒ aucun frais connu (compté 0, et DIT : `fraisConnus: false`).
export function calculMini({ achatCents, fraisCents = null, marge = MARGE_DEFAUT } = {}) {
  if (!centsOk(achatCents)) return { ok: false, raison: 'achat' };
  const fraisConnus = centsOk(fraisCents);
  const frais = fraisConnus ? fraisCents : 0;
  const m = margeDe(marge);
  const cout = achatCents + frais;
  const margeCents = m.sorte === 'pct' ? Math.ceil((cout * m.v) / 100) : m.v * 100;
  const brut = cout + margeCents;
  const cents = Math.ceil(brut / 100) * 100;   // à l'euro du dessus
  if (!(cents > 0)) return { ok: false, raison: 'zero' };
  return { ok: true, cents, coutCents: cout, margeCents, fraisCents: frais, fraisConnus, marge: m.cle };
}

// La calculette ne se montre que si AUCUN prix mini n'est posé (jamais écrasé) et qu'il peut le poser.
export function calculetteVisible({ miniCents, peutPoser } = {}) {
  return !!peutPoser && (miniCents == null);
}

// Le texte tapé que la fiche écrit (le même chemin que sa saisie : « 48 » ou « 48,50 »).
export function texteAPoser(cents) {
  if (!centsOk(cents) || cents <= 0) return '';
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ',');
}
