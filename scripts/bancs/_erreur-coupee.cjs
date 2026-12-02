// ════════════════════════════════════════════════════════════════════════════
//  UNE « ERREUR » DE WEBKIT QUI N'EST QUE LA PAGE QUITTÉE PAR LE BANC (toucher-webkit, 1er déc.)
//
//  Quand le banc relance la page (`goto`), WebKit ARRÊTE l'ancien document : chaque lecture encore en vol y est coupée et
//  WebKit l'écrit dans la console, que Playwright rend en `pageerror` :
//    · « Fetch API cannot load … due to access control checks. » (mesuré le 30 nov., docs/passation/2026-11-30-robustesse-ouverture.md) ;
//    · « Context is stopped » (1er déc.) : le rejet d'une promesse d'un document dont le contexte d'exécution est ARRÊTÉ —
//      par définition un document déjà quitté. Relevé en CI sur Ma journée seulement (le seul écran que le banc relance
//      3 fois, avec 5 à 25 lectures coupées à chaque passage), au hasard d'un passage sur trois environ (#1565, #1571, #1547),
//      jamais sur un écran que le banc ne relance pas. Playwright peut rendre ce rejet APRÈS la fin du `goto` (la
//      promesse de l'ancien document se règle de façon asynchrone) : il est donc accepté pendant la navigation du banc ET
//      dans les `APRES_NAV_MS` qui la suivent — jamais ailleurs.
//  Hors d'une navigation du banc, les deux messages restent des FAUTES (un vrai refus CORS, un contexte arrêté sans que le
//  banc ait quitté la page). Toute autre erreur est une faute, navigation ou pas. Contrôle : scripts/tests/erreur-coupee-webkit.cjs.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const RE_COUPE = /due to access control checks\.?$/;
const RE_ARRETE = /^(?:InvalidStateError: )?Context is stopped\.?$/;
const APRES_NAV_MS = 3000;
// `navBanc` : le banc est en train de naviguer ; `depuisFinNav` : ms depuis la fin de sa dernière navigation (Infinity : aucune).
function chargementCoupeParLeBanc(message, { navBanc = false, depuisFinNav = Infinity } = {}) {
  const m = String(message || '').trim();
  if (RE_COUPE.test(m)) return !!navBanc;
  if (RE_ARRETE.test(m)) return !!navBanc || (depuisFinNav >= 0 && depuisFinNav <= APRES_NAV_MS);
  return false;
}
module.exports = { chargementCoupeParLeBanc, APRES_NAV_MS };
