// ═══════════════════════════════════════════════════════════════════════════
// LA LIGNE COURTE d'un bouton éteint par la porte (1er déc., lot agir-connecte-partout)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 1er déc. : « Je peux agir que si l'extension est connectée dessus. Si elle n'est pas connectée, floute le bouton
// ou rends-le impossible à appuyer, avec un petit message à côté : l'extension n'est pas connectée, tu ne peux pas agir. »
// Une PETITE ligne, la même partout, jamais un paragraphe. La phrase longue de la porte (`agir.raison.*`, la raison ET le
// geste) reste dans l'infobulle et pour le lecteur d'écran.
//
// Module PUR : un verdict de la porte (src/agir/peutAgir.js) ⇒ UNE famille ⇒ UNE clé `agir.court.*`. La famille ne ment
// pas : une extension trop ancienne n'est pas dite « pas connectée », une lecture en cours n'est pas dite « non » (§5).
const FAMILLES = Object.freeze({
  connexion: ['aucune', 'pas-ouvert', 'autre-compte', 'ici-absente', 'ici-seulement', 'compte', 'passu', 'site', 'geste',
    'nav-vrm', 'nav-autre-vrm', 'nav-muette', 'nav-plusieurs', 'nav-perime', 'nav-autre'],
  maj: ['retard', 'version-passu', 'depassee', 'nav-retard', 'nav-maj'],
  pause: ['captcha', 'pause', 'session'],
  arret: ['tout-arrete'],
  lecture: ['lecture'],
  ebay: ['ebay-jeton', 'ebay-expire', 'ebay-passu'],
});
const PAR_RAISON = Object.freeze(Object.fromEntries(Object.entries(FAMILLES).flatMap(([f, l]) => l.map((r) => [r, f]))));
export const FAMILLES_COURTES = Object.freeze(Object.keys(FAMILLES));

// La famille d'un verdict ('' quand le geste peut partir). Une raison inconnue = « pas connectée » (jamais « ok »).
export function familleCourte(v) {
  if (!v || v.ok) return '';
  return PAR_RAISON[String(v.raison || '')] || 'connexion';
}
export const cleCourte = (v) => { const f = familleCourte(v); return f ? 'agir.court.' + f : ''; };
