// ── src/fraicheurPublie.js — la PUBLICATION de la ligne de fraîcheur (15 déc., revue-parfaite-c) ─────────────────────
// Sorti tel quel de src/fraicheur.js : la coque, Ma journée et « Mois bouclé » ne lisent que le résultat publié (et le
// seuil des achats) ; les phrases de la ligne (src/fraicheur.js, `fraicheurUnique`) partent avec l'écran qui les montre
// (src/LigneFraicheur.jsx, chargé à la demande) et leur français quitte la part du démarrage
// (scripts/audit-francais-differe.cjs). src/fraicheur.js réexporte tout : rien ne change pour ses lecteurs.
//
// LA PUBLICATION (10 nov., lot BK « Mois bouclé ») : la ligne de fraîcheur est le PROPRIÉTAIRE de « quels comptes ne
// sont pas relus » (§5 : un écran publie, les autres consomment). Elle publie ici son dernier résultat ; Argent →
// Déclarer → « Mois bouclé » le lit, sans recalculer. `undefined` = pas encore publié (en cours) ; jamais un « à jour »
// par défaut.
export const FRAICHEUR_ACHATS_J = 2;
let _publiee;
const _abonnes = new Set();
export const fraicheurPubliee = () => _publiee;
export function publierFraicheur(f) {
  _publiee = f;
  for (const cb of [..._abonnes]) { try { cb(f); } catch (_) {} }
}
export function suivreFraicheur(cb) { _abonnes.add(cb); return () => _abonnes.delete(cb); }
