// ═══════════════════════════════════════════════════════════════════════════
// (17 déc., ci-vrai-design) UN BANC QUI JUGE LE VRAI DESIGN, quel que soit le défaut de scripts/bancs/_garde-reseau.cjs.
// Le DOM d'avant le 17 nov. (échafaudage `vrm_banc_dom_ancien`, src/designV2/reglage.js) n'est vu par AUCUN vendeur : un banc
// réparé pour l'écran réel l'épingle ici, pour être vert dans la CI d'aujourd'hui ET après la bascule du défaut.
// `vraiDesign(ctx | page)` : à chaque chargement, retire l'échafaudage (après la garde, qui s'exécute avant ou après : les deux
// clés posées ici décident — `vrm_design_v2`='1' est traduit par la garde en « le design »). Rien d'autre n'est touché.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
async function vraiDesign(cible) {
  await cible.addInitScript(() => {
    try { sessionStorage.setItem('banc_defaut_v2', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {}
  });
}
module.exports = { vraiDesign };
