// (15 déc. soir, lot stats-achats) Les outils de l'app que lit la section « Achats » de Ma journée (src/natif/ecrans/AchatsJournee.jsx) :
// posés UNE fois par src/App.jsx (les mêmes que le détail, `OUTILS_STATS_ACHATS`, plus le propriétaire de la session). Un module à
// part, pour ne rien ajouter aux propriétés de Ma journée (src/natif/ecrans/Aujourdhui.jsx ne fait que monter la section).
let OUTILS = null;
export function poserOutilsAchats(o) { OUTILS = o && typeof o === 'object' ? o : null; }
export function outilsAchats() { return OUTILS; }
export function ownerAchats() { try { return OUTILS && typeof OUTILS.owner === 'function' ? OUTILS.owner() || '' : ''; } catch (_) { return ''; } }
