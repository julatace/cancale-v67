// (27 déc., vitesse) « il y a 3 h » : créer un `Intl.RelativeTimeFormat` coûte cher (mesuré : 250 ms à l'ouverture de Messages, ~1 s au
// téléphone — un par ligne). Un par langue et par style, gardé. Même texte rendu. Lève comme `Intl` si la langue est refusée.
const _formats = new Map();
export function formatRelatif(locale, options) {
  const k = String(locale) + '|' + options.numeric + '|' + options.style;
  let f = _formats.get(k);
  if (!f) { f = new Intl.RelativeTimeFormat(locale, options); _formats.set(k, f); }
  return f;
}
